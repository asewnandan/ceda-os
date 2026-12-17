import { animate, createTimer } from 'animejs';

// Mesh-brein: één afgeplatte bol met een groef bovenop, als netwerk van knopen en haarlijnen.
// Vorm, buren en signalen zijn procedureel; Anime.js regelt het opbouwen, het draaien en de frame-timer.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- vorm (eenmalig berekend)
const GOLD = Math.PI * (3 - Math.sqrt(5));
const sphere = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * GOLD) * r, y, Math.sin(i * GOLD) * r];
});
const fold = (ux, uy, uz) =>
  Math.sin(15 * ux + 3 * Math.sin(10 * uy + 2 * uz)) * Math.sin(12 * uz + 2.6 * Math.sin(9 * ux - 3 * uy)) +
  0.5 * Math.sin(23 * uy + 4 * ux + 2 * Math.sin(13 * uz));

// x = links/rechts, y = boven/onder, z = voor/achter (+z is voor)
const brainPoints = () => sphere(1500).map(([ux, uy, uz]) => {
  const temporal = 0.14 * Math.exp(-((uy + 0.45) ** 2) / 0.12) * Math.exp(-((uz - 0.05) ** 2) / 0.35) * Math.abs(ux);
  const groove = 0.2 * Math.exp(-((ux / 0.1) ** 2)) * clamp((uy + 0.1) / 0.5);
  const s = (1 + temporal - groove) * (1 + 0.07 * fold(ux, uy, uz));
  const zs = uz > 0 ? 1.05 : 0.92;
  const ay = uy < 0 ? 0.4 : 0.58;
  return [0.64 * ux * s, 0.05 + ay * uy * s, 0.98 * uz * zs * s];
});

// IJsberg: kleine top boven de waterlijn (y = 0), brede romp eronder, scherpe facetten.
// Facetten: de straal is de dichtstbijzijnde van een aantal vlakken, dus de vorm is een scherpe veelvlak.
const PLANES = sphere(15).map(([x, y, z], k) => ({ n: [x + 0.25 * Math.sin(k * 5.1), y + 0.2 * Math.cos(k * 3.7), z + 0.25 * Math.sin(k * 2.3)], d: 0.72 + 0.22 * Math.sin(k * 2.9) }))
  .map(({ n, d }) => { const l = Math.hypot(...n); return { n: n.map((v) => v / l), d }; });
const icebergPoints = () => sphere(1500).filter(([, uy], i) => uy <= 0 || i % 2 === 0).map(([ux, uy, uz]) => {
  let r = 1.4;
  for (const { n, d } of PLANES) {
    const c = n[0] * ux + n[1] * uy + n[2] * uz;
    if (c > 0.05) r = Math.min(r, d / c);
  }
  const y = uy * r;
  const peak = y > 0 ? 1 - 0.85 * clamp(y / 0.7) : 1; // boven water een spitse top
  return [ux * r * peak * 1.05, y > 0 ? y * 1.15 : y * 1.9, uz * r * peak * 1.55];
});
const MARKS = [
  ['architectuur', 0.6, -0.25, -0.5], ['security', 0.6, -0.3, 0.35], ['UX', 0.7, -0.65, -0.05],
  ['design', 0.55, -0.95, -0.45], ['data', 0.55, -0.95, 0.4], ['testen', 0.4, -1.2, -0.05], ['onderhoud', 0.4, -0.55, 0.65],
];

const MAXD = 0.2;
const K = 5;
const GEO = {};
const geometry = (kind) => (GEO[kind] ??= (() => {
  const nodes = (kind === 'ijsberg' ? icebergPoints() : brainPoints()).map(([x, y, z], i) => ({
    x, y, z, i,
    delay: rnd() * 0.55 + (1 - clamp((y + 1.2) / 2.4)) * 0.2,
    sx: (rnd() - 0.5) * 6,
    sy: (rnd() - 0.5) * 4,
    sz: (rnd() - 0.5) * 6,
    rank: rnd(),
    r: Math.hypot(x, y - 0.05, z),
  }));
  const N = nodes.length;
  const nb = Array.from({ length: N }, () => []);
  const edges = [];
  const seen = new Set();
  for (let i = 0; i < N; i++) {
    const a = nodes[i];
    const cand = [];
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      const b = nodes[j];
      const d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
      if (d < MAXD * MAXD) cand.push([d, j]);
    }
    cand.sort((p, q) => p[0] - q[0]);
    for (const [, j] of cand.slice(0, K)) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
        nb[i].push(j);
        nb[j].push(i);
      }
    }
  }
  const marks = kind === 'ijsberg'
    ? MARKS.map(([text, x, y, z]) => ({ text, i: nodes.reduce((m, n) => ((n.x - x) ** 2 + (n.y - y) ** 2 + (n.z - z) ** 2 < (nodes[m].x - x) ** 2 + (nodes[m].y - y) ** 2 + (nodes[m].z - z) ** 2 ? n.i : m), 0) }))
    : [];
  return { nodes, edges, nb, marks };
})());

// ---------------------------------------------------------------- toestanden
export const MODES = {
  rust: { rate: 0.8, speed: 1.1, spin: 1, dim: 1 },
  denkt: { rate: 7, speed: 2.2, spin: 1.6, dim: 1 },
  leest: { rate: 1.5, speed: 1.4, spin: 0.7, dim: 1 },
  samen: { rate: 3, speed: 1.8, spin: 1.2, dim: 1 },
  slaapt: { rate: 0.15, speed: 0.6, spin: 0.3, dim: 0.45 },
};
// Namen van de keynote-poses naar mesh-standen
const STATE_MODE = {
  idle: 'rust', asleep: 'slaapt',
  thinking: 'denkt', research: 'denkt', streaming: 'denkt', analyse: 'denkt',
  reading: 'leest', review: 'leest',
  listening: 'samen', speaking: 'samen',
};

const ptr = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  ptr.x = (e.clientX / innerWidth - 0.5) * 2;
  ptr.y = (e.clientY / innerHeight - 0.5) * 2;
});

const CAM = 3.7;
const pageLayout = (W, H) => ({ scale: Math.min(W * 1.25, H * 2.1), ox: W * 0.62, oy: H * 0.5 });
const squareLayout = (W, H) => ({ scale: W * 3, ox: W * 0.5, oy: H * 0.5 });

export function createMeshBrain(canvas, { shape = 'brein', layout = squareLayout, follow = false, sway = false, buildOnShow = false, isVisible = () => true, onFrame } = {}) {
  const { nodes, edges, nb, marks } = geometry(shape);
  const N = nodes.length;
  const ctx = canvas.getContext('2d');
  const act = new Float32Array(N);
  const proj = new Float32Array(N * 4); // sx, sy, diepte, opbouw
  const pulses = [];
  const sim = { build: 0, yaw: 0.35, mode: 'rust', time: 0, dim: 1, follow: follow ? 1 : 0, followTo: follow ? 1 : 0, density: 1, densityTo: 1 };
  // dichtheid: aandeel knopen dat 'aan' staat (0..1); de rest blijft als schim zichtbaar
  const lit = (i) => clamp((sim.density * 1.1 - nodes[i].rank) * 12);
  let W = 0;
  let H = 0;
  let dpr = 1;
  let spawnAcc = 0;
  let last = performance.now();
  let built = false;

  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  const spawn = (from) => {
    if (pulses.length > 120) return;
    const a = from ?? (Math.random() * N) | 0;
    if (lit(a) < 1) return;
    const list = nb[a].filter((x) => lit(x) >= 1);
    if (!list.length) return;
    pulses.push({ a, b: list[(Math.random() * list.length) | 0], t: 0, life: 6 + ((Math.random() * 8) | 0), hue: Math.random() < 0.14 ? 1 : 0 });
  };

  const frame = () => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!W || !isVisible()) return;
    if (!built) {
      built = true;
      animate(sim, { build: [0, 1], duration: 3200, delay: 250, ease: 'inOut(2)' });
    }
    sim.time += dt;
    const M = MODES[sim.mode];
    sim.dim = lerp(sim.dim, M.dim, 0.08);
    sim.follow = lerp(sim.follow, sim.followTo, 0.08);
    sim.density = lerp(sim.density, sim.densityTo, 0.06);

    spawnAcc += dt * M.rate;
    while (spawnAcc > 1) {
      spawnAcc -= 1;
      spawn();
    }
    for (let k = pulses.length - 1; k >= 0; k--) {
      const p = pulses[k];
      p.t += dt * M.speed * 2.2;
      if (p.t >= 1) {
        act[p.b] = 1;
        p.life--;
        const from = p.b;
        const list = nb[from].filter((x) => x !== p.a && lit(x) >= 1);
        if (p.life <= 0 || !list.length) pulses.splice(k, 1);
        else {
          p.a = from;
          p.b = list[(Math.random() * list.length) | 0];
          p.t = 0;
        }
      }
    }
    if (sim.mode === 'leest') {
      const zs = Math.sin(sim.time * 0.9) * 1.05;
      for (let i = 0; i < N; i++) if (Math.abs(nodes[i].z - zs) < 0.1) act[i] = Math.max(act[i], 1 - Math.abs(nodes[i].z - zs) / 0.1);
    } else if (sim.mode === 'samen') {
      const ph = sim.time * 2.4;
      for (let i = 0; i < N; i++) act[i] = Math.max(act[i], (Math.sin(ph - nodes[i].r * 5) * 0.5 + 0.5) ** 6 * 0.9);
    }
    for (let i = 0; i < N; i++) act[i] *= 0.93;

    if (sway) sim.yaw = 0.1 + 0.5 * Math.sin(sim.time * 0.45);
    const yaw = sim.yaw + ptr.x * 0.35 * sim.follow;
    const pitch = (shape === 'ijsberg' ? 0.3 : 0.12) + ptr.y * 0.22 * sim.follow;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const { scale, ox, oy } = layout(W, H);
    for (let i = 0; i < N; i++) {
      const n = nodes[i];
      const b = clamp((sim.build - n.delay) / 0.45);
      const e = easeOut(b);
      const x = lerp(n.sx, n.x, e);
      const y = lerp(n.sy, n.y, e);
      const z = lerp(n.sz, n.z, e);
      const sx0 = z * cy + x * sy;
      const d0 = -z * sy + x * cy;
      const y1 = y * cp - d0 * sp;
      const d1 = y * sp + d0 * cp;
      const f = scale / (CAM - d1);
      proj[i * 4] = ox + sx0 * f * 0.5;
      proj[i * 4 + 1] = oy - y1 * f * 0.5;
      proj[i * 4 + 2] = d1;
      proj[i * 4 + 3] = b;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (shape === 'ijsberg') {
      // waterlijn: een ring op y = 0
      ctx.beginPath();
      for (let k = 0; k <= 72; k++) {
        const t = (k / 72) * Math.PI * 2;
        const x = 0.85 * Math.cos(t);
        const z = 0.85 * Math.sin(t);
        const d0 = -z * sy + x * cy;
        const f = scale / (CAM - (0 * sp + d0 * cp));
        const px = ox + (z * cy + x * sy) * f * 0.5 * sim.build;
        const py = oy - (0 * cp - d0 * sp) * f * 0.5;
        if (k) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.strokeStyle = `rgba(77, 119, 255, ${0.55 * sim.build})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const BUCKETS = 6;
    const buckets = Array.from({ length: BUCKETS }, () => new Path2D());
    const ghost = new Path2D();
    const hot = [];
    for (const [i, j] of edges) {
      const b = Math.min(proj[i * 4 + 3], proj[j * 4 + 3]);
      if (b <= 0.02) continue;
      if (Math.min(lit(i), lit(j)) < 0.5) {
        ghost.moveTo(proj[i * 4], proj[i * 4 + 1]);
        ghost.lineTo(proj[j * 4], proj[j * 4 + 1]);
        continue;
      }
      const k = clamp(((proj[i * 4 + 2] + proj[j * 4 + 2]) / 2 + 1.05) / 2.1);
      const g = (act[i] + act[j]) / 2;
      if (g > 0.18) hot.push([i, j, g, k, b]);
      const bi = Math.min(BUCKETS - 1, Math.floor(k * BUCKETS * b));
      buckets[bi].moveTo(proj[i * 4], proj[i * 4 + 1]);
      buckets[bi].lineTo(proj[j * 4], proj[j * 4 + 1]);
    }
    ctx.lineWidth = 1;
    if (sim.density < 0.99) {
      ctx.strokeStyle = `rgba(190, 196, 215, ${0.05 * sim.dim})`;
      ctx.stroke(ghost);
    }
    buckets.forEach((path, bi) => {
      ctx.strokeStyle = `rgba(190, 196, 215, ${(0.05 + (bi / (BUCKETS - 1)) * 0.3) * sim.dim})`;
      ctx.stroke(path);
    });
    for (const [i, j, g, k, b] of hot) {
      ctx.strokeStyle = `rgba(77, 119, 255, ${clamp(g * 0.9 * (0.4 + k * 0.6) * b)})`;
      ctx.lineWidth = 1 + g * 1.2;
      ctx.beginPath();
      ctx.moveTo(proj[i * 4], proj[i * 4 + 1]);
      ctx.lineTo(proj[j * 4], proj[j * 4 + 1]);
      ctx.stroke();
    }
    for (let i = 0; i < N; i++) {
      const b = proj[i * 4 + 3];
      if (b <= 0.02) continue;
      const k = clamp((proj[i * 4 + 2] + 1.05) / 2.1);
      const g = act[i];
      const s = (1.1 + k * 1.5 + g * 3.2) * (0.4 + 0.6 * b);
      ctx.globalAlpha = clamp(((0.25 + 0.75 * k) * b) * sim.dim * lerp(0.22, 1, lit(i)) + g);
      ctx.fillStyle = g > 0.35 ? '#8ea8ff' : shape === 'ijsberg' && nodes[i].y < 0 ? '#a9b8e0' : '#e9e7e2';
      ctx.fillRect(proj[i * 4] - s / 2, proj[i * 4 + 1] - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    for (const p of pulses) {
      const a = p.a * 4;
      const b = p.b * 4;
      const tail = Math.max(0, p.t - 0.35);
      const x0 = lerp(proj[a], proj[b], tail);
      const y0 = lerp(proj[a + 1], proj[b + 1], tail);
      const x1 = lerp(proj[a], proj[b], p.t);
      const y1 = lerp(proj[a + 1], proj[b + 1], p.t);
      const col = p.hue ? '238, 138, 92' : '142, 168, 255';
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, `rgba(${col}, 0)`);
      grad.addColorStop(1, `rgba(${col}, 0.95)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.fillStyle = `rgba(${col}, 1)`;
      ctx.fillRect(x1 - 1.6, y1 - 1.6, 3.2, 3.2);
    }
    for (const { text, i } of marks) {
      const b = proj[i * 4 + 3];
      if (b < 0.9) continue;
      const vis = clamp((proj[i * 4 + 2] + 0.1) / 0.5);
      const px = proj[i * 4];
      const py = proj[i * 4 + 1];
      ctx.globalAlpha = vis;
      ctx.fillStyle = '#ee8a5c';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(238, 138, 92, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 10 + 3 * Math.sin(sim.time * 2 + i), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#edebe7';
      ctx.font = '500 15px "Geist Variable", ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(text, px + 16, py + 5);
    }
    ctx.globalAlpha = 1;
    onFrame?.({ N, edges: edges.length, pulses: pulses.length });
  };

  if (!buildOnShow) {
    built = true;
    animate(sim, { build: [0, 1], duration: 3200, delay: 250, ease: 'inOut(2)' });
  }
  const spin = { v: 0 };
  const spinner = animate(spin, { v: [0, Math.PI * 2], duration: 54000, loop: true, ease: 'linear', onUpdate: () => { if (!sway) sim.yaw = 0.35 + spin.v; } });
  createTimer({ duration: 1000, loop: true, onUpdate: frame });

  const setMode = (mode) => {
    if (!MODES[mode] || mode === sim.mode) return;
    sim.mode = mode;
    spinner.speed = MODES[mode].spin;
    for (let i = 0; i < (mode === 'denkt' ? 30 : 6); i++) spawn();
  };
  // Zelfde aanroep als de oude Particle Agent: toestandsnaam uit de poses, plus of de muis volgt.
  const set = (state, follow, density = 1) => {
    if (state) setMode(STATE_MODE[state] ?? 'rust');
    sim.followTo = follow ? 1 : 0;
    sim.densityTo = density;
  };

  return { set, setMode, sim, N, edges: edges.length, spinner };
}
