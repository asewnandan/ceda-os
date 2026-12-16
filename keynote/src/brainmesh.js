import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import { animate, createTimer } from 'animejs';

// Een mesh-brein: twee hersenhelften, kleine hersenen en hersenstam als netwerk van knopen en lijnen.
// Vorm, buren en signalen zijn procedureel; Anime.js regelt het opbouwen, het draaien en de frame-timer.

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const readout = document.getElementById('read');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
let seed = 5;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- vorm
const GOLD = Math.PI * (3 - Math.sqrt(5));
const sphere = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * GOLD) * r, y, Math.sin(i * GOLD) * r];
});

const nodes = []; // { x, y, z, region }
const fold = (ux, uy, uz) =>
  Math.sin(15 * ux + 3 * Math.sin(10 * uy + 2 * uz)) * Math.sin(12 * uz + 2.6 * Math.sin(9 * ux - 3 * uy)) +
  0.5 * Math.sin(23 * uy + 4 * ux + 2 * Math.sin(13 * uz));

// één afgeplatte bol met een groef over de bovenkant (de middenspleet) en gyri als plooien
for (const [ux, uy, uz] of sphere(1500)) {
  const temporal = 0.14 * Math.exp(-((uy + 0.45) ** 2) / 0.12) * Math.exp(-((uz - 0.05) ** 2) / 0.35) * Math.abs(ux);
  const groove = 0.2 * Math.exp(-((ux / 0.1) ** 2)) * clamp((uy + 0.1) / 0.5);
  const s = (1 + temporal - groove) * (1 + 0.07 * fold(ux, uy, uz));
  const zs = uz > 0 ? 1.05 : 0.92;
  const ay = uy < 0 ? 0.4 : 0.58;
  nodes.push({ x: 0.64 * ux * s, y: 0.05 + ay * uy * s, z: 0.98 * uz * zs * s, region: 0 });
}
const N = nodes.length;

// buren: dichtstbijzijnde knopen op dezelfde helft (de spleet blijft open)
const K = 5;
const MAXD = 0.2;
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

// ---------------------------------------------------------------- toestand
const act = new Float32Array(N); // gloed per knoop, 0..1
nodes.forEach((n, i) => {
  n.i = i;
  n.delay = rnd() * 0.55 + (1 - clamp((n.y + 1.2) / 2.4)) * 0.2;
  n.sx = (rnd() - 0.5) * 6;
  n.sy = (rnd() - 0.5) * 4;
  n.sz = (rnd() - 0.5) * 6;
  n.r = Math.hypot(n.x, n.y - 0.05, n.z);
});

const sim = { build: 0, yaw: 0.35, mode: 'rust', time: 0 };
const pulses = [];
const MODES = {
  rust: { rate: 0.8, speed: 1.1, spin: 1 },
  denkt: { rate: 7, speed: 2.2, spin: 1.6 },
  leest: { rate: 1.5, speed: 1.4, spin: 0.7 },
  samen: { rate: 3, speed: 1.8, spin: 1.2 },
};
let spawnAcc = 0;
const spawn = (from) => {
  if (pulses.length > 120) return;
  const a = from ?? (Math.random() * N) | 0;
  const list = nb[a];
  if (!list.length) return;
  pulses.push({ a, b: list[(Math.random() * list.length) | 0], t: 0, life: 6 + ((Math.random() * 8) | 0), hue: Math.random() < 0.14 ? 1 : 0 });
};

// ---------------------------------------------------------------- tekenen
let W = 0;
let H = 0;
let dpr = 1;
const resize = () => {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
};
resize();
addEventListener('resize', resize);
const ptr = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  ptr.x = (e.clientX / innerWidth - 0.5) * 2;
  ptr.y = (e.clientY / innerHeight - 0.5) * 2;
});

const proj = new Float32Array(N * 4); // sx, sy, depth, visible
const CAM = 3.7;
let last = performance.now();
const frame = () => {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  sim.time += dt;
  const M = MODES[sim.mode];

  // signalen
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
      const list = nb[from].filter((x) => x !== p.a);
      if (p.life <= 0 || !list.length) pulses.splice(k, 1);
      else {
        p.a = from;
        p.b = list[(Math.random() * list.length) | 0];
        p.t = 0;
      }
    }
  }
  // modus-gedrag
  if (sim.mode === 'leest') {
    const zs = Math.sin(sim.time * 0.9) * 1.05;
    for (let i = 0; i < N; i++) if (Math.abs(nodes[i].z - zs) < 0.1) act[i] = Math.max(act[i], 1 - Math.abs(nodes[i].z - zs) / 0.1);
  } else if (sim.mode === 'samen') {
    const ph = sim.time * 2.4;
    for (let i = 0; i < N; i++) {
      const w = (Math.sin(ph - nodes[i].r * 5) * 0.5 + 0.5) ** 6;
      act[i] = Math.max(act[i], w * 0.9);
    }
  }
  for (let i = 0; i < N; i++) act[i] *= 0.93;

  // projectie
  const yaw = sim.yaw + ptr.x * 0.35;
  const pitch = 0.12 + ptr.y * 0.22;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const scale = Math.min(W * 1.25, H * 2.1);
  const ox = W * 0.62;
  const oy = H * 0.5;
  for (let i = 0; i < N; i++) {
    const n = nodes[i];
    const b = clamp((sim.build - n.delay) / (1 - 0.55));
    const e = easeOut(b);
    let x = lerp(n.sx, n.x, e);
    let y = lerp(n.sy, n.y, e);
    let z = lerp(n.sz, n.z, e);
    const sx0 = z * cy + x * sy; // z loopt naar rechts in profiel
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

  // lijnen in diepte-emmers (één pad per emmer)
  const BUCKETS = 6;
  const buckets = Array.from({ length: BUCKETS }, () => new Path2D());
  const hot = [];
  for (const [i, j] of edges) {
    const b = Math.min(proj[i * 4 + 3], proj[j * 4 + 3]);
    if (b <= 0.02) continue;
    const d = (proj[i * 4 + 2] + proj[j * 4 + 2]) / 2; // -1..1, groter = dichterbij
    const k = clamp((d + 1.05) / 2.1);
    const g = (act[i] + act[j]) / 2;
    if (g > 0.18) hot.push([i, j, g, k, b]);
    const bi = Math.min(BUCKETS - 1, Math.floor(k * BUCKETS * b));
    buckets[bi].moveTo(proj[i * 4], proj[i * 4 + 1]);
    buckets[bi].lineTo(proj[j * 4], proj[j * 4 + 1]);
  }
  ctx.lineWidth = 1;
  buckets.forEach((path, bi) => {
    ctx.strokeStyle = `rgba(190, 196, 215, ${0.05 + (bi / (BUCKETS - 1)) * 0.3})`;
    ctx.stroke(path);
  });
  // actieve lijnen
  for (const [i, j, g, k, b] of hot) {
    ctx.strokeStyle = `rgba(77, 119, 255, ${clamp(g * 0.9 * (0.4 + k * 0.6) * b)})`;
    ctx.lineWidth = 1 + g * 1.2;
    ctx.beginPath();
    ctx.moveTo(proj[i * 4], proj[i * 4 + 1]);
    ctx.lineTo(proj[j * 4], proj[j * 4 + 1]);
    ctx.stroke();
  }
  // knopen
  for (let i = 0; i < N; i++) {
    const b = proj[i * 4 + 3];
    if (b <= 0.02) continue;
    const k = clamp((proj[i * 4 + 2] + 1.05) / 2.1);
    const g = act[i];
    const s = (1.1 + k * 1.5 + g * 3.2) * (0.4 + 0.6 * b);
    ctx.globalAlpha = clamp((0.25 + 0.75 * k) * b + g);
    ctx.fillStyle = g > 0.35 ? '#8ea8ff' : '#e9e7e2';
    ctx.fillRect(proj[i * 4] - s / 2, proj[i * 4 + 1] - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  // signalen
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
  readout.innerHTML = `knopen ${N}<br>lijnen ${edges.length}<br>signalen ${pulses.length}`;
};

// ---------------------------------------------------------------- Anime.js: opbouwen, draaien, frame-timer, toestanden
animate(sim, { build: [0, 1], duration: 3200, delay: 250, ease: 'inOut(2)' });
const spin = { v: 0 };
const spinner = animate(spin, { v: [0, Math.PI * 2], duration: 54000, loop: true, ease: 'linear', onUpdate: () => (sim.yaw = 0.35 + spin.v) });
createTimer({ duration: 1000, loop: true, onUpdate: frame });

document.querySelectorAll('[data-mode]').forEach((btn) =>
  btn.addEventListener('click', () => {
    sim.mode = btn.dataset.mode;
    document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    spinner.speed = MODES[sim.mode].spin;
    for (let i = 0; i < (sim.mode === 'denkt' ? 30 : 6); i++) spawn();
  }),
);
window.__brain = { sim, N, edges: edges.length, spinner };
