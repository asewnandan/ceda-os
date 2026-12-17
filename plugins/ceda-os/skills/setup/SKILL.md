---
name: setup
description: Controleert welke gereedschappen voor CEDA-producten op deze machine staan.
disable-model-invocation: true
allowed-tools: Bash(git --version) Bash(gh --version) Bash(node --version) Bash(pnpm --version) Bash(uv --version) Bash(entire --version) Bash(git rev-parse --is-inside-work-tree) Bash(entire status)
---

Controleer welke gereedschappen er zijn. Installeer niets en wijzig niets.

1. Draai per gereedschap de versiecommando's: `git --version`, `gh --version`, `node --version`, `pnpm --version`, `uv --version`, `entire --version`. Draai ze apart, zodat één ontbrekend gereedschap de rest niet blokkeert.
2. Toon een tabel met per gereedschap: gevonden of ontbreekt, en de versie.
3. Staat de huidige map in een git-repo (`git rev-parse --is-inside-work-tree`) en is `entire` gevonden? Draai dan `entire status` en meld of Entire hier "Enabled" is met `cedanl/entire-checkpoints` als checkpoint-remote. Is het niet aan, verwijs dan naar `/ceda-os:init` (nieuw project) of de guide https://cedanl.github.io/.github/guides/entire-cli/ (bestaande repo). Zet het zelf niet aan.
4. Verwijs bij ontbrekende gereedschappen naar de Quickstart op https://asewnandan.github.io/ceda-os/ en stop daar.

Controleer ook niet of `gh` is ingelogd: dat gaat via `gh auth login` en blijft handmatig.
