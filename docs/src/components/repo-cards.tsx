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

function Chip({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span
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

function dot(iso: string) {
  const days = (Date.now() - new Date(iso).getTime()) / 86400000;
  return days < 30 ? "var(--npuls-groen)" : days < 180 ? "var(--npuls-oranje)" : "var(--color-fd-muted-foreground)";
}

// Vaste pseudo-willekeur per kaartje (zelfde uitkomst bij elke build en render), zodat de shine rustig en verspreid loopt.
const hash = (s: string) => {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h / 2 ** 32;
};

function RepoCard({ r, section, index }: { r: Repo; section: Type; index: number }) {
  const docker = r.stack.includes("docker");
  const dur = 50 + hash(`${section}/${r.name}`) * 50;
  const phase = hash(`${r.name}/${section}`) * dur;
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
          {r.types.filter((t) => t !== section).map((t) => (
            <Chip key={t}>{`ook ${TYPE_LABEL[t]}`}</Chip>
          ))}
          {r.label && <Chip accent={r.label === "CEDA OS"}>{r.label}</Chip>}
        </span>
      </div>
      <div>
        <a href={r.url} className="font-mono text-base font-semibold after:absolute after:inset-0 after:content-['']">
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
      <RepoActions name={r.name} url={r.url} zip={r.zip} homepage={r.homepage} runtime={r.runtime} docker={docker} hideInstall={r.archived || r.types[0] === "community-content" || r.types[0] === "unsorted"} />
    </div>
  );
}

export function RepoCards({ type, blurb, title }: { type: Type; blurb: string; title?: string }) {
  const list = repos
    .filter((r) => r.types.includes(type))
    .sort((a, b) => Number(a.archived) - Number(b.archived) || b.stars - a.stars || b.pushed.localeCompare(a.pushed));
  const active = list.filter((r) => !r.archived).length;
  if (!list.length) return null;
  return (
    <>
      {title && (
        <Heading as="h2" id={title.toLowerCase().replace(/\s+/g, "-")}>
          {title}
        </Heading>
      )}
      <div className="not-prose -mt-4 mb-6">
        <p className="font-mono text-xs text-fd-muted-foreground">
          {active} {active === 1 ? "repository" : "repositories"}{list.length > active ? ` · ${list.length - active} archief` : ""}
        </p>
        <p className="mb-5 mt-1 max-w-3xl text-[0.95rem] text-fd-muted-foreground">{blurb}</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-4">
          {list.map((r, i) => (
            <RepoCard key={r.name} r={r} section={type} index={i} />
          ))}
        </div>
      </div>
    </>
  );
}
