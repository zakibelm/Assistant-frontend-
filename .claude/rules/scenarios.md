---
paths:
  - "tests/**"
---

# Scénarios de logique

- `tests/<nom>/scenario.cjs` contient un bloc `attentes` qui écrit en clair les parcours critiques (formulaire incomplet refusé, liens d'inscription…). Il est vérifié sur l'original **et** sur la refonte : écrire une attente qui passe sur l'original avant de toucher à la refonte.
- `tests/<nom>/regressions.cjs` liste des régressions volontaires que le scénario doit bloquer (`npm run preuve <nom>`). Une attente qui ne bloque aucune régression ne prouve rien.
- Ne jamais affaiblir une attente pour faire passer une refonte : c'est la refonte qu'on corrige.
- Les `resultat-*.json` sont régénérés par `outils/logique.cjs` et ignorés par git.
