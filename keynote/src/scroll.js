import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { drawConverge } from './converge.js';

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({ autoRaf: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

const title = document.getElementById('title');
title.innerHTML = [...title.textContent].map((c) => `<span class="ch" style="display:inline-block">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
gsap.timeline()
  .from('.ch', { yPercent: 60, opacity: 0, duration: 0.9, stagger: 0.07, ease: 'expo.out' })
  .fromTo('.lead', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, '-=0.3');

// GSAP: pinned scrub, canvas tekent frame op basis van scroll-progress
const canvas = document.getElementById('converge');
const state = { p: 0 };
const draw = () => drawConverge(canvas, state.p);
const caps = gsap.utils.toArray('.cap');

const tl = gsap.timeline({
  scrollTrigger: { trigger: '.pin', start: 'top top', end: '+=300%', scrub: 0.5, pin: '.stage' },
});
tl.to(state, { p: 1, ease: 'none', duration: caps.length, onUpdate: draw }, 0);
caps.forEach((cap, i) => {
  tl.fromTo(cap, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.25 }, i + 0.05);
  if (i < caps.length - 1) tl.to(cap, { opacity: 0, y: -30, duration: 0.25 }, i + 0.7);
});
draw();
window.addEventListener('resize', draw);

gsap.fromTo(
  '.card',
  { opacity: 0, y: 40 },
  { opacity: 1, y: 0, duration: 0.8, stagger: 0.12, ease: 'power2.out', scrollTrigger: { trigger: '.cards', start: 'top 85%' } },
);
