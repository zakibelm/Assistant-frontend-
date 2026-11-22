---
name: Boussole
description: PMO piloté par agents, aligné sur le PMBOK 8 — l'agent propose, l'humain décide et signe.
colors:
  fond: "#0a0c0f"
  fond-2: "#0e1115"
  surface: "#12161b"
  surface-2: "#181d24"
  ligne: "#232a33"
  ligne-forte: "#2f3843"
  texte: "#e8ecef"
  texte-2: "#8f9aa6"
  accent: "#3ddc97"
  sur-accent: "#04140c"
  accent-doux: "rgb(61 220 151 / 0.12)"
  accent-trait: "rgb(61 220 151 / 0.45)"
  attention: "#f5b94a"
  attention-doux: "rgb(245 185 74 / 0.12)"
  erreur: "#ff7b72"
  erreur-doux: "rgb(255 123 114 / 0.10)"
  adaptive: "#b79cff"
  predictive: "#5aa9ff"
  verre: "rgb(14 17 21 / 0.72)"
  verre-bord: "rgb(255 255 255 / 0.07)"
  grille: "rgb(255 255 255 / 0.045)"
typography:
  display:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "clamp(1.625rem, 1.2rem + 1.8vw, 2.5rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  numeric:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "\"zero\" 0, \"calt\" 1"
  terminal:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Consolas, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  3xl: "32px"
  cible: "44px"
components:
  button:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.texte}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.sur-accent}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.erreur}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-danger-hover:
    backgroundColor: "{colors.erreur-doux}"
  button-link:
    backgroundColor: "transparent"
    textColor: "{colors.accent}"
    padding: "0 8px"
    height: "36px"
  button-link-hover:
    backgroundColor: "{colors.accent-doux}"
  input:
    backgroundColor: "{colors.fond-2}"
    textColor: "{colors.texte}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "44px"
  panneau:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "20px"
  terminal:
    backgroundColor: "{colors.fond-2}"
    textColor: "{colors.texte}"
    typography: "{typography.terminal}"
    padding: "20px 16px"
  dock:
    backgroundColor: "{colors.verre}"
    rounded: "{rounded.lg}"
    padding: "20px"
  tile:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.texte-2}"
    typography: "{typography.label}"
    padding: "14px 16px"
  etiquette:
    textColor: "{colors.texte-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "6px 10px"
  etiquette-attente:
    backgroundColor: "{colors.attention-doux}"
    textColor: "{colors.attention}"
  puce-sceau:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.sur-accent}"
    rounded: "{rounded.pill}"
    padding: "3px 8px"
---

# Design System: Boussole

Document dérivé du livrable tel qu'il est construit (`src/boussole/ui/static/boussole.css`, gabarits `src/boussole/ui/templates/`, `boussole.js`, `signature.js`), après la refonte en direction 3 « Salle de contrôle », variante A « Poste de pilotage », options 1A, 2A, 3B, 4A. Les jetons du frontmatter sont normatifs ; le texte dit où et pourquoi les employer. Le fichier compagnon `.impeccable/design.json` porte ce que le frontmatter ne peut pas contenir (ombres, mouvement, points de rupture, extraits de composants).

## Overview

**Creative North Star : « La salle de contrôle »**

Boussole est un poste de pilotage, pas une vitrine. Tout est pensé pour que l'opérateur lise une proposition, la confronte à un instrument et signe une décision tracée, vite et sans ambiguïté. Le fond est presque noir et quadrillé comme un écran de supervision. Le texte est en chasse fixe, comme une sortie de terminal. Un seul vert signal dit « conforme, validé, signé ». L'ambre dit « à décider » ou « écart ». La densité est assumée : des chiffres tabulaires, des filets d'un pixel, des aplats opaques, aucune décoration qui ne porte pas une information.

L'identité tient en trois objets qui se répondent : **l'instrument de cap** (un demi-cadran prédictive · hybride · adaptative, où l'aiguille pointillée de l'agent et l'aiguille pleine de l'humain se superposent ou s'écartent), **la rose des caps** (le même cadran à l'échelle du portefeuille, une aiguille par projet) et **la signature** (la sortie de l'agent s'écrit ligne à ligne, la recommandation passe au vert horodaté, puis un sceau va se poser dans le journal). Le mouvement sert ces trois objets ; il ne décore jamais.

Le thème sombre est forcé (option 3B) : `color-scheme: dark`, `theme-color` égal au fond, aucune bascule selon le système. Le fond est « vivant » (grille qui s'éclaire sous le pointeur, lueur qui dérive), mais reste une couche inerte derrière des panneaux opaques.

**Key Characteristics:**
- Fond noir bleuté quadrillé (32 px), surfaces en paliers de gris bleutés, filets d'un pixel.
- Deux familles : Manrope pour les titres et les chiffres, JetBrains Mono pour tout le reste.
- Un seul accent vert (validation, focus, cap retenu) ; ambre pour l'attente et l'écart ; rouge pour l'erreur et le refus.
- Verre dépoli seulement sur ce qui flotte.
- Mouvement en CSS natif d'abord ; GSAP chargé après « load », seulement pour la signature (SplitText, Flip).
- Mouvement réduit : état final immédiat, même information.

## Colors

Une palette de salle de contrôle : quatre paliers de nuit bleutée, deux gris de texte, un vert signal et trois teintes sémantiques réservées aux approches et aux états. Contrastes calculés dans le livrable : texte sur fond 16,5:1, texte secondaire sur fond 6,8:1, texte secondaire sur surface 2 5,9:1, texte sur accent 10,7:1, accent sur fond 11,1:1, attention sur fond 11,1:1, erreur sur surface 7,2:1, adaptative 8,9:1, prédictive 7,9:1.

### Primary
- **Vert signal** (`accent`, #3ddc97) : bouton principal (« Valider et signer », « Créer et demander l'approche », « Demander »), anneau de focus, aiguille du cap retenu, moyeu des instruments, approche hybride, ligne recommandée, sceau, curseur de terminal, liens, sélection de texte, `caret-color` et `accent-color`. Il signifie toujours « conforme ou validé » ; il n'habille rien.
- **Encre sur vert** (`sur-accent`, #04140c) : texte posé sur l'accent plein (bouton principal, puce du sceau, sélection).
- **Vert voilé** (`accent-doux`, 12 %) et **trait vert** (`accent-trait`, 45 %) : fond et bordure des notices de succès, de la ligne recommandée, de l'élément de menu actif, halo de focus des champs, arc gradué des instruments.

### Secondary
- **Ambre d'attente** (`attention`, #f5b94a) et son voile (`attention-doux`) : « à décider », proposition en attente, aiguille de proposition quand l'humain s'en écarte, ligne humaine en écart, champ « Raison » devenu obligatoire, butée de la rose des caps, propositions de l'IA dans le panneau de skill, badge « Assistance ».

### Tertiary
- **Violet adaptatif** (`adaptive`, #b79cff) : réservé aux marques de l'approche adaptative (étiquette, aiguille de la rose, légende). Ajouté en relecture pour la distinguer de l'ambre « à décider ».
- **Bleu prédictif** (`predictive`, #5aa9ff) : réservé aux marques de l'approche prédictive.
- **Rouge d'erreur** (`erreur`, #ff7b72) et son voile (`erreur-doux`) : messages d'erreur du serveur, bouton « Refuser » et « Supprimer la clé », sceau d'une décision refusée, tuile « tâches en retard » quand elle est non nulle, jauge de budget au-delà de 90 %.

### Neutral
- **Nuit de salle** (`fond`, #0a0c0f) : couleur de `html`, `theme-color`, fond derrière la grille.
- **Nuit de console** (`fond-2`, #0e1115) : terminal de l'agent, champs de saisie, blocs `pre`, entrées du journal, panneau de skill déplié.
- **Panneau** (`surface`, #12161b) : panneaux, tuiles, bandeau de l'instrument.
- **Panneau relevé** (`surface-2`, #181d24) : boutons secondaires, en-tête du flux, survol des lignes et des tuiles, cartes d'agents en mobile.
- **Filet** (`ligne`, #232a33) et **filet fort** (`ligne-forte`, #2f3843) : bordures, séparateurs, fond des jauges vides, arc nu des instruments, barre de défilement.
- **Texte** (`texte`, #e8ecef) et **texte secondaire** (`texte-2`, #8f9aa6) : texte courant ; libellés, aides, dates, graduations, aiguille de proposition.
- **Verre** (`verre`, 72 %) et **bord de verre** (`verre-bord`, 7 %) : matière des éléments flottants (voir Elevation & Depth).
- **Grille** (`grille`, 4,5 %) : quadrillage du fond.

### Named Rules
**La règle du signal unique.** Le vert veut dire « conforme, validé, signé, ici ». Il n'est jamais décoratif ; un aplat vert est un bouton principal ou un sceau.

**La règle des approches.** Chaque approche a sa teinte et la garde partout (étiquette, aiguille, légende, répartition) : hybride = vert, prédictive = bleu, adaptative = violet, à décider = ambre. On n'emploie pas ces teintes pour autre chose.

**La règle du sombre forcé.** Un seul thème, sombre. Pas de `prefers-color-scheme`, pas de bascule.

## Typography

**Display Font:** Manrope (avec system-ui, sans-serif), variable 200–800, hébergée par Boussole (OFL).
**Body Font:** JetBrains Mono (avec ui-monospace, SF Mono, Consolas, monospace), variable 100–800, hébergée par Boussole (OFL).

**Character :** une grotesque géométrique serrée pour ce qu'on lit d'un coup d'œil (titres, chiffres) et une chasse fixe pour ce qu'on lit en entier (sortie de l'agent, journal, formulaires). Le contraste entre les deux dit « tableau de bord » au-dessus, « console » en dessous. Aucun CDN : `@font-face` local, `font-display: swap`.

### Hierarchy
- **Display** (800, 3rem, interligne 1, −0,04em) : le total de projets de la rose des caps. Le code d'erreur (800, clamp 4–7rem, couleur `texte-2`) en est la variante géante.
- **Headline** (700, clamp 1,625–2,5rem, interligne 1,15, −0,03em) : titre de page (« Portefeuille », nom du projet). Les `h1` sans cette classe restent à clamp 1,5–2rem.
- **Title** (700, 1,125rem, interligne 1,3, −0,02em) : titres de panneaux (`h2`). `h3` : 700, 0,875rem, couleur `texte-2`.
- **Numeric** (Manrope 700, 1,5rem, interligne 1,1, chiffres tabulaires) : grands chiffres des tuiles, compteurs de la rose, budget. Le dénominateur (« / 12 ») descend à 0,6em en `texte-2`.
- **Body** (Mono 400, 0,875rem, interligne 1,6, zéro sans barre, ligatures contextuelles) : tout le texte courant. Paragraphes de lecture limités à 72ch.
- **Terminal** (Mono 400, 0,9375rem, interligne 1,65) : la sortie de l'agent et la ligne humaine, un cran au-dessus du corps parce que c'est la preuve principale.
- **Label** (Mono 500, 0,75rem) : étiquettes, badges, en-têtes de tableau, légendes, graduations (13 px dans l'instrument, 10 px dans la rose).

### Named Rules
**La règle des deux voix.** Manrope pour titres et chiffres, JetBrains Mono pour tout le reste. Pas de troisième famille, pas de police système en affichage.

**La règle des chiffres alignés.** Tout chiffre comparé (tuiles, dates, horodatages, compteurs, sceau) porte la classe `chiffre` : chiffres tabulaires.

**La règle de la casse naturelle.** Aucun libellé en capitales espacées ; les libellés sont en minuscules de phrase, comme une sortie de console.

## Layout

Mobile d'abord, coque d'application à barre latérale, contenu centré jusqu'à 1440 px.

- **Coque.** Sous 1024 px : barre supérieure collante en verre, logo à gauche, bouton « Menu » (44 × 44) qui ouvre un `popover` natif. À partir de 1024 px : grille `200px | 1fr`, la barre devient une colonne collante de toute la hauteur, le menu y est déplié et l'opérateur est poussé en bas.
- **Main.** Marges 20/16 px et 120 px en bas sur mobile (place pour la barre « Décider ») ; 28/24/64 px à partir de 1024 px.
- **Portefeuille.** Panneau du tableau de bord en flex (rose puis lecture) ; à partir de 900 px, grille `minmax(320px, 5fr) 7fr`, écart 40 px. Sous le tableau de bord, liste et création : une colonne, puis `7fr | minmax(320px, 5fr)` à partir de 1100 px, le panneau de création devenant collant. Sous 700 px, le tableau des projets devient une liste de cartes (nom sur toute la largeur, approche et date dessous) ; la ligne entière reste cliquable.
- **Cockpit du projet (variante A).** Trois zones nommées : `flux` (sortie de l'agent et instrument), `dock` (décision), `rail` (état et journal).
  - sous 760 px : flux, puis dock, puis rail, empilés ; la barre « Décider » flotte en bas ;
  - de 760 à 1099 px : `flux | dock 300px`, rail sur deux colonnes dessous ; dock collant à 76 px ;
  - à partir de 1100 px : `rail 280px | flux | dock 300px`, rail et dock collants à 28 px. Le bas de page (question, fiche) reprend la même grille.
- **Réglages.** Une colonne de panneaux ; le tableau des agents devient une carte par agent sous 720 px (option 5A), libellés fournis par `data-label`.
- **Rythme.** Pas de 4 px : 4, 8, 12, 16, 20, 24, 32, 40. Écart standard entre panneaux 16 px, rembourrage de panneau 20 px (24/32 px pour le portefeuille).
- **Points de rupture observés :** 640, 700, 720, 760, 900, 1024, 1100 px.

## Elevation & Depth

Système à **paliers tonals**, pas à ombres. La profondeur se lit dans la luminosité : fond → console (`fond-2`) → panneau (`surface`) → panneau relevé (`surface-2`), chaque palier bordé d'un filet d'un pixel. Une seule ombre existe et elle est réservée à ce qui flotte au-dessus du contenu.

### Shadow Vocabulary
- **Ombre de flottement** (`box-shadow: 0 24px 48px -24px rgb(0 0 0 / 0.6)`) : dock de décision, menu replié, barre « Décider », toast. Jamais sur un panneau posé.
- **Halo de focus** (`box-shadow: 0 0 0 3px` voile vert) : champs au focus ; voile ambre sur le champ « Raison » quand il devient obligatoire. La pastille de l'opérateur porte le même halo vert.

### Verre dépoli
Matière `verre` + bord `verre-bord` + `backdrop-filter: blur(16px) saturate(150%)`. Porté par : la barre de navigation, le menu replié, le dock de décision, le panneau de création quand il est collant (≥ 1100 px ; il redevient opaque en dessous), la barre « Décider » (rendue presque opaque, 94 %, parce qu'elle passe sur du texte).

### Named Rules
**La règle du verre dépoli.** Le verre est réservé à ce qui flotte (barre, menu, dock, barre « Décider », création collante). Jamais derrière un texte long : le terminal, les panneaux, la fiche et le journal sont des aplats opaques.

**La règle de l'ombre unique.** Une seule ombre, pour un seul sens : « ceci est au-dessus ». Les panneaux posés n'ont que leur filet.

## Shapes

- **Rayons.** 8 px pour les commandes, champs, notices et blocs de code ; 12 px pour les panneaux, tuiles groupées, dock, menu, toast ; pilule (999 px) pour les étiquettes, badges, sceau, sous-menu, questions types et barre « Décider » ; 4 px pour `kbd`, `code` en ligne et l'anneau de focus.
- **Filets.** Toujours 1 px. Les tuiles sont séparées par un écart d'un pixel sur fond `ligne` (grille capillaire), pas par des bordures individuelles. Le passage de la sortie de l'agent à la décision humaine est un filet **pointillé** (`ligne-forte`).
- **Points.** Sceau du journal : cercle de 10 px, contour 1,5 px (plein vert si validé ou modifié, plein rouge si refusé, contour ambre si en attente). Point d'étiquette : 6 px. Pastille de l'opérateur : 8 px. Carrés de légende : 8 px, rayon 2 px.
- **Cadrans.** Demi-cercle de rayon 100 sur un centre (120, 120), graduations tous les 10°, majeures tous les 30° ; c'est la forme-signature, reprise dans le logo (aiguille de boussole, pointe nord verte).
- **Icônes.** SVG en ligne de 16 px, trait 1,5 px, extrémités arrondies, `currentColor` (option 4A, à la place des émojis). Jeu fermé dans `_icones.html` : projets, réglages, menu, retour, ok, alerte, raffiner, envoyer, signer, agent, plus, journal, clé.

## Components

### Buttons
Tactiles et nets, comme des touches de console.
- **Shape :** rayon 8 px, hauteur minimale 44 px, rembourrage horizontal 16 px, icône et libellé espacés de 8 px.
- **Secondaire (défaut) :** fond `surface-2`, filet `ligne-forte`, texte `texte`, Mono 500. Survol : le filet passe en `texte-2`.
- **Principal :** aplat `accent`, texte `sur-accent` en 700. Survol : accent mêlé à 12 % de texte. Un seul principal par zone de décision.
- **Danger :** transparent, texte et filet rouges (45 %) ; survol sur voile rouge. Sert à « Refuser » et « Supprimer la clé ».
- **Lien :** transparent, texte vert, 36 px de haut à l'œil, zone cliquable étendue à 44 px par un pseudo-élément ; survol sur voile vert. Pour « modifier » un skill, « Revenir à cette version », « Fermer ».
- **États :** appui `scale: 0.97` (60 ms) ; désactivé à 55 % d'opacité, curseur `progress` (formulaires longs : le bouton se désactive et un statut « Le sélecteur lit le PMBOK… » apparaît avec le curseur clignotant).

### Chips (étiquettes, badges, questions types)
- **Étiquette :** pilule Mono 500 12 px, 6 × 10 px, filet `ligne-forte`, texte `texte-2`, point de 6 px en `currentColor`. Variantes par approche (`a-etiq-hybrid` vert, `a-etiq-predictive` bleu, `a-etiq-adaptive` violet, `a-etiq-undecided` ambre) : texte de la teinte, filet à 45 %, fond à 12 %.
- **Badge :** pilule plus discrète, 5 × 8 px, pour l'approche courante et l'autonomie (Automatisation vert, Assistance ambre, Augmentation texte).
- **Questions types :** pilules transparentes de 36 px (zone cliquable de 44 px) qui remplissent le champ sans rien envoyer.

### Cards / Containers
- **Panneau :** fond `surface`, filet `ligne`, rayon 12 px, rembourrage 20 px ; survol : filet `ligne-forte`. Toute section de page est un panneau titré (`aria-labelledby`).
- **Tuiles :** grille capillaire (écart 1 px sur `ligne`), chaque tuile en `surface`, 14 × 16 px, grand chiffre Manrope au-dessus d'un libellé Mono 12 px ; survol `surface-2`. Jauge de 4 px sous le chiffre (verte, ambre ou rouge au-delà de 90 % de budget).
- **Journal :** liste ordonnée d'entrées `fond-2`, rayon 8 px ; tête = sceau + titre + statut, puis date et signataire en chiffres tabulaires, puis la raison.

### Inputs / Fields
- **Style :** fond `fond-2`, filet `ligne`, rayon 8 px, 44 px de haut, 10 × 12 px, Mono 14 px ; espace réservé en `texte-2` opaque. Libellé au-dessus, Mono 13 px `texte-2`, écart 6 px.
- **Survol :** filet `ligne-forte`. **Focus :** filet vert + halo vert de 3 px (pas de contour par-dessus).
- **Obligatoire par écart :** quand l'approche choisie s'écarte de la proposition, le champ « Raison » prend un filet ambre et un halo ambre, et tressaille (GSAP élastique de 4 px) si GSAP est là.
- **Budget :** `<meter>` natif (10 px, piste `ligne`, valeur verte), bornes `low`/`high`/`optimum` laissées au navigateur.

### Navigation
- **Menu :** liens Mono 500 14 px de 44 px de haut, icône de 16 px, `texte-2` ; survol `surface-2` ; page courante (`aria-current="page"`) sur voile vert, texte `texte`. Sous 1024 px, le menu est un `popover` natif en verre ancré en haut à droite, qui se ferme au choix d'un lien.
- **Retour et sous-menu :** fil « ‹ Projets » en tête de page projet ; sous-menu des réglages en pilules d'ancres.
- **Lien d'évitement :** « Aller au contenu », caché au-dessus de l'écran, visible au focus.

### L'instrument de cap (page projet)
Le cœur de l'identité : la proposition de l'agent et la décision humaine sur le même cadran.
- **Cadran :** demi-arc nu (`ligne-forte`) et arc de zone de −60° à +60° (`accent-trait`, 3 px, bouts ronds), 19 graduations de −90° à +90° (majeures à ±30° et ±90° plus épaisses), repères « prédictive · hybride · adaptative » en Mono 13 px.
- **Angles (depuis la verticale) :** prédictive −60°, hybride 0°, adaptative +60°, à décider −90° (butée gauche). Les mêmes valeurs sont écrites dans `_instrument.html`, `projects.html` et `signature.js` ; elles restent identiques dans les trois.
- **Aiguille de proposition :** trait pointillé `3 4` de 1,5 px en `texte-2`, plus courte. Elle ne bouge jamais après l'arrivée : c'est ce que l'agent a proposé.
- **Aiguille du cap retenu :** trait plein vert de 2,5 px terminé par une pointe triangulaire, plus longue. Elle suit le menu « Approche retenue » (variable `--cap-retenu`, transition `transform` de 900 ms sur le ressort).
- **Écart :** dès que le choix diffère de la proposition, la figure passe en `data-ecart="oui"` et l'aiguille pointillée devient ambre ; la ligne humaine du terminal devient ambre et le champ « Raison » est marqué obligatoire.
- **Moyeu :** cercle `surface` cerclé de vert ; il « bat » (échelle 1,8 → 1) à la validation.
- **Lecture :** légende sous le cadran (« proposition : … », « cap retenu : … ») avec ses deux échantillons de trait ; le `<title>` du SVG est réécrit à chaque changement de cap.
- **Entrée :** l'aiguille de proposition part de la butée (−90°) et se pose en 1 s (délai 300 ms) ; le cap retenu suit en 1,3 s sur le ressort (délai 450 ms).

### La rose des caps (portefeuille)
L'instrument à l'échelle du portefeuille : une aiguille par projet, à l'angle de son approche, dans la teinte de son approche.
- **Repères :** posés le long de l'arc sur des tracés de 60° (`textPath`), Mono 10 px ; la butée affiche « à décider · N » en ambre sous l'extrémité gauche.
- **Projets décidés :** répartis autour du cap de leur approche avec un pas de `min(7°, 20° / (n − 1))` ; l'écart total est donc **plafonné à ±10°**, un secteur ne déborde jamais sur son voisin. Aiguille de 2,5 px terminée par un point de 3,5 px.
- **Projets « à décider » :** tous **garés à −90°**, sur la butée, hors de l'arc gradué de zone ; aiguille plus courte et plus fine, en ambre.
- **Lecture à côté :** total en Display, puis trois cases (hybride, prédictive, adaptative) en chiffres Manrope, puis la date du dernier projet créé. Les chiffres sont calculés dans le gabarit à partir de la seule liste `projects`.
- **Entrée :** chaque aiguille part de la butée et se pose sur le ressort en 600 ms, en cascade (`250 ms + rang × pas`, pas = `min(160 ms, 300 ms / total)`) : la dernière aiguille est posée en 1,2 s au plus, quel que soit le nombre de projets.
- **Accessibilité :** `role="img"` et un `<title>` qui donne le compte par approche ; chaque aiguille a son `<title>` (nom du projet : approche).

### La signature (« la ligne humaine »)
Le geste qui distingue Boussole : l'agent écrit, l'humain répond, le journal scelle.
1. **Sortie de l'agent écrite ligne à ligne.** Le texte est dans le HTML dès le départ (lisible sans script). Pour chaque ligne visuelle, un voile de la couleur du terminal se retire de gauche à droite en `steps(n caractères)` et un curseur vert avance avec lui : environ 25 ms par caractère, 1,2 s au plus pour toute la sortie, départ à 120 ms. Le voile prend la teinte de ce qu'il couvre (la ligne recommandée). Web Animations API, transformations seulement.
2. **Recommandation allumée.** La ligne « Approche recommandée : … » est repérée et encadrée (voile et trait verts, rayon 8 px, débord de 10 px) ; elle s'allume (opacité 0,5 → 1, 300 ms) quand l'écriture finit.
3. **Ligne humaine.** Sous un filet pointillé, « › décision humaine : … » répond au choix : « conforme à la proposition » en vert, ou « écart avec la proposition (…) : raison obligatoire » en ambre. Avec GSAP, la phrase se retape caractère par caractère (SplitText, 11 ms par caractère). Un curseur bloc vert clignote en fin de ligne (1,1 s, `steps(1)`).
4. **Validation.** Au clic sur « Valider et signer » : la ligne recommandée passe au vert plein (22 %) et reçoit l'horodatage « validation envoyée · HH:MM:SS » ; une puce de sceau verte (« signature envoyée · HH:MM:SS ») part de cette ligne et **se pose dans l'entrée en attente du journal par Flip** (750 ms, `power3.inOut`), le point du sceau rebondit (2,4 → 1) ; le moyeu de l'instrument bat. Le formulaire part normalement, rien n'est bloqué. Au refus : la ligne humaine passe en ambre, « refus envoyé à HH:MM:SS ».
5. **Après le serveur.** Quand la page revient avec la notice « Décision enregistrée et journalisée. », l'entrée la plus récente (`data-sceau-recent`) reçoit le sceau posé (fond vert voilé) sans vol.
- Sans GSAP ou en mouvement réduit : mêmes textes, même vert, même sceau, posés directement.

### Terminal (flux de l'agent)
Tête en `surface-2` (titre et horodatage de la proposition), bandeau de l'instrument en `surface`, puis la console en `fond-2`, 20 × 16 px, typographie Terminal, hauteur minimale 280 px quand une sortie existe. Invite « › sélecteur d'approche · proposition : … » en `texte-2`. Aplat opaque, toujours.

### Dock de décision et barre « Décider »
- **Dock :** panneau flottant en verre, rayon 12 px, 20 px, ombre de flottement ; formulaire en une colonne (approche retenue, raison, puis « Valider et signer » et « Refuser » pleine largeur), note de signature dessous.
- **Barre « Décider » (sous 760 px) :** pilule fixe en bas (52 px, marges 12 px, zone sûre respectée) « Décider · {proposition} » qui mène au dock ; elle s'efface (opacité et translation de 16 px) dès que le dock est visible (IntersectionObserver) pour ne jamais rester sur le texte.

### Fond vivant
Couche fixe, `z-index: -1`, inerte (`pointer-events: none`, `contain: strict`), `aria-hidden`.
- Grille de 32 px à 4,5 % de blanc ; une seconde grille verte à 16 %, masquée par un disque centré sur le pointeur dont le rayon passe de 0 à 220 px (propriété enregistrée `--lueur-taille`, 600 ms) et se referme 1,6 s après le dernier mouvement.
- Une lueur radiale verte de 720 px (7 %) suit le pointeur avec retard (interpolation 0,08 par image) ; la boucle `requestAnimationFrame` ne tourne que pendant un déplacement et s'arrête onglet caché. Pointeur fin seulement.
- Sur écran tactile, la lueur dérive seule (18 s, aller-retour). Les grilles glissent de 96 px sur toute la hauteur de défilement (`animation-timeline: scroll(root)`, si pris en charge).

### Mouvement (grammaire commune)
- **CSS natif d'abord.** Fond vivant, jauges (`scaleX`, 900 ms, délai 380 ms), instrument et rose (keyframes sur le ressort), entrée du titre (700 ms, de 35 % d'opacité et 18 px), transitions de page (`@view-transition`, 260 ms ; le titre et le journal portent leur `view-transition-name`), menu replié et fragments HTMX (`@starting-style`), chevron des `details`, appui des commandes. Aucun script dans le chemin critique.
- **Petit script sans bibliothèque.** Compteurs du tableau de bord (valeur finale dans le HTML, roulement de 700 ms seulement à partir de 10), écriture de la sortie (Web Animations API), barre « Décider ».
- **GSAP pour la signature seulement.** `gsap`, `SplitText` et `Flip` sont chargés **après l'événement « load »** (pendant un temps mort, au plus 1,5 s), à la suite, avec intégrité SRI, depuis `/static/gsap/` (licence GSAP Standard). Ils ne sont jamais chargés en mouvement réduit. Avant leur arrivée, ou s'ils échouent, chaque geste donne la même information sans animation.
- **Courbes :** `--sortie` cubic-bezier(0.22, 1, 0.36, 1) pour tout ce qui arrive ; `--ressort` (linear() qui dépasse de 10 % puis se pose) pour les aiguilles ; `--expo` cubic-bezier(0.16, 1, 0.3, 1) pour les jauges.
- **Propriétés :** `transform`, `opacity` (et `scale`, `translate`, `rotate` individuels), plus le masque du fond (peinture). Jamais de propriété de mise en page.
- **Mouvement réduit = état final direct :** durées ramenées à 0,01 ms, une seule itération, curseur fixe, grille éclairée et lueur retirées, compteurs et écriture sautés, GSAP non chargé.

### Accessibilité
- **Régions annoncées :** chaque section est titrée (`aria-labelledby`) ; navigation principale et sous-menu étiquetés ; notices en `role="status"`, erreurs en `role="alert"` ; `#answers` et `#key-section` en `aria-live="polite"`. La ligne humaine animée est `aria-hidden` et doublée d'une copie masquée en `aria-live="polite"` : le lecteur d'écran entend la phrase d'un bloc, pas lettre à lettre.
- **Natif d'abord :** `<meter>` pour le budget (texte de repli « N % »), `popover` pour le menu, `details`/`summary`, `<select>` et `<table>` réels (reconfigurés en cartes par CSS, avec `data-label`).
- **Focus visible :** contour vert de 2 px décalé de 2 px partout ; halo vert sur les champs ; pour les lignes de projets, le lien couvre toute la ligne (`::after`) et la ligne s'éclaire quand le lien a le focus. `main` reçoit le focus du lien d'évitement.
- **Cibles :** 44 px (`--cible`) pour les commandes, champs, liens du menu et `summary`. Les pilules secondaires (sous-menu, questions types, bouton lien, 36 px à l'œil) et le lien de retour (32 px) gardent leur rendu compact mais leur zone cliquable atteint 44 px (pseudo-élément `::after` qui déborde verticalement) ; jamais en dessous.
- **Graphiques :** instrument et rose en `role="img"` avec `<title>` à jour ; icônes et éléments décoratifs en `aria-hidden` et `focusable="false"`.

## Do's and Don'ts

### Do:
- **Do** garder le vert pour « conforme, validé, signé, focus » et l'ambre pour « à décider, écart » ; une approche garde sa teinte partout.
- **Do** poser tout nouveau contenu sur les paliers tonals (`fond-2` → `surface` → `surface-2`) bordés d'un filet de 1 px.
- **Do** réserver le verre dépoli et l'ombre de flottement à ce qui flotte (barre, menu, dock, barre « Décider », panneau collant).
- **Do** écrire les chiffres en Manrope tabulaire (classe `chiffre`) et le reste en JetBrains Mono, en minuscules de phrase.
- **Do** mettre l'état final dans le HTML (valeur de jauge en `--p`, compteur, texte de la sortie, angle en `--cap`) et laisser l'animation seulement le dessiner.
- **Do** animer en CSS natif d'abord ; ne recourir à GSAP que pour la signature, chargé après « load », et toujours prévoir l'état final sans lui.
- **Do** respecter `prefers-reduced-motion` : même information, aucun mouvement.
- **Do** garder les mêmes angles d'approche (−60°, 0°, +60°, −90°) dans les trois fichiers qui les portent.
- **Do** donner 44 px à toute commande principale et un focus visible vert.

### Don't:
- **Don't** mettre du verre ou un fond animé derrière un texte long (sortie de l'agent, fiche, journal, réponses) : aplat opaque.
- **Don't** utiliser l'accent vert en décoration (dégradés, titres colorés, fonds de section).
- **Don't** ajouter un thème clair ni une bascule de thème.
- **Don't** faire bouger l'aiguille pointillée de la proposition après son arrivée : elle est la trace de ce que l'agent a proposé.
- **Don't** placer un projet « à décider » dans l'arc gradué de la rose, ni laisser un secteur dépasser ±10° autour de son cap.
- **Don't** animer une propriété de mise en page (largeur, hauteur, marges, position).
- **Don't** charger GSAP dans le chemin critique ni en mouvement réduit.
- **Don't** introduire d'émoji, d'icône en police ou de glyphe en guise d'icône : SVG de `_icones.html`, trait 1,5 px.
- **Don't** écrire de libellé en capitales espacées ni de surtitre au-dessus des titres.

## Ce qui est figé

La refonte ne touche que l'apparence. Ce qui suit est la logique métier, vérifiée par `tests/boussole/scenario.cjs` (« logique métier identique ») ; toute évolution du design doit le laisser intact.

### Routes et méthodes
| Route | Méthode | Champs | Mode |
|---|---|---|---|
| `/` | GET | — | redirection vers les projets |
| `/projects` | GET | — | page |
| `/projects` | POST | `name` (obligatoire, 200 car. max), `description` | formulaire classique |
| `/projects/{project_id}` | GET | — | page |
| `/projects/{project_id}/approach` | POST | — | formulaire classique |
| `/projects/{project_id}/decisions/{decision_id}` | POST | `verdict` (`approve` \| `reject`, porté par les boutons), `approach` (`predictive`, `hybrid`, `adaptive`), `reason` | formulaire classique |
| `/projects/{project_id}/ask` | POST | `agent`, `question` | HTMX |
| `/settings` | GET | — | page |
| `/settings/api-key` | POST | `api_key` | HTMX |
| `/settings/api-key/test` | POST | — | HTMX |
| `/settings/api-key/delete` | POST | — | HTMX, `hx-confirm` |
| `/settings/agents/{agent_id}/model` | POST | `model` | HTMX, `hx-trigger="change"` |
| `/settings/agents/{agent_id}/skill` | GET, POST | `text`, `source` (`ai_refined` en caché), `reason` | HTMX |
| `/settings/agents/{agent_id}/skill/refine` | POST | `instruction` (+ `text` via `hx-include`) | HTMX |
| `/settings/agents/{agent_id}/skill/revert/{version}` | POST | — | HTMX |
| `/static/…` | GET | — | fichiers statiques |
| `/health` | GET | — | santé |

### Attributs HTMX (cible, échange, indicateur)
- Question à un agent : `hx-post=".../ask"`, `hx-target="#answers"`, `hx-swap="afterbegin"`, `hx-indicator="#asking"`, `hx-on::after-request` qui vide le formulaire en cas de succès.
- Clé : `hx-target="#key-section"`, `hx-swap="innerHTML"` (enregistrer, tester, supprimer avec `hx-confirm="Supprimer la clé du coffre ?"`).
- Modèle : `hx-target="#status-{slug}"`, `hx-swap="innerHTML"`, `hx-trigger="change"`, sur `select.model-select` ou sur le champ texte de repli.
- Skill : `hx-get`/`hx-post` vers `#skill-{slug}` en `innerHTML` ; raffinement avec `hx-include="#skill-text-{slug}"` et `hx-indicator="#refining-{slug}"`.
- `slug` = identifiant de l'agent, points remplacés par des tirets.

### Identifiants et crochets
- Ids : `#contenu`, `#menu`, `#answers`, `#asking`, `#key-section`, `#status-{slug}`, `#skill-{slug}`, `#skill-text-{slug}`, `#refining-{slug}`, `#model-options` (gabarit des modèles, lu par le script des réglages), `#decision` (cible de la barre « Décider »), `#titre-creation` (cible de « Nouveau projet »).
- Crochets des scripts (`data-*`) : `data-decision`, `data-sortie`, `data-terminal`, `data-preuve`, `data-instrument`, `data-propose`, `data-ecart`, `data-cap-retenu`, `data-aiguille-retenu`, `data-anim-propose`, `data-anim-retenu`, `data-ligne-humaine`, `data-visible`, `data-annonce`, `data-exige`, `data-journal`, `data-statut`, `data-sceau-recent`, `data-compteur`, `data-rose`, `data-approche`, `data-suggestion`, `data-label`, `data-current`.
- Couplages au texte du serveur : la ligne recommandée est trouvée par `/approche\s+recommand/i` dans la sortie de l'agent ; l'option présélectionnée et l'aiguille de proposition viennent de `labels[a] in pending.title` ; `signature.js` réécrit le `<title>` de l'instrument après « cap retenu ».

### Messages du serveur (jamais réécrits dans l'interface)
- Projets : « Le projet doit avoir un nom. » · « Proposition impossible : … » · « Nouvelle proposition du sélecteur. » · « Décision enregistrée et journalisée. » · « Une approche différente de la proposition demande une raison. » · « Un refus demande une raison. » · « Clé de signature du journal absente : un humain doit la créer (init-key). » · « Clé OpenRouter absente : saisis-la dans la page Paramètres. »
- Réglages : « La clé doit commencer par « sk-or- ». » · « Clé enregistrée dans le coffre du système. » · « Clé supprimée du coffre. » · « Aucune clé enregistrée. » · « Enregistré » · « Modèle inconnu d'OpenRouter. » · « Provenance refusée : manuelle ou raffinée par l'IA. » · « Enregistre d'abord la clé OpenRouter. » · « Version N rétablie. »
- Erreurs : pages 404 « Décision inconnue », « Projet inconnu », « Version inconnue », rendues par `error.html` avec le code, le message et le lien « Retour aux projets ».
- Textes qui engagent, à ne pas reformuler : la note de signature (« Tu valides en tant que … : ta décision est signée dans le journal d'audit. »), la note ADR 0008 sur les extraits envoyés, « La clé n'est jamais réaffichée, ni écrite dans le dépôt, la base ou les journaux. », « Au plafond, tout appel payant est refusé. », l'avertissement de réponse sans source citée.

### Dépendances et fichiers
- HTMX 2.0.3 servi localement avec son intégrité SRI ; GSAP (gsap, SplitText, Flip) servi depuis `/static/gsap/` avec intégrité SRI ; polices locales dans `/static/polices/` (OFL). Aucun CDN, aucun framework JS.
- Une seule feuille de style (`/static/boussole.css`) en tête, scripts en `defer` : c'est la condition du LCP.
- La version statique cliquable à la racine de `sorties/boussole/` (index.html, projet-*.html, reglages.html, erreur.html, `static/`) est une copie de démonstration que le serveur Python ignore ; sa feuille ne diffère que par les chemins relatifs des polices. Toute évolution des gabarits doit y être reportée à la main.
