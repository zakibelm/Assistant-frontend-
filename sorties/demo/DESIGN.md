---
name: TaskFlow AI
description: Carnet de planification - papier gris de bureau, encre, et un crayon brique pour marquer ce qui compte.
colors:
  accent: "#b03c0d"
  accent-fort: "#8c300a"
  sur-accent: "#ffffff"
  selection: "#f2d3c4"
  fond: "#f1f2ef"
  surface: "#fafaf8"
  texte: "#1b1d1c"
  secondaire: "#50565a"
  attenue: "#656b6e"
  trait: "#dcdfdc"
  bord-champ: "#80878a"
typography:
  display:
    fontFamily: "Literata, Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.5rem, 7vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"
    fontSize: "clamp(1.625rem, 4vw, 2rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  price:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.6
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  title:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.15
  lead:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.6
  small:
    fontFamily: "'Atkinson Hyperlegible Next', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  case: "4px"
  rayon: "8px"
  rayon-carte: "12px"
spacing:
  e-1: "4px"
  e-2: "8px"
  e-3: "12px"
  e-4: "16px"
  e-5: "20px"
  e-6: "24px"
  e-8: "32px"
  e-10: "40px"
  e-12: "48px"
  e-16: "64px"
  e-20: "80px"
  e-22: "88px"
  e-24: "96px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.sur-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.rayon}"
    padding: "12px 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-fort}"
    textColor: "{colors.sur-accent}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.texte}"
    typography: "{typography.body}"
    rounded: "{rounded.rayon}"
    padding: "12px 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.texte}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.texte}"
    rounded: "{rounded.rayon-carte}"
    padding: "24px"
  feature-ruled:
    backgroundColor: "transparent"
    textColor: "{colors.texte}"
    padding: "16px 0 0"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.texte}"
    typography: "{typography.body}"
    rounded: "{rounded.rayon}"
    padding: "12px 16px"
    height: "44px"
  nav-link:
    textColor: "{colors.secondaire}"
    typography: "{typography.label}"
    padding: "4px 0"
  task-preview:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.texte}"
    rounded: "{rounded.rayon-carte}"
    padding: "20px"
    width: "440px"
  task-checkbox:
    textColor: "{colors.accent}"
    rounded: "{rounded.case}"
    size: "20px"
---

# Design System: TaskFlow AI

## Overview

**Creative North Star: "Le carnet de planification"**

La page se lit comme un carnet posé sur un bureau : un papier gris légèrement froid, une feuille un peu plus claire pour ce qu'on consulte, de l'encre presque noire pour le texte, et un seul crayon brique qu'on ne sort que pour marquer ce qui compte. Le ton est calme, précis et crédible ; rien ne cherche à impressionner, tout cherche à être lu.

La densité est modérée, la mise en page large et aérée, structurée par des filets fins plutôt que par des boîtes. Une seule voix serif (Literata) ouvre la page dans le titre du hero, puis la police de lecture (Atkinson Hyperlegible Next) prend tout le reste. Le seul moment de spectacle est sobre : trois coches qui se tracent au crayon dans l'aperçu de tâches, une seule fois.

L'anti-référence confirmée par le brief est l'aspect « template SaaS généré » : pas de dégradés, pas de halos, pas de cartes flottantes à grosse ombre, pas de multiplication des accents.

**Key Characteristics:**
- Papier, feuille, encre : trois neutres qui portent toute la page.
- Un accent brique unique et rare, réservé à l'action et à la coche.
- Filets de 1px pour séparer, filet d'encre de 2px pour ouvrir un point.
- Serif pour le seul titre du hero, sans-serif hyperlisible partout ailleurs.
- Un seul effet marquant, avec un état final direct sous mouvement réduit.

## Colors

Une palette de bureau quasi neutre, à peine teintée, sur laquelle une seule couleur chaude fait office de crayon.

### Primary
- **Crayon brique** (accent): l'action principale de chaque zone (« Commencer gratuitement », « Choisir » sur la formule Pro, « Envoyer »), le cadre de la formule Pro, et le tracé des coches. Il sert aussi aux marques fonctionnelles d'état : anneau de focus, curseur de saisie, bord d'un champ focalisé, couleur native des contrôles (`accent-color`). Contraste du blanc dessus : 6:1.
- **Brique appuyée** (accent-fort): survol du bouton principal uniquement. Le crayon appuie plus fort, il ne change pas de couleur.
- **Blanc sur brique** (sur-accent): texte des boutons principaux.
- **Brique éclaircie** (selection): fond de la sélection de texte, seul usage.

### Neutral
- **Papier gris de bureau** (fond): fond de page, en-tête compris.
- **Feuille** (surface): ce qui se pose sur le papier : aperçu de tâches, cartes de tarifs, champs de formulaire, survol du bouton secondaire.
- **Encre** (texte): titres, texte courant, prix, filet d'ouverture des fonctionnalités. Contraste de 15:1 sur le papier.
- **Encre diluée** (secondaire): chapô, descriptions de cartes, liens de navigation au repos.
- **Mine claire** (attenue): mentions, compteur, unité « /mois », placeholders, pied de page, tâches faites. Contraste de 4,8:1 sur le papier, au plancher du texte courant.
- **Filet** (trait): séparateurs décoratifs (en-tête, sections, lignes de tâches, bords de cartes). Jamais seul porteur d'une information.
- **Bord de champ** (bord-champ): bords des champs, du bouton secondaire, de la case vide et du barré des tâches faites ; 3,25:1 sur le papier, au plancher des éléments d'interface.

### Named Rules
**La règle du crayon unique.** La brique est la seule couleur saturée de la page. Elle marque l'action principale, la formule Pro et les coches, plus les états fonctionnels (focus, saisie) ; elle n'habille jamais un titre, une icône décorative ou un fond de section.

**La règle des deux filets.** Un filet séparateur en Filet (1px) ne porte jamais seul une limite interactive ; dès qu'un bord doit être vu pour être utilisé (champ, bouton secondaire, case), il passe en Bord de champ.

## Typography

**Display Font:** Literata (avec Georgia, Times New Roman)
**Body Font:** Atkinson Hyperlegible Next (avec system-ui et la pile système)

**Character:** une serif de livre, posée et lisible, signe l'ouverture ; une sans-serif conçue pour la lisibilité fait tout le travail ensuite. Les deux polices sont servies avec la page (sous-ensemble latin, `font-display: swap`).

### Hierarchy
- **Display** (Literata 400, clamp 40-64px, interligne 1.05): le seul titre du hero, limité à 14ch.
- **Headline** (600, clamp 26-32px, interligne 1.15): titres de section, suivis de 32px d'air.
- **Price** (600, 36px, chiffres tabulaires): montant des formules ; l'unité « /mois » retombe en Body 400 couleur Mine claire.
- **Title** (600, 18px, interligne 1.15): titres de cartes, nom du produit dans l'en-tête.
- **Lead** (400, 18px, interligne 1.6): chapô du hero, limité à 46ch, en Encre diluée.
- **Body** (400, 16px, interligne 1.6): texte courant et boutons (en 500 pour les boutons, interligne 1).
- **Label** (500, 15px): étiquettes de champs ; les liens de navigation reprennent la taille en 400.
- **Small** (400, 14px): compteur de l'aperçu, pied de page.

### Named Rules
**La règle d'une seule voix serif.** Literata n'apparaît que dans le titre du hero. Tout autre titre, y compris les prix, reste en Atkinson Hyperlegible Next.

**La règle de la casse de phrase.** Aucun texte en capitales espacées : titres, boutons et étiquettes s'écrivent en casse normale.

## Layout

Un conteneur unique de 1120px maximum, centré, avec une gouttière de 16px sur mobile et 32px à partir de 720px. L'espacement suit une grille de 4px (de 4 à 96px) ; les sections respirent en 64px sur mobile et 88px à partir de la tablette, le hero en 48/64px puis 80/96px.

Points de rupture observés : 720px (cartes en trois colonnes, gouttière élargie) et 1024px (hero en deux colonnes 1.15fr / 1fr, l'aperçu calé à droite). En dessous, tout est empilé en une colonne. Les sections sont séparées par un filet de 1px en haut, jamais par un changement de fond. Les textes longs sont bornés (14ch pour le titre, 46ch pour le chapô, 560px pour le formulaire).

## Elevation & Depth

Le système est plat par défaut : la profondeur vient de la feuille (surface) posée sur le papier (fond) et d'un filet de 1px. Une seule ombre existe, sous l'aperçu de tâches du hero, pour qu'il se lise comme une fiche posée sur le bureau. La formule Pro est soulignée par un anneau, pas par une ombre.

### Shadow Vocabulary
- **Fiche posée** (`box-shadow: 0 1px 0 #dcdfdc, 0 12px 32px -20px rgba(27, 29, 28, 0.25)`): aperçu de tâches du hero, seul usage.
- **Anneau Pro** (`box-shadow: 0 0 0 1px #b03c0d`, avec bord brique): carte de la formule Pro, pour un cadre de 2px au total.

### Named Rules
**La règle de la fiche unique.** Une seule surface porte une ombre à la fois : l'aperçu du hero. Les cartes de tarifs et les champs restent à plat.

## Shapes

Des coins doucement arrondis et constants : 8px pour tout ce qui se clique ou se remplit (boutons, champs), 12px pour ce qui se pose (aperçu, cartes de tarifs), 4px pour les cases de l'aperçu. Les bords sont des traits de 1px ; le seul trait épais est le filet d'encre de 2px qui ouvre chaque fonctionnalité. Les tracés SVG ont des extrémités et jointures arrondies, comme un trait de crayon.

## Components

### Buttons
Nets et sans effet : un aplat brique ou un simple contour.
- **Shape:** coins doux (8px), hauteur minimale de 44px.
- **Primary:** aplat Crayon brique, texte blanc en 500, 12px / 20px de marge interne, bord de la même couleur.
- **Hover / Focus:** passage à la Brique appuyée en 150ms ; anneau de focus brique de 2px décalé de 3px ; léger enfoncement de 1px à l'appui, retiré sous mouvement réduit.
- **Secondary:** fond transparent, texte Encre, bord en Bord de champ ; au survol, fond Feuille et bord Encre.
- Un seul bouton principal par zone ; l'action concurrente passe en secondaire (« Voir la démo », formules Gratuit et Équipe).

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Feuille sur papier.
- **Shadow Strategy:** aucune (voir Elevation & Depth).
- **Border:** 1px Filet ; la formule Pro passe en bord brique doublé de l'anneau Pro.
- **Internal Padding:** 24px ; contenu empilé, bouton calé à gauche en bas après 24px d'air.

### Fonctionnalités en filet
Les fonctionnalités ne sont pas des cartes : un filet d'encre de 2px en haut, 16px d'air, puis titre et description, sans fond ni coin. Trois colonnes à partir de 720px, espacées de 32px.

### Inputs / Fields
- **Style:** fond Feuille, bord 1px Bord de champ, coins 8px, 12px / 16px de marge interne, 44px minimum ; étiquette visible au-dessus en Label.
- **Focus:** bord brique et anneau brique de 2px décalé de 1px ; curseur de saisie brique.
- **Error / Disabled:** non définis dans le build ; le statut du formulaire s'affiche en texte Encre 500 sous le formulaire.

### Navigation
Une barre sur le papier, séparée par un filet de 1px. Nom du produit en Title 600 à gauche ; liens en 15px Encre diluée, qui passent en Encre soulignée (décalage de 4px) au survol. Sur mobile, les liens passent à la ligne sous le nom. Un lien d'évitement « Aller au contenu » apparaît au focus.

### Aperçu de tâches (composant signature)
Une fiche de 440px maximum : en-tête « Aujourd'hui » avec un compteur en chiffres tabulaires, puis une liste de tâches séparées par des filets. Chaque tâche porte une case SVG de 20px (coins 4px, trait 1.5 en Bord de champ). Une tâche faite reçoit une coche brique (trait 2.25), une case brique et un texte barré en Mine claire.

C'est l'unique effet fort de la page : sans préférence de mouvement réduit, les trois coches se tracent l'une après l'autre (420ms chacune, courbe `cubic-bezier(0.16, 1, 0.3, 1)`, départ à 600ms puis tous les 550ms), la case vire à la brique et le texte se barre juste après. L'animation ne joue qu'une fois. Sous `prefers-reduced-motion: reduce`, l'état final s'affiche directement.

## Do's and Don'ts

### Do:
- **Do** réserver le Crayon brique à l'action principale, à la formule Pro, aux coches et aux états de focus et de saisie.
- **Do** poser les contenus consultables sur la Feuille avec un filet de 1px, et séparer les sections par un filet plutôt que par un fond.
- **Do** garder les boutons et les champs à 44px minimum, coins de 8px.
- **Do** donner à tout effet de mouvement un état final direct sous `prefers-reduced-motion: reduce`.
- **Do** utiliser les chiffres tabulaires pour les prix et les compteurs.

### Don't:
- **Don't** introduire une deuxième couleur d'accent ni teinter un fond de section.
- **Don't** utiliser Literata ailleurs que dans le titre du hero.
- **Don't** ajouter un second effet marquant : les coches de l'aperçu sont le seul (le brief en autorise un au plus).
- **Don't** utiliser le Filet comme seul bord d'un élément interactif.
- **Don't** reproduire l'aspect « template SaaS généré » : dégradés, halos, grosses ombres flottantes, capitales espacées.
