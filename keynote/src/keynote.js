import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './keynote.css';
import Lenis from 'lenis';
import { animate, createTimeline, createTimer, stagger, svg } from 'animejs';
import { mountBrain } from './brain.js';
import { createMeshBrain } from './meshbrain.js';
import { mountSpline } from './spline.js';
import { mountRobot } from './robot.js';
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

// Haarlijnstijl van het mesh-brein in SVG: knopen, elk verbonden met zijn k dichtste buren.
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const blob = (cx, cy, r, n, seed, sy = 0.8) => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * r;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d * sy];
  });
};
const hairlines = (pts, k = 3) => {
  const seen = new Set();
  let out = '';
  pts.forEach(([x, y], i) => {
    pts.map(([x2, y2], j) => [j, (x2 - x) ** 2 + (y2 - y) ** 2]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, k).forEach(([j]) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) return;
      seen.add(key);
      out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${pts[j][0].toFixed(1)}" y2="${pts[j][1].toFixed(1)}"/>`;
    });
  });
  return out;
};
const knots = (pts, cls = (i) => '') => pts.map(([x, y], i) => `<circle class="kd ${cls(i)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2"/>`).join('');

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
      [0.45, 'De kloof', 'Taste-skill gap (Ira Glass): je smaak ligt hoog, wat je kunt groeit langzaam. De ruimte ertussen is de kloof.'],
      [0.64, 'Kennis vastleggen', 'Mijn overtuiging, geen bewezen feit: met vastgelegde explicit en tacit kennis, plus AI, stijgt de lijn veel sneller. AI alleen niet.'],
      [0.76, 'Het brein', 'Daar komt die kennis samen: in één brein.'],
      [0.97, 'Onder elk vak een ijsberg', 'Voor de beste versie van een onderdeel heb je de hele diepte nodig. Daarom is software niet alleen code.'],
    ],
    brain: poses(
      [0, { ...SIDE, o: 0, state: 'asleep', d: 0.25 }],
      [0.7, { o: 0 }],
      [0.745, { o: 1, d: 1, state: 'thinking' }],
      [0.775, { o: 1, state: 'idle' }],
      [0.795, { o: 0 }],
    ),
    build(root) {
      const q = (s) => `#gereedschap ${s}`;
      // De kloof: smaak ligt vlak en hoog, kunnen stijgt langzaam; met vastgelegde kennis stijgt hij snel.
      const X0 = 840;
      const X1 = 1480;
      const YS = 380;
      const YB = 780;
      const kunnen = (u) => YB - 200 * u ** 1.5;
      const snel = (u) => YB - (YB - YS) * (1 - (1 - Math.min(1, u / 0.6)) ** 2);
      const line = (f) => Array.from({ length: 49 }, (_, i) => `${i ? 'L' : 'M'}${(X0 + ((X1 - X0) * i) / 48).toFixed(1)} ${f(i / 48).toFixed(1)}`).join(' ');
      let dots = '';
      for (let x = X0 + 24; x < X1 - 6; x += 26) {
        const u = (x - X0) / (X1 - X0);
        for (let y = YS + 18; y < kunnen(u) - 12; y += 26) dots += `<circle class="gd${y > snel(u) + 6 ? ' gw' : ''}" cx="${x}" cy="${y}" r="2.2"/>`;
      }
      $('.art', root).innerHTML = `
        <text class="mono g-card" x="760" y="136">smaak in de praktijk: Stone House Scroll Hero · systra.tools (via 21st.dev)</text>
        <g class="g-chart">
          <path class="g-axis" d="M${X0} ${YS - 50} V${YB} H${X1}"/>
          <text class="mono g-ax" x="${X0 - 14}" y="${YS - 60}" text-anchor="end">niveau</text>
          <text class="mono g-ax" x="${X1}" y="${YB + 32}" text-anchor="end">tijd</text>
          <g class="g-dots">${dots}</g>
          <path class="g-smaak" d="M${X0} ${YS} H${X1}"/>
          <path class="g-kunnen" d="${line(kunnen)}"/>
          <path class="g-snel" d="${line(snel)}"/>
          <text class="g-l g-l1" x="${X0 + 10}" y="${YS - 16}">smaak</text>
          <text class="g-l g-l2" x="${X1}" y="${kunnen(1) - 16}" text-anchor="end">wat je kunt</text>
          <text class="mono g-l g-l3" x="${(X0 + X1) / 2 + 60}" y="${(YS + kunnen(0.6)) / 2 + 5}" text-anchor="middle">de kloof</text>
          <text class="g-l g-l4" x="${X1}" y="${YS - 16}" text-anchor="end">met vastgelegde kennis</text>
        </g>
        <text class="g-know" x="1024" y="760" text-anchor="middle">explicit en tacit kennis, in één brein</text>
        <text class="mono g-ice-lab" x="780" y="300" text-anchor="end">wat je ziet</text>
        <text class="mono g-ice-lab" x="780" y="345" text-anchor="end">wat eronder zit</text>`;
      const [smaakL, kunnenL, snelL] = [drawable(q('.g-smaak')), drawable(q('.g-kunnen')), drawable(q('.g-snel'))];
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
        .add(q('.g-axis, .g-ax'), { opacity: [0, 1], duration: 40 }, 290)
        .add(smaakL, { draw: ['0 0', '0 1'], duration: 70, ease: 'inOut(2)' }, 300)
        .add(q('.g-l1'), { opacity: [0, 1], duration: 30 }, 340)
        .add(kunnenL, { draw: ['0 0', '0 1'], duration: 90, ease: 'inOut(2)' }, 340)
        .add(q('.g-l2'), { opacity: [0, 1], duration: 30 }, 410)
        .add(q('.gd'), { opacity: [0, 0.55], duration: 40, delay: stagger(0.08) }, 410)
        .add(q('.g-l3'), { opacity: [0, 1], duration: 30 }, 440)
        .add(q('.g-l3'), { opacity: [1, 0], duration: 30 }, 550)
        .add(q('.g-kunnen, .g-l2'), { opacity: [1, 0.3], duration: 50 }, 555)
        .add(snelL, { draw: ['0 0', '0 1'], duration: 80, ease: 'inOut(2)' }, 555)
        .add(q('.gw'), { opacity: [0.55, 0], duration: 30, delay: stagger(0.15) }, 560)
        .add(q('.g-l4'), { opacity: [0, 1], duration: 30 }, 610)
        .add(q('.g-chart'), { opacity: [1, 0], duration: 35 }, 690)
        .add(q('.g-know'), { opacity: [0, 1], duration: 40 }, 735)
        .add(q('.g-know'), { opacity: [1, 0], duration: 25 }, 775)
        .add(ice, { opacity: [0, 1], duration: 50 }, 810)
        .add(q('.g-ice-lab'), { opacity: [0, 1], duration: 40 }, 850);
      caps(tl, root, [[20, 260], [290, 520], [550, 790], [810, null]]);
      return done(tl, (t) => (spline.style.pointerEvents = t > 150 && t < 250 ? 'auto' : 'none'));
    },
  },

  // ---------------------------------------------------------- het hele vak
  vak: (() => {
    // Middelpunt van het brein in deze scène (pose VAK), in viewBox-eenheden.
    const VAK = { x: 0.22, y: 0.04, s: 0.8 };
    const BX = 800 + VAK.x * 1600;
    const BY = 450 + VAK.y * 900;
    const DEPT = [['Product', 220, 500], ['Design', 500, 410], ['Engineering', 300, 720], ['QA', 620, 640]];
    const PEOPLE = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      return [BX + Math.cos(a) * 390, BY + Math.sin(a) * 330, BX + Math.cos(a) * 200, BY + Math.sin(a) * 135];
    });
    // Samen: de clusters schuiven halverwege naar hun gezamenlijke midden en raken verbonden.
    const MX = DEPT.reduce((t, d) => t + d[1], 0) / DEPT.length;
    const MY = DEPT.reduce((t, d) => t + d[2], 0) / DEPT.length;
    const PULL = 0.42;
    const PTS = DEPT.map(([, x, y], i) => blob(x, y, 96, 34, 31 + i * 17));
    const CROSS = (() => {
      const moved = PTS.map((pts, i) => pts.map(([x, y]) => [x + (MX - DEPT[i][1]) * PULL, y + (MY - DEPT[i][2]) * PULL]));
      let out = '';
      for (let i = 0; i < moved.length; i++) for (let j = i + 1; j < moved.length; j++) {
        const pairs = [];
        moved[i].forEach((a, ai) => moved[j].forEach((b, bi) => pairs.push([(a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2, ai, bi])));
        pairs.sort((u, v) => u[0] - v[0]).slice(0, 3).forEach(([, ai, bi]) => {
          const [x1, y1] = moved[i][ai];
          const [x2, y2] = moved[j][bi];
          out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
        });
      }
      return out;
    })();
    return {
      vh: 460,
      stops: [
        [0.15, 'Elke afdeling', 'Elke afdeling heeft eigen kennis. De vier zijn een voorbeeld; communicatie of data kan net zo goed.'],
        [0.38, 'Samen', 'Samen maakt al die kennis het beste product. Maar niemand onthoudt alles, en niemand doet het elke keer volgens de standaard.'],
        [0.7, 'Het brein onthoudt', 'Daarom leggen we het vast in één brein. Dat onthoudt het voor je en past het automatisch toe, elke keer.'],
        [0.88, 'Iedereen', 'Daarna gebruikt iedereen in het bedrijf het automatisch, in het werk dat ze al doen.'],
      ],
      brain: poses(
        [0, { ...VAK, o: 0, state: 'asleep', d: 0.2 }],
        [0.5, { o: 0 }],
        [0.56, { o: 1, state: 'listening' }],
        [0.58, { d: 0.2 }],
        [0.68, { d: 1, state: 'thinking' }],
        [0.74, { state: 'speaking' }],
        [0.93, { ...VAK }],
        [1, { ...SIDE, state: 'idle' }],
      ),
      build(root) {
        const q = (s) => `#vak ${s}`;
        $('.art', root).innerHTML = `
          <g class="hl cross">${CROSS}</g>
          ${DEPT.map(([n, x, y], i) => `<g class="dept" data-px="${(MX - x) * PULL}" data-py="${(MY - y) * PULL}" data-dx="${BX - x}" data-dy="${BY - y}"><g class="dept-in"><g class="hl">${hairlines(PTS[i])}</g>${knots(PTS[i], (k) => (k === 3 ? 'bl' : k === 7 ? 'or' : ''))}<text class="dept-l" x="${x}" y="${y + 112}" text-anchor="middle">${n}</text></g></g>`).join('')}
          <g class="people">
            ${PEOPLE.map(([x, y, ex, ey]) => `<path class="pl" d="M${ex.toFixed(1)} ${ey.toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)}"/>`).join('')}
            ${PEOPLE.map(([x, y]) => `<g class="pp"><circle class="pp-r" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/><circle class="kd" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/></g>`).join('')}
          </g>`;
        const links = drawable(q('.pl'));
        animate(q('.dept-in'), { y: [-7, 7], duration: 2600, delay: stagger(420), loop: true, alternate: true, ease: 'inOutSine' });
        animate(q('.dept .kd'), { opacity: [1, 0.3], duration: 900, delay: stagger(45, { from: 'random' }), loop: true, alternate: true, ease: 'inOutSine' });
        const n = (el, k) => +el.dataset[k];
        const tl = timeline()
          .add(q('.dept'), { opacity: [0, 1], scale: [0.7, 1], duration: 80, delay: stagger(25), ease: 'outCubic' }, 30)
          .add(q('.dept'), { x: (el) => [0, n(el, 'px')], y: (el) => [0, n(el, 'py')], duration: 90, ease: 'inOutCubic' }, 280)
          .add(q('.cross'), { opacity: [0, 1], duration: 50 }, 350)
          .add(q('.cross'), { opacity: [1, 0], duration: 40 }, 500)
          .add(q('.dept'), {
            x: (el) => [n(el, 'px'), n(el, 'dx')],
            y: (el) => [n(el, 'py'), n(el, 'dy')],
            scale: [1, 0.25],
            opacity: [1, 0],
            duration: 110,
            delay: stagger(15),
            ease: 'inOutCubic',
          }, 505)
          .add(links, { draw: ['0 0', '0 1'], duration: 90, delay: stagger(8), ease: 'outCubic' }, 760)
          .add(q('.pp'), { opacity: [0, 1], scale: [0.4, 1], duration: 50, delay: stagger(8), ease: 'outBack' }, 800)
          .add(q('.people'), { opacity: [1, 0], duration: 40 }, 935);
        caps(tl, root, [[20, 250], [280, 480], [505, 730], [755, null]]);
        return done(tl);
      },
    };
  })(),

  // ---------------------------------------------------------- het brein
  brein: {
    vh: 280,
    stops: [
      [0.3, 'De vraag', 'Laat de vraag even hangen.'],
      [0.78, 'Het ideale team', 'Het wordt wakker zodra je begint. Product, design, engineering en QA, altijd bij de hand.'],
    ],
    brain: poses(
      [0, { ...SIDE, o: 1, state: 'idle' }],
      [0.5, { state: 'listening' }],
    ),
    build(root) {
      const tl = timeline();
      caps(tl, root, [[120, 440], [500, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- dit is ceda os
  kennis: (() => {
    const BX = 800 + SIDE.x * 1600;
    const BY = 450 + SIDE.y * 900;
    const PART = [
      ['Skills', 'kennis die laadt wanneer nodig', 1390, 240],
      ['MCP', 'verbinding met tools en data', 1450, 560],
      ['Hooks', 'controles die altijd draaien', 1210, 730],
      ['Agents', 'rollen die een taak oppakken', 760, 680],
    ];
    return {
      vh: 300,
      stops: [
        [0.4, 'Vier onderdelen', 'Skills, MCP, hooks en agents. Het AI-deel; het fundament eromheen telt even zwaar.'],
        [0.92, 'Dit is CEDA OS', 'Eerlijk: nu twee testskills. De rest is het plan, en dat bouwen we samen.'],
      ],
      brain: poses([0, { ...SIDE, o: 1, state: 'idle' }], [0.3, { state: 'thinking' }], [0.75, { state: 'speaking' }]),
      build(root) {
        const q = (s) => `#kennis ${s}`;
        $('.art', root).innerHTML = PART.map(([n, d, x, y], i) => {
          const pts = blob(x, y, 46, 14, 71 + i * 13);
          const a = Math.atan2(y - BY, x - BX);
          return `<path class="pl ko-l" d="M${(BX + Math.cos(a) * 200).toFixed(1)} ${(BY + Math.sin(a) * 135).toFixed(1)} L${(x - Math.cos(a) * 52).toFixed(1)} ${(y - Math.sin(a) * 42).toFixed(1)}"/>
            <g class="ko"><g class="hl">${hairlines(pts)}</g>${knots(pts, (k) => (k % 4 === 0 ? 'bl' : ''))}
            <text class="ko-n" x="${x}" y="${y + 74}" text-anchor="middle">${n}</text><text class="sm" x="${x}" y="${y + 100}" text-anchor="middle">${d}</text></g>`;
        }).join('');
        const links = drawable(q('.ko-l'));
        const tl = timeline()
          .add(links, { draw: ['0 0', '0 1'], duration: 90, delay: stagger(40), ease: 'outCubic' }, 80)
          .add(q('.ko'), { opacity: [0, 1], scale: [0.6, 1], duration: 70, delay: stagger(40), ease: 'outBack' }, 120)
          .add(q('.ko .kd.bl'), { fill: ['#8ea8ff', '#dd784b'], duration: 60, delay: stagger(6) }, 700);
        animate(q('.ko .kd'), { opacity: [1, 0.35], duration: 1100, delay: stagger(70, { from: 'random' }), loop: true, alternate: true, ease: 'inOutSine' });
        caps(tl, root, [[40, 640], [680, null]]);
        return done(tl);
      },
    };
  })(),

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
      // knopen op elk hoekpunt: dezelfde taal als het brein
      $$('.mk', root).forEach((g) => {
        let dots = '';
        $$('path', g).forEach((el) => {
          const n = el.getAttribute('d').match(/-?\d+(\.\d+)?/g).map(Number);
          for (let i = 0; i + 1 < n.length; i += 2) dots += `<circle class="kd" cx="${n[i]}" cy="${n[i + 1]}" r="3.4"/>`;
        });
        $$('rect', g).forEach((el) => {
          const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => +el.getAttribute(k));
          dots += [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([cx, cy]) => `<circle class="kd" cx="${cx}" cy="${cy}" r="3.4"/>`).join('');
        });
        g.insertAdjacentHTML('beforeend', `<g class="mk-dots">${dots}</g>`);
      });
      const parts = [1, 2, 3].map((i) => drawable(q(`.mk${i} .st`)));
      const tl = timeline();
      parts.forEach((p, i) => tl.add(p, { draw: ['0 0', '0 1'], duration: 150, delay: stagger(14), ease: 'inOut(2)' }, 120 + i * 70));
      tl.add(q('.mk-dots'), { opacity: [0, 1], duration: 60, delay: stagger(70) }, 200)
        .add(q('.mk-label'), { opacity: [0, 1], y: [16, 0], duration: 80, delay: stagger(40), ease: 'outCubic' }, 330);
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

  // ---------------------------------------------------------- drie lagen
  lagen: (() => {
    const X0 = 780;
    const X1 = 1400;
    const BAND = [['fe', 'Front-end', 'toont alleen', 390], ['be', 'Back-end', 'de logica', 520], ['da', 'Data', 'bewaart', 650]];
    const row = (y, n, seed, jit = 10) => {
      const rnd = seeded(seed);
      return Array.from({ length: n }, (_, i) => [X0 + ((X1 - X0) * i) / (n - 1) + (rnd() - 0.5) * jit, y + (rnd() - 0.5) * jit * 2.2]);
    };
    const chain = (pts) => pts.slice(1).map(([x, y], i) => `<line x1="${pts[i][0].toFixed(1)}" y1="${pts[i][1].toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`).join('')
      + pts.slice(2).filter((_, i) => i % 2 === 0).map(([x, y], i) => `<line x1="${pts[i * 2][0].toFixed(1)}" y1="${pts[i * 2][1].toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`).join('');
    const band = (cls, y, seed, label, sub) => {
      const pts = row(y, 15, seed);
      return `<g class="band ${cls}"><g class="hl">${chain(pts)}</g>${knots(pts, (i) => (i % 5 === 2 ? 'bl' : ''))}
        <text class="band-n" x="${X0 - 34}" y="${y - 2}" text-anchor="end">${label}</text><text class="sm" x="${X0 - 34}" y="${y + 24}" text-anchor="end">${sub}</text></g>`;
    };
    const links = (y0, y1, seed) => {
      const a = row(y0, 15, seed);
      const b = row(y1, 15, seed + 1);
      return [1, 4, 7, 10, 13].map((i) => `<line x1="${a[i][0].toFixed(1)}" y1="${a[i][1].toFixed(1)}" x2="${b[i][0].toFixed(1)}" y2="${b[i][1].toFixed(1)}"/>`).join('');
    };
    const basis = (() => {
      const rnd = seeded(23);
      return Array.from({ length: 56 }, (_, i) => [X0 + ((X1 - X0) * (i % 19)) / 18 + (rnd() - 0.5) * 18, 740 + Math.floor(i / 19) * 26 + (rnd() - 0.5) * 12]);
    })();
    const grow = [[X1 + 40, 750], [X1 + 62, 780], [X1 + 34, 806], [X1 + 80, 756]];
    return {
      vh: 560,
      stops: [
        [0.1, 'Drie lagen', 'Elk product heeft dezelfde drie lagen: front-end, back-end (de logica) en data.'],
        [0.27, 'Library', 'Een library is logica en data, zonder scherm.'],
        [0.43, 'App', 'Een app zet er een front-end op. De logica is dezelfde als in een library.'],
        [0.61, 'Front-end wisselen', 'Separation of concerns: de front-end toont alleen. Wissel web voor desktop en de logica blijft staan. Makkelijk te wisselen en te onderhouden.'],
        [0.79, 'Eén basis', 'Daaronder de bouwblokken uit de docs: 56 voor een library, 50 voor een app. Elk met een keuze en een reden.'],
        [0.97, 'Groeit mee', 'Elke les wordt een nieuw blok (oranje). Daarom wordt de plugin geüpdatet.'],
      ],
      brain: poses([0, { ...CORNER, o: 1, state: 'reading' }], [0.5, { state: 'analyse' }], [0.75, { state: 'review' }]),
      build(root) {
        const q = (s) => `#lagen ${s}`;
        $('.art', root).innerHTML = `
          <g class="hl lk lk1">${links(390, 520, 3)}</g>
          <g class="hl lk lk2">${links(520, 650, 5)}</g>
          ${band('fe', 390, 3, 'Front-end', 'toont alleen')}
          ${band('fe2', 390, 9, 'Front-end', 'toont alleen')}
          ${band('be', 520, 5, 'Back-end', 'de logica')}
          ${band('da', 650, 7, 'Data', 'bewaart')}
          <text class="mono fe-tag" x="${X1}" y="358" text-anchor="end">web</text>
          <text class="mono fe2-tag" x="${X1}" y="358" text-anchor="end">desktop</text>
          <g class="brk brk-lib"><path d="M${X1 + 50} 500 h12 V670 h-12"/><text class="sm" x="${X1 + 76}" y="592">library</text></g>
          <g class="brk brk-app"><path d="M${X1 + 50} 370 h12 V670 h-12"/><text class="sm" x="${X1 + 76}" y="526">app</text></g>
          <g class="basis"><g class="hl">${hairlines(basis)}</g>${knots(basis, (i) => (i % 7 === 3 ? 'bl' : 'dim'))}
            <text class="band-n" x="${X0 - 34}" y="762" text-anchor="end">Basis</text><text class="sm" x="${X0 - 34}" y="788" text-anchor="end">bouwblokken</text></g>
          <g class="grow"><g class="hl">${grow.map(([x, y], i) => `<line x1="${x}" y1="${y}" x2="${basis[18 + 19 * (i % 2)][0]}" y2="${basis[18 + 19 * (i % 2)][1]}"/>`).join('')}</g>${knots(grow, () => 'or')}</g>`;
        const tl = timeline()
          .add(q('.da'), { opacity: [0, 1], x: [-20, 0], duration: 60, ease: 'outCubic' }, 20)
          .add(q('.be'), { opacity: [0, 1], x: [-20, 0], duration: 60, ease: 'outCubic' }, 50)
          .add(q('.fe'), { opacity: [0, 1], x: [-20, 0], duration: 60, ease: 'outCubic' }, 80)
          .add(q('.lk'), { opacity: [0, 1], duration: 60 }, 110)
          .add(q('.fe-tag'), { opacity: [0, 1], duration: 40 }, 120)
          .add(q('.fe, .lk1, .fe-tag'), { opacity: [1, 0.12], duration: 50 }, 225)
          .add(q('.brk-lib'), { opacity: [0, 1], duration: 40 }, 240)
          .add(q('.brk-lib'), { opacity: [1, 0], duration: 30 }, 380)
          .add(q('.fe, .lk1, .fe-tag'), { opacity: [0.12, 1], duration: 50 }, 385)
          .add(q('.brk-app'), { opacity: [0, 1], duration: 40 }, 400)
          .add(q('.brk-app'), { opacity: [1, 0], duration: 30 }, 540)
          .add(q('.fe, .fe-tag'), { opacity: [1, 0], x: [0, 120], duration: 60, ease: 'inCubic' }, 550)
          .add(q('.fe2, .fe2-tag'), { opacity: [0, 1], x: [-120, 0], duration: 60, ease: 'outCubic' }, 590)
          .add(q('.be .kd'), { fill: ['#edebe7', '#8ea8ff'], duration: 40, delay: stagger(3) }, 555)
          .add(q('.be .kd'), { fill: ['#8ea8ff', '#edebe7'], duration: 40, delay: stagger(3) }, 640)
          .add(q('.basis'), { opacity: [0, 1], y: [30, 0], duration: 70, ease: 'outCubic' }, 710)
          .add(q('.grow'), { opacity: [0, 1], duration: 50 }, 890)
          .add(q('.grow .kd'), { scale: [0.2, 1], duration: 50, delay: stagger(12), ease: 'outBack' }, 890);
        animate(q('.band .kd, .basis .kd'), { opacity: [1, 0.4], duration: 1300, delay: stagger(40, { from: 'random' }), loop: true, alternate: true, ease: 'inOutSine' });
        caps(tl, root, [[20, 200], [220, 360], [380, 520], [545, 690], [705, 870], [885, null]]);
        return done(tl);
      },
    };
  })(),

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
        [0.27, { state: 'thinking' }],
        [0.3, { o: 1 }],
        [0.34, { o: 0, s: 1.15 }],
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
        // Het brein gaat over in de robot (Particle Agent, met ogen); die loopt de toestanden door.
        const robotEl = document.createElement('div');
        robotEl.className = 'robot';
        $('.stage', root).append(robotEl);
        let robot = null;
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
          .add(robotEl, { opacity: [0, 1], scale: [0.85, 1], duration: 50, ease: 'outCubic' }, 305)
          .add(q('.readout'), { opacity: [0, 1], duration: 40 }, T[0] - 10)
          .add(q('.readout'), { opacity: [1, 0], duration: 40 }, 800)
          .add(robotEl, { opacity: [1, 0], duration: 40 }, 950);
        caps(tl, root, [[20, 290], [315, 800], [830, null]]);

        const box = $('.readout', root);
        let cur = -2;
        const tick = (t) => {
          if (!robot && t > 250) robot = mountRobot(robotEl);
          let k = -1;
          T.forEach((tk, i) => { if (t >= tk - 8) k = i; });
          if (k === cur) return;
          cur = k;
          robot?.set(k < 0 || t > 820 ? 'idle' : S[k][0]);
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
      brain: poses([0, { ...CENTER, o: 0, state: 'idle' }]),
      build(root) {
        const q = (s) => `#lat ${s}`;
        const rnd = seeded(5);
        $('.stars', root).innerHTML = Array.from({ length: 160 }, () =>
          `<i style="left:${rnd() * 100}%;top:${rnd() * 82}%;opacity:${(0.2 + rnd() * 0.6).toFixed(2)}"></i>`).join('');
        // Maan als draadmodel: rand, breedte- en lengtecirkels en knopen op de snijpunten.
        const MX = 105;
        const MY = -H1 - 170;
        const MR = 170;
        const lat = [-0.6, -0.2, 0.2, 0.6].map((f) => `<ellipse cx="${MX}" cy="${MY + f * MR}" rx="${MR * Math.sqrt(1 - f * f)}" ry="${MR * 0.16 * Math.sqrt(1 - f * f)}"/>`).join('');
        const lon = [0.25, 0.6, 0.9].map((f) => `<ellipse cx="${MX}" cy="${MY}" rx="${MR * f}" ry="${MR}"/>`).join('');
        const mk = blob(MX, MY, MR * 0.92, 40, 13, 1);
        $('.art', root).innerHTML = `
          <g id="world" transform="translate(800 840)">
            <circle class="earth" cx="0" cy="${R}" r="${R}" vector-effect="non-scaling-stroke"/>
            <line class="lat0" x1="-440" y1="${-H0}" x2="300" y2="${-H0}" vector-effect="non-scaling-stroke"/>
            <g class="person">
              <line class="col" x1="-255" y1="0" x2="-255" y2="${-H0 + 6}"/>
              <line class="col-d" x1="-255" y1="-6" x2="-255" y2="${-H0 + 6}"/>
              <circle class="head" cx="-255" cy="${-H0 - 26}" r="16" vector-effect="non-scaling-stroke"/>
              <circle class="kd" cx="-255" cy="${-H0 - 26}" r="4"/>
            </g>
            <g id="bar2" opacity="0">
              <line class="col b" id="b2l" x1="105" y1="0" x2="105" y2="${-H0}"/>
              <line class="col-d b" id="b2d" x1="105" y1="-6" x2="105" y2="${-H0}"/>
            </g>
            <line id="lat1" class="lat1" x1="-440" y1="${-H0}" x2="300" y2="${-H0}" opacity="0" vector-effect="non-scaling-stroke"/>
            <g id="moon" opacity="0">
              <circle class="moon" cx="${MX}" cy="${MY}" r="${MR}" vector-effect="non-scaling-stroke"/>
              <g class="moon-w">${lat}${lon}</g>
              <g class="hl">${hairlines(mk)}</g>
              ${knots(mk, (i) => (i % 9 === 0 ? 'bl' : ''))}
            </g>
          </g>`;
        const tl = timeline()
          .add(q('.person'), { opacity: [0, 1], duration: 50 }, 60)
          .add(q('.lat0'), { opacity: [0, 1], duration: 50 }, 90)
          .add('#bar2', { opacity: [0, 1], duration: 40 }, 270)
          .add('#lat1', { opacity: [0, 1], duration: 40 }, 290)
          .add(q('.stars'), { opacity: [0, 1], duration: 240 }, 480)
          .add('#moon', { opacity: [0, 1], duration: 80 }, 820);
        caps(tl, root, [[70, 300], [320, 860], [880, null]]);

        const world = $('#world', root);
        const bars = [$('#b2l', root), $('#b2d', root)];
        const lat1 = $('#lat1', root);
        const tick = (t) => {
          const p = easeIO(clamp((t - 300) / 600));
          const h = H0 + (H1 - H0) * p * p;
          world.setAttribute('transform', `translate(800 840) scale(${1 - 0.765 * p})`);
          bars.forEach((b) => b.setAttribute('y2', -h));
          lat1.setAttribute('y1', -h);
          lat1.setAttribute('y2', -h);
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- zelf doen
  zelf: (() => {
    const Q = [
      ['Is de basis makkelijk te snappen?', 'Zonder uitleg van mij.'],
      ['Klopt hij voor nieuw én bestaand werk?', 'Greenfield, brownfield en wat we nog missen.'],
      ['Is de fundering makkelijk uit te breiden?', 'Een nieuw blok, skill of producttype erbij.'],
      ['Hoe werken jullie?', 'Die werkwijze nemen we mee.'],
    ];
    return {
      vh: 340,
      stops: [
        [0.2, 'Geen demo', 'De verrassing: vanmiddag doen jullie het zelf.'],
        [0.55, 'De laatste test', 'Dit is de laatste test voor de eerste echte release en docs, eind december.'],
        [0.92, 'Waar we op letten', 'Vier vragen. Schrijf op waar je vastloopt en hoe jij het zou doen.'],
      ],
      brain: poses([0, { ...PERSON, o: 0, state: 'idle' }], [0.15, { ...RIGHT, o: 1 }], [0.45, { state: 'speaking' }], [0.75, { state: 'listening' }]),
      build(root) {
        const q = (s) => `#zelf ${s}`;
        const Y0 = 440;
        $('.art', root).innerHTML = `
          <path class="q-line" d="M118 ${Y0} V${Y0 + 96 * (Q.length - 1)}"/>
          ${Q.map(([h, d], i) => `<g class="q"><circle class="kd${i === Q.length - 1 ? ' or' : ' bl'}" cx="118" cy="${Y0 + i * 96}" r="7"/>
            <text class="q-h" x="146" y="${Y0 + i * 96 + 8}">${h}</text><text class="sm" x="146" y="${Y0 + i * 96 + 38}">${d}</text></g>`).join('')}`;
        const tl = timeline()
          .add(drawable(q('.q-line')), { draw: ['0 0', '0 1'], duration: 120, ease: 'inOut(2)' }, 700)
          .add(q('.q'), { opacity: [0, 1], x: [-14, 0], duration: 50, delay: stagger(35), ease: 'outCubic' }, 710);
        caps(tl, root, [[40, 330], [360, 660], [690, null]]);
        return done(tl);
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
      robot.className = 'spline bare';
      $('.stage', root).append(robot);
      mountSpline(robot, 'https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode');
      const tl = timeline().add(robot, { opacity: [0, 1], y: [30, 0], duration: 80, ease: 'outCubic' }, 330);
      caps(tl, root, [[250, null]]);
      return done(tl);
    },
  },

  // ---------------------------------------------------------- installeren (na de lunch)
  installeren: (() => {
    const LINES = [
      ['pr', '/plugin marketplace add cedanl/ceda-os'],
      ['pr', '/plugin install ceda-os@cedanl'],
      ['cm', '# klaar: CEDA OS staat in Claude Code'],
    ];
    const total = LINES.reduce((n, [, str]) => n + str.length, 0);
    return {
      vh: 220,
      stops: [[0.6, 'Installeren', 'Na de lunch. Twee commando\'s in Claude Code. De repo cedanl/ceda-os is privé: iedereen moet lid zijn van de cedanl-org en ingelogd met gh auth login.']],
      brain: poses([0, { ...RIGHT, o: 0, state: 'reading' }], [0.2, { o: 1 }]),
      build(root) {
        const tl = timeline().add($('.term', root), { opacity: [0, 1], y: [30, 0], duration: 70, ease: 'outCubic' }, 120);
        caps(tl, root, [[40, null]]);
        const body = $('.term-body', root);
        let shown = -1;
        const tick = (t) => {
          const n = Math.round(clamp((t - 160) / 420) * total);
          if (n === shown) return;
          shown = n;
          let left = n;
          body.innerHTML = LINES.map(([cls, str]) => {
            const part = str.slice(0, Math.max(0, left));
            left -= str.length;
            if (!part) return '';
            return cls === 'pr' ? `<span class="pmt">&gt;</span> ${part}` : `<span class="cm">${part}</span>`;
          }).filter(Boolean).join('\n') + '<span class="caret"></span>';
        };
        return done(tl, tick);
      },
    };
  })(),

  // ---------------------------------------------------------- spiekbrief
  spiek: (() => {
    const C = [
      ['/ceda-os:setup', 'Controleert git, gh, node, pnpm en uv. Installeert niets.'],
      ['/ceda-os:init', 'Zet een nieuw product op, met stack, CEDA OS-laag, thema en skills. Kies: App + greenfield.'],
      ['/ceda-os:about', 'Wat CEDA OS is en welke skills erin zitten.'],
    ];
    return {
      vh: 200,
      stops: [[0.5, 'Spiekbrief', 'Begin met setup, dan init. Kies bij init App en greenfield: Library, Developer-tool en brownfield zijn nog TBA en stoppen netjes.']],
      brain: poses([0, { ...RIGHT, o: 1, state: 'reading' }], [0.6, { o: 0 }]),
      build(root) {
        const q = (s) => `#spiek ${s}`;
        $('.art', root).innerHTML = `
          <path class="q-line" d="M118 380 V${380 + 130 * (C.length - 1)}"/>
          ${C.map(([c, d], i) => `<g class="q"><circle class="kd bl" cx="118" cy="${380 + i * 130}" r="7"/>
            <text class="cmd" x="146" y="${380 + i * 130 + 9}">${c}</text><text class="sm" x="146" y="${380 + i * 130 + 44}">${d}</text></g>`).join('')}
          <g class="q"><text class="mono" x="146" y="790"><tspan class="tba-ok">werkt nu: App, greenfield</tspan><tspan dx="28" class="tba">TBA: Library, Developer-tool, brownfield</tspan></text></g>`;
        const tl = timeline()
          .add(drawable(q('.q-line')), { draw: ['0 0', '0 1'], duration: 100, ease: 'inOut(2)' }, 60)
          .add(q('.q'), { opacity: [0, 1], x: [-14, 0], duration: 50, delay: stagger(40), ease: 'outCubic' }, 80);
        caps(tl, root, [[30, null]]);
        return done(tl);
      },
    };
  })(),

  // ---------------------------------------------------------- de case
  case: (() => {
    // Draadmodel van een auto: twee zijaanzichten met een verschuiving, verbonden tot een 3D-gevoel.
    const SIDE_P = [[0, 60], [4, 40], [44, 32], [98, 4], [206, 2], [262, 30], [328, 38], [340, 60], [298, 60], [270, 40], [242, 60], [104, 60], [76, 40], [48, 60]];
    const car = (ox, oy, k) => SIDE_P.map(([x, y]) => [ox + x * k, oy + y * k * 1.4]);
    const A = car(880, 400, 1.55);
    const B = A.map(([x, y]) => [x + 70, y - 40]);
    const WHEELS = [[76, 60], [270, 60]].flatMap(([x, y]) => [[880 + x * 1.55, 400 + y * 1.55 * 1.4], [950 + x * 1.55, 360 + y * 1.55 * 1.4]]);
    const edge = (P) => P.map(([x, y], i) => { const [x2, y2] = P[(i + 1) % P.length]; return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }).join('');
    const across = A.map(([x, y], i) => `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${B[i][0].toFixed(1)}" y2="${B[i][1].toFixed(1)}"/>`).join('');
    const SRC = [['RDW: voertuigen', 'merk, kleur, APK', 620, 400], ['RDW: brandstof', 'brandstof en CO₂', 620, 560], ['jouw idee', 'nog een bron', 620, 720]];
    return {
      vh: 300,
      stops: [
        [0.3, 'De case', 'Bouw een web app op open data van de RDW (opendata.rdw.nl, geen sleutel nodig). Kenteken in: merk, kleur en APK-datum eruit. Dataset m9d7-ebf2.'],
        [0.9, 'Maak het creatief', 'Bijvoorbeeld een 3D-auto in de echte kleur (zelf bouwen, bijv. three.js), gekoppeld aan een tweede bron: brandstof en CO₂ (dataset 8ys7-d773) of iets eigens.'],
      ],
      brain: poses([0, { ...RIGHT, o: 0, state: 'idle' }]),
      build(root) {
        const q = (s) => `#case ${s}`;
        const carMid = [1170, 470];
        $('.art', root).innerHTML = `
          <g class="plate"><text class="mono plate-t" x="200" y="566">kenteken</text><text class="plate-k" x="200" y="612">27-LZH-3</text></g>
          ${SRC.map(([n, d, x, y], i) => `<path class="pl src-l s${i}" d="M370 590 C${x - 120} 590 ${x - 160} ${y} ${x - 14} ${y}"/>
            <path class="pl src-r s${i}" d="M${x + 14} ${y} C${x + 160} ${y} ${carMid[0] - 260} ${carMid[1] + 40} ${carMid[0] - 220} ${carMid[1] + 40}"/>
            <g class="src s${i}"><circle class="kd${i === 2 ? ' or' : ' bl'}" cx="${x}" cy="${y}" r="7"/><text class="src-n" x="${x + 20}" y="${y - 14}">${n}</text><text class="sm" x="${x + 20}" y="${y + 30}">${d}</text></g>`).join('')}
          <g class="car">
            <g class="hl">${edge(B)}${across}${edge(A)}</g>
            ${WHEELS.map(([x, y]) => `<circle class="wheel" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="27"/>`).join('')}
            ${knots([...A, ...B], (i) => (i % 5 === 0 ? 'bl' : ''))}
          </g>
          <text class="mono car-t" x="${carMid[0]}" y="610" text-anchor="middle">web app · 3D in de echte kleur</text>`;
        const tl = timeline()
          .add(q('.plate'), { opacity: [0, 1], duration: 50 }, 40)
          .add(drawable(q('.src-l.s0')), { draw: ['0 0', '0 1'], duration: 70, ease: 'outCubic' }, 80)
          .add(q('.src.s0'), { opacity: [0, 1], duration: 40 }, 120)
          .add(drawable(q('.src-r.s0')), { draw: ['0 0', '0 1'], duration: 70, ease: 'outCubic' }, 160)
          .add(q('.car'), { opacity: [0, 1], duration: 70 }, 200)
          .add(q('.car-t'), { opacity: [0, 1], duration: 40 }, 240)
          .add(drawable(q('.src-l.s1, .src-l.s2')), { draw: ['0 0', '0 1'], duration: 70, delay: stagger(40), ease: 'outCubic' }, 560)
          .add(q('.src.s1, .src.s2'), { opacity: [0, 1], duration: 40, delay: stagger(40) }, 600)
          .add(drawable(q('.src-r.s1, .src-r.s2')), { draw: ['0 0', '0 1'], duration: 70, delay: stagger(40), ease: 'outCubic' }, 640)
          .add(q('.car .kd'), { fill: ['#edebe7', '#dd784b'], duration: 80, delay: stagger(2) }, 700);
        animate(q('.car'), { x: [-6, 6], y: [-4, 4], duration: 3200, loop: true, alternate: true, ease: 'inOutSine' });
        caps(tl, root, [[30, 520], [545, null]]);
        return done(tl);
      },
    };
  })(),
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
