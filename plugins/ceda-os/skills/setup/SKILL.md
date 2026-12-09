---
name: setup
description: Controleert welke gereedschappen voor CEDA-producten op deze machine staan.
disable-model-invocation: true
allowed-tools: Bash(git --version) Bash(gh --version) Bash(node --version) Bash(pnpm --version) Bash(uv --version)
---

Controleer welke gereedschappen er zijn. Installeer niets en wijzig niets.

1. Draai per gereedschap de versiecommando's: `git --version`, `gh --version`, `node --version`, `pnpm --version`, `uv --version`. Draai ze apart, zodat één ontbrekend gereedschap de rest niet blokkeert.
2. Toon een tabel met per gereedschap: gevonden of ontbreekt, en de versie.
3. Verwijs bij ontbrekende gereedschappen naar de Quickstart op https://asewnandan.github.io/ceda-os/ en stop daar.

Controleer ook niet of `gh` is ingelogd: dat gaat via `gh auth login` en blijft handmatig.
