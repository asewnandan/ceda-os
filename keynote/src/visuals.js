import './visuals.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createTimeline, onScroll, stagger } from 'animejs';
import { mountBrain } from './brain.js';

gsap.registerPlugin(ScrollTrigger);

const $ = (s) => document.querySelector(s);
const scrub = (id) => onScroll({ target: id, enter: 'top top', leave: 'bottom bottom', sync: true });
const addCaps = (tl, scope, times) =>
  [...document.querySelectorAll(`${scope} .cap`)].forEach((cap, i) => {
    tl.add(cap, { opacity: [0, 1], y: [24, 0], duration: 60 }, times[i]);
    if (times[i + 1] !== undefined) tl.add(cap, { opacity: 0, y: -24, duration: 60 }, times[i + 1] - 70);
  });
const progressOf = (id, fn) => ScrollTrigger.create({ trigger: id, start: 'top top', end: 'bottom bottom', onUpdate: (self) => fn(self.progress) });

// bouwstenen voor de split-scenes: een cel krijgt zijn eindpositie vast, de animatie schuift hem vanaf een oorsprong
const cell = (cls, x, y, w, h, label = '') =>
  `<g transform="translate(${x} ${y})"><g class="cell ${cls}" data-cx="${x + w / 2}" data-cy="${y + h / 2}"><rect width="${w}" height="${h}" rx="10"/>${
    label ? `<text x="${w / 2}" y="${h / 2 + 8}" text-anchor="middle">${label}</text>` : ''}</g></g>`;
const from = (ox, oy) => ({ x: (el) => [ox - +el.dataset.cx, 0], y: (el) => [oy - +el.dataset.cy, 0], scale: [0.25, 1] });

// =============== A · brein + afdelingen + basis (Anime.js, brein = particle agent) ===============
const DEPT = [['Product', 1], ['Design', 1], ['Engineering', 1], ['QA', 1], ['Communicatie', 0], ['Data', 0]];
const ONDERDELEN = [['Skills', 'Wat we weten en hoe we het doen'], ['MCP', 'Toegang tot systemen en data'], ['Hooks', 'Regels die altijd gelden'], ['Agents', 'Rollen die een taak oppakken']];

$('#a svg').innerHTML = `
  <g class="tiles">${DEPT.map(([n, core], i) => `
    <g class="tile${core ? '' : ' ook'}" transform="translate(${40 + i * 260} 190)"><g class="tile-in">
      <rect width="220" height="120" rx="16"/>
      <text x="110" y="${core ? 72 : 62}" text-anchor="middle">${n}</text>
      ${core ? '' : '<text class="sm" x="110" y="94" text-anchor="middle">ook mogelijk</text>'}
    </g></g>`).join('')}</g>
  <g class="chips">${DEPT.map((_, i) => `
    <g transform="translate(${40 + i * 260 + 58} 350)">
      <rect class="chip ex" width="26" height="26" rx="4"/>
      <rect class="chip ex" x="44" width="26" height="26" rx="4"/>
      <rect class="chip ti" x="88" width="26" height="26" rx="13"/>
    </g>`).join('')}</g>
  <g class="legend" transform="translate(40 440)">
    <rect class="chip" width="18" height="18" rx="3" style="fill:#e9e9ea;opacity:1"/><text class="sm" x="30" y="15">Uitgeschreven (explicit)</text>
    <rect x="300" class="chip" width="18" height="18" rx="9" style="fill:none;stroke:#9a9ca3;stroke-width:2;stroke-dasharray:4 4;opacity:1"/><text class="sm" x="330" y="15">In het hoofd (tacit)</text>
  </g>
  <g transform="translate(40 540)"><g class="base"><rect width="1520" height="76" rx="16"/><text x="760" y="48" text-anchor="middle">Eén gedeelde basis</text></g></g>
  <g class="blks">${ONDERDELEN.map(([h, s], i) => `
    <g transform="translate(${40 + i * 386.7} 680)"><g class="blk">
      <rect width="360" height="140" rx="16"/>
      <text x="26" y="58">${h}</text><text class="sm" x="26" y="94">${s}</text>
    </g></g>`).join('')}</g>`;

const brainA = mountBrain($('#brainA'), { state: 'idle', followCursor: true });
const cornerX = () => window.innerWidth * 0.34;
const cornerY = () => -window.innerHeight * 0.33;

const tA = createTimeline({ defaults: { ease: 'linear' }, autoplay: scrub('#a') })
  .add('#brainA', { x: [0, cornerX()], y: [0, cornerY()], scale: [1, 0.3], duration: 110, ease: 'inOutCubic' }, 90)
  .add('#a .tile-in', { opacity: [0, 1], y: [30, 0], duration: 110, delay: stagger(24) }, 130)
  .add('#a .chip.ex, #a .chip.ti', { opacity: [0, 1], duration: 80, delay: stagger(6) }, 290)
  .add('#a .legend', { opacity: [0, 1], duration: 80 }, 310)
  .add('#a .chip.ti', { rx: [13, 4], fillOpacity: [0, 1], strokeOpacity: [1, 0], duration: 120, delay: stagger(14) }, 420)
  .add('#a .base', { opacity: [0, 1], y: [80, 0], duration: 110 }, 560)
  .add('#a .blk', { opacity: [0, 1], y: [40, 0], duration: 110, delay: stagger(30) }, 680)
  .add('#a .tile-in, #a .chip.ex, #a .chip.ti, #a .legend', { opacity: 0.3, duration: 60 }, 800)
  .add('#a .tile-in, #a .chip.ex, #a .chip.ti, #a .legend, #a .base, #a .blk', { opacity: 0, duration: 80 }, 850)
  .add('#brainA', { x: [cornerX(), 0], y: [cornerY(), 0], scale: [0.3, 1], duration: 110, ease: 'inOutCubic' }, 860);
addCaps(tA, '#a', [0, 120, 290, 560, 690, 860]);
progressOf('#a', (p) => brainA.set(p < 0.09 ? 'idle' : p < 0.55 ? 'listening' : p < 0.85 ? 'thinking' : 'speaking'));

// =============== B · library: 1 → paar → 56 (Anime.js) ===============
const LAYERS = ['Bouwen en kwaliteit', 'API-ontwerp', 'Data en veiligheid', 'Uitbrengen', 'Documentatie'];
const waves = [['Eerst', 22, 11, 40, ''], ['Daarna', 24, 12, 650, 'dim'], ['Later', 10, 5, 1300, 'later']];
let libCells = '';
waves.forEach(([label, n, perRow, x0, cls]) => {
  for (let i = 0; i < n; i++) libCells += cell(`l3 ${cls}`, x0 + (i % perRow) * 50, 430 + Math.floor(i / perRow) * 50, 40, 40);
});
const GHOSTS = Array.from({ length: 12 }, (_, i) => cell('lg ghost', 40 + i * 50, 640, 40, 40)).join('');
$('#bl svg').innerHTML = `
  ${cell('l1 s', 600, 330, 400, 200).replace('</g></g>', '<text x="200" y="108" text-anchor="middle" style="font-size:34px">Library</text></g></g>')}
  ${LAYERS.map((n, i) => cell('l2 s', 65 + i * 300, 375, 270, 150, '').replace('</g></g>', `<text x="135" y="82" text-anchor="middle" style="font-size:22px">${n.split(' ').length > 2 ? n.split(' ').slice(0, 2).join(' ') : n}</text>${n.split(' ').length > 2 ? `<text x="135" y="110" text-anchor="middle" style="font-size:22px">${n.split(' ').slice(2).join(' ')}</text>` : ''}</g></g>`)).join('')}
  ${libCells}
  <text class="glabel" x="40" y="400">Eerst · 22</text><text class="glabel" x="650" y="400">Daarna · 24</text><text class="glabel" x="1300" y="400">Later · 10</text>
  <text class="glabel sm" x="40" y="620">…en meer, naarmate we groeien</text>
  ${GHOSTS}`;

const tBl = createTimeline({ defaults: { ease: 'linear' }, autoplay: scrub('#bl') })
  .add('#bl .l1', { opacity: [0, 1], scale: [0.9, 1], duration: 90, ease: 'outQuad' }, 0)
  .add('#bl .l1', { opacity: [1, 0], scale: [1, 0.7], duration: 60 }, 210)
  .add('#bl .l2', { opacity: [0, 1], ...from(800, 430), duration: 150, delay: stagger(22, { from: 'center' }), ease: 'outCubic' }, 200)
  .add('#bl .l2', { opacity: [1, 0], duration: 40 }, 580)
  .add('#bl .l3', { opacity: [0, 1], ...from(800, 450), duration: 150, delay: stagger(7), ease: 'outCubic' }, 600)
  .add('#bl .glabel', { opacity: [0, 1], duration: 80, delay: stagger(20) }, 770)
  .add('#bl .lg', { opacity: [0, 1], duration: 90, delay: stagger(10) }, 860);
addCaps(tBl, '#bl', [0, 200, 590, 860]);

// =============== B · app: 3 → front-end 8 → 50 (Anime.js) ===============
const KANTEN = [['Front-end', 'scherm, ontwerp, gebruik'], ['Back-end', 'endpoint en logica'], ['Data en veiligheid', 'sleutels, privacy, testdata']];
const FRONT = [['Scherm', ''], ['Gereedschap', 'open'], ['Design system', 'open'], ['Patronen', 'open'], ['Contract', 'open'], ['Toegankelijkheid', ''], ['Levering', ''], ['Desktop-schil', 'open']];
const frontPos = FRONT.map((_, i) => [100 + (i % 4) * 355, 330 + Math.floor(i / 4) * 140]);
$('#ba svg').innerHTML = `
  ${KANTEN.map(([n, s], i) => cell('a1', 80 + i * 500, 330, 440, 220).replace('</g></g>', `<text x="26" y="86" style="font-size:36px">${n}</text><text class="sm" x="26" y="126">${s}</text></g></g>`)).join('')}
  ${FRONT.map(([n, st], i) => cell(`a2 s ${st}`, frontPos[i][0], frontPos[i][1], 330, 110, n)).join('')}
  ${Array.from({ length: 50 }, (_, i) => cell(`a3 ${i < 8 ? 'hi' : ''}`, 137 + (i % 10) * 134, 290 + Math.floor(i / 10) * 72, 120, 58)).join('')}`;
const a2 = frontPos.map(([x, y]) => [x + 165, y + 55]);
const aOrigin = (el, i) => (i < 8 ? a2[i] : [800, 450]);

const tBa = createTimeline({ defaults: { ease: 'linear' }, autoplay: scrub('#ba') })
  .add('#ba .a1', { opacity: [0, 1], y: [30, 0], duration: 100, delay: stagger(40), ease: 'outCubic' }, 0)
  .add('#ba .a1', { opacity: [1, 0], duration: 50 }, 200)
  .add('#ba .a2', { opacity: [0, 1], ...from(300, 440), duration: 140, delay: stagger(22, { from: 'center' }), ease: 'outCubic' }, 210)
  .add('#ba .a2', { opacity: [1, 0], duration: 40 }, 570)
  .add('#ba .a3', {
    opacity: [0, 1],
    x: (el, i) => [aOrigin(el, i)[0] - +el.dataset.cx, 0],
    y: (el, i) => [aOrigin(el, i)[1] - +el.dataset.cy, 0],
    scale: [0.3, 1],
    duration: 150,
    delay: stagger(8),
    ease: 'outCubic',
  }, 580);
addCaps(tBa, '#ba', [0, 200, 580]);

// =============== D · complexiteit → volgende niveau (GSAP-trigger, brein = particle agent) ===============
const brainD = mountBrain($('#brainD'), { state: 'idle' });
const SHOW = ['listening', 'thinking', 'research', 'analyse', 'review', 'reading', 'speaking'];
const info = {
  listening: { label: 'Luistert', note: 'Buigt naar je toe en het gezicht licht op.' },
  thinking: { label: 'Denkt', note: 'Kijkt omhoog; banden van licht cirkelen om het hoofd.' },
  research: { label: 'Onderzoekt', note: 'Een draaiend raster van lengte- en breedtegraden.' },
  analyse: { label: 'Analyseert', note: 'Kolommen stijgen en dalen door de borst.' },
  review: { label: 'Controleert', note: 'Een straal glijdt over het gezicht en laat tekstregels achter.' },
  reading: { label: 'Leest', note: 'Twee ogen openen en volgen een regel tekst.' },
  speaking: { label: 'Spreekt', note: 'Een stemlijn waar de mond zit, die openklapt tot een golfvorm.' },
};
const box = $('#d .statebox');
let lastState = '';
const capsD = gsap.utils.toArray('#d .cap');
const tD = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#d', start: 'top top', end: 'bottom bottom', scrub: 0.3 } });
[0.0, 1.2, 6.8].forEach((at, i) => {
  tD.fromTo(capsD[i], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.4 }, at);
  if (i < 2) tD.to(capsD[i], { opacity: 0, y: -24, duration: 0.4 }, [1.2, 6.8][i] - 0.5);
});
tD.to(box, { opacity: 1, duration: 0.3 }, 1.4).to(box, { opacity: 0, duration: 0.3 }, 6.4).to({}, { duration: 1 }, 8.2);
progressOf('#d', (p) => {
  const t = p * 8.2;
  const idx = t < 1.4 ? -1 : t > 6.6 ? SHOW.length - 1 : Math.min(SHOW.length - 1, Math.floor(((t - 1.4) / 5.2) * SHOW.length));
  const s = idx < 0 ? 'idle' : SHOW[idx];
  if (s === lastState) return;
  lastState = s;
  brainD.set(s);
  if (idx >= 0) {
    box.querySelector('b').textContent = info[s].label;
    box.querySelector('span').textContent = info[s].note;
  }
});

// =============== C · de lat naar de maan (GSAP) ===============
const R = 9000;
const H0 = 180;
const H1 = 3000;
$('#c svg').innerHTML = `
  <g id="world" transform="translate(800 840)">
    <circle class="earth" cx="0" cy="${R}" r="${R}" vector-effect="non-scaling-stroke"/>
    <line class="lat" x1="-420" y1="${-H0}" x2="260" y2="${-H0}" vector-effect="non-scaling-stroke"/>
    <rect class="bar1" x="-300" y="${-H0}" width="90" height="${H0}" rx="6" vector-effect="non-scaling-stroke"/>
    <circle cx="-255" cy="${-H0 - 30}" r="20" fill="none" stroke="#e9e9ea" stroke-width="3" vector-effect="non-scaling-stroke"/>
    <rect id="bar2" class="bar2" x="60" y="${-H0}" width="90" height="${H0}" rx="6" opacity="0"/>
    <g id="moon" opacity="0"><circle class="moon" cx="105" cy="${-H1 - 170}" r="170"/>
      <circle class="crater" cx="50" cy="${-H1 - 220}" r="32"/><circle class="crater" cx="160" cy="${-H1 - 120}" r="22"/><circle class="crater" cx="130" cy="${-H1 - 250}" r="16"/></g>
  </g>`;
$('#stars').innerHTML = Array.from({ length: 110 }, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 78}%;opacity:${0.35 + Math.random() * 0.65}"></i>`).join('');

const cam = { p: 0 };
const world = $('#world');
const bar2 = $('#bar2');
const render = () => {
  const s = 1 - 0.765 * cam.p;
  const h = H0 + (H1 - H0) * cam.p ** 2;
  world.setAttribute('transform', `translate(800 840) scale(${s})`);
  bar2.setAttribute('y', -h);
  bar2.setAttribute('height', h);
};
render();

const capsC = gsap.utils.toArray('#c .cap');
const tC = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#c', start: 'top top', end: 'bottom bottom', scrub: 0.4 } });
tC.to(cam, { p: 1, duration: 7, ease: 'power1.inOut', onUpdate: render }, 3)
  .to('#bar2', { opacity: 1, duration: 0.4 }, 2.4)
  .to('#c .stage', { backgroundColor: '#05070b', duration: 5 }, 3.5)
  .to('#stars', { opacity: 1, duration: 3 }, 5)
  .to('#moon', { opacity: 1, duration: 1.2 }, 8.4);
const at = [0.2, 3.2, 8.6];
capsC.forEach((cap, i) => {
  tC.fromTo(cap, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 }, at[i]);
  if (i < capsC.length - 1) tC.to(cap, { opacity: 0, y: -24, duration: 0.5 }, at[i + 1] - 0.6);
});
tC.to({}, { duration: 1 }, 10.2);
