---
paths:
  - "tests/**"
---

# Scénarios de logique

- `tests/<nom>/scenario.cjs` contient un bloc `attentes` qui écrit en clair les parcours critiques (formulaire incomplet refusé, liens d'inscription…). En refonte, il est vérifié sur l'original **et** sur la refonte : écrire une attente qui passe sur l'original avant de toucher à la refonte.
- `tests/<nom>/regressions.cjs` liste des régressions volontaires que le scénario doit bloquer (`npm run preuve <nom>`). Une attente qui ne bloque aucune régression ne prouve rien.
- À l'approbation, le scénario est copié dans `approbations/<nom>-scenario.cjs` et la CI le rejoue : on peut le renforcer, jamais l'affaiblir. Si une refonte ne passe pas, c'est la refonte qu'on corrige.
- `perimetre.json` est obligatoire dès qu'il y a un `serveur.cjs` ; `exemptions.json` écarte un contrôle seulement avec sa raison écrite.
- Les `resultat-*.json` sont régénérés par `outils/logique.cjs` et ignorés par git.
