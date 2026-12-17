---
paths:
  - "sorties/**"
  - "bac-a-sable/**"
---

# Variantes et livrables

- Seul l'agent `expert-frontend` écrit ici, lancé par `/refonte`. Pas de refonte directe dans la conversation principale.
- La logique métier ne change jamais : `app.js`, ids, attributs `name`, événements, routes. `npm run logique <nom>` doit afficher « logique métier identique » avant chaque commit de refonte.
- Planchers à tenir : contraste AA, `prefers-reduced-motion` respecté, aucune erreur console, pas de débordement en mobile (390 px), tablette (820 px) et bureau (1440 px).
- Une variante approuvée (`approbations/<nom>.json`) n'est jamais modifiée : on ouvre un nouveau tour (`a2`, `b2`…).
