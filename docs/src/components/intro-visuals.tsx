"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Twee visuals voor de intro. Stijl staat in app.css onder ".cv". */

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="cv-frame">
      {["tl", "tr", "bl", "br"].map((c) => (
        <span key={c} className={`cv-c cv-c-${c}`} aria-hidden="true" />
      ))}
      {children}
    </div>
  );
}

function Switch({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="cv-sw" onClick={() => onChange(!on)}>
      <span>
        <span className="cv-brand">CEDA OS</span> {on ? "aan" : "uit"}
      </span>
      <span className="cv-t"><span className="cv-k" /></span>
    </button>
  );
}

function Check() {
  return (
    <>
      <circle r="6.5" fill="var(--cv-accent)" />
      <path d="M-3 .2l2.2 2.2L3.2 -2" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

const useReducedMotion = () => {
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return reduced;
};

const PEOPLE = [
  { x: 56, y: 52, d: "M72 52C150 52 170 119 222 113" },
  { x: 120, y: 88, d: "M136 88C190 88 190 119 222 113" },
  { x: 56, y: 132, d: "M72 132C150 132 170 119 222 113" },
  { x: 120, y: 176, d: "M136 176C190 176 190 119 222 113" },
];
const OUT_ON = [
  "M374 113C422 113 420 47 470 47",
  "M374 113C422 113 420 95 470 95",
  "M374 113C422 113 420 143 470 143",
  "M374 113C422 113 420 191 470 191",
];
const OUT_OFF = [
  "M374 114C400 84 440 66 478 52S516 30 530 30",
  "M374 118C392 116 410 98 432 100S462 82 476 84",
  "M374 124C396 150 430 128 462 142S520 150 544 150",
  "M374 128C394 168 420 158 442 188S458 194 468 192",
];

function Packet({ d, dur, begin, className }: { d: string; dur: number; begin: number; className?: string }) {
  return (
    <g className={className} visibility="hidden">
      <set attributeName="visibility" to="visible" begin={`${begin}s`} fill="freeze" />
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={d} />
      <circle r="2.6" className="cv-pd" />
      <circle r="2.6" className="cv-pr">
        <animate attributeName="r" values="2.6;12" dur="2.2s" repeatCount="indefinite" />
        <animate attributeName="opacity" values=".8;0" dur="2.2s" repeatCount="indefinite" />
      </circle>
    </g>
  );
}

function Product({ n, children }: { n: number; children: ReactNode }) {
  return (
    <g className={`cv-pf cv-p${n}`}>
      <g className="cv-on">
        <rect width="104" height="40" rx="6" className="cv-node" />
        <rect x="10" y="10" width="46" height="5" rx="1" fill="var(--cv-ink)" opacity=".75" />
        <rect x="10" y="20" width="76" height="3" rx="1" fill="var(--cv-strong)" />
        <rect x="10" y="27" width="58" height="3" rx="1" fill="var(--cv-strong)" />
        <circle cx="90" cy="12" r="4" fill="var(--cv-accent)" opacity=".9" />
        <g transform="translate(104,2)"><Check /></g>
      </g>
      <g className="cv-off">{children}</g>
    </g>
  );
}

export function FlowVisual() {
  const [on, setOn] = useState(true);
  const reduced = useReducedMotion();
  const gid = `cv${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <Frame>
      <div className="cv not-prose" data-on={on}>
        <div className="cv-card">
          <div className="cv-bar"><Switch on={on} onChange={setOn} /></div>
          <svg
            viewBox="0 0 640 232"
            role="img"
            aria-label="Hoofden met ideeën werken in een laptop met een agent. Met CEDA OS aan komen de producten uit één familie, met CEDA OS uit komt elk product er anders uit."
          >
            <defs>
              <radialGradient id={gid} cx="298" cy="119" r="200" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="var(--cv-accent)" stopOpacity=".07" />
                <stop offset="1" stopColor="var(--cv-accent)" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="640" height="232" fill={`url(#${gid})`} className="cv-on" />
            {PEOPLE.map((p, i) => <path key={i} d={p.d} className="cv-flow cv-dash" />)}
            {OUT_ON.map((d, i) => <path key={i} d={d} className="cv-flow cv-on" style={{ stroke: "var(--cv-accent)" }} />)}
            <g className="cv-off">
              {OUT_OFF.map((d, i) => <path key={i} d={d} className="cv-flow" style={{ strokeDasharray: "2 7", opacity: 0.7 }} />)}
            </g>

            {PEOPLE.map((p, i) => (
              <g key={i} transform={`translate(${p.x - 15},${p.y - 15})`}>
                <circle cx="15" cy="15" r="14.5" className="cv-node" />
                <g fill="none" stroke="var(--cv-ink)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="15" cy="12" r="4.6" />
                  <path d="M6.8 25c1-5 4.4-7 8.2-7s7.2 2 8.2 7" />
                  {i === 0 && <path d="M10.6 10.6c.8-4 7.2-4 8 0" />}
                  {i === 1 && (
                    <>
                      <circle cx="13.2" cy="12" r="1.2" />
                      <circle cx="16.8" cy="12" r="1.2" />
                    </>
                  )}
                  {i === 2 && <circle cx="15" cy="6.4" r="2" />}
                  {i === 3 && <path d="M10.4 12.4c0-4.4 9.2-4.4 9.2 0" />}
                </g>
              </g>
            ))}

            <g transform="translate(222,66)">
              <rect width="152" height="94" rx="8" className="cv-node cv-lap" />
              <rect x="-12" y="97" width="176" height="8" rx="4" className="cv-node cv-lap" />
              <g fill="var(--cv-strong)">
                {[11, 19, 27].map((x) => <circle key={x} cx={x} cy="11" r="2.2" />)}
              </g>
              <path d="M76 25V19" className="cv-lap" fill="none" strokeWidth="1.25" strokeLinecap="round" />
              <circle cx="76" cy="16.5" r="3" className="cv-tip" />
              <rect x="50" y="34" width="5" height="11" rx="2" className="cv-node cv-lap" />
              <rect x="97" y="34" width="5" height="11" rx="2" className="cv-node cv-lap" />
              <rect x="55" y="25" width="42" height="32" rx="10" className="cv-node cv-lap" />
              <circle cx="67" cy="38" r="2.8" className="cv-eye" fill="var(--cv-ink)" />
              <circle cx="85" cy="38" r="2.8" className="cv-eye" fill="var(--cv-ink)" />
              <path d="M70 48h12" className="cv-off" fill="none" stroke="var(--cv-ink)" strokeWidth="1.4" strokeLinecap="round" />
              <path d="M69 46.5q7 5.5 14 0" className="cv-on" fill="none" stroke="var(--cv-accent)" strokeWidth="1.4" strokeLinecap="round" />
              <g className="cv-on">
                <rect x="32" y="68" width="88" height="17" rx="4.5" fill="var(--cv-accent)" fillOpacity=".12" stroke="var(--cv-accent)" />
                <text x="76" y="80" fontSize="9" textAnchor="middle" fill="var(--cv-accent)" className="cv-brand-svg">+ CEDA OS</text>
              </g>
            </g>

            {!reduced && PEOPLE.map((p, i) => <Packet key={i} d={p.d} dur={4.6} begin={i * 0.9} />)}

            <Product n={1}>
              <circle cx="52" cy="20" r="24" fill="none" stroke="var(--cv-or)" strokeWidth="1.5" />
              <path d="M34 14h36M38 24h28" stroke="var(--cv-or)" strokeWidth="2" />
            </Product>
            <Product n={2}>
              <polygon points="28,20 40,0 64,0 76,20 64,40 40,40" fill="none" stroke="var(--cv-bl)" strokeWidth="1.5" />
              <path d="M42 14h22M38 26h30" stroke="var(--cv-bl)" strokeWidth="2" />
            </Product>
            <Product n={3}>
              <polygon points="52,-4 82,44 22,44" fill="none" stroke="var(--cv-muted)" strokeWidth="1.5" />
              <path d="M44 28h16M40 36h24" stroke="var(--cv-muted)" strokeWidth="2" />
            </Product>
            <Product n={4}>
              <polygon points="14,4 104,0 90,40 0,44" fill="none" stroke="var(--cv-or)" strokeWidth="1.5" strokeDasharray="5 3" />
              <path d="M22 14h20M30 26h44" stroke="var(--cv-or)" strokeWidth="2" />
            </Product>

            {!reduced && OUT_ON.map((d, i) => <Packet key={i} d={d} dur={4.2} begin={i * 0.8 + 1} className="cv-on" />)}
            {!reduced && OUT_OFF.map((d, i) => <Packet key={i} d={d} dur={5} begin={i * 0.9 + 1.2} className="cv-off" />)}
          </svg>
        </div>
      </div>
    </Frame>
  );
}

// Onderwerpen uit roadmap.sh: frontend, backend, devops, data engineering, QA en product.
const WORDS = [
  "routing", "state", "a11y", "design system", "formulieren", "i18n", "responsive",
  "API-ontwerp", "auth", "validatie", "caching", "queues", "foutafhandeling",
  "CI/CD", "docker", "monitoring", "logging", "secrets", "IaC",
  "datamodel", "migraties", "pipelines", "privacy", "anonimiseren", "SQL",
  "unit tests", "e2e", "typing", "linting", "code review", "security",
  "UX", "copy", "analytics",
];
const BODY = "M170 100L122 142L108 192L150 252L250 292L360 298L470 264L530 206L522 148L486 100Z";
const TIP = "M250 100L292 46L320 66L352 18L394 100Z";
const WAVE = "M0 100q20-6 40 0" + "t40 0".repeat(15);

// Beschikbare breedte van het onderwaterdeel per hoogte, zodat de pills binnen de ijsberg blijven.
const WIDTHS: [number, number][] = [[100, 330], [130, 385], [170, 415], [210, 410], [250, 340], [280, 200], [296, 120]];
const widthAt = (y: number) => {
  for (let i = 1; i < WIDTHS.length; i++) {
    const [y0, w0] = WIDTHS[i - 1]!, [y1, w1] = WIDTHS[i]!;
    if (y <= y1) return w0 + ((w1 - w0) * (y - y0)) / (y1 - y0);
  }
  return WIDTHS[WIDTHS.length - 1]![1];
};

// Losjes gestapeld: rijen met een kleine, vaste scheefstand en versprong.
const PILLS = (() => {
  const out: { word: string; w: number; x: number; y: number; rot: number; row: number; sx: number; sy: number; sr: number }[] = [];
  let i = 0;
  for (let row = 0, y = 116; i < WORDS.length && y < 290; row++, y += 21) {
    const avail = widthAt(y) - 30;
    const items: { word: string; w: number }[] = [];
    let used = 0;
    while (i < WORDS.length) {
      const w = WORDS[i]!.length * 5.2 + 14;
      if (items.length && used + 5 + w > avail) break;
      used += (items.length ? 5 : 0) + w;
      items.push({ word: WORDS[i]!, w });
      i++;
    }
    let x = 320 - used / 2 + (row % 2 ? 7 : -7);
    items.forEach((p, k) => {
      out.push({
        ...p, x, row,
        y: y + ((k * 13 + row * 7) % 5) - 2,
        rot: ((k * 37 + row * 17) % 7) - 3,
        // waar de pill ligt zolang niemand het heeft vastgelegd
        sx: ((k * 53 + row * 29) % 41) - 20,
        sy: ((k * 31 + row * 19) % 29) - 14,
        sr: ((k * 47 + row * 13) % 31) - 15,
      });
      x += p.w + 5;
    });
  }
  return out;
})();

export function FoundationVisual() {
  const root = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Frame>
      <div className="cv not-prose" ref={root} data-on={on}>
        <div className="cv-card">
          <div className="cv-bar"><Switch on={on} onChange={setOn} /></div>
          <svg
            viewBox="0 0 640 304"
            role="img"
            aria-label="Een ijsberg. Boven water zie je een werkend prototype. Onder water zit wat productie vraagt, van frontend, backend en devops tot data en testen. Met CEDA OS uit is dat nog niet vastgelegd. Met CEDA OS aan is het vastgelegd en afgevinkt."
          >
            <g className="cv-berg">
              <path d={BODY} className="cv-node cv-ice cv-lift" strokeLinejoin="round" />
              <path d={TIP} className="cv-node cv-ice cv-lift" strokeLinejoin="round" />
              {PILLS.map((p) => (
                <g
                  key={p.word}
                  transform={`translate(${p.x},${p.y}) rotate(${p.rot} ${p.w / 2} 8.5)`}
                  style={{ "--d": `${p.row * 80}ms`, "--sx": `${p.sx}px`, "--sy": `${p.sy}px`, "--sr": `${p.sr}deg` } as CSSProperties}
                >
                  <g className="cv-pill-g">
                    <rect width={p.w} height="17" rx="8.5" className="cv-node cv-pill" />
                    <text x={p.w / 2} y="11.6" textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)" className="cv-pill-t">{p.word}</text>
                    <g transform={`translate(${p.w - 3},2) scale(.7)`}><g className="cv-pill-check"><Check /></g></g>
                  </g>
                </g>
              ))}
            </g>
            <g className="cv-sea" aria-hidden="true">
              <rect y="100" width="640" height="210" className="cv-sea-fill" />
              <path d={WAVE} className="cv-wave" />
            </g>
            <text x="404" y="44" fontSize="11" fill="var(--cv-ink)" opacity=".75" fontFamily="var(--font-mono)">wat je ziet</text>
            <text x="404" y="58" fontSize="10" fill="var(--cv-muted)" fontFamily="var(--font-mono)">een werkend prototype</text>
            <g textAnchor="end" fontFamily="var(--font-mono)" fontSize="8">
              <text x="632" y="136" fill="var(--cv-muted)">wat productie vraagt</text>
              <g className="cv-off">
                <text x="632" y="148" fill="var(--cv-muted)">nog niet vastgelegd</text>
              </g>
              <g className="cv-on">
                <text x="632" y="148" fill="var(--cv-ink)">vastgelegd door</text>
                <text x="632" y="160" fill="var(--cv-accent)" className="cv-brand-svg">+ CEDA OS</text>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </Frame>
  );
}
