---
paths:
  - "outils/**"
  - "package.json"
  - ".github/workflows/**"
---

# Règles pour les outils de l'atelier

- Les outils font partie de **la solution** : une modification se fait sur la branche principale, dans un commit séparé, puis se récupère dans une branche `travaux/<nom>` avec `git merge`. Jamais l'inverse.
- CommonJS (`.cjs`), Node 22 (`.nvmrc`). Les fonctions partagées (arguments, tailles d'écran, serveur statique, empreintes) sont dans `outils/commun.cjs` : les réutiliser, ne pas les recopier.
- Aucune nouvelle dépendance sans raison forte : les seules prévues sont Playwright, Lighthouse et axe-core, à des versions figées par `package-lock.json`.
- Toute fonction pure ajoutée ou modifiée a un test dans `outils/tests/*.test.cjs` (`node --test`, sans navigateur). `npm test` doit passer avant le commit.
- Un nouvel outil a son script dans `package.json` et une ligne dans l'arborescence de `CLAUDE.md`. S'il fait un contrôle, `outils/ci.cjs` le rejoue, pour que `npm run ci` et GitHub Actions restent la même chose.
- Messages et commentaires en français.
