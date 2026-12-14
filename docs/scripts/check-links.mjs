// Controleert de interne links in de gebouwde site (dist/public). De link-validation plugin van Fumapress werkt niet
// met basePath, dus dit script doet het: elke href en src die met "/" begint moet met het basePath beginnen en naar een
// bestaand bestand of een map met index.html wijzen. Externe links en #-ankers worden niet gecontroleerd.
//
//   npm run build && npm run check-links
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const BASE = "/ceda-os/";
const ROOT = new URL("../dist/public/", import.meta.url).pathname;

const exists = async (p) => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith(".html")) yield path;
  }
}

const errors = [];
let checked = 0;

for await (const file of htmlFiles(ROOT)) {
  const html = await readFile(file, "utf8");
  for (const [, url] of html.matchAll(/\b(?:href|src)="(\/[^"/][^"]*|\/)"/g)) {
    checked++;
    const path = decodeURIComponent(url.split(/[?#]/)[0]);
    const page = file.slice(ROOT.length - 1);
    if (!path.startsWith(BASE)) {
      errors.push(`${page}: ${url} mist het basePath ${BASE}`);
      continue;
    }
    const target = join(ROOT, path.slice(BASE.length));
    if (!(await exists(target)) && !(await exists(join(target, "index.html")))) errors.push(`${page}: ${url} bestaat niet`);
  }
}

if (errors.length) {
  console.error(`${errors.length} kapotte link(s) van ${checked} gecontroleerd:\n${[...new Set(errors)].join("\n")}`);
  process.exit(1);
}
console.log(`${checked} interne links gecontroleerd, geen fouten.`);
