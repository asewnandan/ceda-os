"use client";

import { useEffect, useState } from "react";

const WORDS = ["library", "app", "developer tool"];
const RAMP = "·:-+=*#";
const HOLD = 2400;

/** Cycles through the product types; each change scrambles through the hero's glyph ramp. */
export function WordCycle() {
  const [text, setText] = useState(WORDS[0]!);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0,
      raf = 0,
      timer = 0;

    const next = () => {
      const from = WORDS[w]!;
      w = (w + 1) % WORDS.length;
      const to = WORDS[w]!;
      if (reduced) {
        setText(to);
        timer = window.setTimeout(next, HOLD);
        return;
      }
      const n = Math.max(from.length, to.length);
      const start = performance.now();
      let last = 0;
      const step = (now: number) => {
        const t = now - start;
        if (t > n * 45 + 500) {
          setText(to);
          timer = window.setTimeout(next, HOLD);
          return;
        }
        if (now - last > 55) {
          last = now;
          let out = "";
          for (let i = 0; i < n; i++) {
            if (t < i * 30) out += from[i] ?? "";
            else if (t < 250 + i * 45) out += RAMP[Math.floor(Math.random() * RAMP.length)];
            else out += to[i] ?? "";
          }
          setText(out);
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    timer = window.setTimeout(next, HOLD);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <span className="font-mono font-medium text-[var(--glyph-crest)]">{text}</span>;
}
