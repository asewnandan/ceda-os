import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ParticleAgent } from './particle-agent.tsx';

// De robot uit "Samen": de Particle Agent (staat niet in git, zie README), met ogen bij 'reading'.
export function mountRobot(el) {
  const root = createRoot(el);
  let cur = '';
  const set = (state) => {
    if (state === cur) return;
    cur = state;
    root.render(createElement(ParticleAgent, { state, followCursor: false, className: 'pa' }));
  };
  set('idle');
  return { set };
}
