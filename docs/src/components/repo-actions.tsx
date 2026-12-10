"use client";

import { useEffect, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "fumadocs-ui/components/ui/popover";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { buttonVariants } from "fumadocs-ui/components/ui/button";

type Os = "mac" | "win";

type Tool = { label: string; brew: { name: string; cask?: boolean }; scoop: { name: string; bucket?: string } };

const TOOLS: Record<string, Tool> = {
  git: { label: "Git", brew: { name: "git" }, scoop: { name: "git" } },
  uv: { label: "uv", brew: { name: "uv" }, scoop: { name: "uv" } },
  node: { label: "Node.js", brew: { name: "node" }, scoop: { name: "nodejs-lts" } },
  pnpm: { label: "pnpm", brew: { name: "pnpm" }, scoop: { name: "pnpm" } },
  go: { label: "Go", brew: { name: "go" }, scoop: { name: "go" } },
  r: { label: "R", brew: { name: "r" }, scoop: { name: "r" } },
  positron: { label: "Positron", brew: { name: "positron", cask: true }, scoop: { name: "positron", bucket: "extras" } },
};

const NEEDS: Record<string, string[]> = { python: ["uv"], node: ["node", "pnpm"], go: ["go"], r: ["r", "positron"] };
const AFTER: Record<string, string> = { python: "uv sync", node: "pnpm install" };

const PM = {
  mac: {
    id: "brew",
    label: "Homebrew",
    app: "Terminal",
    hint: "Open de app Terminal (zoek met Spotlight, ⌘ + spatie).",
    setup: `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`,
    openPositron: "open -a Positron .",
    shortcut: "⌘⇧P",
  },
  win: {
    id: "scoop",
    label: "Scoop",
    app: "PowerShell",
    hint: "Open Terminal of PowerShell (zoek in het Startmenu).",
    setup: "Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser\nInvoke-RestMethod -Uri https://get.scoop.sh | Invoke-Expression",
    openPositron: "positron .",
    shortcut: "Ctrl+Shift+P",
  },
} as const;

function installLines(os: Os, missing: string[]) {
  if (os === "mac") {
    const formulas = missing.filter((t) => !TOOLS[t]!.brew.cask).map((t) => TOOLS[t]!.brew.name);
    const casks = missing.filter((t) => TOOLS[t]!.brew.cask).map((t) => TOOLS[t]!.brew.name);
    return [formulas.length && `brew install ${formulas.join(" ")}`, casks.length && `brew install --cask ${casks.join(" ")}`].filter(Boolean) as string[];
  }
  const buckets = [...new Set(missing.map((t) => TOOLS[t]!.scoop.bucket).filter(Boolean))];
  const apps = missing.map((t) => (TOOLS[t]!.scoop.bucket ? `${TOOLS[t]!.scoop.bucket}/` : "") + TOOLS[t]!.scoop.name);
  return [...buckets.map((b) => `scoop bucket add ${b}`), apps.length && `scoop install ${apps.join(" ")}`].filter(Boolean) as string[];
}

const KEY = (id: string) => `ceda-have:${id}`;

function useHave() {
  const [have, setHave] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const id of ["brew", "scoop", ...Object.keys(TOOLS)]) next[id] = localStorage.getItem(KEY(id)) === "1";
    setHave(next);
  }, []);
  return [
    have,
    (id: string, v: boolean) => {
      setHave((h) => ({ ...h, [id]: v }));
      localStorage.setItem(KEY(id), v ? "1" : "0");
    },
  ] as const;
}

function useOs() {
  const [os, setOs] = useState<Os>("mac");
  useEffect(() => {
    setOs((localStorage.getItem("ceda-os") as Os | null) ?? (/Win/i.test(navigator.userAgent) ? "win" : "mac"));
  }, []);
  return [
    os,
    (v: Os) => {
      setOs(v);
      localStorage.setItem("ceda-os", v);
    },
  ] as const;
}

const TerminalIcon = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m4 17 6-6-6-6M12 19h8" />
  </svg>
);

function Terminal({ app, children }: { app: string; children: string }) {
  return (
    <CodeBlock title={app} icon={TerminalIcon} className="my-0">
      <Pre className="w-auto min-w-0 px-4 whitespace-pre-wrap break-words">
        <code>{children}</code>
      </Pre>
    </CodeBlock>
  );
}

function Chip({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="inline-flex items-center gap-1.5 rounded-md border border-fd-border px-2 py-1 text-xs text-fd-muted-foreground press hover:border-fd-foreground/40 peer-checked:border-[var(--glyph-ink)] peer-checked:text-fd-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-fd-ring dark:peer-checked:border-[var(--glyph-crest)]">
        <span className={`chip-box flex size-3.5 items-center justify-center rounded-sm border text-[9px] leading-none ${checked ? "border-[var(--glyph-ink)] bg-[var(--glyph-ink)] text-white dark:border-[var(--glyph-crest)] dark:bg-[var(--glyph-crest)] dark:text-black" : "border-fd-border"}`}><span className="chip-check" data-on={checked}>✓</span></span>
        {label}
      </span>
    </label>
  );
}

const btn = (variant: "outline" | "primary") => `${buttonVariants({ variant, size: "sm" })} relative z-10 font-mono text-[11px] press`;
const ghost = `${buttonVariants({ variant: "ghost", size: "sm" })} shrink-0 border border-fd-border text-xs press`;
const seg = (active: boolean) =>
  `rounded-md px-2.5 py-1 text-xs font-medium press ${active ? "bg-fd-background text-fd-foreground shadow-sm" : "text-fd-muted-foreground hover:text-fd-foreground"}`;

export type RepoActionsProps = { name: string; url: string; zip: string; homepage?: string; runtime: string[]; docker: boolean; hideInstall: boolean; directZip?: boolean };

export function RepoActions({ name, url, zip, homepage, runtime, docker, hideInstall, directZip }: RepoActionsProps) {
  const [os, setOs] = useOs();
  const [have, setHave] = useHave();
  const pm = PM[os];

  const tools = [...new Set(["git", ...runtime.flatMap((r) => NEEDS[r] ?? [])])];
  const missing = tools.filter((t) => !have[t]);
  const needPm = !have[pm.id];
  const install = [needPm ? pm.setup : "", ...installLines(os, missing)].filter(Boolean).join("\n");
  const after = runtime.map((r) => AFTER[r]).find(Boolean);
  const get = [`git clone https://github.com/cedanl/${name}.git`, `cd ${name}`, after].filter(Boolean).join("\n");
  const usesR = runtime.includes("r");

  return (
    <div className="flex flex-wrap gap-2 border-t border-fd-border pt-3">
      {!hideInstall && (
        <Popover>
          <PopoverTrigger className={btn("primary")}>Installeer</PopoverTrigger>
          <PopoverContent className="max-h-[75vh] w-[min(32rem,94vw)] bg-fd-popover p-4 shadow-xl backdrop-blur-none" align="start">
            <p className="font-mono text-sm font-semibold">{name}</p>
            <p className="mt-0.5 text-xs text-fd-muted-foreground">Zet het op je eigen computer. De commando&apos;s hieronder plak je in een terminal.</p>

            <div className="mt-3 inline-flex gap-1 rounded-lg bg-fd-secondary p-1">
              <button type="button" className={seg(os === "mac")} onClick={() => setOs("mac")}>
                macOS en Linux
              </button>
              <button type="button" className={seg(os === "win")} onClick={() => setOs("win")}>
                Windows
              </button>
            </div>
            <p className="mt-2 text-xs text-fd-muted-foreground">{pm.hint}</p>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider">1. Installeren</p>
            <p className="mb-2 mt-1 text-xs text-fd-muted-foreground">Dit installeren we voor je. Heb je iets al? Haal dan het vinkje weg.</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              <Chip label={pm.label} checked={!have[pm.id]} onChange={(v) => setHave(pm.id, !v)} />
              {tools.map((t) => (
                <Chip key={t} label={TOOLS[t]!.label} checked={!have[t]} onChange={(v) => setHave(t, !v)} />
              ))}
            </div>
            {install ? (
              <>
                <Terminal app={pm.app}>{install}</Terminal>
                {needPm && pm.id === "brew" && <p className="mt-1.5 text-xs text-fd-muted-foreground">Volg de &quot;Next steps&quot; van Homebrew en open daarna een nieuwe terminal.</p>}
              </>
            ) : (
              <p className="rounded-lg border border-fd-border px-3 py-2 text-xs text-fd-muted-foreground">Je hebt alles al. Ga door naar stap 2.</p>
            )}
            {docker && (
              <p className="mt-2 text-xs text-fd-muted-foreground">
                Deze repo draait ook in Docker: installeer <a className="underline" href="https://www.docker.com/products/docker-desktop/">Docker Desktop</a>.
              </p>
            )}

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider">2. Haal de code op</p>
            <div className="mt-2">
              <Terminal app={pm.app}>{get}</Terminal>
            </div>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wider">3. Starten</p>
            {usesR && (
              <div className="mt-2">
                <Terminal app={pm.app}>{pm.openPositron}</Terminal>
                <p className="mt-1.5 text-xs text-fd-muted-foreground">
                  Zie je R niet in Positron? Druk {pm.shortcut}, kies &quot;Preferences: Open Settings&quot;, zoek <code>positron.r.customBinaries</code> en voeg het pad naar R toe
                  {os === "win" && (
                    <>
                      , bijvoorbeeld <code>C:/Users/&lt;jij&gt;/scoop/apps/r/current/bin/x64/R.exe</code>
                    </>
                  )}
                  .
                </p>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-fd-muted-foreground">Hoe je het opstart staat in de README van de repo.</p>
              <a href={`${url}#readme`} className={ghost}>
                README ↗
              </a>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-fd-border pt-3">
              <p className="text-xs text-fd-muted-foreground">Geen git? Een momentopname van de hoofdbranch als zip.</p>
              <a href={zip} className={ghost}>
                Download .zip ↓
              </a>
            </div>
          </PopoverContent>
        </Popover>
      )}
      {directZip && (
        <a href={zip} className={btn("primary")} title="Download als .zip (momentopname van de hoofdbranch)">
          Download ↓
        </a>
      )}
      <a href={url} className={btn("outline")}>
        GitHub ↗
      </a>
      {homepage && (
        <a href={homepage} className={btn("outline")}>
          Docs ↗
        </a>
      )}
    </div>
  );
}
