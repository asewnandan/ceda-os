import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { index: 'index.html', animejs: 'animejs.html', slides: 'slides.html', visuals: 'visuals.html', keynote: 'keynote.html' } } },
});
