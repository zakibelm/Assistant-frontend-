---
paths:
  - "entrees/**"
  - "approbations/**"
  - "sorties/*/decision.json"
---

# Entrées et traces : jamais à la main

- `entrees/<nom>/` est l'original déposé par l'utilisateur : on le lit, on le copie, on ne le modifie jamais (même pas pour corriger une faute). `outils/garde-fous.cjs` refuse de toute façon l'écriture et le commit.
- `approbations/<nom>*` s'écrit uniquement avec `node outils/approbation.cjs …` (qui exige `--texte`, la réponse de l'utilisateur mot pour mot) ; `sorties/<nom>/decision.json` uniquement avec `node outils/decision.cjs …`. Ces fichiers figent des empreintes : les éditer à la main casse la traçabilité et bloque la livraison.
- Si une empreinte ne correspond plus, ne pas « réparer » le fichier : comprendre ce qui a changé, puis repasser par le point de validation concerné.
- Un refus des garde-fous explique quoi faire : le suivre, ne jamais le contourner.
