import './animejs.css';
import { animate, createTimeline, onScroll, splitText, stagger, svg } from 'animejs';

const NS = 'http://www.w3.org/2000/svg';
const $ = (s) => document.querySelector(s);
const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
const deg = Math.PI / 180;

// ---------- instrument (hero) ----------
const COLORS = ['#ffd23a', '#4c9bff', '#25e8c8', '#86f04a', '#2fb4ff', '#14d2e0', '#ffa62b', '#12e6a0'];
const rings = COLORS.map((c, i) => {
  const a0 = (-90 + i * 45 + 0.8) * deg;
  const a1 = (-90 + (i + 1) * 45 - 0.8) * deg;
  const [x0, y0] = polar(272, a0);
  const [x1, y1] = polar(272, a1);
  return `<path class="arc" stroke="${c}" style="color:${c}" d="M${x0} ${y0}A272 272 0 0 1 ${x1} ${y1}"/>`;
}).join('');
const guides = [226, 212, 200].map((r) => `<circle r="${r}" fill="none" stroke="#2a2927" stroke-width="1.4"/>`).join('');
$('#inst .rings').innerHTML = rings + guides;

$('#inst .ticks').innerHTML = Array.from({ length: 120 }, (_, i) => {
  const long = i % 5 === 0;
  return `<line class="tick" y1="-250" y2="${long ? -234 : -241}" stroke-width="${long ? 2 : 1.4}" transform="rotate(${i * 3})"/>`;
}).join('');

const [sx0, sy0] = polar(205, 200 * deg);
const [sx1, sy1] = polar(205, 262 * deg);
$('#inst .sector').innerHTML = `<path d="M${sx0} ${sy0}A205 205 0 0 1 ${sx1} ${sy1}" fill="none" stroke="#2c2b29" stroke-width="22"/>`;

const BARS = 45;
$('#inst .bars').innerHTML = Array.from({ length: BARS }, (_, i) => {
  const t = (i / (BARS - 1)) * 2 - 1;
  const w = 172 * Math.pow(1 - Math.abs(t), 1.55) + 2;
  return `<line class="bar" x1="${-w}" x2="${w}" y1="${t * 150}" y2="${t * 150}"/>`;
}).join('');

const DOTS = 28;
$('#inst .dots').innerHTML = Array.from({ length: DOTS }, () => '<circle class="dot" r="5.5" opacity="0"/>').join('');
const dots = [...document.querySelectorAll('.dot')];

const CURVES = [
  (x) => 0.5 - 0.5 * Math.cos(Math.PI * x),
  (x) => x ** 3,
  (x) => 1 - (1 - x) ** 3,
  (x) => (x < 0.5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4) ,
];
const curve = { m: 0 };
const renderDots = () => {
  const i = Math.floor(curve.m) % CURVES.length;
  const f = curve.m - Math.floor(curve.m);
  const a = CURVES[i];
  const b = CURVES[(i + 1) % CURVES.length];
  dots.forEach((d, j) => {
    const x = j / (DOTS - 1);
    const y = a(x) * (1 - f) + b(x) * f;
    d.setAttribute('cx', -170 + 340 * x);
    d.setAttribute('cy', 150 - 300 * y);
  });
};
renderDots();

// ---------- intro (tijd-gebaseerd) ----------
const arcs = svg.createDrawable('.arc');
const bars = svg.createDrawable('.bar');
arcs.forEach((a) => (a.draw = '0 0'));
bars.forEach((b) => (b.draw = '0.5 0.5'));
const split = splitText('h1', { words: true });

createTimeline({ defaults: { ease: 'outExpo' } })
  .add(arcs, { draw: ['0 0', '0 1'], duration: 1400, delay: stagger(90) }, 0)
  .add('.tick', { opacity: [0, 1], duration: 500, ease: 'linear', delay: stagger(9) }, 250)
  .add(bars, { draw: ['0.5 0.5', '0 1'], duration: 1000, delay: stagger(22, { from: 'center' }) }, 450)
  .add('.dot', { opacity: [0, 1], duration: 400, ease: 'linear', delay: stagger(30) }, 900)
  .add(split.words, { color: ['#4a4846', '#f2f0ee'], duration: 700, ease: 'linear', delay: stagger(110) }, 300)
  .add('.sub, .cta', { opacity: [0, 1], y: ['16px', '0px'], duration: 800, delay: stagger(120) }, 900);

// ---------- continue loops ----------
animate('.ticks', { rotate: 360, duration: 120000, ease: 'linear', loop: true });
animate('.sector', { rotate: -360, duration: 80000, ease: 'linear', loop: true });
animate('.bar', { scaleX: [1, 0.78], duration: 2600, ease: 'inOutSine', delay: stagger(45, { from: 'center' }), alternate: true, loop: true });
animate(curve, {
  m: [{ to: 1 }, { to: 2 }, { to: 3 }, { to: 4 }],
  duration: 12000,
  ease: 'inOutQuad',
  loop: true,
  onUpdate: renderDots,
});

// ---------- scroll: pinned hero (sync met scrollpositie) ----------
const heroScroll = { target: '#hero', enter: 'top top', leave: 'bottom bottom', sync: true };
const caps = [...document.querySelectorAll('.cap')];
const tl = createTimeline({ defaults: { ease: 'linear' }, autoplay: onScroll(heroScroll) })
  .add('.copy, .foot', { opacity: [1, 0], x: [0, -60], duration: 160 }, 0)
  .add('#inst', { scale: [1, 1.4], duration: 1000 }, 0)
  .add('.rings', { rotate: [0, 150], duration: 1000 }, 0)
  .add('.dots', { opacity: [1, 0], duration: 180 }, 260)
  .add('.bars', { scale: [1, 0.5], opacity: [1, 0.3], duration: 320 }, 260);
caps.forEach((cap, i) => {
  const at = 300 + i * 230;
  tl.add(cap, { opacity: [0, 1], y: [30, 0], duration: 110 }, at).add(cap, { opacity: 0, y: -30, duration: 110 }, at + 150);
});
tl.add('#inst', { opacity: [1, 0], duration: 120 }, 880);

// ---------- scroll: team in a box ----------
const ROLES = ['QA', 'Design', 'UX', 'Engineering', 'Product', 'Jij'];
$('#plates').innerHTML = ROLES.map((role, i) => {
  const me = i === ROLES.length - 1;
  return `<g transform="translate(330 0)"><g class="plate${me ? ' me' : ''}">
    <path d="M0 -80L200 0L0 80L-200 0Z"/>
    <line class="leader" x1="150" y1="-20" x2="360" y2="-20"/>
    <text x="372" y="-16">${role}</text>
  </g></g>`;
}).join('');
const leaders = svg.createDrawable('.leader');
leaders.forEach((l) => (l.draw = '0 0'));
const STEP_CLOSED = 20;
const STEP_OPEN = 80;
const BASE = 520;

createTimeline({
  defaults: { ease: 'inOutCubic' },
  autoplay: onScroll({ target: '#stack', enter: 'top top', leave: 'bottom bottom', sync: true }),
})
  .add('.plate', { y: (_, i) => [BASE - i * STEP_CLOSED, BASE - i * STEP_OPEN], duration: 500, delay: stagger(40) }, 0)
  .add(leaders, { draw: ['0 0', '0 1'], duration: 260, ease: 'outQuad', delay: stagger(50) }, 520)
  .add('.plate text', { opacity: [0, 1], duration: 200, ease: 'linear', delay: stagger(50) }, 620);
document.querySelectorAll('.plate').forEach((p, i) => (p.style.transform = `translateY(${BASE - i * STEP_CLOSED}px)`));

// ---------- outro ----------
animate('.outro h2', {
  opacity: [0, 1],
  y: ['40px', '0px'],
  duration: 900,
  ease: 'outExpo',
  autoplay: onScroll({ target: '.outro', enter: 'bottom-=120 top', sync: 'play' }),
});
