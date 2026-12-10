// Haalt alle SKILL.md-bestanden op uit de publieke repo's van de organisatie en schrijft src/data/skills.json.
// Geen LLM: alleen de GitHub-API (git tree met recursive=1, per repo) en de YAML-frontmatter van elk bestand.
// Privé-repo's worden altijd overgeslagen: de pagina is publiek.
//
//   npm run sync-skills        alles verversen. Handmatig draaien, daarna committen.
//   npm run inventory-skills   alleen lokaal: schrijft docs/.inventory-skills.md met de skills in privé-repo's.
//                              Dat bestand staat in .gitignore en mag nooit worden gecommit of gedeeld.
//
// Indeling staat in src/data/skills.overlay.json: naam → groep (een van de vijf domeinen, "per-product", "frontend",
// "persoonlijk" of "uitgefaseerd"). Skills die daar niet in staan krijgen een waarschuwing en komen niet op de pagina,
// tot iemand ze indeelt. "uitgefaseerd" komt ook niet op de pagina.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const run = promisify(execFile);
const ORG = "cedanl";
const OVERLAY = new URL("../src/data/skills.overlay.json", import.meta.url);
const OUT = new URL("../src/data/skills.json", import.meta.url);

const api = async (path) => JSON.parse((await run("gh", ["api", path], { maxBuffer: 50e6 })).stdout);
const status = (e, code) => new RegExp(`HTTP ${code}`).test(e.stderr ?? "");

// Bij dezelfde naam in meerdere paden (1cijferho heeft elke lighthouse-skill in .claude/skills én .agents/skills) wint de eerste.
const PATH_RANK = [/^\.claude\/skills\//, /^\.agents\/skills\//];
const rank = (p) => {
  const i = PATH_RANK.findIndex((re) => re.test(p));
  return i === -1 ? PATH_RANK.length : i;
};

// Sommige skills zijn geen geldige YAML (een ": " in een lopende description, zoals "LET OP — alleen …: `naam`").
// Dan lezen we name en description als losse regels: alles tot de volgende sleutel op regelniveau.
function lenient(yaml, key) {
  const lines = yaml.split(/\r?\n/);
  const i = lines.findIndex((l) => l.startsWith(`${key}:`));
  if (i === -1) return undefined;
  const next = lines.findIndex((l, j) => j > i && /^[A-Za-z_-]+:/.test(l));
  const value = [lines[i].slice(key.length + 1), ...lines.slice(i + 1, next === -1 ? undefined : next)].join(" ").trim();
  return value.replace(/^(["'])(.*)\1$/, "$2");
}

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  try {
    return parse(m[1]) ?? {};
  } catch {
    return { name: lenient(m[1], "name"), description: lenient(m[1], "description") };
  }
}

const overlay = JSON.parse(await readFile(OVERLAY, "utf8"));
const repos = JSON.parse((await run("gh", ["api", "--paginate", `orgs/${ORG}/repos?type=all&per_page=100`], { maxBuffer: 80e6 })).stdout.replace(/\]\s*\[/g, ","));
const open = repos.filter((r) => !r.private);

let files = 0;
async function collect(list) {
  const found = [];
  for (let i = 0; i < list.length; i += 4) {
    await Promise.all(
      list.slice(i, i + 4).map(async (r) => {
        let tree;
        try {
          tree = (await api(`repos/${ORG}/${r.name}/git/trees/HEAD?recursive=1`)).tree;
        } catch (e) {
          if (status(e, 409)) return;
          throw e;
        }
        for (const t of tree.filter((t) => t.type === "blob" && /(^|\/)SKILL\.md$/.test(t.path))) {
          files++;
          const text = Buffer.from((await api(`repos/${ORG}/${r.name}/git/blobs/${t.sha}`)).content, "base64").toString();
          const fm = frontmatter(text);
          const name = String(fm.name ?? t.path.split("/").at(-2)).trim();
          found.push({
            name,
            description: String(fm.description ?? "").replace(/\s+/g, " ").trim(),
            repo: r.name,
            path: t.path,
            url: `${r.html_url}/blob/${r.default_branch}/${t.path}`,
          });
        }
      }),
    );
  }
  return found;
}

// Overzicht van de skills in privé-repo's. Privé-namen horen niet in deze publieke repo, dus dit schrijft alleen naar een
// bestand dat in .gitignore staat, en weigert in CI (daar zijn privé-repo's niet zichtbaar en wordt niets bewaard).
if (process.argv.includes("--inventory")) {
  if (process.env.GITHUB_ACTIONS) throw new Error("--inventory draait alleen lokaal.");
  const out = fileURLToPath(new URL("../.inventory-skills.md", import.meta.url));
  try {
    await run("git", ["check-ignore", "-q", out]);
  } catch {
    throw new Error(`${out} staat niet in .gitignore. Voeg het eerst toe, anders kunnen privé-namen in git terechtkomen.`);
  }
  const priv = repos.filter((r) => r.private);
  const list = (await collect(priv)).sort((a, b) => a.repo.localeCompare(b.repo) || a.name.localeCompare(b.name));
  const row = (s) => `| ${s.repo} | ${s.name} | ${s.path} | ${s.description.replace(/\|/g, "/").slice(0, 160)} |`;
  const md = `# Skills in privé-repo's

Gegenereerd op ${new Date().toISOString().slice(0, 10)} met \`npm run inventory-skills\`. **Alleen lokaal, staat in .gitignore. Bevat privé-namen: niet committen, niet delen.**

${list.length} SKILL.md-bestanden in ${new Set(list.map((s) => s.repo)).size} van ${priv.length} privé-repo's. Ze staan niet op de pagina Team Skills.

| Repo | Skill | Pad | Beschrijving |
| --- | --- | --- | --- |
${list.map(row).join("\n")}
`;
  await writeFile(out, md);
  console.log(`Overzicht geschreven naar docs/.inventory-skills.md: ${list.length} skills in privé-repo's.`);
  process.exit(0);
}

const found = await collect(open);

const byName = new Map();
for (const s of found.sort((a, b) => a.repo.localeCompare(b.repo) || rank(a.path) - rank(b.path) || a.path.localeCompare(b.path))) {
  if (!byName.has(s.name)) byName.set(s.name, s);
}
const unique = [...byName.values()];

// "uitgefaseerd" staat in de overlay zodat de skill niet als "zonder indeling" meetelt, maar komt niet in skills.json.
const out = unique.filter((s) => overlay[s.name] && overlay[s.name] !== "uitgefaseerd").map((s) => ({ ...s, group: overlay[s.name] })).sort((a, b) => a.name.localeCompare(b.name));
await writeFile(OUT, JSON.stringify(out, null, 2) + "\n");

const WARN = process.env.GITHUB_ACTIONS ? "::warning::" : "! ";
const missing = unique.filter((s) => !overlay[s.name]).map((s) => s.name);
const gone = Object.keys(overlay).filter((n) => !byName.has(n));
const empty = unique.filter((s) => !s.description).map((s) => s.name);
console.log(`${files} bestanden in ${open.length} publieke repo's (${repos.length - open.length} privé overgeslagen), ${unique.length} unieke namen, ${out.length} geschreven naar src/data/skills.json`);
if (missing.length) console.log(`${WARN}${missing.length} skills zonder indeling in skills.overlay.json: ${missing.join(", ")}`);
if (gone.length) console.log(`${WARN}In de overlay maar niet (meer) gevonden: ${gone.join(", ")}`);
if (empty.length) console.log(`${WARN}Zonder description: ${empty.join(", ")}`);
