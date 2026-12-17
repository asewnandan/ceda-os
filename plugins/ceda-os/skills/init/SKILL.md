---
name: init
description: Zet een nieuw CEDA-product op. Vraagt type en startpunt, en legt de CEDA OS-laag aan.
disable-model-invocation: true
---

Zet een product op. Werk stap voor stap en gebruik voor elke keuze `AskUserQuestion` met vaste opties.

1. **Controleer of er al een init is.** Bestaat `.ceda-os.json` in de huidige map, lees het, meld het type en stop. Overschrijf niets.
2. **Controleer de gereedschappen.** Draai `git --version`, `node --version`, `pnpm --version` en `gh --version`. Ontbreekt er één, verwijs naar `/ceda-os:setup` en stop. Draai ook `gh auth status`: is `gh` niet ingelogd, meld dan dat stap 11 (repo aanmaken) zal falen en verwijs naar `gh auth login`, dat de gebruiker zelf doet. Stop daar niet.
3. **Vraag het type.** Opties: Library, App, Developer Tool. Is het niet App, meld dat dit type nog niet beschikbaar is en stop.
4. **Vraag Greenfield of Brownfield.** Is de huidige map leeg of geen git-repo, zet Greenfield als eerste optie met "(Recommended)". Anders Brownfield. Is het Brownfield, meld dat dit nog niet beschikbaar is en stop.
5. **Vraag de projectnaam** in gewone tekst (kebab-case). De nieuwe map komt in de huidige map. Bestaat die al, stop.
6. **Draai de generator** in de huidige map, met precies deze vlaggen. Alle keuzes zijn vast, dus er mag geen vraag opduiken. Toont hij toch een vraag, stop dan en meld wat er stond.

   ```bash
   pnpm create better-t-stack@latest <naam> \
     --frontend tanstack-router --backend hono --runtime node --api orpc \
     --auth none --payments none --database sqlite --orm drizzle --db-setup none \
     --package-manager pnpm --git --install \
     --web-deploy docker --server-deploy docker \
     --addons biome lefthook turborepo --examples none
   ```

7. **Leg de CEDA OS-laag aan** in de nieuwe map, met bestanden uit `${CLAUDE_PLUGIN_ROOT}/skills/init/templates/app/`:
   - `AGENTS.md` naar de root.
   - `CLAUDE.md` naar de root. Het importeert `AGENTS.md` (`@AGENTS.md`), want zodra er een `CLAUDE.md` is leest Claude Code alleen dat bestand.
   - `.ceda-os.json` naar de root.
   - `ci.yml` naar `.github/workflows/ci.yml`.
   - Vervang `README.md` door een korte versie: de projectnaam als titel, één zin wat het is, en onder "Starten" de regels `pnpm install` en `pnpm dev`.
8. **Zet het thema** met de shadcn-CLI, vanuit `apps/web` (daar staat de `components.json`). Dit past alleen de kleuren, radius en lettertypen aan in `packages/ui/src/styles/globals.css`. Voorlopig het tweakcn-thema "Apple Liquid Glass"; een ander thema is een andere URL.

   ```bash
   cd apps/web && pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/cmr2flrsp000304ih46yj4y1b -y
   ```

9. **Installeer twee skills voor de app** in de nieuwe map, met de `skills`-CLI (project-scope, werkt zonder vragen). Dat zet ze in `.claude/skills/` en schrijft `skills-lock.json` met de vastgezette versie. Gebruik niet de `skills`-addon van de generator: die herschrijft `package.json` en negeert een onbekende skillnaam zonder foutmelding.

   ```bash
   pnpm dlx skills@latest add vercel-labs/agent-skills \
     --skill web-design-guidelines vercel-composition-patterns -a claude-code -y
   ```

   De CLI waarschuwt dat skills met volledige agent-rechten draaien. Meld dat aan de gebruiker en noem de twee namen.
10. **Maak Biome groen en controleer.** De generator schrijft code die Biome niet goedkeurt. Los dat eenmalig op in de nieuwe map:
   - Voeg `"!packages/ui/src/components"` en `"!**/env.ts"` toe aan `files.includes` in `biome.json`. De shadcn-code is niet van ons en `env.ts` wordt bij elke `pnpm dev` door varlock opnieuw gegenereerd.
   - Draai `pnpm biome check --write --unsafe`. Dat formatteert alles en fixt de ongebruikte variabele in `apps/web/src/routes/__root.tsx`. Gebruik `--unsafe` alleen hier, op verse generator-code.
   - Draai daarna `pnpm biome check`, `pnpm check-types` en `pnpm build`. Meld per commando of het slaagde, met de fout als het niet slaagde. Zeg niet dat het werkt als een commando faalde.
11. **Maak de repo aan in de GitHub-org `cedanl`.** Elk init-project hoort in `cedanl`: daardoor valt het onder de werkafspraak voor Entire en heeft het meteen een `origin`. Een repo aanmaken is zichtbaar voor anderen, dus vraag eerst met `AskUserQuestion`: "Repo `cedanl/<naam>` aanmaken?" met opties Private (Recommended), Public en Nu niet. Kies de gebruiker Nu niet, sla deze stap over en meld dat Entire dan buiten de werkafspraak valt.
   - Draai in de nieuwe map: `gh repo create cedanl/<naam> --private --source . --remote origin` (of `--public`). Gebruik niet `--push`: er is nog niets gecommit.
   - Mislukt het (niet ingelogd met `gh auth login`, geen rechten in `cedanl`, naam bestaat al), toon dan de foutmelding en ga door. Maak geen repo onder een andere eigenaar.
12. **Zet Entire aan** in de nieuwe map. Dit is een vaste keuze, geen vraag: elk init-project legt zijn AI-sessies vast in de centrale CEDA-repo (werkafspraak: https://cedanl.github.io/.github/werkafspraken/entire/).
   - Bestaat `entire-setup` (devcontainer)? Draai dat in de projectmap. Anders, bestaat `entire` (`command -v entire`)? Draai:
     ```bash
     entire enable -y --agent claude-code
     entire configure --checkpoint-backend branch --checkpoint-remote github:cedanl/entire-checkpoints
     printf '/.entire/\n/.claude/settings.local.json\n' >> .git/info/exclude
     ```
   - Bestaat geen van beide, meld dan dat Entire niet is aangezet en verwijs naar de guide (https://cedanl.github.io/.github/guides/entire-cli/). Ga door met de volgende stap en zeg niet dat het aan staat.
   - Controleer met `entire-setup --check` of `entire status`. Het moet "Enabled" tonen met `cedanl/entire-checkpoints` als checkpoint-remote. Toon de volledige uitvoer en meld bij een fout de melding. Verzin geen omweg.
   - Commit `.entire/` en `.claude/settings.local.json` nooit. Draai `entire disable` niet.
13. **Commit niet.** Stel een commit-message voor in Conventional Commits-formaat en wacht op de gebruiker.
