import Link from "fumadocs-core/link";
import { GlyphSwell } from "../components/glyph-swell";

export default function Page() {
  return (
    <GlyphSwell word="CEDA OS">
      <div className="pointer-events-none flex min-h-[calc(100dvh-3.5rem)] flex-col justify-end gap-4 p-6 sm:p-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-white/55">
          docs in opbouw · klik ergens
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-6xl">CEDA OS</h1>
        <Link
          href="/docs"
          className="pointer-events-auto w-fit rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black"
        >
          Naar de docs
        </Link>
      </div>
    </GlyphSwell>
  );
}
