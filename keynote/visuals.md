# Ontwerpplan keynote (stijl 1: donker instrument)

Gebouwd in `keynote.html` + `src/keynote.js` + `src/keynote.css`. Studies blijven in `visuals.html`.

## Kleur (betekenis, geen decoratie)

| Naam | Hex | Rol |
|---|---|---|
| Grond | `#0f1013` | Achtergrond van elke scène |
| Inkt | `#edebe7` | Tekst en lijnwerk |
| Grafiet | `#34353b` | Hulplijnen, ringen, schaal (afgeleid) |
| Npuls-blauw | `#3D68EC` | CEDA OS: vastgezette kennis, "beslist en legt uit", actief |
| Npuls-oranje | `#DD784B` | De mens: kennis in het hoofd (tacit), "denkt mee, jij beslist" |
| Npuls-groen | `#00AF81` | Stabiel |
| Npuls-geel | `#F4D74B` | De lat |

Leesbaar blauw voor kleine tekst op donker: `#8ea8ff` (afgeleid).

## Type

Geist Variable voor alles, groot en strak (letterspatiëring −0,035em op koppen). Geist Mono alleen voor instrumentaflezingen: positie in de keynote, aantallen, toestanden. Beide lokaal gebundeld, dus offline veilig. Koppen in zinsletters; geen hoofdletterlabels, geen gekleurd woord in een kop: kleur zit in de beelden.

## Layout

```
┌───────────────────────────────────────────────┐
│ CEDA OS                                        │
│ Kop van twee regels          ┌─ beeld ───────┐ │
│ korte toelichting            │  lijnwerk +   │ │
│                              │  het brein    │ │
│                              └───────────────┘ │
│ 05 / 14  Kennis                          ───── │
└───────────────────────────────────────────────┘
```

Tekst links boven, beeld rechts of midden. Eén vaste laag voor het brein die tussen poses beweegt: groot in het midden als het "spreekt", klein rechtsboven als het meekijkt.

## Principes

1. **Eén karakter.** Het brein is de rode draad en reageert per scène (luistert, schrijft kennis op, leest, analyseert, slaapt bij "uitgefaseerd"). Al het andere is rustig lijnwerk.
2. **Lijn, geen vlak.** Vlakken alleen als iets is vastgezet of actief.
3. **Kleur heeft een betekenis** (tabel hierboven).
4. **Elke scène begint waar de vorige stopt.** Poses van het brein worden over de grenzen heen geïnterpoleerd.
5. **Eén beweging.** Alles is gescrubd op scroll en gladgestreken door Lenis; de clicker speelt het stuk tussen twee stops af met één vaste curve.

## Toets tegen de brief

- Donkere grond met één felle accentkleur is een standaardtrek. Hier gekozen door de brief, maar met vier Npuls-kleuren die elk iets betekenen, warme inkt en een particle-karakter.
- Mono voor labels is ook een standaardtrek; hier bewust beperkt tot instrumentaflezingen, zoals op animejs.com.

## Bediening op het podium

Start: `cd keynote && npm run dev`, open `http://localhost:5173/keynote.html`. Offline: `npm run build && npx vite preview`, open `/keynote.html`.

| Toets | Wat |
|---|---|
| → ↓ PageDown spatie Enter | Volgende stop (speelt de animatie af) |
| ← ↑ PageUp | Vorige stop |
| Home / End | Begin / einde |
| F | Volledig scherm |
| B of . | Scherm zwart |
| P | Sprekersnotities in een eigen venster: nu, hierna, tijd en klok, plus knoppen |

48 stops in 14 scènes. Scrollen met trackpad of muis werkt ook; de clicker springt altijd naar de volgende stop. Teksten staan in `keynote.html`, notities en timing per scène in `src/keynote.js` (`DEFS`).
