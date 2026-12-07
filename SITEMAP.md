# Sitemap docs-site (globaal concept, 7 december 2026)

Uitgangspunt: **builders eerst**. De hele site is Nederlands (technische termen blijven Engels). De positionering is nog niet af, dus dit is een skelet van secties en pagina's, zonder URL-details. Details (URL-map, interne links, redirects) volgen zodra de secties vaststaan.

## Hoe de site er nu uitziet (gecontroleerd in de browser)

- **Home** (`/`): hero "CEDA OS" met twee knoppen (Quickstart, Introductie), een AI-agent-kader en drie kaarten (Quickstart, Introductie, WIP). De header heeft alleen logo, zoeken, thema en GitHub. Er is geen enkele link naar een sectie behalve die kaarten.
- **Secties** zitten alleen in de dropdown linksboven in de sidebar (vier "root"-mappen met een korte beschrijving). Wie op de homepage is, ziet die dropdown niet. Op mobiel zit alles achter één pijltje rechtsboven.
- **Framework** (4 pagina's): Introductie, Architectuur, Matrix, Quickstart. De Introductie bevat een diagram en "een orchestrator-agent doet de rest".
- **Catalogus** (2): Repo's, Community skills.
- **WIP** (1): alleen een placeholder.
- **Roadmap** (1): Nu, Straks, Later.

Wat opvalt: WIP en Roadmap zijn elk een hele sectie met één pagina, en de Quickstart (de belangrijkste actie voor een builder) staat als laatste in Framework.

## Voorstel: drie secties

```
Home
├── Product      voor builders
│   ├── Introductie
│   ├── Quickstart
│   ├── Hoe het werkt        taakverdeling en fases (nieuw)
│   ├── Library
│   └── App
├── Catalogus    bewijs en inspiratie
│   ├── Repo's
│   ├── Status per product   (was Matrix)
│   └── Community skills
└── Method       voor engineers en meelezers
    ├── Waarom zo            (nieuw)
    ├── Opbouw               plugin, skills, MCP, hooks (nieuw)
    ├── Besluiten            (nieuw)
    ├── WIP
    └── Roadmap
```

Wat er verandert ten opzichte van nu:
- **Framework wordt Product.** Quickstart naar voren, Architectuur splitst in Library en App.
- **WIP en Roadmap gaan in Method.** Vier secties worden drie, en de dropdown wordt overzichtelijker.
- **Matrix gaat naar Catalogus**, omdat het een overzicht per product is.
- **Nieuw:** Hoe het werkt, Waarom zo, Opbouw en Besluiten. De inhoud komt uit de plugin-besluiten.

## Home (globaal)

Eén taak per blok, in deze volgorde: hero met één primaire actie (installeren), de taakverdeling (jij beslist het product, CEDA OS de engineering), van idee naar product (de fases), wat je bouwt (Library en App), gemaakt met CEDA OS (leeg tot er een eerste product is), building in public (naar Method), afsluitende actie. De hero-tekst wacht op de positionering.

## Navigatie

- **Header met sectielinks** (Product, Catalogus, Method) op Home en overal, plus een knop "Installeren". Nu ontbreekt dit. `[CHECK]` of fumapress dit als instelling ondersteunt of dat het een eigen component wordt.
- **Sidebar-dropdown** blijft, per sectie. Is dan een tweede manier, niet de enige.
- **Footer:** Roadmap, Besluiten, GitHub.

## Besloten (7 december 2026)

- Builders eerst als hoofdlezer.
- De hele site is Nederlands.
- Sectienaam **Method**.

## Open

- De positionering (en dus de hero-tekst en de volgorde op Home).
- Krijgen engineers een eigen pagina "Bijdragen" onder Method? Hangt af van de naam en rol van die groep.
- Hoeveel van Product moet er zijn voor de eerste versie? De pagina's "Wat zit erin" (skills, MCP, hooks) wachten op de plugin.
