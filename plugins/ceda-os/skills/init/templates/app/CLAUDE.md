@AGENTS.md

## Workflow

- Branch + PR. Nooit direct op main committen.
  - Uitzondering: triviale fixes (typo, kleine config-wijziging) mogen direct, naar eigen inschatting.
  - Uitzondering: zolang we in een repo (persoonlijke repo) werken zonder release, mag direct op main gewerkt worden. Branch + PR is dan niet verplicht.
- Issue tracking via Planning.md.
- Planning: rolling window. Plan niet te ver vooruit. Werk alleen de eerstvolgende stap(pen) concreet uit.
  - Uitzondering: als een beslissing irreversibel is (architectuur, data-formaat, dependency-keuze, publieke API), denk dan wél verder vooruit en valideer voordat je commit.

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
