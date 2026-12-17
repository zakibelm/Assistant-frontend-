---
paths:
  - "sorties/**"
  - "bac-a-sable/**"
  - "creations/**"
---

# Variantes et livrables

- Seul l'agent `expert-frontend` écrit ici, lancé par `/refonte` ou `/creation`. Pas de refonte ni de création directe dans la conversation principale.
- La logique métier ne change jamais : `app.js`, ids, attributs `name`, événements, routes. `npm run logique <nom>` doit afficher « logique métier identique » avant chaque commit (le hook git le rejoue). En création, ce sont les attentes du scénario qui jugent.
- Les fichiers listés dans `tests/<nom>/perimetre.json` restent identiques à l'entrée (`npm run perimetre <nom>`).
- Planchers à tenir : contraste AA, `prefers-reduced-motion` respecté, aucune erreur console, pas de débordement en mobile (390 px), tablette (820 px) et bureau (1440 px).
- Une variante approuvée (`approbations/<nom>.json`) n'est jamais modifiée : on ouvre un nouveau tour (`a2`, `b2`…).
