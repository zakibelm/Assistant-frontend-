---
name: Dept achat
description: Cockpit d'achats départementaux, lavande et nuit, opaque et calme, où chaque chiffre dit d'où il vient.
colors:
  accent: "#5b3fe8"
  accent-fort: "#4c33c9"
  action-fin: "#087466"
  lavande: "#ece8ff"
  lavande-survol: "#ddd6ff"
  menu-debut: "#111437"
  menu-fin: "#3b2479"
  nuit: "#161a45"
  sur-menu: "#eeebff"
  accent-menu: "#b9b0ff"
  positif: "#047a64"
  positif-doux: "#e6f6f1"
  serie: "#0d9488"
  cyan: "#0891b2"
  cyan-texte: "#0e7490"
  negatif: "#be1e45"
  negatif-doux: "#fdecef"
  serie-negatif: "#e0345a"
  traitement: "#7a4510"
  traitement-doux: "#fff7db"
  traitement-point: "#d97706"
  encart: "#0d5c63"
  accent-encart: "#b9f5e6"
  fond: "#f4f3fd"
  surface: "#ffffff"
  encre: "#17152e"
  encre-2: "#55536b"
  filet: "rgb(23 21 46 / 0.1)"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  chiffre-cle:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  chiffre-kpi:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "DM Sans, system-ui, -apple-system, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.625
  body-sm:
    fontFamily: "DM Sans, system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "DM Sans, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: "DM Sans, system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  sm: "8px"
  md: "12px"
  carte: "16px"
  menu: "24px"
  full: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  gouttiere-mobile: "12px"
  gouttiere-tablette: "24px"
  gouttiere-bureau: "32px"
components:
  button-action:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  button-action-hover:
    backgroundColor: "{colors.accent-fort}"
  button-sombre:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  button-sombre-hover:
    backgroundColor: "{colors.menu-fin}"
  button-contour:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "40px"
  button-contour-hover:
    backgroundColor: "{colors.lavande}"
  segment-actif:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "36px"
  segment-repos-hover:
    backgroundColor: "{colors.lavande}"
    textColor: "{colors.encre}"
  etiquette-lavande:
    backgroundColor: "{colors.lavande}"
    textColor: "{colors.accent-fort}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  etiquette-lavande-hover:
    backgroundColor: "{colors.lavande-survol}"
  pastille-demo:
    backgroundColor: "{colors.lavande}"
    textColor: "{colors.accent-fort}"
    rounded: "{rounded.full}"
    padding: "5px 9px"
  pastille-traitement:
    backgroundColor: "{colors.traitement-doux}"
    textColor: "{colors.traitement}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  carte:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.carte}"
    padding: "20px"
  panneau-nuit:
    backgroundColor: "{colors.nuit}"
    textColor: "{colors.sur-menu}"
    rounded: "{rounded.carte}"
    padding: "20px"
  encart:
    backgroundColor: "{colors.encart}"
    textColor: "{colors.surface}"
    rounded: "{rounded.carte}"
    padding: "16px"
  champ:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  nav-item:
    textColor: "{colors.sur-menu}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "10px 10px"
    height: "44px"
  nav-item-actif:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
---

# Design System: Dept achat

## Overview

**Creative North Star: "Le cockpit tenu"**

Dept achat est la charte V35 resserrée : un cockpit d'acheteur lavande et nuit, opaque et calme, où un seul objet bouge avec sens, la jauge budget → engagé → réalisé, et où chaque chiffre dit d'où il vient. Le ton est net, ordonné, rassurant. Le produit montre l'état réel des achats sans en rajouter : la couleur signale (sélection, priorité, alerte, positif, négatif), elle ne décore pas.

La densité est celle d'un outil de travail : beaucoup de blocs, mais chacun est une carte blanche opaque posée sur un fond lavande très pâle, avec un filet fin et une ombre à peine perceptible. Deux masses sombres seulement structurent l'écran : le menu nuit-indigo → violet à gauche et le panneau nuit « Surveillance des approvisionnements ». Un encart sarcelle foncé met en avant une seule perspective à la fois.

L'honnêteté des données est une règle visuelle, pas seulement éditoriale : l'origine des chiffres (« Démonstration · jeu de test isolé » ou « Écritures réelles ») est écrite sous le titre, chaque bloc chiffré de démonstration porte la pastille « Démo », et « Non connecté », « Aucune donnée » et « Démonstration » gardent trois traitements distincts. Le contenu est lisible au repos ; le mouvement entre une fois, puis se tait.

**Key Characteristics:**
- Fond lavande pâle, cartes blanches opaques, deux masses nuit (menu, surveillance), un encart sarcelle.
- Un accent violet pour l'action, la sélection et les dépenses ; un vert sarcelle pour le positif ; cyan, rose-rouge et ambre comme signaux.
- Plus Jakarta Sans pour les titres et les chiffres clés, DM Sans pour tout le reste, chiffres tabulaires partout.
- Une animation signature (la jauge), des entrées courtes une seule fois, aucune boucle sur le contenu.
- Coins doux (12 px pour les contrôles, 16 px pour les cartes), pilules pour les choix et les pastilles.

## Colors

Une palette « nuit et lavande » où le violet agit, le sarcelle rassure et les signaux (cyan, rose-rouge, ambre) n'apparaissent que là où ils veulent dire quelque chose ; chaque teinte a une variante texte (AA sur blanc) et une variante graphique.

### Primary
- **Violet d'action** (accent): boutons et segments actifs, pastille active du menu, fil réalisé de la jauge, série « Dépenses » des graphiques, bulle des messages de l'utilisateur, icônes de titre, anneau de focus.
- **Violet appuyé** (accent-fort): survol du violet d'action, texte des pastilles « Démo » et des étiquettes lavande.
- **Sarcelle d'arrivée** (action-fin): seconde borne du dégradé du bouton d'action principal (violet → sarcelle foncé, blanc ≥ 5,6:1 sur toute la largeur). Ne s'emploie pas seul.
- **Lavande** (lavande): fond des pastilles « Démo », des étiquettes d'agents, des messages d'état ; survol des boutons à contour.
- **Lavande appuyée** (lavande-survol): survol des étiquettes lavande (agents en contexte, filtres actifs) et fond de la sélection de texte.

### Secondary
- **Sarcelle positif** (positif): texte des montants positifs, du disponible, des économies confirmées ; contour de la piste de la jauge.
- **Sarcelle de série** (serie): série principale des graphiques (dotations), courbe « Dotations ».
- **Vert d'eau** (positif-doux): piste de la jauge (le disponible se lit en creux), fonds de statut positif.
- **Sarcelle profond** (encart) et **Menthe claire** (accent-encart): l'encart mis en avant, un seul par groupe ; la menthe sert à sa pastille.

### Tertiary
- **Cyan engagé** (cyan): segment « engagé non réalisé » de la jauge, solde des graphiques. **Cyan texte** (cyan-texte) pour l'écrire.
- **Rose-rouge** (negatif / serie-negatif / negatif-doux): montants négatifs, dépassement, erreurs, bouton « Effacer » ; la variante graphique pour les séries, la variante douce pour les fonds d'alerte.
- **Ambre en traitement** (traitement / traitement-point / traitement-doux): « En attente », engagements à valider, « Module à développer », réponses de l'assistant ; le point ambre est réservé aux puces et aux contours.

### Neutral
- **Nuit du menu** (menu-debut → menu-fin): le dégradé vertical du menu gauche, et la tuile de marque qui le reprend.
- **Nuit pleine** (nuit): aplat du panneau Surveillance. **Lavande sur nuit** (sur-menu) pour le texte, **Lilas** (accent-menu) pour l'accent et l'anneau de focus sur fond sombre.
- **Lavande pâle** (fond): fond de l'application et de la barre supérieure, tuiles internes des cartes.
- **Blanc** (surface): toutes les cartes, champs, boutons à contour.
- **Encre** (encre): texte principal, bouton sombre. **Encre douce** (encre-2): texte secondaire, légendes, axes.
- **Filet** (filet): bordures des cartes, des champs, séparateurs.

Le navigateur suit le thème : sélection de texte en lavande appuyée sur encre, curseur de saisie violet d'action, barres de défilement fines (pouce encre à 28 %, 45 % au survol, piste transparente, pilule).

### Named Rules
**La règle du signal.** Une couleur saturée dit toujours quelque chose : violet = action, sélection ou dépense réalisée ; sarcelle = positif ou dotation ; cyan = engagé ; rose-rouge = négatif ou erreur ; ambre = en traitement. Une couleur qui ne signale rien est retirée.

**La règle des deux variantes.** Toute couleur de signal existe en version texte (≥ 4,5:1 sur blanc) et en version graphique (≥ 3:1). On n'écrit jamais un montant avec la variante graphique.

**La règle du libellé.** Une priorité ou un statut n'est jamais porté par la couleur seule : point coloré + libellé (« Priorité moyenne · En attente »).

## Typography

**Display Font:** Plus Jakarta Sans (avec system-ui, -apple-system, sans-serif), graisses 600 et 700
**Body Font:** DM Sans (avec system-ui, -apple-system, sans-serif), axe optique 9..40, graisses 400 à 700

**Character:** Une grotesque géométrique ferme pour les titres et les chiffres clés, une sans humaniste lisible pour le texte dense. Ensemble : sérieux, net, sans affectation ; aucun mot en italique, aucune capitale espacée.

### Hierarchy
- **Display** (700, 40 px au bureau, 28 px au téléphone, interligne 1,25, approche −0,025em): titre de page (« Tableau de bord achats »). Un seul par écran ; l'Assistant et la connexion descendent à 20–24 px.
- **Chiffre clé** (700, 40 px, 30 px au téléphone, interligne 1, tabulaire): le disponible de la jauge, seul chiffre géant de l'écran.
- **Chiffre KPI** (700, 26 px, 19 px au téléphone, tabulaire): valeurs des quatre cartes de chiffres.
- **Title** (600, 16 px): titres de cartes et de sections, en Plus Jakarta Sans, souvent précédés d'une icône violette de 16 px.
- **Body** (400, 15 px, interligne 1,625): champ de saisie de l'Assistant, paragraphes explicatifs, longueur limitée à 60–65ch.
- **Body-sm** (400, 14 px): entrées du menu, messages de conversation, états vides.
- **Label** (600, 13 px): la taille de travail de l'interface : boutons, segments, intitulés de KPI, légendes de la jauge, en-têtes de liste. En 400 pour les sous-titres en encre douce.
- **Caption** (400, 12 px): métadonnées (contrepartie, heure, détails de KPI au téléphone), libellés des axes des graphiques. C'est le plancher de l'interface.

### Named Rules
**La règle du chiffre tabulaire.** Tout montant, pourcentage, date ou compteur porte la classe des chiffres tabulaires de DM Sans (ou de Plus Jakarta pour les chiffres clés). Pas de police à chasse fixe pour les montants.

**La règle du montant exact.** Un montant est écrit à sa valeur finale dès le premier rendu. On n'anime jamais un compteur qui affiche des valeurs intermédiaires fausses.

## Layout

Grille de cockpit sur une largeur utile de 1440 px au plus, centrée, avec une gouttière de 12 px au téléphone, 24 px dès 640 px et 32 px dès 1024 px. Au bureau, le cockpit est une rangée à deux colonnes `2,4fr / 1,3fr` : jauge et chiffres à gauche ; à droite, la surveillance sombre à sa hauteur naturelle puis, dessous, les engagements à valider (colonne alignée en haut, sans étirement). Le graphique d'évolution suit en pleine largeur, puis une rangée à trois colonnes (répartition, fournisseurs, perspectives ; deux colonnes dès 768 px, trois dès 1280 px), une rangée à deux colonnes dès 1280 px (suivi, calendrier) et le journal en pleine largeur. Au téléphone, tout passe en une colonne dans l'ordre titre → jauge → chiffres → surveillance → alertes.

Les quatre cartes de chiffres sont en grille 2 × 2, et passent à quatre de front seulement au-delà de 1700 px. La légende de la jauge passe de une à trois colonnes à 460 px. Le journal des écritures est une liste empilée sous 640 px (une ligne par écriture : libellé et montant, puis date, catégorie et statut en 12 px) et un tableau à défilement horizontal au-dessus.

Le rythme vertical est de 16 px entre blocs au téléphone et 20 px dès 640 px ; l'intérieur des cartes est de 16 px puis 20 px (24 px pour la jauge). Les écarts internes courants sont 8, 12 et 16 px.

L'enveloppe applicative : menu gauche de 296 px (18,5 rem) (rétractable, flottant aux coins de 24 px au bureau, tiroir au téléphone), barre supérieure collante de 72 px sur le fond lavande, volet droit des agents de 320 px sur l'Assistant. L'Assistant occupe la hauteur restante (`100dvh − 72 px`) : contexte en haut, fil au centre qui défile, saisie en bas.

**La règle de la place réservée.** Un bloc qui attend ses données garde la hauteur de son état final (jauge : 260 à 362 px ; détails de KPI : deux lignes). L'arrivée des données ne décale rien.

## Elevation & Depth

Système à plat avec une ombre de pose très basse : les cartes se détachent du fond lavande par leur blanc, un filet de 1 px et une ombre double presque imperceptible. Les masses sombres portent une ombre plus longue, teintée nuit, qui les ancre sans lueur. Il n'y a ni verre dépoli, ni flou d'arrière-plan, ni halo coloré.

### Shadow Vocabulary
- **Pose de carte** (`box-shadow: 0 1px 2px rgb(23 21 46 / 0.04), 0 8px 24px -18px rgb(23 21 46 / 0.22)`): toutes les cartes blanches.
- **Ancrage nuit** (`box-shadow: 0 14px 32px -18px rgb(17 20 55 / 0.6)`): panneau Surveillance.
- **Menu flottant** (`box-shadow: 0 18px 40px -18px rgba(17,20,55,0.6)`): menu gauche au bureau.
- **Focus de saisie** (`box-shadow: 0 0 0 2px var(--color-accent)`): la carte de saisie de l'Assistant quand le champ a le focus.

### Named Rules
**La règle de l'opaque.** Toute surface est un aplat opaque. Pas de transparence sur le contenu, pas de `backdrop-filter`, pas de lueur. Les seules transparences admises sont les tuiles `blanc 7 %` à l'intérieur du panneau nuit et les survols `blanc 10 %` dans le menu.

**La règle des deux dégradés.** L'interface a deux dégradés, pas trois : le menu (nuit-indigo → violet, vertical, repris par la tuile de marque) et le bouton d'action principal (violet → sarcelle foncé, horizontal). Tout le reste est en aplat.

## Shapes

Coins doux et constants. Les contrôles (champs, boutons de l'Assistant, entrées du menu, tuiles internes, alertes) ont 12 px ; les cartes, le panneau nuit, l'encart et les bulles de message 16 px ; le menu flottant 24 px ; les étapes du suivi en pilule tiretée ; les choix (segments 3/6/12 mois, boutons de l'en-tête, pastilles, étiquettes d'agents, bouton d'action du tableau de bord) sont en pilule. Les bulles de conversation ont un coin réduit (6 px) du côté de l'auteur. Les petits carrés d'icône (avatars de messages) ont 8 px. Les puces de légende et de statut sont des disques de 8 à 10 px. La jauge est une piste en pilule de 24 à 28 px de haut.

Les bordures sont de 1 px en filet ; un tireté de 20 % d'encre signale un emplacement « module à développer » ou « non connecté ».

## Components

### Buttons
Fermes et compacts, avec une réponse immédiate au toucher.
- **Shape:** pilule sur le tableau de bord et dans l'en-tête, 12 px dans l'Assistant et la connexion ; hauteur 40 px (48 px pour la connexion, 44 px sous pointeur grossier).
- **Action principale:** dégradé violet → sarcelle foncé, texte blanc, label 13 px 600 avec une icône de 16 px. Une seule par écran (« Nouvelle écriture », « Envoyer », « Se connecter »). Survol : les deux bornes s'assombrissent.
- **Sombre:** aplat encre, texte blanc, survol violet de menu (« Nouvelle conversation », « Enregistrer »).
- **Contour:** blanc, filet, texte encre, icône violette ; survol lavande (« Actualiser », « Configurer les agents »).
- **Destructif:** blanc, contour rose-rouge 30 %, texte rose-rouge, survol rose doux.
- **Hover / Focus:** transitions de 160 ms sur les couleurs ; à l'appui, échelle 0,97 en 120 ms (`cubic-bezier(0.2, 0, 0, 1)`). Focus visible : contour 2 px violet décalé de 2 px (lilas sur fond sombre). Désactivé : opacité 60 %.

### Chips
- **Segments de période:** groupe en pilule blanche à filet, padding 4 px ; segment actif violet plein texte blanc, segments au repos en encre avec survol lavande ; `aria-pressed`.
- **Pastille « Démo »:** lavande, violet appuyé, 12 px 600, pilule. Présente sur chaque bloc chiffré quand les données sont de démonstration.
- **Origine des chiffres:** pilule blanche à filet, icône base de données violette, label 13 px (« Démonstration · jeu de test isolé » / « Écritures réelles »).
- **Statut:** pilule douce de la couleur du signal (vert d'eau « Comptabilisée », lavande « Approuvée », ambre « En attente »).
- **Étiquette lavande:** pilule lavande, texte violet appuyé, survol lavande appuyée (agents en contexte avec croix de retrait, filtre de catégorie).
- **Étape de suivi:** pilule tiretée (filet) sur lavande pâle, label 13 px 600, étapes reliées par un chevron en une ligne qui se replie ; aucune carte inventée tant que le module n'est pas connecté.

### Cards / Containers
- **Corner Style:** 16 px.
- **Background:** blanc sur fond lavande ; tuiles internes en lavande pâle à 12 px.
- **Shadow Strategy:** pose de carte (voir Elevation & Depth).
- **Border:** 1 px filet.
- **Internal Padding:** 16 px au téléphone, 20 px dès 640 px ; titre en Title, sous-titre en Label 400 encre douce, pastille « Démo » alignée à droite.
- **Panneau nuit:** aplat nuit, texte lavande sur nuit, tuiles `blanc 7 %` à 12 px, chiffres lilas ; réservé à la surveillance des approvisionnements.
- **Encart:** sarcelle profond, texte blanc ; une seule perspective mise en avant à la fois.
- **Carte de chiffre (KPI):** intitulé 13–15 px 600, valeur en Chiffre KPI (sarcelle si positive), détail sur deux lignes réservées. Pas de mini-courbe : le chiffre et sa source suffisent ; les tendances vivent dans le graphique d'évolution.

### Inputs / Fields
- **Style:** blanc, filet 1 px, 12 px de rayon, 40 px de haut (44 px à la connexion, texte 15 px), libellé 13–14 px 600 au-dessus.
- **Focus:** contour 2 px violet décalé de 2 px ; la carte de saisie de l'Assistant prend un anneau violet de 2 px en 150 ms.
- **Error / Disabled:** message dans un bandeau rose doux à 12 px, texte rose-rouge 600, `role="alert"`.

### Navigation
- **Menu gauche:** dégradé nuit, marque « Dept achat » (tuile violette 32 px + Plus Jakarta 18 px 700), dix entrées de 44 px en Body-sm 500, padding horizontal 10 px, icône de 16 px à 10 px du libellé. Repos : lavande sur nuit à 85 %, survol `blanc 10 %`. Actif : pilule violette pleine, sans ombre, qui glisse d'une entrée à l'autre (ressort 420 / 34), `aria-current="page"`.
- **Barre supérieure:** 72 px, fond lavande, filet bas ; fil d'Ariane (« Achats › » en encre douce, page en Plus Jakarta 15 px 600) ; boutons ronds blancs à filet ; avatar disque violet de menu.
- **Téléphone:** le menu devient un tiroir de 296 px (85 vw au plus) qui glisse depuis la gauche sur un voile, avec bouton de fermeture.

### Jauge budgétaire (composant signature)
L'enveloppe budgétaire en une barre. Carte blanche, titre « Enveloppe budgétaire », chiffre clé du disponible (sarcelle, rose-rouge en dépassement) « disponibles sur » le budget. Dessous, une piste en pilule vert d'eau à contour sarcelle : le segment violet (réalisé) se remplit, le segment cyan (engagé) s'empile derrière, le disponible se lit en creux. Légende à trois termes (Réalisé, Engagé non réalisé, Disponible/Dépassement) avec montant exact et part du budget. Les segments sont des calques pleine largeur réduits par `scaleX` ; la jauge entière est décrite en une phrase pour les lecteurs d'écran.

Mouvement : à l'arrivée, une fois, le réalisé se remplit (0,9 s, power3.out, départ à 0,2 s) puis l'engagé (départ à 0,38 s). Au changement 3/6/12 mois, les segments glissent de leurs anciennes proportions aux nouvelles (0,6 s, power3.inOut) et les montants de la légende remontent de 6 px. Sous `prefers-reduced-motion`, la jauge est affichée directement à sa valeur.

### Graphiques
Cartes blanches à pastille « Démo ». **Évolution** (pleine largeur) : barres dotations (sarcelle de série) et dépenses (violet), courbe du solde (cyan), bascule « Flux & solde / Courbes comparées » en segments ; axe gradué en pas ronds (4 ou 5 graduations), libellés en Caption 12 px tabulaires ; un bandeau lavande pâle lit le mois survolé. **Anneau « Dépenses et engagements »** : montant exact au centre en 13 px gras tabulaire, liste des catégories en boutons qui filtrent le journal, chaque ligne avec puce, montant et part.

### Mouvement d'écran
Une entrée par montage : le titre monte mot à mot sous masque (0,6 s, décalage 50 ms), puis les blocs montent de 16 px (10 px au téléphone) depuis une opacité de 0,35, jamais 0 (0,55 s, décalage 60 ms). Les blocs sous la ligne de flottaison glissent de 24 px en place à leur arrivée, sans baisse d'opacité ; les barres des fournisseurs se déploient en `scaleX`. Les volets glissent en `translateX` (260 ms, `cubic-bezier(0.16, 1, 0.3, 1)`) et la place qu'ils occupent change en une fois. Seuls `transform` et `opacity` sont animés ; tout est coupé sous `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** poser chaque bloc sur une carte blanche opaque (16 px de rayon, filet 1 px, pose de carte) sur le fond lavande pâle.
- **Do** réserver le violet d'action à l'action, à la sélection et aux dépenses réalisées, et n'avoir qu'un bouton en dégradé violet → sarcelle par écran.
- **Do** écrire chaque montant à sa valeur exacte dès le premier rendu, en chiffres tabulaires, y compris au centre de l'anneau (pas d'arrondi en « k $ »).
- **Do** marquer chaque bloc chiffré de démonstration de la pastille « Démo », et garder « Non connecté », « Aucune donnée » et « Démonstration » distincts.
- **Do** accompagner toute priorité ou tout statut d'un libellé, jamais de la couleur seule.
- **Do** n'animer que `transform` et `opacity`, partir d'un état lisible (opacité ≥ 0,35) et tout couper sous `prefers-reduced-motion`.
- **Do** donner aux contrôles une cible de 44 px sous pointeur grossier et un anneau de focus de 2 px (violet, lilas sur fond sombre).

### Don't:
- **Don't** utiliser de verre dépoli, de flou d'arrière-plan ou de lueur colorée : les surfaces sont opaques.
- **Don't** ajouter un troisième dégradé : seuls le menu (et sa tuile de marque) et le bouton d'action principal en portent.
- **Don't** faire tourner une animation en boucle sur le contenu, ni recompter des montants de 0 à leur valeur.
- **Don't** écrire un montant avec une variante graphique (serie, cyan, serie-negatif, traitement-point) : prendre la variante texte.
- **Don't** animer la largeur ou la hauteur d'un volet ou d'une carte : on déplace, on ne redimensionne pas.
- **Don't** présenter des montants de maquette comme réels.
