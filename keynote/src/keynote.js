import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './keynote.css';
import Lenis from 'lenis';
import { animate, createTimeline, createTimer, stagger, svg } from 'animejs';
import { mountBrain } from './brain.js';
import { createMeshBrain } from './meshbrain.js';
import { mountSpline } from './spline.js';
import smaakImg from './assets/smaak-stone-house.webp';

// Publieke preview-bundle van het 21st.dev-component (dezelfde die de 21st-pagina zelf in een iframe laadt).
const SMAAK_PREVIEW = 'https://cdn.21st.dev/systra-tools/stone-house-scroll-hero/default/bundle.1796993406975-07d794b9-6acc-4a5e-a6f7-d97c101a24d2.html';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
const circlePath = (cx, cy, r) => `M${cx} ${cy - r}a${r} ${r} 0 1 1 -0.1 0`;
const arcPath = (cx, cy, r, a0, a1) => {
  const [x0, y0] = polar(cx, cy, r, a0);
  const [x1, y1] = polar(cx, cy, r, a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};
const pad = (n) => String(n).padStart(2, '0');
const channel = new BroadcastChannel('ceda-keynote');

// Één tijdlijn per scène, 0..1000, gescrubd op de scrollpositie.
// composition 'none': meerdere tweens op dezelfde eigenschap blijven kloppen als je terug scrolt.
const timeline = () => createTimeline({ autoplay: false, defaults: { ease: 'linear', composition: 'none' } });
const done = (tl, tick) => ({ tl: tl.add({ duration: 1 }, 999), tick });
// Koppen overlappen nooit: een kop is weg voordat de volgende binnenkomt.
const caps = (tl, root, times) =>
  $$('.cap', root).forEach((el, i) => {
    const [tin, tout] = times[i];
    tl.add(el, { opacity: [0, 1], y: [30, 0], duration: 70, ease: 'outCubic' }, tin);
    if (tout == null) return;
    const next = times[i + 1]?.[0];
    tl.add(el, { opacity: [1, 0], y: [0, -30], duration: 45, ease: 'inCubic' }, next != null ? Math.min(tout, next - 45) : tout);
  });
const drawable = (sel) => {
  const d = svg.createDrawable(sel);
  d.forEach((x) => (x.draw = '0 0'));
  return d;
};
const swapIn = (el) => animate([...el.children], { opacity: [0, 1], y: [12, 0], duration: 420, delay: stagger(45), ease: 'outCubic' });

// Poses van het brein: x/y als fractie van het scherm vanaf het midden, s = schaal, o = zichtbaarheid.
const SIDE = { x: 0.14, y: 0.02, s: 0.86 };
const CORNER = { x: 0.4, y: -0.33, s: 0.26 };
const RING = { x: 0.1625, y: 0.022, s: 0.5 };
const CENTER = { x: 0, y: 0.02, s: 1 };
const PERSON = { x: -0.159, y: 0.2, s: 0.1 };
const RIGHT = { x: 0.25, y: 0.04, s: 0.6 };
const poses = (...list) => {
  let prev = { ...CENTER, o: 0, state: 'asleep', follow: false };
  return list.map(([p, k]) => [p, (prev = { ...prev, ...k })]);
};


// ============================================================ scènes
const DEFS = {
  // ---------------------------------------------------------- titel
  titel: {
    vh: 170,
    stops: [[0, 'Titel', 'Welkom. Wacht tot iedereen zit, klik dan. Het brein bouwt zichzelf op en kijkt met de muis mee.']],
    brain: poses(
      [0, { x: 0.19, y: 0.0, s: 1.3, o: 1, state: 'idle', follow: true }],
      [0.55, { o: 1 }],
      [0.95, { o: 0 }],
    ),
    build(root) {
      animate($('.title', root), { opacity: [0, 1], y: [28, 0], duration: 1100, delay: 350, ease: 'outCubic' });
      animate($('.title-sub', root), { opacity: [0, 1], y: [16, 0], duration: 900, delay: 1100, ease: 'outCubic' });
      const tl = timeline().add($('.title-block', root), { y: [0, -90], opacity: [1, 0], duration: 360, ease: 'inCubic' }, 100);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- gereedschap
  gereedschap: {
    vh: 460,
    stops: [
      [0.2, 'Smaak', 'Je ziet meteen wat goed, mooi of prettig is. Dat kon je altijd al. Voorbeeld: Stone House Scroll Hero van systra.tools, live in een iframe. Klik “Open scène” voor volledig scherm en scroll erdoorheen; Esc brengt je terug op deze slide. Zonder internet staat er een vaste afbeelding.'],
      [0.5, 'De kloof', 'Taste-skill gap (Ira Glass): je smaak is er, je werk haalt hem nog niet. Het brein is ijl: lichtgevend is wat je nu kunt, de schim is wat je ziet dat het moet zijn.'],
      [0.76, 'Kennis vastleggen', 'Mijn overtuiging, geen bewezen feit: explicit en tacit kennis vastleggen, plus AI, dicht de kloof sneller. AI alleen niet.'],
      [0.97, 'Onder elk vak een ijsberg', 'Voor de beste versie van een onderdeel heb je de hele diepte nodig. Daarom is software niet alleen code.'],
    ],
    brain: poses(
      [0, { ...SIDE, o: 0, state: 'asleep', d: 0.18 }],
      [0.3, { o: 0 }],
      [0.4, { o: 1, state: 'idle' }],
      [0.55, { d: 0.18 }],
      [0.74, { d: 1, state: 'thinking' }],
      [0.86, { state: 'idle' }],
      [0.89, { o: 0 }],
    ),
    build(root) {
      const q = (s) => `#gereedschap ${s}`;
      $('.art', root).innerHTML = `
        <text class="mono g-card" x="760" y="136">smaak in de praktijk: Stone House Scroll Hero · systra.tools (via 21st.dev)</text>
        <g class="g-legend">
          <circle cx="840" cy="810" r="6" style="fill:var(--ink)"/><text class="sm" x="858" y="816">wat je nu kunt</text>
          <circle cx="1100" cy="810" r="6" style="fill:var(--ink);opacity:.22"/><text class="sm" x="1118" y="816">wat je ziet dat het moet zijn</text>
        </g>
        <text class="g-know" x="1010" y="760" text-anchor="middle">explicit en tacit kennis</text>
        <text class="mono g-ice-lab" x="780" y="300" text-anchor="end">wat je ziet</text>
        <text class="mono g-ice-lab" x="780" y="345" text-anchor="end">wat eronder zit</text>`;
      const ice = document.createElement('canvas');
      ice.className = 'ice';
      ice.setAttribute('aria-hidden', 'true');
      $('.stage', root).append(ice);
      createMeshBrain(ice, {
        shape: 'ijsberg', sway: true, buildOnShow: true,
        layout: (W, H) => ({ scale: Math.min(W * 0.95, H * 1.8), ox: W * 0.66, oy: H * 0.34 }),
        isVisible: () => Number(ice.style.opacity || 0) > 0.01,
      });
      const spline = document.createElement('div');
      spline.className = 'spline';
      spline.style.pointerEvents = 'none';
      spline.innerHTML = `<img src="${smaakImg}" alt="Stone House Scroll Hero van systra.tools: een villa op een jungleheuvel boven zee"><button class="spline-fs mono" type="button">⤢ Open scène</button><span class="spline-hint mono">Esc: terug naar de presentatie</span>`;
      if (navigator.onLine) {
        const frame = document.createElement('iframe');
        frame.src = SMAAK_PREVIEW;
        frame.title = 'Stone House Scroll Hero';
        frame.allow = 'autoplay; fullscreen';
        spline.prepend(frame);
      }
      $('.spline-fs', spline).addEventListener('click', () => spline.requestFullscreen?.());
      document.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement === spline) return;
        document.activeElement?.blur();
        window.focus();
      });
      $('.stage', root).append(spline);
      const tl = timeline()
        .add(spline, { opacity: [0, 1], y: [30, 0], duration: 70, ease: 'outCubic' }, 90)
        .add(q('.g-card'), { opacity: [0, 1], duration: 40 }, 150)
        .add([spline, q('.g-card')], { opacity: [1, 0], duration: 40 }, 250)
        .add(q('.g-legend'), { opacity: [0, 1], duration: 40 }, 400)
        .add(q('.g-legend'), { opacity: [1, 0], duration: 40 }, 540)
        .add(q('.g-know'), { opacity: [0, 1], duration: 50 }, 600)
        .add(q('.g-know'), { opacity: [1, 0], duration: 40 }, 770)
        .add(ice, { opacity: [0, 1], duration: 50 }, 800)
        .add(q('.g-ice-lab'), { opacity: [0, 1], duration: 40 }, 840);
      caps(tl, root, [[20, 260], [290, 520], [550, 770], [800, null]]);
      return done(tl, (t) => (spline.style.pointerEvents = t > 150 && t < 250 ? 'auto' : 'none'));
    },
  },

  // ---------------------------------------------------------- het hele vak
  vak: {
    vh: 320,
    stops: [
      [0.2, 'Losse disciplines', 'Herkenbaar: elke discipline werkt op een eigen eiland.'],
      [0.8, 'Verbonden', 'De beste producten komen uit disciplines die van begin tot eind verbonden zijn. Geen bedrijfsnamen, geen bron nodig.'],
    ],
    brain: poses([0, { ...SIDE, o: 0, state: 'asleep' }]),
    build(root) {
      const q = (s) => `#vak ${s}`;
      const N = [['Product', 1000, 310, 560, 400], ['Design', 1230, 540, 1430, 300], ['Engineering', 1000, 770, 1400, 770], ['QA', 770, 540, 640, 740]];
      $('.art', root).innerHTML = `
        ${N.map(([, , , sx, sy]) => `<rect class="wall" x="${sx - 105}" y="${sy - 105}" width="210" height="210" rx="18"/>`).join('')}
        <path class="loop" d="${circlePath(1000, 540, 230)}"/>
        <g class="flow">${[0, 120, 240].map((a) => { const [x, y] = polar(1000, 540, 230, a - 90); return `<circle class="fd" cx="${x}" cy="${y}" r="7"/>`; }).join('')}</g>
        ${N.map(([n, cx, cy, sx, sy]) => `<g class="node" data-dx="${sx - cx}" data-dy="${sy - cy}"><circle cx="${cx}" cy="${cy}" r="76"/><circle class="on" cx="${cx}" cy="${cy}" r="76"/><text x="${cx}" y="${cy + 8}" text-anchor="middle">${n}</text></g>`).join('')}`;
      const loop = drawable(q('.loop'));
      animate(q('.flow'), { rotate: [0, 360], duration: 9000, loop: true, ease: 'linear' });

      const dx = (el) => +el.dataset.dx;
      const dy = (el) => +el.dataset.dy;
      const tl = timeline()
        .add(q('.wall'), { opacity: [0, 1], duration: 80, delay: stagger(20) }, 20)
        .add(q('.node'), { opacity: [0, 1], x: (el) => [dx(el), dx(el)], y: (el) => [dy(el), dy(el)], scale: [0.6, 1], duration: 90, delay: stagger(20), ease: 'outBack' }, 30)
        .add(q('.wall'), { opacity: [1, 0], duration: 60 }, 380)
        .add(q('.node'), { x: (el) => [dx(el), 0], y: (el) => [dy(el), 0], duration: 190, delay: stagger(12), ease: 'inOutCubic' }, 390)
        .add(loop, { draw: ['0 0', '0 1'], duration: 160, ease: 'inOut(2)' }, 560)
        .add(q('.node .on'), { opacity: [0, 1], duration: 60, delay: stagger(30) }, 600)
        .add(q('.fd'), { opacity: [0, 1], duration: 50 }, 700);
      caps(tl, root, [[20, 330], [390, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- het brein
  brein: {
    vh: 280,
    stops: [
      [0.3, 'De vraag', 'Laat de vraag even hangen.'],
      [0.78, 'Het ideale team', 'Het wordt wakker zodra je begint. Product, design, engineering en QA, altijd bij de hand.'],
    ],
    brain: poses(
      [0, { ...SIDE, o: 0, state: 'asleep' }],
      [0.14, { o: 0.75 }],
      [0.46, { o: 1 }],
      [0.5, { state: 'idle' }],
    ),
    build(root) {
      const tl = timeline();
      caps(tl, root, [[120, 440], [500, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- kennis
  kennis: {
    vh: 700,
    stops: [
      [0.3, 'Kennis', 'Afdelingen verschijnen: wij beginnen bij het productteam, communicatie en data kunnen later. Een deel kennis staat op papier (explicit), een groot deel zit in hoofden (tacit).'],
      [0.52, 'Vastzetten', 'Nieuw: ook tacit kennis kun je vastzetten. Het brein schrijft mee.'],
      [0.66, 'Eén basis', 'Alles op één gedeelde basis, geen eiland per afdeling.'],
      [0.82, 'Vier onderdelen', 'Skills, MCP, hooks en agents. Het AI-deel; het fundament eromheen telt even zwaar.'],
      [0.97, 'Dit is CEDA OS', 'Eerlijk: nu twee testskills. De rest is het plan, en dat bouwen we samen.'],
    ],
    brain: poses(
      [0, { ...SIDE, o: 1, state: 'idle' }],
      [0.08, { ...CORNER, state: 'listening' }],
      [0.38, { state: 'review' }],
      [0.55, { state: 'thinking' }],
      [0.86, { ...CORNER }],
      [0.93, { ...SIDE, state: 'speaking' }],
    ),
    build(root) {
      const q = (s) => `#kennis ${s}`;
      const DEPT = [['Product', 1], ['Design', 1], ['Engineering', 1], ['QA', 1], ['Communicatie', 0], ['Data', 0]];
      const PART = [['Skills', 'Kennis die laadt wanneer nodig'], ['MCP', 'Verbinding met tools en data'], ['Hooks', 'Controles die altijd draaien'], ['Agents', 'Rollen die een taak oppakken']];
      $('.art', root).innerHTML = `
        ${DEPT.map(([n, core], i) => `
          <g class="tile${core ? '' : ' ook'}"><g class="tile-in">
            <rect x="${40 + i * 260}" y="300" width="220" height="120" rx="16"/>
            <text x="${150 + i * 260}" y="${core ? 368 : 358}" text-anchor="middle">${n}</text>
            ${core ? '' : `<text class="sm" x="${150 + i * 260}" y="390" text-anchor="middle">ook mogelijk</text>`}
          </g></g>`).join('')}
        ${DEPT.map((_, i) => {
          const x = 93 + i * 260;
          return `<rect class="chip ex" x="${x}" y="446" width="26" height="26" rx="5"/><rect class="chip ex" x="${x + 44}" y="446" width="26" height="26" rx="5"/><rect class="chip ti" x="${x + 88}" y="446" width="26" height="26" rx="13"/>`;
        }).join('')}
        <g class="legend">
          <rect x="40" y="506" width="16" height="16" rx="3" fill="var(--ink)"/><text class="sm" x="66" y="520">Op papier (explicit)</text>
          <rect x="290" y="506" width="16" height="16" rx="8" fill="none" stroke="var(--oranje)" stroke-width="2" stroke-dasharray="4 4"/><text class="sm" x="316" y="520">In hoofden (tacit)</text>
        </g>
        <g class="legend leg3"><rect x="520" y="506" width="16" height="16" rx="3" fill="var(--blauw)"/><text class="sm" x="546" y="520">Vastgezet</text></g>
        <g class="base"><rect x="40" y="580" width="1520" height="76" rx="16"/><text x="800" y="628" text-anchor="middle">Eén gedeelde basis</text></g>
        ${PART.map(([h, s], i) => `
          <g class="blk"><rect x="${40 + i * 386.7}" y="700" width="360" height="140" rx="16"/>
          <text x="${66 + i * 386.7}" y="758">${h}</text><text class="sm" x="${66 + i * 386.7}" y="794">${s}</text></g>`).join('')}`;

      const tl = timeline()
        .add(q('.tile-in'), { opacity: [0, 1], y: [30, 0], duration: 90, delay: stagger(18), ease: 'outCubic' }, 40)
        .add(q('.chip'), { opacity: [0, 1], scale: [0.4, 1], duration: 50, delay: stagger(3), ease: 'outBack' }, 205)
        .add(q('.legend:not(.leg3)'), { opacity: [0, 1], duration: 60 }, 250)
        .add(q('.chip.ti'), { rx: [13, 5], fillOpacity: [0, 1], strokeOpacity: [1, 0], duration: 110, delay: stagger(16) }, 390)
        .add(q('.leg3'), { opacity: [0, 1], duration: 60 }, 470)
        .add(q('.base'), { opacity: [0, 1], y: [70, 0], duration: 90, ease: 'outCubic' }, 560)
        .add(q('.tile-in, .chip, .legend'), { opacity: [1, 0.28], duration: 60 }, 690)
        .add(q('.blk'), { opacity: [0, 1], y: [40, 0], duration: 90, delay: stagger(26), ease: 'outCubic' }, 700)
        .add(q('.tile-in, .chip, .legend'), { opacity: [0.28, 0], duration: 50 }, 860)
        .add(q('.base, .blk'), { opacity: [1, 0], y: [0, 40], duration: 60 }, 870);
      caps(tl, root, [[40, 370], [385, 540], [555, 680], [695, 860], [890, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- wat je maakt
  maken: {
    vh: 260,
    stops: [[0.5, 'Drie producttypen', 'Library eerst, voorlopig in Python. Dan App, dan Developer-tool.']],
    brain: poses([0, { ...SIDE, o: 1, state: 'speaking' }], [0.12, { ...CORNER, state: 'thinking' }]),
    build(root) {
      const q = (s) => `#maken ${s}`;
      const plate = (y) => `<path class="st" d="M400 ${y - 50} L530 ${y} L400 ${y + 50} L270 ${y} Z"/>`;
      $('.art', root).innerHTML = `
        <g class="mk mk1">${plate(560)}${plate(510)}${plate(460)}</g>
        <g class="mk mk2">
          <rect class="st" x="680" y="400" width="240" height="190" rx="12"/><path class="st" d="M680 432 L920 432"/>
          <path class="st" d="M740 432 L740 590"/><path class="st" d="M760 466 L890 466"/><path class="st" d="M760 496 L860 496"/>
          <rect class="st" x="760" y="522" width="140" height="46" rx="6"/>
        </g>
        <g class="mk mk3">
          <rect class="st" x="1080" y="400" width="240" height="190" rx="12"/><path class="st" d="M1080 432 L1320 432"/>
          <path class="st" style="stroke:var(--blauw-tekst)" d="M1106 470 L1124 486 L1106 502"/><path class="st" d="M1136 502 L1166 502"/>
          <path class="st" d="M1106 538 L1268 538"/><path class="st" d="M1106 564 L1220 564"/>
        </g>
        ${[['Library', 'Logica zonder scherm', 400], ['App', 'Een scherm voor gebruikers', 800], ['Developer-tool', 'Gereedschap voor andere bouwers', 1200]]
          .map(([n, d, x]) => `<g class="mk-label"><text x="${x}" y="668" text-anchor="middle">${n}</text><text class="sm" x="${x}" y="702" text-anchor="middle">${d}</text></g>`).join('')}`;
      const parts = [1, 2, 3].map((i) => drawable(q(`.mk${i} .st`)));
      const tl = timeline();
      parts.forEach((p, i) => tl.add(p, { draw: ['0 0', '0 1'], duration: 150, delay: stagger(14), ease: 'inOut(2)' }, 120 + i * 70));
      tl.add(q('.mk-label'), { opacity: [0, 1], y: [16, 0], duration: 80, delay: stagger(40), ease: 'outCubic' }, 330);
      caps(tl, root, [[40, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- zeven fases
  fases: (() => {
    const F = [
      ['Idee', 'Product', 'mee', 'Het probleem scherp, gebruikers en aannames gecheckt, de scope afgebakend.', 'research', 'welk probleem het waard is'],
      ['Ontwerp', 'UX, design en engineering', 'gedeeld', 'Flows en schermen in het design system, plus een architectuurschets.', 'thinking', 'welke richting het wordt'],
      ['Bouwen', 'Engineering', 'beslist', 'Startpunt, stack en bouwstenen. Hooks bewaken de basis.', 'streaming', 'welke wijziging erin gaat'],
      ['Testen', 'QA', 'beslist', 'Tests, en een controle bij elke commit die meldt wat nog mist.', 'analyse', 'wat goed genoeg is'],
      ['Release', 'Engineering', 'beslist', 'Versienummer en changelog, volgens de regels van je niveau.', 'speaking', 'of het live gaat'],
      ['Beheer', 'Engineering', 'beslist', 'Updates en afhankelijkheden bijhouden.', 'review', 'welke update erin gaat'],
      ['Leren', 'Product', 'mee', 'Feedback ophalen en meten of het waarde levert.', 'listening', 'wat het volgende idee wordt'],
    ];
    const MODE = { mee: ['Denkt mee, jij beslist', 'or'], beslist: ['Beslist en legt uit', ''], gedeeld: ['Gedeeld: denkt mee en beslist', 'mix'] };
    const T = F.map((_, k) => 150 + k * 105);
    const CX = 1060;
    const CY = 470;
    const R = 290;
    return {
      vh: 620,
      stops: [
        [0.13, 'Zeven fases', 'Elk product loopt deze cirkel. Oranje: denkt mee, jij beslist. Blauw: beslist en legt uit.'],
        ...F.map(([n, vak, , body], k) => [(T[k] + 50) / 1000, n, `${vak}. ${body}`]),
        [0.96, 'De cirkel is rond', 'Leren wordt het volgende idee.'],
      ],
      brain: poses(
        [0, { ...CORNER, o: 1, state: 'thinking' }],
        [0.07, { ...RING, state: 'idle' }],
        ...F.map(([, , , , st], k) => [(T[k] - 10) / 1000, { state: st }]),
        [0.86, { state: 'idle' }],
      ),
      build(root) {
        const q = (s) => `#fases ${s}`;
        const color = (m) => (m === 'mee' ? 'var(--oranje)' : 'var(--blauw)');
        $('.art', root).innerHTML = `
          <path class="guide" d="${circlePath(CX, CY, R)}"/>
          <path class="ph-arc" d="${circlePath(CX, CY, R)}"/>
          ${F.map(([n, , m], k) => {
            const a = -90 + (k * 360) / 7;
            const [x, y] = polar(CX, CY, R, a);
            const [lx, ly] = polar(CX, CY, R + 46, a);
            const c = Math.cos((a * Math.PI) / 180);
            const core = m === 'gedeeld'
              ? `<path class="core" d="M${x} ${y - 9} A9 9 0 0 0 ${x} ${y + 9} Z" fill="var(--oranje)"/><path class="core" d="M${x} ${y - 9} A9 9 0 0 1 ${x} ${y + 9} Z" fill="var(--blauw)"/>`
              : `<circle class="core" cx="${x}" cy="${y}" r="9" fill="${color(m)}"/>`;
            return `<g class="ph-node"><circle class="rim" cx="${x}" cy="${y}" r="16" stroke="${m === 'gedeeld' ? 'var(--ink)' : color(m)}"/>${core}</g>
              <text class="ph-label" x="${lx}" y="${ly + 8}" text-anchor="${Math.abs(c) < 0.25 ? 'middle' : c > 0 ? 'start' : 'end'}">${n}</text>`;
          }).join('')}`;
        const arc = drawable(q('.ph-arc'));
        const nodes = $$('.ph-node', root);
        const tl = timeline()
          .add(nodes, { opacity: [0, 1], scale: [0.3, 1], duration: 60, delay: stagger(6), ease: 'outBack' }, 30)
          .add(q('.ph-label'), { opacity: [0, 1], duration: 50, delay: stagger(6) }, 40)
          .add(q('.panel'), { opacity: [0, 1], duration: 40 }, 150)
          .add(q('.panel'), { opacity: [1, 0], duration: 40 }, 860);
        F.forEach((_, k) => {
          const core = $$('.core', nodes[k]);
          tl.add(nodes[k], { scale: [1, 1.55], duration: 50, ease: 'outBack' }, T[k])
            .add(core, { opacity: [0, 1], duration: 40 }, T[k]);
          if (k > 0) tl.add(arc, { draw: [`0 ${(k - 1) / 7}`, `0 ${k / 7}`], duration: 70, ease: 'inOut(2)' }, T[k] - 20);
          const end = k < 6 ? T[k + 1] : 860;
          tl.add(nodes[k], { scale: [1.55, 1], duration: 40 }, end).add(core, { opacity: [1, 0.35], duration: 40 }, end);
        });
        tl.add(arc, { draw: ['0 0.8571', '0 1'], duration: 80, ease: 'inOut(2)' }, 870)
          .add(nodes[0], { scale: [1, 1.55], duration: 50, ease: 'outBack' }, 920);
        caps(tl, root, [[20, 850], [880, null]]);

        const panel = $('.panel', root);
        let cur = -2;
        const tick = (t) => {
          let k = -1;
          T.forEach((tk, i) => { if (t >= tk - 12) k = i; });
          if (k === cur) return;
          cur = k;
          if (k < 0) return;
          const [n, vak, m, body, , jij] = F[k];
          $('.panel-step', panel).textContent = `fase ${k + 1} van 7`;
          $('.panel-title', panel).textContent = n;
          $('.panel-mode i', panel).className = MODE[m][1];
          $('.panel-mode span', panel).textContent = `${vak}. ${MODE[m][0]}`;
          $('.panel-body', panel).textContent = body;
          $('.panel-body2', panel).innerHTML = `Jij beslist <b>${jij}</b>.`;
          swapIn(panel);
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- stabiliteit
  stabiliteit: (() => {
    const L = [
      ['Prototype', 'Alleen jij', 'Niets, je gooit het weg.', 'var(--oranje)', 'idle'],
      ['Experimenteel', 'Jij en je team', 'Je team loopt vertraging op, snel te herstellen.', 'var(--geel)', 'thinking'],
      ['Preview', 'Een beperkte groep testgebruikers', 'Ze raken gehinderd, maar het is te herstellen.', 'var(--blauw)', 'review'],
      ['Stabiel', 'Gebruikers buiten het team', 'Echte schade, bijvoorbeeld besluiten op verkeerde cijfers.', 'var(--groen)', 'analyse'],
    ];
    const T = L.map((_, k) => 170 + k * 170);
    const OUT = 850;
    const CX = 1040;
    const CY = 650;
    const R = 300;
    const ANG = [-67.5, -22.5, 22.5, 67.5];
    return {
      vh: 460,
      stops: [
        ...L.map(([n, wie, mis], k) => [(T[k] + 80) / 1000, n, `Wie hangt ervan af: ${wie}. Als het faalt: ${mis}`]),
        [0.95, 'Uitgefaseerd', 'Geen niveau maar een eindstaat. In de Catalogus staat het als archief.'],
      ],
      brain: poses(
        [0, { ...RING, o: 1, state: 'idle' }],
        [0.08, { ...CORNER }],
        ...L.map((l, k) => [(T[k] - 10) / 1000, { state: l[4] }]),
        [(OUT - 10) / 1000, { state: 'asleep' }],
      ),
      build(root) {
        const q = (s) => `#stabiliteit ${s}`;
        const ticks = Array.from({ length: 41 }, (_, i) => {
          const a = 180 + i * 4.5;
          const long = i % 10 === 0;
          const [x0, y0] = polar(CX, CY, long ? R - 44 : R - 34, a);
          const [x1, y1] = polar(CX, CY, R - 22, a);
          return `<line class="gtick${long ? ' long' : ''}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`;
        }).join('');
        $('.art', root).innerHTML = `
          <g class="gauge">
            ${L.map((l, k) => `<path class="zone" stroke="${l[3]}" d="${arcPath(CX, CY, R, 180 + k * 45 + 1, 180 + (k + 1) * 45 - 1)}"/>`).join('')}
            ${ticks}
            ${L.map((l, k) => {
              const a = 180 + k * 45 + 22.5;
              const [x, y] = polar(CX, CY, R + 44, a);
              const c = Math.cos((a * Math.PI) / 180);
              return `<text class="zlabel" x="${x}" y="${y + 6}" text-anchor="${Math.abs(c) < 0.3 ? 'middle' : c > 0 ? 'start' : 'end'}">${l[0]}</text>`;
            }).join('')}
            <g class="needle"><line x1="${CX}" y1="${CY}" x2="${CX}" y2="${CY - R + 50}"/><circle cx="${CX}" cy="${CY}" r="13"/></g>
          </g>`;
        const zones = $$('.zone', root);
        const tl = timeline()
          .add(zones, { opacity: [0, 0.18], duration: 60, delay: stagger(15) }, 20)
          .add(q('.gtick'), { opacity: [0, 1], duration: 30, delay: stagger(2) }, 40)
          .add(q('.zlabel'), { opacity: [0, 0.5], duration: 50, delay: stagger(15) }, 80)
          .add(q('.needle'), { opacity: [0, 1], rotate: [-90, -90], duration: 40 }, 100)
          .add(q('.panel'), { opacity: [0, 1], duration: 40 }, 150);
        const labels = $$('.zlabel', root);
        L.forEach((_, k) => {
          tl.add(q('.needle'), { rotate: [k ? ANG[k - 1] : -90, ANG[k]], duration: 90, ease: 'outBack' }, T[k])
            .add(zones[k], { opacity: [0.18, 1], duration: 50 }, T[k])
            .add(labels[k], { opacity: [0.5, 1], duration: 50 }, T[k]);
          const end = k < 3 ? T[k + 1] : OUT;
          tl.add(zones[k], { opacity: [1, 0.18], duration: 50 }, end).add(labels[k], { opacity: [1, 0.5], duration: 50 }, end);
        });
        tl.add(q('.needle'), { rotate: [ANG[3], -104], duration: 110, ease: 'inOutCubic' }, OUT)
          .add(q('.gauge'), { opacity: [1, 0.35], duration: 80 }, OUT + 20);
        caps(tl, root, [[20, OUT - 20], [OUT + 20, null]]);

        const panel = $('.panel', root);
        const bars = $$('.meter i', panel);
        let cur = -2;
        const tick = (t) => {
          let k = -1;
          T.forEach((tk, i) => { if (t >= tk - 12) k = i; });
          if (t >= OUT - 12) k = 4;
          if (k === cur) return;
          cur = k;
          if (k < 0) return;
          if (k === 4) {
            $('.panel-step', panel).textContent = 'eindstaat';
            $('.panel-title', panel).textContent = 'Uitgefaseerd';
            $('.panel-body', panel).innerHTML = 'Niemand bouwt er nog op verder.';
            $('.panel-body2', panel).innerHTML = 'Je ziet het in de Catalogus als <b>archief</b>.';
            bars.forEach((b) => (b.style.background = ''));
          } else {
            const [n, wie, mis, kleur] = L[k];
            $('.panel-step', panel).textContent = `niveau ${k + 1} van 4`;
            $('.panel-title', panel).textContent = n;
            $('.panel-body', panel).innerHTML = `Wie hangt ervan af: <b>${wie.toLowerCase()}</b>.`;
            $('.panel-body2', panel).innerHTML = `Als het faalt: ${mis.charAt(0).toLowerCase()}${mis.slice(1)}`;
            bars.forEach((b, i) => (b.style.background = i <= k ? kleur : ''));
          }
          swapIn(panel);
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- library
  library: {
    vh: 460,
    stops: [
      [0.1, 'Een library', 'Een library is logica zonder scherm, los van elk framework.'],
      [0.4, 'Vijf onderdelen', 'Bouwen en kwaliteit, API-ontwerp, data en veiligheid, uitbrengen, documentatie.'],
      [0.82, '56 bouwblokken', 'Uit de docs, in drie golven. Concept: volgorde en indeling zijn nog niet besloten.'],
      [0.98, 'Groeit mee', 'Elke les wordt een nieuw blok. Daarom wordt de plugin geüpdatet.'],
    ],
    brain: poses([0, { ...CORNER, o: 1, state: 'asleep' }], [0.06, { state: 'reading' }]),
    build(root) {
      const q = (s) => `#library ${s}`;
      const cell = (cls, x, y, w, h, inner = '') =>
        `<g class="cell ${cls}" data-cx="${x + w / 2}" data-cy="${y + h / 2}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>${inner}</g>`;
      const LAYERS = [['Bouwen en', 'kwaliteit'], ['API-ontwerp'], ['Data en', 'veiligheid'], ['Uitbrengen'], ['Documentatie']];
      const WAVES = [['Eerst', 22, 11, 60, 'eerst'], ['Daarna', 24, 12, 650, 'dim'], ['Later', 10, 5, 1290, 'later']];
      let small = '';
      WAVES.forEach(([, n, per, x0, cls]) => {
        for (let i = 0; i < n; i++) small += cell(`l3 ${cls}`, x0 + (i % per) * 50, 440 + Math.floor(i / per) * 50, 40, 40);
      });
      $('.art', root).innerHTML = `
        ${cell('l1', 600, 340, 400, 210, '<text x="800" y="456" text-anchor="middle" style="font-size:40px;letter-spacing:-.03em">Library</text>')}
        ${LAYERS.map((l, i) => cell('l2 s', 65 + i * 300, 380, 270, 150, l.map((ln, j) => `<text x="${200 + i * 300}" y="${(l.length === 1 ? 463 : 448) + j * 30}" text-anchor="middle">${ln}</text>`).join(''))).join('')}
        ${small}
        ${WAVES.map(([n, k, , x0]) => `<text class="glabel" x="${x0}" y="414">${n}<tspan class="mono" dx="12">${k}</tspan></text>`).join('')}
        <text class="glabel2 sm" x="60" y="636">En wat we nog leren:</text>
        ${Array.from({ length: 14 }, (_, i) => cell('lg ghost', 60 + i * 50, 656, 40, 40)).join('')}`;
      const from = (ox, oy) => ({ x: (el) => [ox - +el.dataset.cx, 0], y: (el) => [oy - +el.dataset.cy, 0] });
      const tl = timeline()
        .add(q('.l1'), { opacity: [0, 1], scale: [0.92, 1], duration: 80, ease: 'outCubic' }, 20)
        .add(q('.l1'), { scale: [1, 1.06], duration: 40, ease: 'inQuad' }, 200)
        .add(q('.l1'), { opacity: [1, 0], scale: [1.06, 0.6], duration: 40, ease: 'inQuad' }, 240)
        .add(q('.l2'), { opacity: [0, 1], ...from(800, 455), scale: [0.3, 1], duration: 150, delay: stagger(14, { from: 'center' }), ease: 'outExpo' }, 245)
        .add(q('.l2'), { scale: [1, 1.04], duration: 40, ease: 'inQuad' }, 530)
        .add(q('.l2'), { opacity: [1, 0], scale: [1.04, 0.5], duration: 40, ease: 'inQuad' }, 570)
        .add(q('.l3'), { opacity: [0, 1], ...from(800, 455), scale: [0.2, 1], duration: 110, delay: stagger(2), ease: 'outExpo' }, 575)
        .add(q('.glabel'), { opacity: [0, 1], duration: 60, delay: stagger(20) }, 700)
        .add(q('.glabel2'), { opacity: [0, 1], duration: 50 }, 845)
        .add(q('.lg'), { opacity: [0, 1], scale: [0.5, 1], duration: 70, delay: stagger(5), ease: 'outBack' }, 850);
      caps(tl, root, [[20, 220], [250, 560], [585, 830], [845, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- app
  app: {
    vh: 460,
    stops: [
      [0.12, 'Drie kanten', 'Front-end, back-end en data. De logica is dezelfde als in een library.'],
      [0.45, 'Front-end', 'Acht onderdelen. Gestippeld: nog te kiezen.'],
      [0.9, 'Vijftig blokken', 'Van scherm tot levering. Ook deze lijst groeit mee.'],
    ],
    brain: poses([0, { ...CORNER, o: 1, state: 'reading' }], [0.06, { state: 'analyse' }]),
    build(root) {
      const q = (s) => `#app ${s}`;
      const cell = (cls, x, y, w, h, inner = '') =>
        `<g class="cell ${cls}" data-cx="${x + w / 2}" data-cy="${y + h / 2}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>${inner}</g>`;
      const SIDES = [['Front-end', 'scherm, ontwerp en gebruik'], ['Back-end', 'endpoint en logica'], ['Data', 'sleutels, privacy en testdata']];
      const FRONT = [['Scherm', ''], ['Gereedschap', 'open'], ['Design system', 'open'], ['Patronen', 'open'], ['Contract', 'open'], ['Toegankelijkheid', ''], ['Levering', ''], ['Desktop-schil', 'open']];
      const fpos = FRONT.map((_, i) => [100 + (i % 4) * 355, 330 + Math.floor(i / 4) * 140]);
      $('.art', root).innerHTML = `
        ${SIDES.map(([n, s], i) => cell('a1', 80 + i * 500, 340, 440, 210, `<text x="${106 + i * 500}" y="426" style="font-size:38px;letter-spacing:-.03em">${n}</text><text class="sm" x="${106 + i * 500}" y="466">${s}</text>`)).join('')}
        ${FRONT.map(([n, st], i) => cell(`a2 s ${st}`, fpos[i][0], fpos[i][1], 330, 110, `<text x="${fpos[i][0] + 165}" y="${fpos[i][1] + 63}" text-anchor="middle">${n}</text>`)).join('')}
        ${Array.from({ length: 50 }, (_, i) => cell(`a3 ${i < 8 ? 'hi' : ''}`, 137 + (i % 10) * 134, 300 + Math.floor(i / 10) * 72, 120, 58)).join('')}`;
      const a2c = fpos.map(([x, y]) => [x + 165, y + 55]);
      const tl = timeline()
        .add(q('.a1'), { opacity: [0, 1], y: [30, 0], duration: 90, delay: stagger(30), ease: 'outCubic' }, 20)
        .add($$('.a1', root).slice(1), { opacity: [1, 0], duration: 50 }, 220)
        .add($$('.a1', root)[0], { scale: [1, 1.05], duration: 40, ease: 'inQuad' }, 220)
        .add($$('.a1', root)[0], { opacity: [1, 0], scale: [1.05, 0.6], duration: 40, ease: 'inQuad' }, 260)
        .add(q('.a2'), { opacity: [0, 1], x: (el) => [300 - +el.dataset.cx, 0], y: (el) => [445 - +el.dataset.cy, 0], scale: [0.3, 1], duration: 150, delay: stagger(14), ease: 'outExpo' }, 265)
        .add(q('.a2'), { opacity: [1, 0], scale: [1, 0.4], duration: 50, ease: 'inQuad' }, 600)
        .add(q('.a3'), {
          opacity: [0, 1],
          x: (el, i) => [(i < 8 ? a2c[i][0] : 800) - +el.dataset.cx, 0],
          y: (el, i) => [(i < 8 ? a2c[i][1] : 470) - +el.dataset.cy, 0],
          scale: [0.25, 1],
          duration: 140,
          delay: stagger(2),
          ease: 'outExpo',
        }, 610);
      caps(tl, root, [[20, 230], [265, 600], [620, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- samen
  samen: (() => {
    const S = [
      ['listening', 'Luistert', 'Buigt naar je toe: wat wil je bouwen, en voor wie?'],
      ['thinking', 'Denkt', 'Zoekt de juiste aanpak voor dit product.'],
      ['research', 'Onderzoekt', 'Checkt aannames, gebruikers en wat er al bestaat.'],
      ['analyse', 'Analyseert', 'Meet of het werkt en wat nog mist.'],
      ['review', 'Controleert', 'Loopt het werk na voordat het verder gaat.'],
      ['reading', 'Leest', 'Leest code, docs en jouw context.'],
      ['speaking', 'Legt uit', 'Elke keuze in één regel, zodat jij beslist.'],
    ];
    const T = S.map((_, k) => 340 + k * 68);
    return {
      vh: 540,
      stops: [
        [0.1, 'Simpele blokken', 'Los is elk blok simpel: een regel, een check, een stukje kennis.'],
        [0.39, 'Samen', 'Ze komen samen in één team.'],
        [0.5, 'Wat het team doet', 'Luisteren, denken, onderzoeken, analyseren…'],
        [0.74, 'Wat het team doet', '…controleren, lezen en uitleggen.'],
        [0.93, 'Volgende niveau', 'Complexiteit die samenwerkt, brengt je op het volgende niveau.'],
      ],
      brain: poses(
        [0, { ...CORNER, o: 1, state: 'analyse' }],
        [0.08, { ...CENTER, state: 'idle' }],
        ...S.map(([st], k) => [(T[k] - 8) / 1000, { state: st }]),
        [0.82, { state: 'idle' }],
      ),
      build(root) {
        const q = (s) => `#samen ${s}`;
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const bits = Array.from({ length: 140 }, () => {
          let x;
          let y;
          do {
            x = 80 + rnd() * 1440;
            y = 90 + rnd() * 760;
          } while (Math.hypot(x - 800, y - 450) < 300);
          return `<rect class="bit" x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" data-cx="${x}" data-cy="${y}"/>`;
        }).join('');
        $('.art', root).innerHTML = bits;
        const tl = timeline()
          .add(q('.bit'), { opacity: [0, 0.85], scale: [0.2, 1], duration: 50, delay: stagger(1.2, { from: 'random' }), ease: 'outBack' }, 20)
          .add(q('.bit'), {
            x: (el) => [0, 800 - +el.dataset.cx],
            y: (el) => [0, 430 - +el.dataset.cy],
            scale: [1, 0.2],
            opacity: [0.85, 0],
            duration: 110,
            delay: stagger(0.4, { from: 'random' }),
            ease: 'inCubic',
          }, 150)
          .add(q('.readout'), { opacity: [0, 1], duration: 40 }, T[0] - 10)
          .add(q('.readout'), { opacity: [1, 0], duration: 40 }, 800);
        caps(tl, root, [[20, 290], [315, 800], [830, null]]);

        const box = $('.readout', root);
        let cur = -2;
        const tick = (t) => {
          let k = -1;
          T.forEach((tk, i) => { if (t >= tk - 8) k = i; });
          if (k === cur) return;
          cur = k;
          if (k < 0) return;
          $('b', box).textContent = S[k][1];
          $('p', box).textContent = S[k][2];
          animate([$('b', box), $('p', box)], { opacity: [0, 1], y: [8, 0], duration: 380, delay: stagger(50), ease: 'outCubic' });
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- de lat
  lat: (() => {
    const R = 9000;
    const H0 = 180;
    const H1 = 3000;
    return {
      vh: 500,
      stops: [
        [0.15, 'De lat', 'Tot nu toe: één persoon met een agent. Daar lag de lat.'],
        [0.45, 'Het hele team', 'Met het hele team erbij gaat de lat omhoog…'],
        [0.96, 'De maan', '…tot op de maan. Dat is het doel, niet het startpunt.'],
      ],
      brain: poses([0, { ...CENTER, o: 1, state: 'idle' }], [0.09, { ...PERSON, o: 0 }]),
      build(root) {
        const q = (s) => `#lat ${s}`;
        $('.stars', root).innerHTML = Array.from({ length: 140 }, () =>
          `<i style="left:${Math.random() * 100}%;top:${Math.random() * 80}%;opacity:${(0.3 + Math.random() * 0.7).toFixed(2)}"></i>`).join('');
        $('.art', root).innerHTML = `
          <g id="world" transform="translate(800 840)">
            <circle class="earth" cx="0" cy="${R}" r="${R}" vector-effect="non-scaling-stroke"/>
            <line class="lat0 w-in" x1="-440" y1="${-H0}" x2="300" y2="${-H0}" vector-effect="non-scaling-stroke"/>
            <g class="person">
              <rect class="bar1" x="-300" y="${-H0}" width="90" height="${H0}" rx="8" vector-effect="non-scaling-stroke"/>
              <circle cx="-255" cy="${-H0 - 30}" r="20" fill="none" stroke="var(--ink)" stroke-width="3" vector-effect="non-scaling-stroke"/>
            </g>
            <rect id="bar2" class="bar2" x="60" y="${-H0}" width="90" height="${H0}" rx="8" opacity="0"/>
            <line id="lat1" class="lat1" x1="-440" y1="${-H0}" x2="300" y2="${-H0}" opacity="0" vector-effect="non-scaling-stroke"/>
            <g id="moon" opacity="0"><circle class="moon" cx="105" cy="${-H1 - 170}" r="170"/>
              <circle class="crater" cx="50" cy="${-H1 - 220}" r="32"/><circle class="crater" cx="160" cy="${-H1 - 120}" r="22"/><circle class="crater" cx="130" cy="${-H1 - 250}" r="16"/></g>
          </g>`;
        const stage = $('.stage', root);
        const tl = timeline()
          .add(stage, { backgroundColor: ['#0f1013', '#1a2337'], duration: 80 }, 0)
          .add(q('.person'), { opacity: [0, 1], duration: 50 }, 60)
          .add(q('.lat0'), { opacity: [0, 1], duration: 50 }, 90)
          .add('#bar2', { opacity: [0, 1], duration: 40 }, 270)
          .add('#lat1', { opacity: [0, 1], duration: 40 }, 290)
          .add(stage, { backgroundColor: ['#1a2337', '#04050a'], duration: 380 }, 360)
          .add(q('.stars'), { opacity: [0, 1], duration: 240 }, 480)
          .add('#moon', { opacity: [0, 1], duration: 80 }, 820);
        caps(tl, root, [[70, 300], [320, 860], [880, null]]);

        const world = $('#world', root);
        const bar2 = $('#bar2', root);
        const lat1 = $('#lat1', root);
        const tick = (t) => {
          const p = easeIO(clamp((t - 300) / 600));
          const h = H0 + (H1 - H0) * p * p;
          world.setAttribute('transform', `translate(800 840) scale(${1 - 0.765 * p})`);
          bar2.setAttribute('y', -h);
          bar2.setAttribute('height', h);
          lat1.setAttribute('y1', -h);
          lat1.setAttribute('y2', -h);
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- zelf doen
  zelf: (() => {
    const LINES = [
      ['pr', '/plugin marketplace add asewnandan/ceda-os'],
      ['pr', '/plugin install ceda-os@cedanl'],
      ['cm', '# en dan: de case'],
    ];
    const total = LINES.reduce((n, [, s]) => n + s.length, 0);
    return {
      vh: 330,
      stops: [
        [0.22, 'Geen demo', 'De verrassing: vanmiddag doen jullie het zelf.'],
        [0.9, 'Installeren', 'Twee commando\'s in Claude Code. De case delen we na de lunch.'],
      ],
      brain: poses(
        [0, { ...PERSON, o: 0, state: 'idle' }],
        [0.12, { ...RIGHT, o: 1 }],
        [0.46, { state: 'reading' }],
        [0.86, { state: 'speaking' }],
      ),
      build(root) {
        const tl = timeline().add($('.term', root), { opacity: [0, 1], y: [30, 0], duration: 70, ease: 'outCubic' }, 440);
        caps(tl, root, [[40, 420], [440, null]]);
        const body = $('.term-body', root);
        let shown = -1;
        const tick = (t) => {
          const n = Math.round(clamp((t - 480) / 360) * total);
          if (n === shown) return;
          shown = n;
          let left = n;
          body.innerHTML = LINES.map(([cls, s]) => {
            const part = s.slice(0, Math.max(0, left));
            left -= s.length;
            if (!part) return '';
            return cls === 'pr' ? `<span class="pmt">&gt;</span> ${part}` : `<span class="cm">${part}</span>`;
          }).filter(Boolean).join('\n') + '<span class="caret"></span>';
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- slot
  slot: {
    vh: 220,
    stops: [[0.6, 'Tot zo', 'Bedankt. Tot na de lunch. Het brein groeit uit tot de robot: de laatste evolutie (Spline, live geladen, internet nodig).']],
    brain: poses([0, { ...RIGHT, o: 1, state: 'speaking' }], [0.3, { ...CENTER, x: 0.12, state: 'idle', follow: true }], [0.42, { o: 0 }]),
    build(root) {
      // laatste evolutie: na het brein verschijnt de robot (Spline, live geladen)
      const robot = document.createElement('div');
      robot.className = 'spline';
      $('.stage', root).append(robot);
      mountSpline(robot, 'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode');
      const tl = timeline().add(robot, { opacity: [0, 1], y: [30, 0], duration: 80, ease: 'outCubic' }, 330);
      caps(tl, root, [[250, null]]);
      return done(tl);
    },
  },
};

// ============================================================ sprekersnotities (?presenter)
function runPresenter() {
  document.body.className = 'presenter';
  document.body.innerHTML = `
    <div class="pr">
      <div class="pr-top mono"><span id="pr-pos">wachten op de keynote…</span><span>tijd <b id="pr-time">00:00</b></span><span id="pr-clock"></span></div>
      <p class="pr-k mono">nu</p><h1 id="pr-now">–</h1><p class="pr-note" id="pr-note"></p>
      <p class="pr-k mono">hierna</p><h2 id="pr-next">–</h2>
      <div class="pr-btns"><button id="pr-prev">Vorige</button><button id="pr-go">Volgende</button><button id="pr-reset">Tijd op nul</button></div>
    </div>`;
  let t0 = Date.now();
  const send = (cmd) => channel.postMessage({ type: 'cmd', cmd });
  $('#pr-prev').onclick = () => send('prev');
  $('#pr-go').onclick = () => send('next');
  $('#pr-reset').onclick = () => (t0 = Date.now());
  addEventListener('keydown', (e) => {
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); send('next'); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); send('prev'); }
  });
  channel.onmessage = ({ data }) => {
    if (data.type !== 'state') return;
    $('#pr-pos').textContent = `stop ${data.i + 1} van ${data.n}, ${data.scene}`;
    $('#pr-now').textContent = data.label;
    $('#pr-note').textContent = data.note;
    $('#pr-next').textContent = data.next ?? 'einde';
  };
  setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    $('#pr-time').textContent = `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
    $('#pr-clock').textContent = new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  }, 500);
  send('hello');
}

// ============================================================ de keynote
function runDeck() {
  history.scrollRestoration = 'manual';
  const brainEl = $('#brain');
  const brain = mountBrain(brainEl, { state: 'asleep' });
  const scenes = $$('.scene').map((el, i) => {
    const def = DEFS[el.id];
    el.style.height = `${def.vh}vh`;
    return { el, i, id: el.id, name: el.dataset.name, def, p: -1, ...def.build(el) };
  });
  const stops = scenes.flatMap((sc) => sc.def.stops.map(([at, label, note]) => ({ sc, at, label, note, y: 0 })));
  let maxScroll = 1;

  const layout = () => {
    const vh = innerHeight;
    scenes.forEach((sc) => {
      sc.top = sc.el.offsetTop;
      sc.len = Math.max(1, sc.el.offsetHeight - vh);
    });
    stops.forEach((s) => (s.y = Math.round(s.sc.top + s.at * s.sc.len)));
    maxScroll = document.documentElement.scrollHeight - vh;
  };

  const roIndex = $('#ro-index');
  const roName = $('#ro-name');
  const roBar = $('#ro-bar');
  let lastScene = null;
  let lastStop = -1;

  const update = (y) => {
    let cur = scenes[0];
    for (const sc of scenes) {
      const p = clamp((y - sc.top) / sc.len);
      if (y >= sc.top - 2) cur = sc;
      if (p !== sc.p) {
        sc.p = p;
        sc.tl.seek(p * sc.tl.duration);
        sc.tick?.(p * sc.tl.duration);
      }
    }
    const ks = cur.def.brain;
    const pose = (() => {
      const p = cur.p;
      if (p <= ks[0][0]) return ks[0][1];
      for (let i = 0; i < ks.length - 1; i++) {
        const [p0, a] = ks[i];
        const [p1, b] = ks[i + 1];
        if (p <= p1) {
          const t = easeIO(clamp((p - p0) / (p1 - p0)));
          return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), s: lerp(a.s, b.s, t), o: lerp(a.o, b.o, t), d: lerp(a.d ?? 1, b.d ?? 1, t), state: a.state, follow: a.follow };
        }
      }
      return ks[ks.length - 1][1];
    })();
    brainEl.style.transform = `translate(${pose.x * innerWidth}px, ${pose.y * innerHeight}px) scale(${pose.s})`;
    brainEl.style.opacity = pose.o;
    brainEl.style.visibility = pose.o < 0.01 ? 'hidden' : 'visible';
    brain.set(pose.state, pose.follow, pose.d);

    if (cur !== lastScene) {
      lastScene = cur;
      roIndex.textContent = `${pad(cur.i + 1)} / ${pad(scenes.length)}`;
      roName.textContent = cur.name;
    }
    roBar.style.transform = `scaleX(${clamp(y / maxScroll)})`;
    const si = stopIndex(y);
    if (si !== lastStop) {
      lastStop = si;
      broadcast(si);
    }
  };

  const stopIndex = (y) => {
    let i = 0;
    stops.forEach((s, k) => { if (s.y <= y + 4) i = k; });
    return i;
  };
  const broadcast = (i) => {
    const s = stops[i];
    channel.postMessage({ type: 'state', i, n: stops.length, scene: s.sc.name, label: s.label, note: s.note, next: stops[i + 1]?.label });
  };

  const lenis = new Lenis({ autoRaf: true, lerp: 0.085, wheelMultiplier: 0.85 });
  lenis.on('scroll', (l) => update(l.scroll));

  let target = null;
  const go = (i) => {
    i = clamp(i, 0, stops.length - 1);
    const y = stops[i].y;
    const d = Math.abs(y - lenis.scroll);
    target = i;
    document.body.classList.add('started');
    lenis.scrollTo(y, { duration: clamp(0.9 + (d / innerHeight) * 0.32, 1.1, 2.6), easing: easeIO, lock: true, force: true, onComplete: () => (target = null) });
    broadcast(i);
  };
  const next = () => go((target ?? stopIndex(lenis.scroll)) + 1);
  const prev = () => {
    if (target != null) return go(target - 1);
    const i = stopIndex(lenis.scroll);
    go(lenis.scroll > stops[i].y + 4 ? i : i - 1);
  };

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(stops.length - 1); }
    else if (k === 'b' || k === 'B' || k === '.') document.body.classList.toggle('dark');
    else if (k === 'f' || k === 'F') (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    else if (k === 'p' || k === 'P') open(`${location.pathname}?presenter`, 'ceda-notities', 'width=980,height=640');
  });
  channel.onmessage = ({ data }) => {
    if (data.type !== 'cmd') return;
    if (data.cmd === 'next') next();
    if (data.cmd === 'prev') prev();
    if (data.cmd === 'hello') broadcast(stopIndex(lenis.scroll));
  };

  addEventListener('resize', () => {
    layout();
    scenes.forEach((sc) => (sc.p = -1));
    update(lenis.scroll);
  });
  layout();
  update(scrollY);
  window.__keynote = { go, stops, scenes, lenis };
  const jump = new URLSearchParams(location.search).get('stop');
  if (jump !== null) {
    const y = stops[clamp(Number(jump), 0, stops.length - 1)].y;
    lenis.scrollTo(y, { immediate: true, force: true });
    document.body.classList.add('started');
  }
}

if (new URLSearchParams(location.search).has('presenter')) runPresenter();
else runDeck();
