---
name: Assistant Projet
description: Le poste du matin d'un bureau de projets, en trois zones fixes (projets, décisions du jour, assistant).
colors:
  canvas: "#EEF1F4"
  surface: "#FFFFFF"
  sunken: "#E4E9EE"
  line: "#D3DAE1"
  line-strong: "#AEB9C4"
  field-line: "#6E7B8A"
  ink: "#121A24"
  muted: "#4E5B6B"
  primary: "#0B6E6C"
  on-primary: "#FFFFFF"
  primary-press: "#09595A"
  primary-soft: "#DCEDEC"
  status-todo: "#5E6B7A"
  status-doing: "#8A5A00"
  status-block: "#B3261E"
  status-done: "#1A6E44"
  soft-doing: "#F6EBD6"
  soft-block: "#F8E3E1"
  soft-done: "#DDEFE5"
  severity-low: "#7A8796"
  spot: "#C98A0B"
  spot-soft: "#FBEFC9"
typography:
  display:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  title:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "IBM Plex Sans, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
  numeric:
    fontFamily: "IBM Plex Mono, ui-monospace, Menlo, monospace"
    fontWeight: 500
    fontFeature: "tnum"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  full: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.primary-press}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  button-secondary-hover:
    textColor: "{colors.primary}"
  button-ghost:
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.ink}"
  input-field:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  chip-suggestion:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
    height: "32px"
  badge-kind:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.status-todo}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
  badge-kind-block:
    backgroundColor: "{colors.soft-block}"
    textColor: "{colors.status-block}"
  badge-kind-doing:
    backgroundColor: "{colors.soft-doing}"
    textColor: "{colors.status-doing}"
  badge-kind-done:
    backgroundColor: "{colors.soft-done}"
    textColor: "{colors.status-done}"
  status-pill:
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "5px"
    padding: "0 12px"
    height: "28px"
  card-decision:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "12px 16px"
  nav-item:
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  nav-item-current:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.ink}"
  tally:
    backgroundColor: "{colors.soft-block}"
    textColor: "{colors.status-block}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "28px"
  tally-zero:
    backgroundColor: "{colors.soft-done}"
    textColor: "{colors.status-done}"
---

# Design System: Assistant Projet

## Overview

**Creative North Star: "Le poste du matin"**

Un poste de travail que l'on ouvre en arrivant, pas une page que l'on parcourt. Trois zones restent à leur place sur ordinateur : le rail des projets à gauche, les décisions du jour au centre, l'assistant à droite. Ce qui bouge, c'est le contenu des zones, jamais leur emplacement. L'utilisateur doit savoir sans chercher où regarder, où agir et à qui demander.

Le système est celui d'un outil dense et calme. Gris bleutés froids, une seule couleur d'action (le vert canard), quatre couleurs d'état réservées aux états. Le texte courant est petit (14 px) et serré, les titres sont rares et nets. Le ton visuel est précis et sans reproche : un retard se signale par une pastille et une phrase, jamais par une alarme qui envahit l'écran. Le mouvement est celui d'un outil : il explique un changement (une carte réglée qui se replie, un compteur qui descend), il ne décore pas.

Thème sombre automatique (`prefers-color-scheme`), avec les mêmes rôles et les mêmes contrastes AA.

**Key Characteristics:**
- Trois zones fixes sur ordinateur ; sur téléphone, l'ordre devient décisions, projets, assistant.
- Une seule teinte d'action, le vert canard ; les états ont leurs propres couleurs, toujours en couple « fond doux + texte foncé ».
- Archivo pour les titres, IBM Plex Sans pour tout le reste, IBM Plex Mono seulement pour les chiffres et les dates.
- Surfaces blanches à filet fin sur un fond gris clair ; ombre réservée aux zones qui flottent.
- Mouvement « outil » : GSAP Flip, transform et opacité seulement, coupé en mouvement réduit.

## Colors

Une palette froide et retenue, où le vert canard est la seule couleur qui appelle le geste et où chaque teinte chaude ou rouge porte un état.

### Primary
- **Vert canard** (#0B6E6C) : action principale (« Je m'en occupe », envoyer à l'assistant), onglet et rubrique actifs, lien, curseur de saisie, anneau de focus, remplissage des barres d'avancement. 6,07:1 avec le blanc.
- **Vert canard appuyé** (#09595A) : survol et appui de l'action principale.
- **Vert canard voilé** (#DCEDEC) : fond de la rubrique courante dans le rail, avatar de l'assistant, recommandation d'une leçon, sélection de texte.

### Neutral
- **Gris matin** (#EEF1F4) : fond de la page et fond des champs de saisie (le champ se lit « creusé » dans la surface blanche).
- **Blanc poste** (#FFFFFF) : cartes, panneaux, rail, zone de l'assistant.
- **Gris creusé** (#E4E9EE) : bulles de l'assistant, en-têtes de tableau, bloc de résolution d'une carte, groupe « Voir comme / Recommencer ».
- **Filet** (#D3DAE1) : bordure des cartes et panneaux, séparateurs.
- **Filet appuyé** (#AEB9C4) : filet décoratif plus marqué : bordure des boutons secondaires, pointillés des états vides et de « + Ajouter », étoiles éteintes.
- **Contour de champ** (#6E7B8A) : contour de tout ce qui se remplit : champs, zones de texte, menus, « Voir comme », boîte de brief, titre éditable du plan. 4,32:1 sur blanc, 3,81:1 sur le fond, 3,53:1 sur la zone creusée.
- **Encre** (#121A24) : texte principal, titres ; fond du toast et de la visite guidée.
- **Encre seconde** (#4E5B6B) : métadonnées, libellés, texte d'aide, rubriques non actives. 6,11:1 sur le fond.

### États
- **À faire** (#5E6B7A), **En cours / surcharge** (#8A5A00), **Bloqué / en retard** (#B3261E), **Réglé / terminé** (#1A6E44). Pastilles de statut pleines (texte blanc, 5,4 à 6,5:1) ou badges doux sur leur fond voilé : #F6EBD6, #F8E3E1, #DDEFE5 (5,0 à 5,3:1).
- **Sévérité faible** (#7A8796) : décision mineure, sans couleur d'alerte.
- **Ambre de repère** (#C98A0B) et **ambre voilé** (#FBEFC9) : uniquement le repère de la visite guidée (contour) et le bref surlignage de « ce qui vient de changer ».

### Thème sombre
Mêmes rôles, valeurs propres : fond #0E141B, surface #161E27, creusé #1D2732, filet #2A3644, contour de champ #7D8DA0 (4,46 à 5,46:1), encre #E6EBF0, encre seconde #9AA8B7, vert canard éclairci #5CC4BF avec texte #04201F, états #A9B4C2 / #E5AD52 / #F2958B / #6BC795 sur fonds #3A2C12 / #3D1F1C / #173326. La visite guidée s'inverse (fond clair #E6EBF0, accent #0B6E6C).

### Named Rules
**The One Action Color Rule.** Le vert canard est la seule couleur d'action. Un bouton n'est jamais rouge, ambre ou vert d'état : les couleurs d'état décrivent, elles ne commandent pas (seul « Supprimer » prend le texte rouge, sans fond).

**The Pair Rule.** Un état se montre en couple : texte foncé de l'état sur son fond voilé, ou pastille pleine à texte blanc. Jamais une couleur d'état seule sur un grand aplat, jamais une bande latérale colorée sur une carte.

**The Field Edge Rule.** Ce qui se remplit a un contour d'au moins 3:1 contre ce qui l'entoure (contour de champ). Les filets #D3DAE1 et #AEB9C4 sont décoratifs : ils ne bordent jamais un champ.

**The Amber Is Attention Rule.** L'ambre de repère ne sert qu'à montrer où regarder (visite guidée, élément qui vient de changer) et disparaît d'elle-même. Elle ne porte aucun état durable.

## Typography

**Display Font:** Archivo 600 / 700 (repli Segoe UI, system-ui)
**Body Font:** IBM Plex Sans 400 / 500 / 600 (repli Segoe UI, system-ui)
**Label/Mono Font:** IBM Plex Mono 400 / 500 (repli ui-monospace, Menlo)

**Character:** Archivo donne aux titres une tenue serrée et un peu industrielle ; Plex Sans, neutre et très lisible en petit, porte la densité de l'outil. Plex Mono aligne les chiffres et les dates comme sur un tableau de bord.

### Hierarchy
- **Display** (Archivo 700, 28 px, 1,15, -0,015 em) : un seul par écran : « Bonjour… », nom du projet, titre de page, titre éditable d'un nouveau projet.
- **Headline** (Archivo 700, 20 px, -0,01 em) : titres de section (« À décider », « Rythme des projets »), nom de l'assistant, titres de panneau.
- **Title** (Plex Sans 600, 16 px, 1,35) : titre d'une carte de décision, d'un groupe de tâches, d'une leçon. Le nom d'un projet dans sa carte de rythme passe en Archivo 600, 16 px.
- **Body** (Plex Sans 400, 14 px, 1,5 ; 15 px sur téléphone) : tout le texte courant. Phrase d'accroche du point du jour en 16 px, 62 caractères au plus ; descriptions en 70 à 72 caractères au plus.
- **Label** (Plex Sans 500 à 600, 12 à 13 px, casse normale) : métadonnées, badges, en-têtes de tableau, libellés de champ.
- **Numeric** (Plex Mono 500, chiffres tabulaires) : compteur du jour, dates saisies. Partout ailleurs, les chiffres de Plex Sans passent en `tabular-nums`.

### Named Rules
**The Mono Is For Numbers Rule.** IBM Plex Mono ne sert qu'aux chiffres, aux dates et aux identifiants techniques (modèle d'IA). Jamais pour un libellé, un titre ou une phrase.

**The Sentence Case Rule.** Aucune capitale ni espacement élargi sur les libellés : rubriques, badges et en-têtes restent en casse de phrase, en 12 px, et se distinguent par la couleur et la graisse.

## Layout

Grille de poste sur ordinateur : rail des projets de 236 px collé en hauteur d'écran, puis l'écran courant, lui-même en deux colonnes (contenu fluide + assistant de 344 px, collé à 24 px du haut). Marges de page de 24 px. Rythme d'espacement sur une base de 4 px : 4, 8, 12, 16, 20, 24 ; 8 px entre cartes d'une même liste, 20 px entre sections, 24 px entre colonnes.

- **Tablette (≤ 1099 px)** : le rail devient une bande de rubriques en pastilles, défilante à l'horizontale et collée en haut ; l'assistant passe sous le contenu ; marges de 20 px.
- **Téléphone (≤ 760 px)** : marges de 16 px, cibles tactiles de 44 px partout, le tableau des tâches devient une ligne-carte par tâche (libellés « Échéance », « Note de retard », « Évaluation » ajoutés en tête de cellule).
- **≤ 360 px** : le nom de la marque se masque, la tuile reste.

Cibles d'action de 40 px au moins au clavier et à la souris, 44 px en pointeur grossier.

### Named Rules
**The Fixed Desk Rule.** Sur ordinateur, les trois zones ne bougent jamais : rail et assistant sont collés, seul le centre défile. Une nouvelle vue s'insère dans le centre, elle ne remplace pas le poste.

## Elevation & Depth

Système plat par défaut, avec une ombre douce unique pour ce qui flotte. La profondeur se lit d'abord par le ton : fond gris, surfaces blanches, zones creusées en gris plus soutenu.

### Shadow Vocabulary
- **Ombre de zone** (`box-shadow: 0 1px 2px rgb(18 26 36 / .06), 0 8px 24px -12px rgb(18 26 36 / .18)`) : zone de l'assistant, assistant du projet, panneau de note ouvert, boîte de saisie d'un brief, toast.
- **Ombre de visite** (`box-shadow: 0 12px 32px -12px rgb(0 0 0 / .45)`) : la boîte de visite guidée, posée au pied du rail.

### Named Rules
**The Flat Card Rule.** Les cartes de décision, de projet et les panneaux restent plats (filet de 1 px, aucune ombre). L'ombre est réservée aux zones qui accompagnent l'utilisateur pendant le défilement ou qui s'ouvrent par-dessus.

## Shapes

Coins doucement arrondis, de plus en plus ronds à mesure que l'objet est petit et cliquable. Cartes et panneaux à 10 px, contrôles (boutons, champs, menus) à 8 px, petites cibles en ligne (sélecteur de responsable, bouton de note, fermeture) à 6 px, pastille de statut à 5 px, badge « exemple » à 4 px. Badges, filtres, suggestions et compteur sont en pilule complète (999 px). Les bulles de conversation gardent un coin de 4 px du côté de leur auteur. Le logo est une tuile sombre arrondie (7 px sur 28 px). Bordures toujours de 1 px (2 px en pointillé sous le titre éditable) ; le pointillé signale ce qui reste à faire ou à ajouter (état vide, « + Ajouter », titre éditable).

## Components

### Buttons
Précis et sobres : la forme est constante, seule la couleur dit l'importance.
- **Shape:** coins de 8 px, hauteur de 40 px (44 px au tactile), padding horizontal de 12 px, Plex Sans 500, 14 px.
- **Primary:** fond vert canard, texte blanc ; une seule par carte.
- **Hover / Focus:** survol en vert canard appuyé ; focus par un contour de 2 px vert canard décalé de 2 px ; l'appui réduit l'échelle à 0,96 en 60 ms.
- **Secondary:** fond blanc, filet appuyé, texte encre ; au survol, filet et texte passent au vert canard.
- **Ghost:** sans fond ni filet, texte encre seconde ; au survol, fond creusé.
- **Lien d'action** (« Demander à l'assistant », « Voir tout ») : texte vert canard sans fond, souligné au survol.

### Chips
- **Style:** suggestions de l'assistant en pilule, fond blanc, filet, 13 px, hauteur de 32 px (44 px au tactile) ; au survol, filet et texte vert canard.
- **State:** les badges de type sur les cartes (« Bloqué », « Surcharge », « Livrable », « Réglé ») suivent la règle du couple : icône de 14 px et libellé 12 px 600 sur fond voilé de l'état. Les puces d'avancement d'un projet (« Dans les temps », « À surveiller », « En retard ») suivent la même règle.

### Cards / Containers
- **Corner Style:** 10 px.
- **Background:** blanc sur le fond gris.
- **Shadow Strategy:** aucune (voir The Flat Card Rule).
- **Border:** filet de 1 px.
- **Internal Padding:** 12 px × 16 px pour une carte de décision, 16 px pour un panneau ou une carte de projet ; 12 px entre les blocs internes.

### Inputs / Fields
- **Style:** fond gris matin (creusé dans la surface) ou blanc dans un bloc creusé, contour de champ de 1 px (voir The Field Edge Rule), coins de 8 px, hauteur de 44 px, texte de 16 px pour éviter le zoom sur téléphone ; texte indicatif en encre seconde.
- **Focus:** contour de 2 px vert canard ; la boîte de brief prend un filet et un anneau de 1 px vert canard.
- **Error / Disabled:** erreur en texte rouge d'état, 13 px 500, sous le champ ; désactivé sur fond creusé.

### Navigation
- **Rail (ordinateur):** rubriques de 40 px, coins de 8 px, icône de 16 px et libellé en encre seconde ; survol en fond creusé ; rubrique courante sur fond vert canard voilé, texte encre 600, icône vert canard. « Nouveau projet » en vert canard 600. Titre de groupe en 12 px 500, casse normale.
- **Bande (tablette et téléphone):** les mêmes rubriques en pastilles de 44 px, défilement horizontal sans barre.
- **Onglets du projet:** texte encre seconde, onglet actif en encre avec un trait de 2 px vert canard ; sur téléphone, ils se partagent la largeur.

### Carte de décision (signature)
Une carte = une décision. Badge de type et métadonnées en tête, titre de 16 px, phrase d'explication en encre seconde, puis la rangée d'actions (une principale, des secondaires, un lien vers l'assistant). La résolution (nouvelle date, réassignation) s'ouvre dans un bloc creusé de 8 px à l'intérieur de la carte. Une fois réglée, la carte se replie en une seule ligne : badge vert « ✓ Réglé » (coche dessinée en SVG), phrase de ce qui a été fait en encre, et « Annuler ».

**Mouvement :** GSAP Flip mesure les cartes avant et après le changement ; les cartes voisines glissent à leur nouvelle place (0,4 s, `power3.inOut`, décalage de 15 ms). La carte réglée se replie en hauteur (`scaleY` contre-compensé sur son contenu, 0,4 s, `power3.inOut`), son contenu réapparaît de 4 px vers le haut (0,24 s, `power3.out`, décalage de 40 ms) et la coche tourne en se posant (0,42 s, `back.out(2.4)`). Le compteur du jour roule vers sa nouvelle valeur, sans rebond. Un surlignage ambre voilé de 1,4 s, en opacité seulement, marque ce qui vient de changer.

### Compteur du jour
Pilule de 28 px à côté de la salutation, chiffre en Plex Mono : rouge voilé tant qu'il reste des décisions, vert voilé à zéro. Quand la valeur change, le chiffre roule verticalement (0,45 s, `power3.out`) et la pilule revient de 1,08 à 1 (0,4 s, `power3.out`), sans rebond.

### En-tête du point du jour
Salutation en Display et compteur sur une ligne, la date sur sa propre ligne en dessous (13 px, encre seconde), puis la phrase d'accroche en 16 px.

### Assistant
Zone blanche de hauteur naturelle, collée à 24 px du haut sur ordinateur, ombre de zone, coins de 10 px. Avatar rond vert canard voilé, bulles en gris creusé (coin de 4 px côté assistant), messages de l'utilisateur en vert canard plein, texte blanc. Champ de question et bouton « Demander » en vert canard de 44 px. L'attente se montre par trois points qui pulsent en opacité.

### Visite guidée
Boîte sombre (encre, coins de 12 px) au pied du rail sur ordinateur, en bande pleine largeur en bas sur tablette et téléphone ; une ligne repliée qui se déplie. Numéro d'étape en Plex Sans 12 px, bouton d'étape en vert canard. L'élément montré reçoit un contour ambre de 2 px décalé de 8 px.

## Do's and Don'ts

### Do:
- **Do** garder les trois zones à leur place sur ordinateur (rail de 236 px, assistant de 344 px) et ne faire défiler que le centre.
- **Do** réserver le vert canard (#0B6E6C) aux actions, au focus et à la position courante, avec au plus une action principale par carte.
- **Do** montrer un état en couple : texte de l'état sur son fond voilé, ou pastille pleine à texte blanc, tous en AA.
- **Do** écrire chiffres et dates en IBM Plex Mono ou en chiffres tabulaires.
- **Do** border tout champ, menu et zone de texte avec le contour de champ (#6E7B8A, #7D8DA0 en sombre), à 3:1 au moins.
- **Do** n'animer que transform et opacité, avec GSAP Flip pour les réarrangements, et couper toute animation sous `prefers-reduced-motion`.
- **Do** donner 44 px à toute cible tactile, et 40 px au moins aux actions au clavier et à la souris.
- **Do** dessiner les icônes en SVG au trait (16 px, trait de 1,75, bouts arrondis).

### Don't:
- **Don't** mettre de bande latérale colorée sur une carte : l'état se lit sur le badge.
- **Don't** peindre une action dans une couleur d'état, ni un état dans le vert canard.
- **Don't** utiliser l'ambre de repère pour un état durable.
- **Don't** mettre de capitales ni d'espacement élargi sur les libellés, ni de surtitre au-dessus des titres.
- **Don't** ajouter d'ombre aux cartes et aux panneaux posés dans le flux.
- **Don't** employer IBM Plex Mono pour du texte ou des titres.
- **Don't** faire rebondir un indicateur (ni `elastic`, ni dépassement sur un compteur) : la seule courbe à dépassement est celle de la coche de « Réglé ».
