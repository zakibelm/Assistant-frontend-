---
paths:
  - "entrees/**"
  - "approbations/**"
  - "sorties/*/decision.json"
---

# Entrées et traces : jamais à la main

- `entrees/<nom>/` est l'original déposé par l'utilisateur : on le lit, on le copie, on ne le modifie jamais (même pas pour corriger une faute).
- `approbations/<nom>*.json` s'écrivent uniquement avec `node outils/approbation.cjs …` ; `sorties/<nom>/decision.json` uniquement avec `node outils/decision.cjs …`. Ces fichiers figent des empreintes : les éditer à la main casse la traçabilité et bloque la livraison.
- Si une empreinte ne correspond plus, ne pas « réparer » le fichier : comprendre ce qui a changé, puis repasser par le point de validation concerné.
