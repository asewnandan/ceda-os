import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ParticleAgent, PARTICLE_AGENT_STATES } from './particle-agent.tsx';

export const STATES = PARTICLE_AGENT_STATES;

export function mountBrain(el, { state = 'idle', followCursor = false } = {}) {
  const root = createRoot(el);
  let key = '';
  const set = (next, follow = false) => {
    const k = `${next}:${follow}`;
    if (k === key) return;
    key = k;
    root.render(createElement(ParticleAgent, { state: next, followCursor: follow, className: 'pa' }));
  };
  set(state, followCursor);
  return { set };
}
