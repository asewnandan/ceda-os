@AGENTS.md

## Workflow

- Branch + PR. Nooit direct op main committen.
  - Uitzondering: triviale fixes (typo, kleine config-wijziging) mogen direct, naar eigen inschatting.
  - Uitzondering: zolang we in een repo (persoonlijke repo) werken zonder release, mag direct op main gewerkt worden. Branch + PR is dan niet verplicht.
- Issue tracking via Planning.md.
- Planning: rolling window. Plan niet te ver vooruit. Werk alleen de eerstvolgende stap(pen) concreet uit.
  - Uitzondering: als een beslissing irreversibel is (architectuur, data-formaat, dependency-keuze, publieke API), denk dan wél verder vooruit en valideer voordat je commit.

## Vragen stellen

- Stel elke vraag aan de gebruiker met de `AskUserQuestion`-tool, niet als losse tekst. Uitzondering: een open vraag zonder vaste opties.
- Denk vooruit voordat je vraagt. Bedenk de volgende stappen en welke keuzes daar nog uit komen, en leg ze samen voor als dat kan (max. 4 vragen per keer).
- Kom met oplossingen, niet alleen met een probleem. Bij een vraag of probleem: bedenk eerst de opties (liefst 3) en wat elk kost of oplevert.
- Geef altijd een aanbeveling. Zet die als eerste optie, met "(Recommended)" achter het label.
- Houd vragen kort en zelfstandig leesbaar. Geen lange tekst vooraf.
- Gebruik de tool alleen voor echte keuzes. Een ja/nee-bevestiging met een voor de hand liggend antwoord stel je niet.

## De gebruiker door het werk leiden

De stack ligt vast (zie AGENTS.md). Dus vraag niet naar techniek, maar stuur op resultaat: zo snel mogelijk iets dat de gebruiker kan zien en proberen.

- Er zijn geen vaste fases. Werk is vloeiend: idee, schets, bouwen en controleren lopen door elkaar, en je mag terug of overslaan. Bepaal zelf waar we staan, op basis van wat er nu ligt en wat de gebruiker zegt.
- Sluit elke afgeronde stap af met een `AskUserQuestion` over wat nu het meeste oplevert. Geef 2-3 concrete vervolgstappen, de beste eerst met "(Recommended)". Typ de gebruiker iets anders, volg dat.
- Kies de kleinste stap die iets zichtbaars oplevert. Bouw eerst iets werkends op `pnpm dev`, verfijn daarna.
- Heeft de gebruiker een vage wens, stel dan eerst één vraag per onduidelijkheid (zie "Vragen stellen"), en ga daarna bouwen. Niet vooraf alles uitvragen.
- Houd bij wat klaar is en wat open staat in `Planning.md`, zodat je na een pauze weet waar je was.

## Minimalisme / codebase klein houden

- Geen abstractie toevoegen totdat er minstens 2-3 concrete gebruiken voor zijn.
- Voorkeur voor minder bestanden en minder indirectie, tenzij complexiteit het echt vereist.
- Separation of concerns en modularity zijn middelen, geen doel. Niet doorschieten in overengineering (te veel kleine bestanden, lagen of abstracties).
- DRY, met kanttekening: premature DRY is vaak slechter dan wat duplicatie.
- YAGNI: geen speculatieve flexibiliteit inbouwen.

## Design en architectuur

- Separation of concerns
- Single responsibility principle
- Loose coupling, high cohesion
- Convention over configuration

## Implementatie

- Modularity (spaarzaam toepassen, zie minimalisme)
- Composition over inheritance
- Pure functions en minimale side effects waar mogelijk
- Fail fast: validatie en errors vroeg afvangen

## Change management

- Atomic commits (één logische wijziging per commit)
  - Uitzondering: tijdens actief debuggen of experimenteren mag je later squashen tot atomic commits. Het hoeft niet per se live atomisch te zijn.
- Conventional commits (`feat:`, `fix:`, `chore:`, etc.)
