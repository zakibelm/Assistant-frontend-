---
name: rendu-startup
description: Doctrine visuelle de l'atelier - le niveau d'une grande startup du marché, moderne, colorée, dynamique et animée. Fixe des CIBLES (système de couleurs primaire / secondaire / expressive, typographie d'affichage, composition, profondeur, mouvement, ergonomie des tâches) et l'emporte sur unslop, hallmark et le craft-floor d'impeccable pour la couleur, les graisses, les dégradés et les ombres. À lire avant toute direction, toute variante et toute refonte.
---

# Rendu startup

Les autres skills disent surtout ce qu'il ne faut pas faire. Une page peut n'avoir aucun défaut et rester grise, plate et oubliable : c'est exactement ce que l'atelier livrait (9 directions sur 9 en « fond gris pâle + cartes blanches + un accent »). Cette doctrine dit **ce qu'on vise**.

**Priorité.** En cas de conflit sur la couleur, les graisses, les dégradés, les ombres colorées ou l'alternance clair / sombre, cette doctrine l'emporte sur `unslop` (« un seul accent », graisses 400/500, aucun dégradé), `hallmark` et `impeccable/reference/craft-floor.md`. Pour tout le reste (contraste, accessibilité, logique métier, performance), leurs règles et celles de l'agent tiennent.

On reprend des **principes** observés chez les meilleures équipes produit (démo comme héros, typographie d'affichage, profondeur par la lumière, défilement qui raconte), **jamais** une marque, ses couleurs, ses illustrations ou sa mise en page.

## 1. La barre : le test des trois secondes

Sur le premier écran, mobile comme bureau, un inconnu doit :
1. **comprendre** ce qu'est le produit (un titre concret, pas un slogan) ;
2. **voir** le produit lui-même (démo, interface, résultat chiffré, pas une illustration décorative) ;
3. **savoir quoi faire** : une seule action principale, évidente.

Et il doit en retenir **une image** : la combinaison de couleurs, le titre, ou le moment signature.

## 2. Couleur : un système, pas un accent

Format et contrôles : `outils/couleurs.cjs` (appelé par `outils/directions.cjs`).

- **Primaire** : la marque. Action principale, sélection, titres forts, section sombre. Chroma OKLCH ≥ 0,08.
- **Secondaire** : une vraie seconde couleur, de teinte distincte (écart ≥ 30°, idéalement 90-180°). Données, puces, illustrations, action secondaire, moments de surprise.
- **Expressive** (facultative) : une troisième teinte rare (graphiques, signature, état « en direct »).
- **Neutres teintés** : le fond et les surfaces tirent vers la primaire ou la secondaire (crème chaude, bleu nuit, gris lilas). Jamais un gris mort `#f5f5f5`.
- **Proportions écrites** : par exemple 60 neutres / 30 primaire / 10 secondaire + expressive, en disant où chaque couleur apparaît. Une palette sans proportions se dilue en gris.
- **Rythme clair / sombre** : au moins une section (ou un volet) en `panneau` sombre sur une page claire, ou l'inverse. Le contraste de valeur donne du relief à toute la page.
- **Dégradé signature autorisé**, entre deux couleurs de la palette, avec un rôle : halo derrière la démo, maillage du héros, lumière d'une carte. Opacité maîtrisée (20-40 %), jamais derrière du texte courant. Le dégradé violet → bleu par défaut reste refusé.
- **Ombres colorées autorisées** quand elles viennent de la primaire (`0 30px 60px -30px <primaire>aa`) : elles posent la démo dans la lumière.
- **La couleur dans les données** : les graphiques utilisent primaire, secondaire et expressive. Un graphique gris avec une barre colorée est un reste de « un seul accent ».

Harmonies qui fonctionnent (à adapter, jamais à copier) : indigo × corail, nuit × citron, vert forêt × abricot, bleu encre × rose saumon, terracotta × sarcelle, prune × moutarde.

## 3. Typographie : une voix d'affichage

- **Titres** : une police qui a du caractère (grotesque expressive, serif d'affichage, sans à chasse étroite…). Les polices par défaut (Inter, Roboto, Manrope, DM Sans, Plus Jakarta, Poppins, Montserrat…) sont refusées en titre par les outils. Le texte courant peut rester sobre.
- **Échelle franche** : héros bureau 64-96 px, mobile 40-52 px ; rapport titre / texte ≥ 2,5 au bureau. Graisses 600-800 permises pour l'affichage, approche serrée (-0,02 à -0,04 em), interligne 0,95-1,1.
- **Un mot qui porte la couleur** : dans le titre, le mot-clé en primaire (pas de texte en dégradé).
- **Chiffres** : tabulaires, grands, en police d'affichage ou mono : un chiffre bien posé vaut une illustration.

## 4. Composition

- **Le produit est le héros** : démo manipulable, interface réelle mise en scène (légère perspective, ombre colorée, halo), ou résultat chiffré. Pas d'image de stock décorative.
- **Grilles variées** : bento aux tailles inégales, colonnes asymétriques, une rangée pleine largeur. Trois cartes identiques côte à côte ne sont jamais la structure d'une section.
- **Densité qui respire** : alterner sections denses (preuves, données) et sections aérées (une phrase, un chiffre). Pas de vide mort : un aplat uni sur plus de la moitié du premier écran est refusé par `outils/qualite.cjs`.
- **Profondeur** : trois niveaux au plus (fond, surface, élément en avant), portés par la lumière (halo, ombre colorée), pas par des bordures partout.
- **Matière** : quand le produit le permet, de vraies images (photos, captures du produit, illustrations générées avec Higgsfield ou Atlas Cloud si connectés, dans la palette), un grain léger sur les grands aplats sombres, des icônes d'une seule bibliothèque (lucide).

## 5. Mouvement : la page répond

Recettes et règles vérifiables : skill `motion-site` (GSAP, ScrollTrigger, SplitText, Flip, Lenis). Le vocabulaire attendu :
- **Entrée** du premier écran en moins de 1,2 s : titre par lignes masquées, puis texte, actions, démo qui monte dans sa lumière.
- **Défilement qui raconte** : un moment épinglé et lié au défilement (la démo se construit, un chiffre roule, une liste se range avec Flip).
- **Profondeur au survol** (souris) : la carte se soulève, son ombre colorée s'allonge, sa lumière suit le pointeur ; au toucher, retour en moins de 100 ms (`scale: .97`).
- **Changements d'état visibles** : ce qui vient de changer attire le regard (Flip, fondu de couleur, compteur).
- **Ambiance discrète** : halo qui respire lentement, ruban de logos, point « en direct » : jamais sur le contenu qu'on lit.
- Ressorts et courbes expo-out (`power3.out`, `expo.out`), pas de `linear` ni de rebond gadget. Mouvement réduit : état final direct.

## 6. Ergonomie : partir des tâches

Le brief donne les **tâches principales** et leur fréquence. Elles décident de la page :
- la tâche n°1 est **à un geste** depuis le premier écran ;
- **une seule action principale** par écran (primaire pleine) ; la seconde est en secondaire ou en contour, les autres en lien ; jamais quatre boutons de même poids côte à côte ;
- cibles ≥ 44 px, actions principales dans la zone du pouce sur mobile ;
- chaque action donne un retour visible (état, message, mouvement) ;
- les états vides, d'erreur et de chargement sont dessinés, pas laissés au navigateur ;
- dans une application : la navigation ne dépasse pas 7 entrées visibles ; badges et étiquettes seulement quand ils changent une décision (un badge « Démo » sur chaque carte est du bruit : une seule bannière suffit).

## 7. Ce qui reste refusé

Dégradé violet → bleu par défaut, texte en dégradé, emoji en guise d'icônes, verre dépoli partout, halos sur chaque élément, curseur personnalisé, écran de chargement, carrousel automatique, cartes identiques comme structure, contenu illisible pendant qu'il bouge.

## 8. Contrôles

- `node outils/directions.cjs <nom>` : palette en système (primaire + secondaire distinctes, contrastes AA, proportions), police de titre non générique, et chaque direction rendue en **premier écran** pour être jugée sur écran.
- `node outils/qualite.cjs <nom> <cible>` : sur le rendu réel, part de couleur ≥ 6 %, au moins 2 familles de teintes, moins de 60 % d'aplats unis, rapport titre / texte, police du titre, mouvement au chargement ; plus la **critique notée** de l'agent `critique-qualite` (6 critères, moyenne ≥ 4, aucun sous 3). Bloquant en CI pour toute nouvelle livraison.
