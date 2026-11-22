# Inspiration 3 — Primer (GitHub), composant DataTable

- **URL** : https://primer.style/product/components/data-table/ · consultée le 2026-11-22 (capture `3-primer-datatable.png`)
- **Nature** : système de design réel (tableaux de l'interface GitHub), documentation avec exemples vivants.
- **Critères** : (1) tableau de données à relire et à agir ligne par ligne ✓ ; (2) bureau ✓ ; (3) densité réglable (condensée / normale / aérée) ✓ ; (4) produit réel ✓.
- **Mesures** : cellule 12 px (mode condensé de la démo) à 14 px, ligne **37 px** en condensé, padding 8 px 12 px, en-tête 12 px / 600, couleur #59636e sur fond #f6f8fa, action de ligne en bouton icône avec nom accessible, état de chargement en squelette.
- **Licence** : Primer est sous licence MIT ; **aucun code repris** pour l'instant. Si un motif l'était plus tard, l'auteur et la licence iraient dans LIVRAISON.md.

## Principes pour ADT
1. **Une densité, choisie pour le travail** : réglage « confortable / compact » (37–44 px) plutôt qu'une ligne unique à 61 px.
2. **Fond d'en-tête discret et texte secondaire contrasté** (#59636e sur #f6f8fa ≈ 5,8:1) : l'en-tête se distingue sans petites capitales pâles (ADT échoue au contraste sur ses intitulés).
3. **Actions de ligne en bouton icône nommé** : ADT le fait déjà (« Modifier la ligne N ») : à garder tel quel, c'est un contrat du scénario.
