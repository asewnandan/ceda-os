// Haalt van elke repo in src/data/repos.overlay.json de gegevens op via `gh` en schrijft src/data/repos.json.
// Gebruik: npm run sync-repos. Privé-repo's worden altijd overgeslagen.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";

const run = promisify(execFile);
const ORG = "cedanl";
const OVERLAY = new URL("../src/data/repos.overlay.json", import.meta.url);
const OUT = new URL("../src/data/repos.json", import.meta.url);

const api = async (path) => JSON.parse((await run("gh", ["api", path], { maxBuffer: 50e6 })).stdout);
// Alleen "bestaat niet" (404) en "lege repo" (409) zijn verwacht. Elke andere fout (rate limit, netwerk) stopt het script, zodat de build op de opgeslagen repos.json terugvalt.
const status = (e, code) => new RegExp(`HTTP ${code}`).test(e.stderr ?? "");
const file = async (repo, path) => {
  try {
    return Buffer.from((await api(`repos/${ORG}/${repo}/contents/${path}`)).content, "base64").toString().toLowerCase();
  } catch (e) {
    if (status(e, 404)) return "";
    throw e;
  }
};

const FRAMEWORKS = { streamlit: "streamlit", fastapi: "fastapi", django: "django", flask: "flask", react: "react" };
const TECH = { duckdb: "duckdb", "scikit-learn": "scikitlearn", anthropic: "anthropic" };
const FROM_LANGUAGE = { Python: "python", R: "r", TypeScript: "node", JavaScript: "node", Go: "go" };

const mentions = (text, name) => new RegExp(`(^|[^a-z0-9_-])${name}([^a-z0-9_-]|$)`).test(text);

async function detect(name, language) {
  let tree = [];
  try {
    tree = (await api(`repos/${ORG}/${name}/git/trees/HEAD?recursive=1`)).tree.map((t) => t.path);
  } catch (e) {
    if (!status(e, 409)) throw e;
  }
  const has = (p) => tree.includes(p);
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
  return { runtime, stack };
}

const overlay = JSON.parse(await readFile(OVERLAY, "utf8"));
const names = Object.keys(overlay).sort();
const out = [];
const skipped = [];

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
  const o = overlay[name];
  const found = await detect(name, r.language);
  out.push({
    name,
    type: o.type,
    ...(o.label && { label: o.label }),
    summary: o.summary ?? r.description ?? "",
    url: r.html_url,
    ...(r.homepage && { homepage: r.homepage }),
    zip: `${r.html_url}/archive/refs/heads/${r.default_branch}.zip`,
    stars: r.stargazers_count,
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null,
    pushed: r.pushed_at,
    archived: r.archived,
    runtime: o.runtime ?? found.runtime,
    stack: o.stack ?? found.stack,
  });
}

for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(one));

out.sort((a, b) => a.name.localeCompare(b.name));
await writeFile(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} repo's geschreven naar src/data/repos.json`);
if (skipped.length) console.log(`Overgeslagen: ${skipped.join(", ")}`);
