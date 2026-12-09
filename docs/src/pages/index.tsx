import Link from "fumadocs-core/link";
import { GlyphSwell } from "../components/glyph-swell";

export default function Page() {
  return (
    <GlyphSwell word="CEDA OS">
      <div className="pointer-events-none flex min-h-[calc(100dvh-3.5rem)] flex-col justify-end gap-6 p-6 sm:p-10">
        <div className="flex max-w-xl flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-fd-foreground sm:text-5xl">
            You decide the product.
            <br />
            <span className="text-fd-muted-foreground">We bring the engineering.</span>
          </h1>
          <p className="text-base text-fd-muted-foreground sm:text-lg">
            A Claude Code plugin with the craft of a product team built in.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/docs"
            className="pointer-events-auto rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground"
          >
            Naar de docs
          </Link>
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--hero-warn)]">
            <span className="size-1.5 rounded-full bg-[var(--hero-warn)]" />
            work in progress
          </span>
        </div>
      </div>
    </GlyphSwell>
  );
}
