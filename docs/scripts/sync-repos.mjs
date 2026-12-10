// Haalt van elke repo in src/data/repos.overlay.json de gegevens op via `gh` en schrijft src/data/repos.json.
// Geen LLM: alleen de GitHub-API, PyPI/CRAN en vaste tekstpatronen. Privé-repo's worden altijd overgeslagen.
//
//   npm run sync-repos          alles verversen, ook de indeling (runtime, stack, types). Handmatig, daarna committen.
//   npm run sync-repos:facts    alleen de snelle feiten (sterren, licentie, wijzigingsdatum, homepage, archief).
//                               De opgeslagen indeling blijft staan; wijkt het bewijs af, dan volgt een waarschuwing.
//
//   npm run inventory           alleen lokaal: schrijft docs/.inventory.md met alles wat NIET op de pagina staat, ook privé-repo's.
//                               Dat bestand staat in .gitignore en mag nooit worden gecommit of gedeeld.
//
// Overlay per repo: type (hoofdsoort), summary, label, en optioneel runtime, stack of types om het bewijs te overrulen.
// Publieke, niet-gearchiveerde repo's van de organisatie (forks inbegrepen) die niet in de overlay staan komen vanzelf
// onder "Nog te ordenen" op de pagina, tot iemand ze in de overlay indeelt.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const ORG = "cedanl";
const OVERLAY = new URL("../src/data/repos.overlay.json", import.meta.url);
const OUT = new URL("../src/data/repos.json", import.meta.url);
const FACTS_ONLY = process.argv.includes("--facts");
const WARN = process.env.GITHUB_ACTIONS ? "::warning::" : "! ";

const api = async (path) => JSON.parse((await run("gh", ["api", path], { maxBuffer: 50e6 })).stdout);
// Alleen "bestaat niet" (404) en "lege repo" (409) zijn verwacht. Elke andere fout (rate limit, netwerk) stopt het script, zodat de build op de opgeslagen repos.json terugvalt.
const status = (e, code) => new RegExp(`HTTP ${code}`).test(e.stderr ?? "");
const decode = (r) => Buffer.from(r.content, "base64").toString();
const file = async (repo, path) => {
  try {
    return decode(await api(`repos/${ORG}/${repo}/contents/${path}`)).toLowerCase();
  } catch (e) {
    if (status(e, 404)) return "";
    throw e;
  }
};
const readme = async (repo) => {
  try {
    return decode(await api(`repos/${ORG}/${repo}/readme`));
  } catch (e) {
    if (status(e, 404)) return "";
    throw e;
  }
};
// Is dit pakket van cedanl? Alleen een 404 betekent "nee"; een andere fout stopt het script.
const registryHasOurs = async (url) => {
  const res = await fetch(url);
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.text()).toLowerCase().includes("cedanl");
};

const FRAMEWORKS = { streamlit: "streamlit", fastapi: "fastapi", django: "django", flask: "flask", react: "react" };
const TECH = { duckdb: "duckdb", "scikit-learn": "scikitlearn", anthropic: "anthropic" };
const FROM_LANGUAGE = { Python: "python", R: "r", TypeScript: "node", JavaScript: "node", Go: "go" };

const mentions = (text, name) => new RegExp(`(^|[^a-z0-9_-])${name}([^a-z0-9_-]|$)`).test(text);
const norm = (n) => n.toLowerCase().replace(/[-.]/g, "_");

// Bewijs voor "ook library" en "ook app". Zelfde invoer geeft altijd dezelfde uitkomst.
const RUN_CMD = /\b(streamlit run|uvicorn|fastapi (?:dev|run)|flask run|docker (?:run|compose)|runApp|npm (?:run dev|start)|python app\.py)\b/i;
const SERVER_CMD = /streamlit|uvicorn|gunicorn|shiny|fastapi|flask|npm|node/;
const NOT_A_PACKAGE = new Set(["app", "tests", "test", "docs", "scripts", "examples"]);
// Een UI- of server-framework als dependency, samen met een UI-map of -bestand in de repo, is bewijs voor "ook app".
const UI_DEPS = ["streamlit", "nicegui", "fastapi", "flask", "django", "dash", "gradio", "shiny", "panel"];
const UI_ENTRY = /(^|\/)(gui|app|pages|frontend)\/|(^|\/)\.streamlit\/|(^|\/)(streamlit_app|app)\.py$/;

async function evidenceFor(name, tree, pyprojects, desc) {
  const text = await readme(name);
  const pyNames = pyprojects.map((t) => (t.match(/\[project\][^[]*?\bname\s*=\s*"([^"]+)"/s) || [])[1]).filter(Boolean);
  const rName = (desc.match(/^package:\s*(\S+)/m) || [])[1];
  const dirs = tree.map((p) => p.match(/^(?:src\/|packages\/[^/]+\/(?:src\/)?)?([A-Za-z0-9_]+)\/__init__\.py$/)?.[1]?.toLowerCase()).filter((d) => d && !NOT_A_PACKAGE.has(d));
  const importNames = new Set([...pyNames.map(norm), ...dirs, ...(rName ? [rName] : [])]);
  const library = [];

  for (const n of new Set(pyNames)) if (await registryHasOurs(`https://pypi.org/pypi/${n}/json`)) library.push(`pypi: ${n}`);
  if (rName && (await registryHasOurs(`https://crandb.r-pkg.org/${rName}`))) library.push(`cran: ${rName}`);

  for (const m of text.matchAll(/^\s*(?:from\s+([A-Za-z_]\w*)[\w.]*\s+import|import\s+([A-Za-z_]\w*))/gm)) {
    const n = (m[1] ?? m[2]).toLowerCase();
    if (importNames.has(n)) library.push(`readme: import ${n}`);
  }
  for (const m of text.matchAll(/(?:pip3? install|uv pip install|uv add)\s+(?!-)([^\s`"']+)/gi)) {
    const t = m[1].toLowerCase();
    if (importNames.has(norm(t.replace(/\[.*$|[=<>!~].*$/, ""))) || t.includes(`github.com/${ORG}/${name}`.toLowerCase())) library.push(`readme: install ${m[1]}`);
  }
  if (rName) {
    for (const m of text.matchAll(/install\.packages\(\s*["']([^"']+)["']|install_github\(\s*["']([^"']+)["']|library\(\s*["']?([\w.]+)["']?\s*\)/g)) {
      const t = (m[1] ?? m[2] ?? m[3]).toLowerCase();
      if (t === rName || t.endsWith(`/${name.toLowerCase()}`)) library.push(`readme: R ${m[0].slice(0, 40)}`);
    }
  }

  const app = [];
  const runMatch = text.match(RUN_CMD);
  if (runMatch) app.push(`readme: ${runMatch[0].toLowerCase()}`);
  for (const p of tree.filter((p) => /(^|\/)Dockerfile$/.test(p)).slice(0, 3)) {
    const line = (await file(name, p)).split("\n").map((l) => l.trim()).find((l) => /^(cmd|entrypoint)\b/.test(l) && SERVER_CMD.test(l));
    if (line) app.push(`docker: ${line.slice(0, 50)}`);
  }
  const uiDep = UI_DEPS.find((k) => pyprojects.some((t) => mentions(t, k)));
  const uiPath = tree.find((p) => UI_ENTRY.test(p));
  if (uiDep && uiPath) app.push(`ui: ${uiDep} + ${uiPath.match(UI_ENTRY)[0].replace(/^\//, "")}`);
  return { library: [...new Set(library)].slice(0, 2), app: [...new Set(app)].slice(0, 2) };
}

async function detect(name, language, primary) {
  let tree = [];
  try {
    tree = (await api(`repos/${ORG}/${name}/git/trees/HEAD?recursive=1`)).tree.map((t) => t.path);
  } catch (e) {
    if (!status(e, 409)) throw e;
  }
  const has = (p) => tree.includes(p);
  const desc = has("DESCRIPTION") ? await file(name, "DESCRIPTION") : "";
  const manifests = ["pyproject.toml", "requirements.txt", "package.json"].filter(has);
  const text = (await Promise.all(manifests.map((m) => file(name, m)))).join("\n");

  const runtime = [];
  if (has("pyproject.toml") || has("requirements.txt")) runtime.push("python");
  if (has("package.json")) runtime.push("node");
  if (has("go.mod")) runtime.push("go");
  if (has("DESCRIPTION") || tree.some((p) => p.endsWith(".Rproj"))) runtime.push("r");
  if (!runtime.length && FROM_LANGUAGE[language]) runtime.push(FROM_LANGUAGE[language]);

  const frameworks = Object.keys(FRAMEWORKS).filter((k) => mentions(text, k)).map((k) => FRAMEWORKS[k]);
  const tech = Object.keys(TECH).filter((k) => mentions(text, k)).map((k) => TECH[k]);
  if (tree.some((p) => /(^|\/)Dockerfile$/.test(p))) tech.push("docker");
  const lang = { python: "python", node: mentions(text, "typescript") ? "typescript" : "javascript", go: "go", r: "r" }[runtime[0]];
  const stack = [...frameworks, ...(frameworks.length || !lang ? [] : [lang]), ...tech].slice(0, 3);

  if (primary !== "library" && primary !== "app") return { runtime, stack };
  const pyprojects = [];
  for (const p of tree.filter((p) => /(^|\/)pyproject\.toml$/.test(p)).slice(0, 6)) pyprojects.push(await file(name, p));
  return { runtime, stack, evidence: await evidenceFor(name, tree, pyprojects, desc) };
}

const overlay = JSON.parse(await readFile(OVERLAY, "utf8"));

// Overzicht van wat niet op de pagina staat. Privé-namen horen niet in deze publieke repo, dus dit schrijft alleen naar een
// bestand dat in .gitignore staat, en weigert in CI (daar zijn privé-repo's niet zichtbaar en wordt niets bewaard).
async function inventory() {
  if (process.env.GITHUB_ACTIONS) throw new Error("--inventory draait alleen lokaal.");
  const out = fileURLToPath(new URL("../.inventory.md", import.meta.url));
  try {
    await run("git", ["check-ignore", "-q", out]);
  } catch {
    throw new Error(`${out} staat niet in .gitignore. Voeg het eerst toe, anders kunnen privé-namen in git terechtkomen.`);
  }
  const all = JSON.parse((await run("gh", ["api", "--paginate", `orgs/${ORG}/repos?type=all&per_page=100`], { maxBuffer: 80e6 })).stdout.replace(/\]\s*\[/g, ","));
  const shown = new Set(Object.keys(overlay));
  const rest = all.filter((r) => r.private || !shown.has(r.name)).sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));
  const priv = rest.filter((r) => r.private);
  const pub = rest.filter((r) => !r.private);
  const gone = [...shown].filter((n) => !all.some((r) => r.name === n && !r.private));
  const row = (r) => `| ${r.name} | ${r.archived ? "ja" : ""} | ${r.fork ? "ja" : ""} | ${r.pushed_at.slice(0, 10)} | ${(r.description ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").slice(0, 100)} |`;
  const table = (list) => (list.length ? ["| Repo | Archief | Fork | Laatste wijziging | Beschrijving |", "| --- | --- | --- | --- | --- |", ...list.map(row)].join("\n") : "Geen.");
  const md = `# Niet op de pagina

Gegenereerd op ${new Date().toISOString().slice(0, 10)} met \`npm run inventory\`. **Alleen lokaal, staat in .gitignore. Bevat privé-namen: niet committen, niet delen.**

Organisatie ${ORG}: ${all.length} repo's. Op de pagina: ${all.length - rest.length}. Niet op de pagina: ${rest.length} (privé ${priv.length}, publiek ${pub.length}).

## Privé (${priv.length})

${table(priv)}

## Publiek, maar niet op de pagina (${pub.length})

${table(pub)}

## In de overlay, maar niet (meer) publiek in de organisatie (${gone.length})

${gone.length ? gone.map((n) => `- ${n}`).join("\n") : "Geen."}
`;
  await writeFile(out, md);
  console.log(`Overzicht geschreven naar docs/.inventory.md: ${rest.length} niet op de pagina (privé ${priv.length}, publiek ${pub.length}), ${gone.length} in de overlay maar niet publiek.`);
}
if (process.argv.includes("--inventory")) {
  await inventory();
  process.exit(0);
}
const orgRepos = JSON.parse((await run("gh", ["api", "--paginate", `orgs/${ORG}/repos?type=public&per_page=100`], { maxBuffer: 50e6 })).stdout.replace(/\]\s*\[/g, ","));
const unsorted = orgRepos.filter((r) => !r.private && !r.archived && !overlay[r.name]).map((r) => r.name).sort();
const previous = await readFile(OUT, "utf8").then(JSON.parse, () => []);
const old = Object.fromEntries(previous.map((r) => [r.name, r]));
const names = [...Object.keys(overlay), ...unsorted].sort();
const out = [];
const skipped = [];
const notes = [];
const noEvidence = [];

async function one(name) {
  let r;
  try {
    r = await api(`repos/${ORG}/${name}`);
  } catch (e) {
    if (!status(e, 404)) throw e;
    skipped.push(`${name} (niet gevonden)`);
    return;
  }
  if (r.private) {
    skipped.push(`${name} (privé)`);
    return;
  }
  const o = overlay[name] ?? { type: "unsorted" };
  const found = await detect(name, r.language, o.type);

  // Hoofdsoort uit de overlay; het bewijs voegt hooguit de andere rol (library of app) toe.
  let types = [o.type];
  if (found.evidence) {
    const roles = ["library", "app"].filter((t) => found.evidence[t].length);
    if (roles.length && !roles.includes(o.type)) notes.push(`${name}: overlay zegt ${o.type}, maar het bewijs wijst alleen op ${roles.join(" en ")}. Bepaal de hoofdsoort.`);
    if (!roles.length) noEvidence.push(name);
    types = [o.type, ...roles.filter((t) => t !== o.type)];
  }

  const fresh = {
    name,
    types: o.types ?? types,
    ...(o.label && { label: o.label }),
    summary: o.summary ?? r.description ?? "",
    url: r.html_url,
    ...(r.homepage && { homepage: r.homepage }),
    zip: `${r.html_url}/archive/refs/heads/${r.default_branch}.zip`,
    stars: r.stargazers_count,
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null,
    pushed: r.pushed_at,
    archived: r.archived,
    ...(r.fork && { fork: true, forkOf: r.parent?.full_name }),
    runtime: o.runtime ?? found.runtime,
    stack: o.stack ?? found.stack,
    ...(found.evidence && { evidence: found.evidence }),
  };

  const before = old[name];
  if (FACTS_ONLY && before) {
    const changed = ["types", "runtime", "stack"].filter((k) => JSON.stringify(before[k]) !== JSON.stringify(fresh[k]));
    if (changed.length) notes.push(`${name}: het bewijs wijkt af van de opgeslagen indeling (${changed.map((k) => `${k}: ${before[k]} → ${fresh[k]}`).join("; ")}). Draai lokaal npm run sync-repos en commit het resultaat.`);
    out.push({ ...fresh, types: before.types, runtime: before.runtime, stack: before.stack, ...(before.evidence && { evidence: before.evidence }) });
  } else {
    out.push(fresh);
  }
}

if (unsorted.length) notes.push(`${unsorted.length} nieuwe repo's zonder indeling, ze staan onder "Nog te ordenen": ${unsorted.join(", ")}. Deel ze in via src/data/repos.overlay.json.`);

for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(one));

out.sort((a, b) => a.name.localeCompare(b.name));
await writeFile(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} repo's geschreven naar src/data/repos.json (${FACTS_ONLY ? "alleen feiten" : "volledig"})`);
const both = out.filter((r) => r.types.length > 1);
if (both.length) console.log(`Meerdere rollen: ${both.map((r) => `${r.name} (${r.types.join(" + ")})`).join(", ")}`);
if (noEvidence.length) console.log(`Geen bewijs voor library of app, de overlay blijft leidend: ${noEvidence.join(", ")}`);
if (skipped.length) console.log(`Overgeslagen: ${skipped.join(", ")}`);
for (const n of notes) console.log(`${WARN}${n}`);
