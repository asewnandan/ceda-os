import 'reveal.js/reveal.css';
import 'reveal.js/theme/black.css';
import './style.css';
import Reveal from 'reveal.js';
import RevealNotes from 'reveal.js/plugin/notes';
import gsap from 'gsap';
import { drawConverge } from './converge.js';

const canvas = document.querySelector('canvas.converge');
const state = { p: 0 };
const draw = () => drawConverge(canvas, state.p);
const play = gsap.to(state, { p: 1, duration: 3.5, ease: 'power2.inOut', onUpdate: draw, paused: true });

const deck = new Reveal({ width: 1280, height: 720, hash: true, plugins: [RevealNotes] });
deck.initialize().then(() => {
  draw();
  const sync = (slide) => {
    if (slide?.id === 'converge') play.restart();
    else play.pause(0);
  };
  deck.on('slidechanged', (e) => sync(e.currentSlide));
  sync(deck.getCurrentSlide());
});
