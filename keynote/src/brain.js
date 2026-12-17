import { createMeshBrain } from './meshbrain.js';

// De vaste brein-laag van de keynote: een canvas in #brain; poses (positie, schaal, zichtbaarheid) regelt keynote.js.
export function mountBrain(el, { state = 'idle', followCursor = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'pa';
  el.append(canvas);
  const brain = createMeshBrain(canvas, { buildOnShow: true, isVisible: () => el.style.visibility !== 'hidden' });
  brain.set(state, followCursor);
  return { set: brain.set };
}
