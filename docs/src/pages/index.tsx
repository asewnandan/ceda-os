import Link from "fumadocs-core/link";
import { GlyphSwell } from "../components/glyph-swell";
import { WordCycle } from "../components/word-cycle";

export default function Page() {
  return (
    <GlyphSwell word="CEDA OS">
      <div className="pointer-events-none flex min-h-[calc(100dvh-3.5rem)] flex-col items-start justify-end gap-6 p-6 sm:p-10">
        <div className="flex max-w-4xl flex-col gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--hero-warn)]">
            <span className="size-1.5 rounded-full bg-[var(--hero-warn)]" />
            work in progress
          </span>
          <h1 className="text-2xl font-semibold tracking-tight text-fd-foreground sm:text-5xl">
            You build the{" "}
            <span className="block sm:inline">
              <WordCycle />,
            </span>
            <br className="hidden sm:inline" />
            <span className="text-fd-muted-foreground">we bring the engineering.</span>
          </h1>
          <p className="text-base text-fd-muted-foreground sm:text-lg">
            A Claude Code plugin that adds a whole product team to your project.
          </p>
        </div>
        <Link
          href="/docs"
          className="pointer-events-auto rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground"
        >
          Naar de docs
        </Link>
      </div>
    </GlyphSwell>
  );
}
