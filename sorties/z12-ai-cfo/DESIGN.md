---
name: Z12 AI CFO Suite
description: Un bureau CPA virtuel, un orchestrateur et neuf spécialistes, en deux thèmes, « Le cabinet de nuit » et « Le grand livre ».
colors:
  # Thème sombre « Le cabinet de nuit » (:root, :root[data-theme="dark"])
  nuit-encre-fond: "#0c0f0e"
  nuit-surface: "#151a18"
  nuit-surface-2: "#1c2320"
  nuit-filet: "#242c28"
  nuit-filet-2: "#313b36"
  nuit-filet-fort: "#6a756f"
  nuit-texte: "#f1efe8"
  nuit-texte-2: "#a7ada8"
  nuit-texte-3: "#8b928d"
  nuit-texte-4: "#4a5650"
  emeraude: "#3fd49a"
  sur-emeraude: "#04170f"
  nuit-or: "#e3c06a"
  nuit-alerte: "#f0a06a"
  nuit-panneau: "#111513"
  nuit-panneau-2: "#1a201d"
  nuit-panneau-filet: "#232b27"
  # Thème clair « Le grand livre » (:root[data-theme="light"])
  livre-creme: "#f4f1ea"
  livre-surface: "#ffffff"
  livre-surface-2: "#faf7f0"
  livre-papier: "#fffdf8"
  livre-filet: "#e4ddcf"
  livre-filet-2: "#d3cab6"
  livre-filet-fort: "#8f877a"
  livre-encre: "#17150f"
  livre-encre-2: "#57524a"
  livre-encre-3: "#6b655b"
  livre-encre-4: "#a39b8b"
  vert-sapin: "#0f6e4c"
  sur-sapin: "#ffffff"
  livre-or: "#8a6514"
  livre-alerte: "#a4461b"
  livre-panneau: "#17150f"
  livre-panneau-2: "#221f17"
  livre-panneau-filet: "#2e2a20"
  livre-sur-panneau: "#f4f1ea"
  livre-sur-panneau-2: "#b9b3a6"
  emeraude-sur-panneau: "#5fd3a2"
typography:
  display:
    fontFamily: "Newsreader, \"Newsreader repli\", ui-serif, Georgia, serif"
    fontSize: "clamp(44px, 6.2vw, 88px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontVariation: "\"opsz\" 72"
  headline:
    fontFamily: "Newsreader, \"Newsreader repli\", ui-serif, Georgia, serif"
    fontSize: "clamp(32px, 5vw, 56px)"
    fontWeight: 400
    lineHeight: 1.04
    letterSpacing: "-0.02em"
    fontVariation: "\"opsz\" 60"
  title:
    fontFamily: "Newsreader, \"Newsreader repli\", ui-serif, Georgia, serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  title-sm:
    fontFamily: "Newsreader, \"Newsreader repli\", ui-serif, Georgia, serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  body-accueil:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  body-lecture:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.02em"
  chiffres:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "32px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "\"tnum\" 1, \"lnum\" 1"
  chiffres-registre:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "clamp(40px, 5vw, 60px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1, \"lnum\" 1"
  chiffres-meta:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "\"tnum\" 1"
rounded:
  vitrage: "0px"
  s: "6px"
  m: "10px"
  l: "16px"
  pilule: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "7": "28px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
  section: "112px"
components:
  bouton-principal:
    backgroundColor: "{colors.emeraude}"
    textColor: "{colors.sur-emeraude}"
    rounded: "{rounded.s}"
    height: "44px"
    padding: "0 18px"
  bouton-principal-livre:
    backgroundColor: "{colors.vert-sapin}"
    textColor: "{colors.sur-sapin}"
    rounded: "{rounded.s}"
    height: "44px"
    padding: "0 18px"
  bouton-secondaire:
    backgroundColor: "{colors.nuit-surface}"
    textColor: "{colors.nuit-texte}"
    rounded: "{rounded.s}"
    height: "36px"
    padding: "0 14px"
  bouton-accueil-accent:
    backgroundColor: "{colors.emeraude}"
    textColor: "{colors.sur-emeraude}"
    rounded: "{rounded.pilule}"
    height: "44px"
    padding: "0 18px"
  bouton-accueil-grand:
    backgroundColor: "{colors.emeraude}"
    textColor: "{colors.sur-emeraude}"
    rounded: "{rounded.pilule}"
    height: "52px"
    padding: "0 24px"
  bouton-envoi:
    backgroundColor: "{colors.emeraude}"
    textColor: "{colors.sur-emeraude}"
    rounded: "{rounded.pilule}"
    height: "40px"
    padding: "0 18px"
  pastille-outil:
    textColor: "{colors.nuit-texte-2}"
    rounded: "{rounded.pilule}"
    height: "32px"
    padding: "0 10px"
  bascule-theme:
    backgroundColor: "transparent"
    textColor: "{colors.nuit-texte-2}"
    rounded: "{rounded.pilule}"
    height: "36px"
    padding: "0 12px"
  champ:
    backgroundColor: "{colors.nuit-surface}"
    textColor: "{colors.nuit-texte}"
    rounded: "{rounded.s}"
    height: "44px"
    padding: "10px 14px"
  saisie-studio:
    backgroundColor: "{colors.nuit-surface}"
    rounded: "{rounded.l}"
    padding: "12px 12px 10px 16px"
  element-menu:
    backgroundColor: "{colors.nuit-panneau}"
    textColor: "{colors.nuit-texte-2}"
    rounded: "{rounded.s}"
    height: "40px"
    padding: "0 12px"
  element-menu-actif:
    backgroundColor: "{colors.nuit-panneau-2}"
    textColor: "{colors.nuit-texte}"
    rounded: "{rounded.s}"
    height: "40px"
    padding: "0 12px"
  tuile:
    backgroundColor: "{colors.nuit-surface}"
    rounded: "{rounded.m}"
    padding: "20px"
  scene-orchestrateur:
    backgroundColor: "{colors.nuit-panneau}"
    textColor: "{colors.nuit-texte}"
    rounded: "{rounded.l}"
    padding: "20px"
  reponse:
    backgroundColor: "{colors.livre-papier}"
    textColor: "{colors.livre-encre}"
    rounded: "{rounded.l}"
    padding: "20px 24px"
---

# Design System: Z12 AI CFO Suite

## Overview

**Creative North Star: "Le cabinet de nuit au cœur du grand livre"**

Z12 est un grand bureau CPA vu de deux façons. Le thème sombre, « Le cabinet de nuit », est la tour éclairée tard : encre presque noire (#0c0f0e), émeraude (#3fd49a) pour ce qui travaille. Le thème clair, « Le grand livre », est la page de registre : crème (#f4f1ea), vert sapin (#0f6e4c), filets, folios et doubles filets de total. Les deux thèmes partagent les mêmes composants, les mêmes grilles et les mêmes mouvements. Seuls les jetons de `src/atelier/base.css` changent. La bascule est visible dans le menu, dans la barre du haut sur téléphone et dans la navigation de l'accueil. Le choix est mémorisé sous la clé `z12-dark` (vrai = sombre), `?theme=dark|light` l'impose sans le mémoriser, et sans choix c'est `prefers-color-scheme` qui décide. `public/theme-initial.js` pose `data-theme` avant toute feuille de style, donc le thème ne clignote pas.

Le « cabinet de nuit » est aussi une matière : les jetons `--panel*` restent sombres dans les deux thèmes. En clair, l'équipe travaille donc dans une pièce de nuit (menu, banc des spécialistes, scène de l'orchestrateur, façade, chronologie, bande des chiffres, appel final, pied de page) posée au milieu des pages crème du grand livre. La densité est celle d'un outil de travail (texte à 14 px dans l'application) et celle d'une brochure de cabinet sur l'accueil (16 px, sections de 112 px).

Les spécialistes sont des personnes : des portraits photographiques réels dans un cadre rond. Un anneau SVG autour du portrait porte le statut (attente en pointillé, au travail en arc qui tourne, terminé en cercle plein avec une coche, erreur en orange). Ce cadre est le même partout : dans le menu, sur le banc, dans le plan, dans la façade, sur la chronologie et sur la fiche d'équipe.

**Key Characteristics:**
- Deux thèmes, un seul jeu de composants. Le panneau de nuit reste sombre dans les deux.
- Trois voix : Newsreader pour les titres, Hanken Grotesk pour le texte, IBM Plex Mono à chiffres tabulaires pour tous les nombres.
- Les procédés du grand livre : filets, folios « f° 01 », doubles filets de total, listes en registre plutôt qu'en cartes.
- Des portraits réels dont l'anneau porte le statut.
- Deux effets forts : le dispatch dans l'application, la façade qui s'éclaire sur l'accueil. Les deux se ramènent à leur état final en mouvement réduit.

## Colors

Une encre et un vert par thème. L'or et l'orange sont réservés aux statuts. Les jetons sont nommés par rôle (`--bg`, `--ink`, `--accent`…) et chaque thème leur donne sa valeur.

### Primary
- **Émeraude de nuit** (`emeraude`) : l'accent du thème sombre. Il sert aux actions principales, au focus, aux onglets et menus actifs, aux anneaux « au travail », aux mots en italique accentués des titres et à la sélection de texte. Le texte posé dessus prend `sur-emeraude`.
- **Vert sapin** (`vert-sapin`) : le même rôle dans le thème clair, avec du blanc (`sur-sapin`) posé dessus.
- **Émeraude sur panneau** (`emeraude-sur-panneau`, `--accent-on-panel`) : l'accent dans le panneau de nuit en thème clair. Le sapin y serait illisible. En thème sombre, ce jeton vaut l'émeraude.
- **Jetons du panneau** : quatre jetons, identiques dans les deux thèmes sauf `--on-warn`, remplacent les couleurs écrites en dur. `--on-accent-panel` (`sur-emeraude`) est le texte posé sur `--accent-on-panel` : boutons d'accent de la vidéo, de la navigation et de l'appel final, demande choisie, badge de coche sur le panneau. `--or-panel` (`nuit-or`) et `--alerte-panel` (`nuit-alerte`) servent aux pastilles « Prioritaire » et « Urgent » dans la scène de l'orchestrateur. `--on-warn` est le texte du badge d'erreur posé sur l'orange : `livre-encre` en sombre, blanc en clair.

### Secondary
- **Or de registre** (`nuit-or` / `livre-or`) : l'étiquette « démo » en tirets, la pastille « Prioritaire » et le reflet chaud de la lumière des fenêtres. Il signale, il ne décore pas.

### Tertiary
- **Orange d'alerte** (`nuit-alerte` / `livre-alerte`) : les erreurs, l'anneau en erreur, l'urgence, les champs refusés. Il est toujours accompagné de son fond `--warn-soft` (12 à 13 % en sombre, 9 % en clair). Le texte posé sur un aplat orange prend `--on-warn`.

### Neutral
- **Encre de nuit / Crème du livre** (`nuit-encre-fond` / `livre-creme`) : le fond de page (`--bg`) et la couleur `theme-color` du navigateur.
- **Surfaces** (`nuit-surface`, `nuit-surface-2` / `livre-surface`, `livre-surface-2`) : tuiles, cartes, champs, bulles de l'utilisateur. `livre-papier` est le papier un peu plus chaud des réponses des spécialistes.
- **Textes** (`nuit-texte` → `nuit-texte-3` / `livre-encre` → `livre-encre-3`) : trois niveaux pour le titre, le texte secondaire et les métadonnées. Tous dépassent 4,5:1 sur le fond.
- **Filets** (`*-filet`, `*-filet-2`, `*-filet-fort`) : les séparations du registre. Le filet fort sert aux champs, aux têtes de section et aux doubles filets de total.
- **Panneau** (`nuit-panneau*` / `livre-panneau*`, `livre-sur-panneau*`) : la pièce de nuit, sombre dans les deux thèmes.
- **Quatrième encre** (`nuit-texte-4` / `livre-encre-4`) : un trait ou une pastille décorative seulement, jamais du texte.

Les accents translucides sont dérivés, pas des teintes de plus : `--accent-soft` (12 % en sombre, 9 % en clair) pour les fonds de pastilles et les anneaux de focus des champs, `--accent-line` (42 % / 38 %) pour les contours.

### Named Rules
**La règle des jetons seuls.** On change de thème en changeant les valeurs des jetons, jamais les composants. Une règle propre à un thème ne vise que `--titre-graisse`, `--ombre*`, `--portrait-filtre` ou un jeton de couleur.

**La règle du panneau de nuit.** Tout ce qui montre l'équipe au travail se trouve dans le panneau, sombre dans les deux thèmes. Dans le panneau, l'accent est `--accent-on-panel` et le contour de focus aussi, jamais `--accent`. Le texte posé sur cet accent est `--on-accent-panel`, l'or et l'orange y sont `--or-panel` et `--alerte-panel`. Aucune couleur n'est écrite en dur.

**La règle de la quatrième encre.** `--ink-4` donne environ 2,5:1 : il trace des pastilles et des connecteurs, il ne porte jamais de texte.

## Typography

**Display Font:** Newsreader (taille optique 48, graisses 400 à 500, avec un repli Times recalé « Newsreader repli »)
**Body Font:** Hanken Grotesk (300 à 700, avec ui-sans-serif, system-ui)
**Label/Mono Font:** IBM Plex Mono (400 et 500, avec ui-monospace)

**Character:** un serif de presse, posé, pour la voix du cabinet. Son italique porte les accents (« *au travail.* », « *artificielle* »). En face, une grotesque nette pour le travail. Une mono comptable se charge de chaque nombre. Les trois familles sont auto-hébergées (`src/atelier/polices/`, CSP `font-src 'self'`) et réduites au latin et à la ponctuation française (84 Ko). La même famille sert à l'application et à l'accueil.

### Hierarchy
- **Display** (400, clamp 44 à 88 px, 1, -0,02 em, opsz 72) : le titre de la vidéo d'accueil et l'appel final (jusqu'à 88 px, -0,03 em). Le titre de la coquille de premier affichage prend clamp 36 à 64 px.
- **Headline** (400, clamp 32 à 56 px, 1,04, -0,02 em, opsz 60) : les titres de section de l'accueil, dans la colonne de texte du folio.
- **Title** (400 en sombre, 500 en clair, 28 px, 1,1, -0,01 em) : le titre de page de l'application, la connexion, le titre du Studio. Le nom sur la fiche d'équipe monte à 36 px.
- **Title-sm** (18 à 24 px) : étapes de pipeline, noms dans le registre de l'équipe, titres dans les réponses, FAQ (clamp 19 à 23 px).
- **Body** (Hanken 14 px / 1,5) : l'application. Réponses et saisie à 15 px / 1,55 à 1,65, mesure de 68 ch au plus. L'accueil passe à 16 px / 1,6, avec des chapeaux à 17 px sur 36 rem.
- **Label** (600, 12 px, 0,02 em) : libellés des champs et des tuiles, en casse normale.
- **Chiffres** (Plex Mono, `tabular-nums`) : valeurs des tuiles à 32 px / 500 / -0,03 em, registre à clamp 40 à 60 px, prix à 48 px, horodatages et métadonnées à 11 ou 12 px.

### Named Rules
**La règle des trois voix.** Un nombre se compose en Plex Mono à chiffres tabulaires (classe `.chiffres`), un titre en Newsreader, tout le reste en Hanken Grotesk. Il n'y a pas de quatrième famille.

**La règle de la graisse compensée.** Les titres se composent à `--titre-graisse` : 400 sur l'encre, 500 sur le crème. Le même serif paraît plus maigre sur fond clair.

**La règle de l'italique accentué.** Un seul mot ou une seule fin de phrase par titre passe en `<em>` italique à la couleur de l'accent. C'est la seule couleur que prend un titre.

## Layout

Le système repose sur une grille de 4 px. Les écarts relevés sont 4, 8, 12, 16, 20, 24, 28, 32, 40, 48 et 64 px. Les sections de l'accueil ont 112 px de marge verticale (80 px sous 700 px).

- **Application** : une grille de deux colonnes, le menu à 232 px (76 px replié) et la vue à côté, sur `100dvh`, avec un défilement interne. Les têtes de page ont 28 px de marge verticale et 40 px de côté. Le Studio a une colonne centrale, une colonne de contexte de 304 px (retirée sous 1180 px), le fil centré sur 760 px et la saisie en bas.
- **Téléphone (≤ 899 px)** : une barre du haut de 56 px (bouton « Menu », titre, bascule de thème carrée de 44 px). Le menu devient un tiroir (`min(320px, 86vw)`) avec un voile. Les marges passent à 16 px, les tuiles à deux colonnes. Le banc des spécialistes défile, avec un fondu au bord droit.
- **Accueil** : un conteneur `min(1180px, 100% - 40px)`, des registres à 980 px, la FAQ à 860 px. Chaque tête de section est un folio : une colonne de 120 px pour « f° 01 », une colonne de texte de 780 px au plus, 40 px entre les deux, un filet fort en haut. Sous 900 px, le folio passe à droite sur la ligne du filet.
- **Façade** : 4 travées × 3 étages sur ordinateur, 3 × 4 sur téléphone, avec une cellule de `min(…, 210px)`. La vidéo occupe une baie double.
- **Points de rupture** : 560, 700, 760, 800, 860, 899/900, 1080 et 1180 px. Le passage principal entre téléphone et ordinateur est à 900 px.

## Elevation & Depth

Le système est hybride. Le grand livre est plat : les filets et le papier tiennent lieu de profondeur. Les surfaces de travail (tuiles, saisie, réponses, fiche d'équipe) se posent avec une ombre douce. Le panneau de nuit, quand il flotte (scène de l'orchestrateur, tiroir, chronologie), prend une ombre portée plus longue. Chaque ombre a un liseré intérieur clair au bord haut. Les ombres changent de valeur avec le thème : noir profond sur l'encre, brun très léger sur le crème.

### Shadow Vocabulary
- **Ombre douce** (`--ombre-douce`) : tuiles, panneaux, saisie, réponses, fiche d'équipe.
- **Ombre portée** (`--ombre`) : la scène de l'orchestrateur, le tiroir du menu, la chronologie de l'accueil.
- **Navigation flottante** (`0 12px 32px rgba(0,0,0,.28)`, plus un flou de 14 px) : la barre de navigation de l'accueil, posée sur le panneau à 86 %.
- **Anneau de focus des champs** (`0 0 0 3px var(--accent-soft)`, avec la bordure à l'accent).

### Named Rules
**La règle du papier plat.** Une page du grand livre n'a pas d'ombre. Un registre, une FAQ ou une liste d'engagements se séparent par des filets.

## Shapes

- **Les contrôles de l'application** ont des coins doux de 6 px (`--r-s`) : boutons, champs, éléments du menu, alertes.
- **Les conteneurs** ont 10 px (`--r-m`) pour les tuiles, les panneaux et les contributions, et 16 px (`--r-l`) pour la saisie du Studio, la scène, les réponses, la fiche et la navigation de l'accueil.
- **Les pilules** (999 px) servent aux actions de l'accueil, à l'envoi, aux pastilles d'outil, aux suggestions, à la bascule de thème et à la sortie.
- **Le cercle** est réservé aux portraits, à leur anneau et à leur badge.
- **Le vitrage** a des arêtes vives (0 px) : les fenêtres de la façade, la tour de l'appel final, les cartes en registre de l'équipe.
- **Les filets** : 1 px pour les séparations, 2 px d'encre en haut d'une carte de l'accueil (différence, engagement, étape, registre d'équipe), `4px double` pour un total.

**La règle du vitrage.** Ce qui appartient au bâtiment (fenêtre, baie, tour) n'a jamais de rayon. Ce qui appartient à l'outil en a toujours un.

## Components

### Buttons
- **Shape :** 6 px dans l'application, pilule sur l'accueil et pour l'envoi.
- **Primary :** fond à l'accent, texte `--on-accent`, 600, 15 px, 44 px de haut (`bouton-principal`). Au survol, le fond se mélange à 88 % d'accent et 12 % d'encre. À l'appui, l'échelle passe à 0,97 (0,96 pour une pilule). Désactivé, l'opacité tombe à 0,55.
- **Secondaire (`.btn`) :** fond de surface, filet-2, 13 px / 500, 36 px de haut. Au survol, la bordure prend le filet fort. `.btn-primary` reprend le primaire.
- **Accueil :** `bouton-accent` est une pilule de 44 px, `bouton-grand` passe à 52 px et 16 px de texte. `bouton-ligne` est transparent avec un filet fort, et prend `--accent-soft` au survol. Au survol, la flèche avance de 3 px.
- **Envoi du Studio :** une pilule de 40 px (44 px sur téléphone). Désactivé, il devient un contour lisible (inset 1 px du filet fort, texte `--ink-2`), pas un aplat délavé.
- **Lien-bouton :** texte à l'accent, 600, souligné à `--accent-line` avec 3 px de décalage.

### Chips
- **Pastilles d'outil :** des pilules de 32 px (36 px sur téléphone), avec un filet, du texte `--ink-2` et un fond `--surface-2` au survol. Allumées ou jointes, elles prennent `--accent-soft`, le texte et le filet de l'accent. En échec, elles prennent l'orange.
- **Pastilles de plan :** mono 11 px sur `--accent-soft`. Variantes or (prioritaire) et orange (urgent, routage automatique). Sur le panneau, elles deviennent un contour seul.
- **Étiquette démo :** une pilule en tirets à l'or, sur `--gold-soft`.

### Cards / Containers
- **Corner Style :** 10 px pour les tuiles, 16 px pour la scène et les réponses.
- **Background :** `--surface`, ou `--papier` pour les réponses attribuées. La scène de l'orchestrateur est toujours sur `--panel`.
- **Shadow Strategy :** l'ombre douce, et l'ombre portée pour la scène (voir Elevation & Depth).
- **Border :** 1 px `--line` (`--panel-line` dans le panneau).
- **Internal Padding :** 20 px pour les tuiles et la scène, 20 px × 24 px pour les réponses, 28 px pour la fiche d'équipe. Tout passe à 16 px sur téléphone.

### Inputs / Fields
- **Style :** fond de surface, 1 px de filet fort (au moins 3:1), 6 px de rayon, 44 px de haut, 15 px de texte. Libellé à 12 px / 600 en `--ink-2`, aide à 12 px en `--ink-3`.
- **Focus :** la bordure prend l'accent, avec un anneau `0 0 0 3px var(--accent-soft)`. La saisie du Studio s'éclaire en entier (`:focus-within`) et sa zone de texte reçoit un trait intérieur de 2 px à l'accent.
- **Error :** l'alerte a un fond `--warn-soft`, un filet orange et du texte orange.

### Navigation
- **Menu de l'application :** dans le panneau. Titres de groupe à 12 px / 600 en casse normale, éléments de 40 px (44 px sur téléphone), 14 px en `--on-panel-2`. Au survol, le fond passe à `--panel-2`. L'élément actif a un fond `--panel-2`, une graisse de 600 et un trait de 3 px à `--accent-on-panel` au bord gauche. Le bas du menu porte l'utilisateur, la bascule de thème et la sortie.
- **Navigation de l'accueil :** une barre flottante à 12 px du haut, en verre de panneau (86 %, flou de 14 px), avec un rayon de 16 px. Liens de 44 px. Les liens disparaissent sous 1080 px. Sous 560 px, la bascule ne garde que son icône.
- **Bascule de thème :** une pilule de 36 px avec un filet de panneau. L'icône soleil s'affiche en sombre, la lune en clair. Elle porte `aria-pressed`. Le changement passe par une View Transition (fondu) quand le mouvement est permis.

### Portrait (signature)
Le cadre `--s` (40 px par défaut) contient une photo ronde (moins 6 px), traitée par `--portrait-filtre` (un peu désaturée, éclaircie en sombre). Le monogramme en Newsreader est le repli. L'anneau SVG fait 1,5 px. En attente, il est en pointillé. Au travail, un arc de 30 % tourne en 1,1 s. Terminé, il devient un cercle plein et un badge de coche apparaît (opacité et échelle de 0,4 à 1). En erreur, il passe à l'orange, avec un badge dont le texte est `--on-warn`. Sur le panneau, le badge de coche prend `--accent-on-panel` et `--on-accent-panel`. Le portrait annonce son statut en `aria-label` (« Nom, au travail »). Il est décoratif (`aria-hidden`) quand le texte voisin le dit déjà.

### Registre (signature du grand livre)
Une liste de lignes à filets. L'en-tête est en italique Newsreader 13 px sur un filet fort. Chaque ligne aligne un libellé à gauche et une valeur en Plex Mono à droite, en chiffres tabulaires. Le registre se ferme par un double filet de total (`4px double var(--line-strong)`). Il sert aux chiffres de l'accueil, au plafond des sanctions, au montant des tarifs (la formule vedette a un double filet d'accent en haut) et à l'équipe (deux colonnes de portrait, nom et titre sous un filet d'encre de 2 px, pas neuf cartes).

### Le dispatch (signature de l'application)
Dans le Studio, un banc des neuf spécialistes sur le panneau, au-dessus du fil. Quand un plan arrive, chaque spécialiste retenu quitte sa place sur le banc pour sa ligne dans la scène de l'orchestrateur. C'est un `Flip.fit` du portrait du banc vers la ligne : 0,75 s, `power3.inOut`, 90 ms entre deux portraits. La place laissée vide sur le banc passe à 0,32 d'opacité. Le fil de l'orchestrateur se trace vers chaque ligne (`scaleX` de 0 à 1, 0,5 s), puis l'anneau porte le statut. Un plan séquentiel numérote ses étapes en mono (« 1 · »). Si le moteur n'est pas encore chargé, ou en mouvement réduit, l'état final s'affiche directement.

### La façade s'éclaire (signature de l'accueil)
La scène d'ouverture est un panneau épinglé de `100svh`. La vidéo couvre tout l'écran, puis le défilement (120 % de la hauteur sur ordinateur, 90 % sur téléphone, `scrub` 0,8) la range dans sa baie de la façade, en `transform` seulement avec une contre-échelle de recadrage. Pendant ce recul, le texte du titre remonte et s'efface, et les fenêtres arrivent depuis le centre (opacité de 0,35 à 1, échelle de 0,9 à 1). Une fois la vidéo rangée, chaque fenêtre s'éclaire de l'intérieur. La lumière monte du bas (`clip-path` et opacité, 0,9 s), en vert émeraude avec un reflet or, à une intensité propre à chaque bureau (`--eclat` de 0,24 à 0,62). Les étages s'allument en décalé. Une demande de démonstration met au travail les bons spécialistes : leur fenêtre prend la pleine lumière et leur anneau tourne puis se coche. Les autres baissent à 0,45. Avec un pointeur fin, la façade suit la souris en perspective (6° au plus). En mouvement réduit, la façade est d'emblée allumée, avec le poster fixe dans la baie, et la vidéo n'est jamais lue.

### Chronologie épinglée (accueil)
Les trois phases à gauche, un trait d'accent de 2 px sur la phase active. Chaque titre de phase est suivi, en dessous, de son repère en mono 12 px (« Phase 1 · 1,4 s »). À droite, un panneau qui ressemble à un journal d'exécution : un minuteur en mono, des pistes par spécialiste dont les barres se tracent (`scaleX`), puis la synthèse arrive avec un léger rebond. Le point vivant de l'en-tête ne pulse que pendant le déroulement (`.en-cours`) et reste immobile avant et après. La section est épinglée sur ordinateur (140 %) et joue une seule fois à l'entrée sur téléphone. En mouvement réduit, toutes les phases sont actives.

### Motion
- **Jetons :** `--sortie` `cubic-bezier(.22,1,.36,1)` pour les entrées et les états, `--entree-sortie` `cubic-bezier(.65,0,.35,1)` pour les boucles. Durées : 160 ms (survol, appui), 240 ms (statut, rotation), 420 ms (tiroir, FAQ, jauges).
- **GSAP 3.13** (ScrollTrigger, Flip, SplitText) et Lenis sur ordinateur, chargés après le premier affichage (`requestIdleCallback`), jamais avant. Valeurs par défaut : `power3.out`, 0,5 s.
- **Entrées et révélations :** un élément part toujours d'un état visible. Révélation à 24 ou 28 px et opacité 0,35, sur 0,7 à 0,8 s. Entrée du premier écran en CSS (0,8 s, 90 ms entre deux éléments, moins de 1,2 s au total). Titres en SplitText (mots ou lignes masqués), le titre de l'écran restant lisible à pleine opacité.
- **Compteurs :** la valeur finale est dans le HTML, le script la fait rouler une fois (0,9 à 1,6 s).
- **Propriétés animées :** GSAP n'anime que `transform` et `opacity`. Les transitions d'état CSS touchent aussi les couleurs, le `clip-path` de la lumière des fenêtres et `grid-template-rows` pour ouvrir la FAQ (pas de `max-height`).
- **Mouvement réduit :** `gsap.matchMedia` donne l'état final directement. En CSS, les durées tombent à 0,01 ms, le bandeau et la pulsation du point vivant s'arrêtent, la vidéo est masquée. L'arc « au travail » devient un cercle plein, et le statut reste lisible sans rotation.

### Accessibility
- Le focus visible est un contour de 2 px à l'accent, décalé de 2 px. Dans le panneau, sur la vidéo et dans le pied de page, il prend `--accent-on-panel` ou #3fd49a. Le vitrage de la façade a un contour intérieur (-4 px).
- Sur téléphone, toute cible fait au moins 44 px. Un lien d'évitement (`.evitement`) apparaît au focus. `.visuellement-cache` sert aux libellés lus seulement par les lecteurs d'écran.
- Les bascules (thème, vidéo, demandes) exposent `aria-pressed`, l'état de l'orchestrateur est en `role="status"` et le titre découpé par SplitText garde son `aria-label`.
- Contrastes calculés : émeraude sur encre 10,2:1, `sur-emeraude` sur émeraude 9,8:1, sapin sur crème 5,6:1, blanc sur sapin 6,3:1, texte-3 sur encre 6,1:1, encre-3 sur crème 5,1:1, filet fort sur crème 3,2:1 (bordures de champ).

## Do's and Don'ts

### Do:
- **Do** passer par les jetons de rôle (`--bg`, `--ink`, `--accent`, `--panel`, `--on-accent-panel`, `--on-warn`…) pour qu'un composant serve aux deux thèmes sans règle propre, et ne jamais recopier un hex.
- **Do** placer dans le panneau de nuit toute scène où l'équipe travaille, et y employer `--accent-on-panel`, y compris pour le focus.
- **Do** composer chaque nombre en IBM Plex Mono à chiffres tabulaires, aligné à droite dans un registre, et fermer un total par `4px double var(--line-strong)`.
- **Do** ouvrir une section de l'accueil par un filet fort et son folio « f° NN » en marge.
- **Do** montrer un spécialiste par son portrait réel dans le cadre rond, avec l'anneau qui porte son statut.
- **Do** faire partir chaque animation d'un état visible (opacité 0,35 au moins) et donner l'état final en mouvement réduit.
- **Do** garder les polices auto-hébergées dans `src/atelier/polices/`, avec le repli recalé « Newsreader repli ».

### Don't:
- **Don't** écrire du texte en `--ink-4` (environ 2,5:1 sur les deux fonds).
- **Don't** poser `--accent` (le vert sapin en clair) sur le panneau de nuit.
- **Don't** arrondir une fenêtre, une baie ou la tour : le bâtiment a des arêtes vives.
- **Don't** présenter l'équipe en grille de cartes à ombre : c'est un registre à filets.
- **Don't** animer `width`, `height`, `top` ou `left` avec GSAP, ni faire partir un élément d'une opacité nulle.
- **Don't** charger GSAP ou Lenis avant le premier affichage, ni une police depuis un CDN (CSP `font-src 'self'`).
- **Don't** faire pulser un élément en continu : une pulsation signale un travail en cours et s'arrête avec lui.
- **Don't** ajouter une quatrième famille de caractères ni une couleur de titre autre que l'italique accentué.
