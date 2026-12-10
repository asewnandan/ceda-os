"use client";

import { Fragment, useEffect, useSyncExternalStore } from "react";

// Eén zoekterm voor de hele pagina. De zoekbalk zet hem, elke sectie leest hem, zonder dat de MDX eromheen hoeft.
let query = "";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const setQuery = (q: string) => {
  query = q;
  listeners.forEach((l) => l());
};
const useQuery = () => useSyncExternalStore(subscribe, () => query, () => "");

// Enkelvoud en meervoud van wat er op de pagina staat. Repositories en skills delen dezelfde zoekbalk en hetzelfde rooster.
type Unit = readonly [string, string];
const REPOS: Unit = ["repository", "repositories"];

// Alle woorden moeten voorkomen. Een woord van één letter ("r") telt alleen als heel woord, anders matcht het bijna alles.
const matches = (text: string, q: string) =>
  q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => (w.length > 1 ? text.includes(w) : new RegExp(`(^|[^a-z0-9])${w}($|[^a-z0-9])`).test(text)));

export function RepoSearchBox({ index, unit = REPOS, placeholder = "Zoek op naam, technologie of onderwerp" }: { index: { name: string; text: string }[]; unit?: Unit; placeholder?: string }) {
  const q = useQuery();
  // De zoekterm hoort bij één pagina: bij wegnavigeren leeg, zodat de volgende pagina niet al gefilterd opent.
  useEffect(() => () => setQuery(""), []);
  const searching = q.trim().length > 0;
  const found = searching ? index.filter((r) => matches(r.text, q)).length : index.length;
  return (
    <div className="not-prose -mb-4 mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
      <label className="relative block w-full max-w-md">
        <span className="sr-only">Zoek in {unit[1]}</span>
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fd-muted-foreground"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-fd-border bg-fd-background py-2 pl-9 pr-3 text-sm placeholder:text-fd-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
        />
      </label>
      <p aria-live="polite" className="font-mono text-xs text-fd-muted-foreground">
        {searching ? `${found} van ${index.length} ${unit[1]}` : `${index.length} ${unit[1]}`}
      </p>
    </div>
  );
}

type Item = { key: string; text: string; archived: boolean; node: React.ReactNode };

export function RepoGrid({ items, blurb, unit = REPOS }: { items: Item[]; blurb?: string; unit?: Unit }) {
  const q = useQuery();
  const searching = q.trim().length > 0;
  const shown = searching ? items.filter((i) => matches(i.text, q)) : items;
  const activeAll = items.filter((i) => !i.archived).length;
  const archivedAll = items.length - activeAll;
  const count = searching
    ? `${shown.length} van ${items.length} ${unit[1]}`
    : `${activeAll} ${activeAll === 1 ? unit[0] : unit[1]}${archivedAll ? ` · ${archivedAll} archief` : ""}`;
  return (
    <div className="not-prose -mt-4 mb-6">
      <p className={`font-mono text-xs text-fd-muted-foreground ${blurb ? "" : "mb-5"}`}>{count}</p>
      {blurb && <p className="mb-5 mt-1 max-w-3xl text-[0.95rem] text-fd-muted-foreground">{blurb}</p>}
      {shown.length > 0 && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] gap-4">
          {shown.map((i) => (
            <Fragment key={i.key}>{i.node}</Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
