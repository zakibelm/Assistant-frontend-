# Inspiration 1 — AG Grid, démonstration « High-Performance Data Grid »

- **URL** : https://www.ag-grid.com/example/ · consultée le 2026-11-22 (Playwright, 1440×900, capture `1-aggrid-demo.png`)
- **Nature** : produit réel (démonstration en direct d'une grille de données éditable), pas une maquette.
- **Critères** : (1) même tâche — relire et corriger un grand tableau ✓ ; (2) bureau, personnel de bureau ✓ ; (3) densité comparable (22 colonnes, défilement horizontal) ✓ ; (4) produit réel ✓ ; (5) rien de contraire au brief.
- **Mesures** (styles calculés) : cellule 14 px / 500, ligne **42 px**, padding horizontal 15–16 px, en-tête de colonne 14 px / 500 sans capitales, case à cocher et numéro de ligne figés à gauche, fond de ligne #ffffff / alternance quasi invisible.
- **Licence** : la grille est sous licence MIT (édition Community) ; **rien n'est repris** : ni code, ni thème, ni police. Observation et mesures seulement.

## Principes pour ADT
1. **Ligne de 40–44 px, texte de cellule à 14 px** : ADT est à 61 px par ligne et 10–13 px de texte ; on double le nombre de lignes visibles sans perdre la lisibilité.
2. **Colonnes d'identité figées à gauche** (Nº, Tournée) pendant le défilement horizontal des 17 champs, et la colonne d'action figée à droite (déjà présente dans ADT).
3. **En-têtes en casse normale, même taille que les cellules** : pas de petites capitales espacées à 10 px.
