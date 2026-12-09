# ceda-os
AI Assisted Development Kit for building CEDA products. Includes standardized workflows, rules, and tooling.

# Installeren
In Claude Code (2.1.275 of nieuwer):
```
/plugin install ceda-os --marketplace asewnandan/ceda-os
```

# Plugin lokaal testen
```
claude --plugin-dir ./plugins/ceda-os
```
Controleer de plugin en marketplace voor het pushen met `claude plugin validate --strict ./plugins/ceda-os` en `claude plugin validate .`. Verhoog `version` in `plugins/ceda-os/.claude-plugin/plugin.json` bij elke wijziging die gebruikers moeten krijgen.

# License
Apache-2.0, zie [LICENSE](LICENSE).
