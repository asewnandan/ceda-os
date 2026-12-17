import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import { createMeshBrain, MODES } from './meshbrain.js';

// Los voorbeeld: het mesh-brein op een eigen pagina, met knoppen voor de standen.
const readout = document.getElementById('read');
const brain = createMeshBrain(document.getElementById('c'), {
  follow: true,
  layout: (W, H) => ({ scale: Math.min(W * 1.25, H * 2.1), ox: W * 0.62, oy: H * 0.5 }),
  onFrame: ({ N, edges, pulses }) => (readout.innerHTML = `knopen ${N}<br>lijnen ${edges}<br>signalen ${pulses}`),
});

document.querySelectorAll('[data-mode]').forEach((btn) =>
  btn.addEventListener('click', () => {
    brain.setMode(btn.dataset.mode);
    document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  }),
);

window.__brain = { sim: brain.sim, N: brain.N, edges: brain.edges, spinner: brain.spinner, modes: Object.keys(MODES) };
