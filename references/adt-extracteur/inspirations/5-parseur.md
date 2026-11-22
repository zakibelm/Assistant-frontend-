# Inspiration 5 — Parseur (page d'accueil, schéma document → champs)

- **URL** : https://parseur.com · consultée le 2026-11-22 (capture `5-parseur.png`)
- **Nature** : page commerciale ; le schéma du premier écran montre le principe du produit (zones du document colorées → champs de même couleur).
- **Critères** : (1) extraction de documents vers des champs structurés ✓ ; (2) bureau ✓ ; (3) densité plus faible ~ ; (4) illustration, pas le produit en main ✗ ; (5) ok.
- **Mesures** (fiche de mouvement, skill `reanimate` usage 2, `capture.ts --trigger load --duration 6000`, inspect.json) : 26 animations CSS, toutes **en boucle infinie et linéaires** — flottement du PDF `pdfFloat` 4 000 ms, orbites de cartes 36 000 et 56 000 ms décalées de −9 000 ms, bandeau de logos 172 000 ms, point « ping » 1 000 ms. Le lien document → champs, lui, est **statique** : il passe par la couleur, pas par le mouvement.
- **Licence** : site propriétaire : **rien n'est repris** ; seule la spécification chiffrée ci-dessus est conservée, aucun clone.

## Principes pour ADT
1. **Le lien source → donnée se dit par la couleur et la position, pas par une animation** : une cellule modifiée garde un marqueur de couleur, la ligne garde son fichier source.
2. **Contre-exemple de mouvement** : des boucles infinies (4 s à 172 s) conviennent à une page de vente, pas à un poste de travail ouvert toute la journée. Dans ADT, chaque mouvement a une fin et suit un événement réel (fichier ajouté, résultat reçu, sauvegarde faite).
