# Planning

## Nu: docs-site stabiel
Doel: een stabiel skelet dat makkelijk te lezen is voor de externe meekijker, makkelijk uit te breiden is en live staat op GitHub Pages.

1. [ ] **Skelet snoeien.** Nu te veel info en random pagina's.
   - Sitemap kiezen. Kandidaten: Framework · Catalogus · Voortgang (WIP + Roadmap samen), of zoals nu opgeschoond. Tabs in de sidebar blijven.
   - `framework/index` inkorten (98 regels). Matrix parkeren tot er inhoud is.
   - Catalogus als één tabel: repo, producttype, tech stack, gemaakt met CEDA OS. Alleen relevante repo's, community skills als link. Overig en GitLab-mirrors eruit.
   - Roadmap-pagina en deze planning niet dubbel bijhouden: PLANNING.md is de bron.
2. [ ] **Hero kiezen.** Spike staat op `/spike` (3 varianten in tabs: idee naar product, agent-sessie, typografie). Daarna dubbeling met de Introductie oplossen (agent-box, kaarten) en `spike.tsx` plus het CSS-blok "Hero spike" verwijderen.
3. [ ] **Styling nalopen.**
   - Al gedaan: Npuls-kleuren via `--color-fd-*` (light blauw, dark geel), notebook-layout op volle breedte, Geist en JetBrains Mono via Google Fonts, aurora-hero en flow-animaties in pure CSS met reduced-motion, tijdelijk logo.
   - Open: afgeleide dark-waarden en pay-off laten goedkeuren. Fontlicenties (General Sans, Cooper Light BT) uitzoeken, Geist is een tijdelijke keuze. Definitief logo. Fonts nu van Google CDN: zelf hosten overwegen (privacy). Dark mode en mobiel van hero en IdeaFlow in de browser checken. Pre-existing `tsc`-fout in `src/pages/_layout.tsx` (`lang`).
4. [ ] **Regels vastleggen.** Drie paginatypes (concept, tutorial, besluit) met vaste vorm. Status-label per pagina (experimenteel, beta, stabiel). Budgetregel: standaard Fumadocs en tokens, custom design alleen in de hero (en IdeaFlow met reden). Opnemen in CLAUDE.md.
5. [ ] **Build, deploy en linkcheck** op GitHub Pages. De link-validation plugin werkt niet met `basePath`, dus handmatig.

### Parallel, klein: validatie plugin-keuze
Onomkeerbaar, dus valideren voor je bouwt. Check overlap met `cedanl/ceda-skills-library`. Orca uitzoeken (overlapt het met onze orchestrator en plugin-first?). Uitkomst als eerste besluit vastleggen.

## Daarna (richting, nog niet uitwerken)
- **Plugin MVP:** orchestrator en een minimale set bouwstenen, installeerbaar als Claude Code plugin.
- **Docs invullen:** Quickstart per OS (open: levert Orca Git mee, Windows native of WSL, controleert de orchestrator tools), `components/` (skills, MCP's, hooks, agents), Developer Tool-architectuur, matrix en stabiliteit, besluiten.
- Uitgangspunt: CEDA OS bouwt voort op software fundamentals en vervangt ze niet.

## Gedaan
- [x] Repo public maken en GitHub Pages inschakelen
- [x] fumapress docs-site in `docs/`
- [x] ci/cd: Pages-deploy via GitHub Actions
- [x] Docs-site in 3 secties (Framework, WIP, Roadmap) en Catalogus gebouwd
- [x] Aurora-hero als landingspagina

## Icebox

### Docs-site
- overview product types
- live plot products
- live plot stability of products
- `llms.txt` per pagina als Markdown behouden (staat al)

### Platform
- algemene npm package naast de plugin
- plugins, MCP's, skills, hooks

### Fundamenten
- must have starter kit & software fundamentals
- decoupled components
- branding ceda naar design system of tokens
- richtlijn: KISS
