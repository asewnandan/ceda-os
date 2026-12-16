# Keynote CEDA OS

Scroll-gestuurde keynote met Anime.js, Lenis en een particle-brein. Ontwerpplan en bediening: `visuals.md`. Verhaallijn: `verhaallijn.md`.

```bash
npm install
npm run dev        # http://localhost:5173/keynote.html
npm run build      # statische versie voor op het podium, offline bruikbaar
```

## Ontbrekend bestand: `src/particle-agent.tsx`

Het brein is het component *Particle Agent* van 21st.dev. Het heeft geen licentie en staat daarom bewust niet in git (zie `.gitignore`). Haal het zelf op en zet het in `src/particle-agent.tsx`:

- Het component moet `ParticleAgent` en `PARTICLE_AGENT_STATES` exporteren (zie `src/brain.js`).
- Het demo-gedeelte aan het eind van het bronbestand hoort er niet in.
- Het component gebruikt Tailwind-klassen. In `src/keynote.css` staat een kleine vervanging, dus Tailwind zelf is niet nodig.
- Staan er backticks in het GLSL-gedeelte (`const VERT = \`…\``)? Escape die als `\``, anders faalt de build.

Zonder dit bestand bouwt alleen `index.html`, `animejs.html` en `slides.html`; de keynote en de visuals-studies niet.
