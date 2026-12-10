import {
  siAnthropic,
  siDjango,
  siDocker,
  siDuckdb,
  siFastapi,
  siFlask,
  siGo,
  siJavascript,
  siPython,
  siR,
  siReact,
  siScikitlearn,
  siStreamlit,
  siTypescript,
} from "simple-icons";
import data from "../data/repos.json";
import { Heading } from "fumadocs-ui/components/heading";
import { RepoActions } from "./repo-actions";
import { RepoGrid, RepoSearchBox } from "./repo-search";

const BRAND: Record<string, { title: string; hex: string; path: string }> = {
  python: siPython,
  typescript: siTypescript,
  javascript: siJavascript,
  go: siGo,
  r: siR,
  streamlit: siStreamlit,
  fastapi: siFastapi,
  django: siDjango,
  flask: siFlask,
  react: siReact,
  docker: siDocker,
  duckdb: siDuckdb,
  scikitlearn: siScikitlearn,
  anthropic: siAnthropic,
};

type Type = "library" | "app" | "developer-tool" | "community-tool" | "community-content" | "unsorted";

const TYPE_LABEL: Record<Type, string> = { library: "Library", app: "Application", "developer-tool": "Developer Tool", "community-tool": "Community Tool", "community-content": "Community Content", unsorted: "Nog te ordenen" };

type Repo = {
  name: string;
  types: Type[];
  label?: string;
  summary: string;
  url: string;
  homepage?: string;
  zip: string;
  stars: number;
  license: string | null;
  pushed: string;
  archived: boolean;
  fork?: boolean;
  forkOf?: string;
  runtime: string[];
  stack: string[];
};

const repos = data as Repo[];

const luminance = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function Brand({ slug }: { slug: string }) {
  const icon = BRAND[slug];
  if (!icon) return null;
  const neutral = luminance(icon.hex) < 0.18 || luminance(icon.hex) > 0.85;
  return (
    <span className="flex size-9 items-center justify-center rounded-lg border border-fd-border bg-fd-background">
      <svg role="img" viewBox="0 0 24 24" width={18} height={18} aria-label={icon.title} fill={neutral ? "currentColor" : `#${icon.hex}`} className="text-fd-foreground">
        <title>{icon.title}</title>
        <path d={icon.path} />
      </svg>
    </span>
  );
}

export function Chip({ children, accent, title }: { children: React.ReactNode; accent?: boolean; title?: string }) {
  return (
    <span
      title={title}
      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
        accent ? "border-[var(--glyph-ink)] text-[var(--glyph-ink)] dark:border-[var(--glyph-crest)] dark:text-[var(--glyph-crest)]" : "border-fd-border text-fd-muted-foreground"
      }`}
    >
      {children}
    </span>
  );
}

function ago(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days < 1) return "vandaag";
  if (days < 14) return `${days} dgn`;
  if (days < 60) return `${Math.round(days / 7)} wkn`;
  if (days < 700) return `${Math.round(days / 30)} mnd`;
  return `${Math.round(days / 365)} jr`;
}

// Eén grens voor "actief": de oranje dot loopt tot hier, en wat binnen deze grens bewoog staat in de sortering vooraan.
const ACTIVE_DAYS = 180;
const daysSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / 86400000;

function dot(iso: string) {
  const days = daysSince(iso);
  return days < 30 ? "var(--npuls-groen)" : days <= ACTIVE_DAYS ? "var(--npuls-oranje)" : "var(--color-fd-muted-foreground)";
}

// Eerst wat bewoog in het afgelopen halfjaar, dan sterren, dan laatste wijziging. Gearchiveerd altijd onderaan.
const rank = (a: Repo, b: Repo) =>
  Number(a.archived) - Number(b.archived) ||
  Number(daysSince(a.pushed) > ACTIVE_DAYS) - Number(daysSince(b.pushed) > ACTIVE_DAYS) ||
  b.stars - a.stars ||
  b.pushed.localeCompare(a.pushed);

// Vaste pseudo-willekeur per kaartje (zelfde uitkomst bij elke build en render), zodat de shine rustig en verspreid loopt.
export const hash = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h / 2 ** 32;
};

function RepoCard({ r, section, index }: { r: Repo; section: Type | null; index: number }) {
  const docker = r.stack.includes("docker");
  const dur = 50 + hash(`${section ?? "label"}/${r.name}`) * 50;
  const phase = hash(`${r.name}/${section ?? "label"}`) * dur;
  return (
    <div className={`relative row-span-4 grid grid-rows-subgrid gap-y-4 rounded-xl border border-fd-border bg-gradient-to-b from-fd-background to-fd-card p-5 repo-card hover:border-fd-foreground/40 hover:shadow-md ${index < 6 ? "repo-enter" : ""} ${r.archived ? "opacity-70" : ""}`} style={{ "--i": index } as React.CSSProperties}>
      {!r.archived && <span aria-hidden className="repo-shine" style={{ "--shine-dur": `${dur.toFixed(1)}s`, "--shine-delay": `-${phase.toFixed(1)}s` } as React.CSSProperties} />}
      <div className="flex min-h-9 items-center justify-between gap-3">
        <span className="flex items-center gap-2.5">
          {r.stack.map((s) => (
            <Brand key={s} slug={s} />
          ))}
        </span>
        <span className="flex flex-wrap justify-end gap-1.5">
          {r.archived && <Chip>archief</Chip>}
          {r.fork && <Chip title={r.forkOf ? `Fork van ${r.forkOf}` : "Fork"}>fork</Chip>}
          {r.types.filter((t) => t !== section).map((t) => (
            <Chip key={t}>{section ? `ook ${TYPE_LABEL[t]}` : TYPE_LABEL[t]}</Chip>
          ))}
          {r.label && <Chip accent={r.label === "CEDA OS"}>{r.label}</Chip>}
        </span>
      </div>
      <div>
        <a href={r.homepage ?? r.url} className="font-mono text-base font-semibold after:absolute after:inset-0 after:content-['']">
          {r.name}
        </a>
        <p className="mt-1.5 line-clamp-3 text-sm text-fd-muted-foreground">{r.summary}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 self-end font-mono text-[11px] text-fd-muted-foreground">
        <span className="w-20 whitespace-nowrap">{r.license ?? "geen licentie"}</span>
        <span>★ {r.stars}</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full" style={{ background: dot(r.pushed) }} />
          {ago(r.pushed)}
        </span>
      </div>
      <RepoActions name={r.name} url={r.url} zip={r.zip} homepage={r.homepage} runtime={r.runtime} docker={docker} hideInstall={r.archived || r.types[0] === "community-content" || r.types[0] === "unsorted"} directZip={r.types[0] === "community-content"} />
    </div>
  );
}

// Per soort (type) of, met label="CEDA OS", de repo's die met CEDA OS zijn gemaakt. `empty` staat er zolang er geen kaartjes zijn.
// Alles waarop gezocht kan worden, in kleine letters: naam, beschrijving, technologie, soort, licentie en labels.
const searchText = (r: Repo) =>
  [r.name, r.summary, ...r.stack.map((x) => BRAND[x]?.title ?? x), ...r.runtime, ...r.types.map((t) => TYPE_LABEL[t]), r.license ?? "", r.label ?? "", r.fork ? "fork" : "", r.archived ? "archief" : ""].join(" ").toLowerCase();

export function RepoSearch() {
  return <RepoSearchBox index={repos.map((r) => ({ name: r.name, text: searchText(r) }))} />;
}

export function RepoCards({ type, label, blurb, title, empty }: { type?: Type; label?: string; blurb?: string; title?: string; empty?: string }) {
  const list = repos.filter((r) => (label ? r.label === label : type ? r.types.includes(type) : false)).sort(rank);
  if (!list.length) return empty ? <p>{empty}</p> : null;
  const section = label ? null : (type ?? null);
  return (
    <>
      {title && (
        <Heading as="h2" id={title.toLowerCase().replace(/\s+/g, "-")}>
          {title}
        </Heading>
      )}
      <RepoGrid
        blurb={blurb}
        items={list.map((r, i) => ({ key: r.name, text: searchText(r), archived: r.archived, node: <RepoCard r={r} section={section} index={i} /> }))}
      />
    </>
  );
}
