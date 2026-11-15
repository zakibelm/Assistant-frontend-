# Livraison : demo

**Comparaison interactive** : [`references/demo/comparaison.html`](../../references/demo/comparaison.html)

Direction appliquée : variante A « Carnet de planification » (papier gris `#f1f2ef`, feuille `#fafaf8`, encre `#1b1d1c`, accent brique `#b03c0d` ; Literata pour le titre du hero, Atkinson Hyperlegible Next pour le texte), option 2A (textes creux du hero et des fonctionnalités réécrits sobrement), option 3A (coches qui se dessinent, en CSS et SVG, sans bibliothèque).

## Avant / après

| Taille | Avant | Après |
| --- | --- | --- |
| Mobile 390 × 844 | `references/demo/avant-mobile.png` | `references/demo/apres-mobile.png` |
| Tablette 820 × 1180 | `references/demo/avant-tablette.png` | `references/demo/apres-tablette.png` |
| Bureau 1440 × 900 | `references/demo/avant-bureau.png` | `references/demo/apres-bureau.png` |

## Notes Lighthouse

D'après `references/demo/lighthouse-avant.json` et `references/demo/lighthouse-apres.json`.

| Note | Avant | Après |
| --- | --- | --- |
| Mobile · Performance | 100 | 100 |
| Mobile · Accessibilité | 83 | 100 |
| Mobile · Bonnes pratiques | 96 | 100 |
| Mobile · SEO | 90 | 100 |
| Bureau · Performance | 100 | 100 |
| Bureau · Accessibilité | 91 | 100 |
| Bureau · Bonnes pratiques | 96 | 100 |
| Bureau · SEO | 90 | 100 |

Échecs relevés avant : erreur dans la console du navigateur (404 sur `/favicon.ico`), contrastes insuffisants, cibles tactiles trop petites (mobile), pas de meta description. Après : aucun échec, en mobile comme en bureau.

## Contrôles

- **Console** : aucune erreur ni aucun avertissement, aux trois tailles (`references/demo/apres-controle.json`).
- **Débordement horizontal** : aucun aux trois tailles (largeur du contenu égale à la largeur de l'écran : 390, 820, 1440).
- **Logique métier** (`node outils/logique.cjs demo`) : « logique métier identique », après chacune des 4 passes et après chaque série de corrections. `app.js` est inchangé, ainsi que les `onclick`, les ids et les champs `nom`, `email` et `message`.
- **Clavier et mouvement** : le focus est visible sur chaque élément atteint avec Tab (contour brique de 2 px). Avec `prefers-reduced-motion: reduce`, aucune animation ne tourne et les coches s'affichent dans leur état final.
- **Relecture indépendante** (`impeccable-finish-reviewer`) : disposition « fix » au 1er tour, avec 6 corrections, toutes résolues au verdict. Disposition finale « ship », qui porte sur ces 6 corrections et non sur une nouvelle relecture complète. Corrections appliquées :
  1. `border-radius` retiré de la règle globale `:focus-visible`, pour que les champs gardent leur arrondi de 8 px au focus ;
  2. `::selection` en brique éclaircie (`#f2d3c4`, encre à 12:1), `caret-color` et `accent-color` sur l'accent ;
  3. compteur de l'aperçu « 3 sur 4 » remplacé par « 4 tâches », qui ne dépend pas de la progression des coches ;
  4. espaces insécables dans « 24 heures sur 24 », « 0 € », « 19 € », « 49 € » et la meta description ; `text-wrap: pretty` sur `.card p` ;
  5. carte Pro : bordure de 1 px et anneau `box-shadow` de 1 px, pour supprimer le décalage d'un pixel ;
  6. courbe du tracé des coches : `cubic-bezier(0.16, 1, 0.3, 1)`.

## Changements par passe

1. **Hiérarchie et typographie** (commit `ba668a9`) :
   - balisage sémantique : `header`, `nav`, `main`, sections titrées, `article`, `footer`, lien d'évitement « Aller au contenu » ;
   - formulaire : libellés associés aux champs, `#form-status` en `role="status"` ;
   - textes : badge « Nouveau ✨ », emojis et texte en dégradé retirés, titre du hero et fonctionnalités réécrits (option 2A), meta description ajoutée ;
   - typographie : Literata pour le titre du hero, Atkinson Hyperlegible Next pour le texte, échelle de tailles, longueurs de ligne bornées (14ch pour le titre, 46ch pour le chapô).
2. **Espacement** (commit `5ea4d49`) :
   - espacements sur une grille de 4 px ;
   - gouttière de 16 px en mobile et de 32 px dès la tablette ;
   - sections espacées de 64 px en mobile, 88 px dès la tablette ;
   - marges remplacées par des `gap` ;
   - boutons et champs d'au moins 44 px de haut.
3. **Couleurs** (commit `09fb304`) :
   - palette « carnet » ;
   - dégradés violets, halos et ombres lourdes retirés ;
   - états de survol et de focus visibles ;
   - contrastes : texte entre 4,8:1 et 16:1, blanc sur brique à 6:1, bords des champs à 3,25:1.
4. **Mouvement** (commit `3b1c6f3`) :
   - un seul effet fort : dans l'aperçu du hero, les trois coches se dessinent l'une après l'autre, puis chaque tâche se barre, une seule fois ;
   - pulsation de la formule Pro et agrandissement des boutons retirés ;
   - transitions d'état de 150 ms ;
   - sous `prefers-reduced-motion: reduce`, état final affiché sans animation.
5. **Corrections** :
   - corrections responsive (commit `5c32b4f`) : polices hébergées avec la page au lieu de la feuille Google Fonts qui bloquait l'affichage, ce qui ramène la performance mobile à 100 ; icône SVG intégrée à la page, qui supprime le 404 sur `/favicon.ico` ; bloc contact aligné à gauche sur la grille ;
   - corrections de relecture (commit `04e315e`) : les 6 points listés ci-dessus.

## Paquets ajoutés

| Paquet | Version | Licence | Usage |
| --- | --- | --- | --- |
| aucun paquet npm | | | |

Polices hébergées avec la page, dans `sorties/demo/polices/`. Ce sont des fichiers woff2 limités aux caractères latins ; le détail est dans `polices/LICENCES.txt`.

| Police | Fichier | Licence | Usage |
| --- | --- | --- | --- |
| Atkinson Hyperlegible Next (fichier variable, graisses 400 à 600) | `atkinson-hyperlegible-next-latin.woff2` | SIL OFL 1.1 | texte |
| Literata (400) | `literata-latin.woff2` | SIL OFL 1.1 | titre du hero |

## Système de design

Voir [`sorties/demo/DESIGN.md`](DESIGN.md) (rédigé par `impeccable-documenter`).

## Points restants

- **Plafond non atteint** (relevé par le relecteur) : le langage « carnet » (lignes réglées, cases, coches) s'arrête après le hero. Les fonctionnalités, les tarifs et le contact restent sobres mais génériques. Piste pour une prochaine itération : prolonger ce vocabulaire dans les sections suivantes, sans ajouter de second effet fort.
- **Double rôle de la brique** (signalé par le documenteur) : l'accent `#b03c0d` sert à la fois aux actions et aux états fonctionnels (focus, curseur des champs, `accent-color`, icône de l'onglet). Une couleur distincte pour le focus serait à étudier si la marque se précise.
- **Navigation** : les liens pointent vers des ancres de la page. Le logo et « Accueil » sont restés en `href="#"`, comme dans l'original. Ils renvoient en haut de la page, ce qui fonctionne mais n'est pas une vraie destination.
- **Logique métier** : aucun doute. `startTrial()` ouvre toujours une `alert()` et `choosePlan()` écrit dans la console, comme dans l'original ; ce comportement n'a pas été touché.
