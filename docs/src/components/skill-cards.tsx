import data from "../data/skills.json";
import { Chip } from "./repo-cards";
import { RepoGrid, RepoSearchBox } from "./repo-search";

// Vijf domeinen met wat het team heeft, en drie groepen die specifiek zijn (voor één product, workshop of persoon).
const DOMAIN = {
  "code-git-ci": "Code, Git & CI",
  "surf-platform": "SURF-Platform",
  "data-science": "Data Science",
  "ideeen-huisstijl-schrijven": "Ideeën, Huisstijl & Schrijven",
  "skills-werkafspraken": "Skills & Werkafspraken",
} as const;

const SPECIFIC = {
  "per-product": "Per Product",
  frontend: "Frontend",
  persoonlijk: "Persoonlijk",
} as const;

type Group = keyof typeof DOMAIN | keyof typeof SPECIFIC;

type Skill = { name: string; description: string; repo: string; path: string; url: string; group: Group };

const skills = data as Skill[];

const label = (g: Group) => (g in DOMAIN ? DOMAIN[g as keyof typeof DOMAIN] : `Specifiek ${SPECIFIC[g as keyof typeof SPECIFIC]}`);
const flags = (g: Group) => (g === "frontend" ? ["besluit volgt"] : []);

// Een beschrijving die met "Gebruik wanneer…" of "Use when…" begint is een trigger, geen samenvatting: dan de hele tekst.
const summary = (d: string) => (/^(use|gebruik)\b/i.test(d) ? d : (d.split(/(?<=[.!?])\s/)[0] ?? d));

const searchText = (s: Skill) => [s.name, s.description, s.repo, label(s.group), ...flags(s.group)].join(" ").toLowerCase();

const UNIT = ["skill", "skills"] as const;

// De skill zoals je hem aanroept: /naam. De hele kaart is de link naar het SKILL.md.
function SkillCard({ s, index }: { s: Skill; index: number }) {
  return (
    <div className={`relative flex flex-col gap-2.5 rounded-xl border border-fd-border bg-gradient-to-b from-fd-background to-fd-card p-4 repo-card hover:border-fd-foreground/40 hover:shadow-md ${index < 6 ? "repo-enter" : ""}`} style={{ "--i": index } as React.CSSProperties}>
      <a href={s.url} className="w-fit max-w-full break-all rounded-md border border-fd-border bg-fd-muted px-2 py-1 font-mono text-sm font-semibold after:absolute after:inset-0 after:content-['']">
        <span className="text-[var(--glyph-ink)] dark:text-[var(--glyph-crest)]">/</span>
        {s.name}
      </a>
      <p title={s.description} className="line-clamp-3 text-sm text-fd-muted-foreground">
        {summary(s.description)}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pt-1 font-mono text-[11px] text-fd-muted-foreground">
        <span>
          cedanl/{s.repo} <span aria-hidden>↗</span>
        </span>
        {flags(s.group).map((f) => (
          <Chip key={f}>{f}</Chip>
        ))}
      </div>
    </div>
  );
}

export function SkillSearch() {
  return <RepoSearchBox index={skills.map((s) => ({ name: s.name, text: searchText(s) }))} unit={UNIT} placeholder="Zoek op naam, onderwerp of repository" />;
}

export function SkillCards({ group, blurb }: { group: Group; blurb?: string }) {
  const list = skills.filter((s) => s.group === group);
  return <RepoGrid unit={UNIT} blurb={blurb} items={list.map((s, i) => ({ key: s.name, text: searchText(s), archived: false, node: <SkillCard s={s} index={i} /> }))} />;
}
