---
name: Dept achat
description: Studio d'achats clair et premium, rail indigo et cartes blanches très douces, où chaque montant exact vient du journal.
colors:
  accent: "#5b3fe8"
  accent-fort: "#4a2fd1"
  menu-debut: "#4b33d9"
  menu-fin: "#3d28b8"
  lavande: "#ece8ff"
  lavande-survol: "#ddd6ff"
  lavande-pale: "#f4f1ff"
  gris-lavande: "#f1eff8"
  noir: "#14132b"
  noir-survol: "#2b2950"
  nuit: "#1b1640"
  sur-indigo: "#ffffff"
  sur-sombre-2: "#d6d5e3"
  positif-sur-sombre: "#7ee0c8"
  positif: "#047a64"
  positif-doux: "#e6f6f1"
  serie: "#0d9488"
  cyan: "#0891b2"
  negatif: "#be1e45"
  negatif-doux: "#fdecef"
  serie-negatif: "#e0345a"
  traitement: "#7a4510"
  traitement-doux: "#fff7db"
  traitement-point: "#d97706"
  fond: "#f5f5f9"
  surface: "#ffffff"
  encre: "#14132b"
  encre-2: "#5c5b73"
  filet: "rgb(20 19 43 / 0.08)"
typography:
  display:
    fontFamily: "Manrope, system-ui, -apple-system, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Manrope, system-ui, -apple-system, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.25
  chiffre-kpi:
    fontFamily: "Manrope, system-ui, -apple-system, sans-serif"
    fontSize: "28px"
    fontWeight: 300
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "Manrope, system-ui, -apple-system, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
  title-sm:
    fontFamily: "Manrope, system-ui, -apple-system, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  carte: "20px"
  groupe: "24px"
  rail: "28px"
  full: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  gouttiere-mobile: "12px"
  gouttiere-bureau: "24px"
components:
  button-action:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "40px"
  button-action-hover:
    backgroundColor: "{colors.accent-fort}"
  button-sombre:
    backgroundColor: "{colors.noir}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "40px"
  button-sombre-hover:
    backgroundColor: "{colors.noir-survol}"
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
  onglet-actif:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "40px"
  pastille-demo:
    backgroundColor: "{colors.lavande}"
    textColor: "{colors.accent-fort}"
    rounded: "{rounded.full}"
    padding: "5px 9px"
  pastille-variation-positive:
    backgroundColor: "{colors.positif-doux}"
    textColor: "{colors.positif}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  pastille-variation-negative:
    backgroundColor: "{colors.negatif-doux}"
    textColor: "{colors.negatif}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  carte:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.carte}"
    padding: "24px"
  carte-action-principale:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    rounded: "{rounded.carte}"
    padding: "16px"
  dalle-kpi:
    backgroundColor: "{colors.menu-debut}"
    textColor: "{colors.sur-indigo}"
    rounded: "{rounded.groupe}"
    padding: "10px"
  carte-pipeline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.md}"
    padding: "12px"
  panneau-nuit:
    backgroundColor: "{colors.nuit}"
    textColor: "{colors.sur-indigo}"
    rounded: "{rounded.carte}"
    padding: "20px"
  champ:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.encre}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "40px"
  rail-bouton:
    textColor: "{colors.sur-indigo}"
    rounded: "{rounded.full}"
    size: "44px"
  rail-bouton-actif:
    backgroundColor: "{colors.sur-indigo}"
    textColor: "{colors.menu-debut}"
---

# Design System: Dept achat

## Overview

**Creative North Star: "Le studio indigo"**

Dept achat est un studio clair et premium : un rail d'icônes indigo flottant à gauche, une barre supérieure à onglets avec recherche ⌘K, un accueil qui salue par le prénom et pose une question (« Que réglez-vous aujourd'hui ? »), puis des cartes blanches très douces sur un fond gris lavande à peine teinté. Le ton est clair, doux, précis : la lavande accueille, l'indigo agit, le noir confirme. Tout répond au doigt par un léger soulèvement, et rien n'est décoratif sans porter une donnée.

La page se lit en trois temps. L'accueil et trois cartes d'action illustrées mènent aux modules qui font le travail. La vue d'ensemble montre ensuite une bande indigo de quatre KPI (gros chiffre fin et exact, mini-courbe, variation sur les deux derniers mois complets), puis, sur toute la largeur, le pipeline des engagements par étape de validation. Viennent enfin les fournisseurs en initiales, le calendrier de la semaine, la répartition, les perspectives, la surveillance sombre et le journal.

L'honnêteté des données reste une règle visuelle : l'origine des chiffres est écrite sous l'accueil, chaque bloc chiffré de démonstration porte la pastille « Démo », les avatars sont des initiales calculées sur de vrais noms, et « Non connecté », « Aucune donnée » et « Module à développer » gardent leurs traitements distincts. Il n'y a pas de thème sombre.

**Key Characteristics:**
- Fond gris lavande, cartes blanches opaques à 20 px de rayon et ombre très diffuse, soulèvement de 4 px au survol.
- Indigo pour le rail, la bande des KPI, l'action principale et la sélection ; noir pour confirmer (bouton de barre, jour choisi) ; sarcelle, rose-rouge et ambre comme signaux.
- Manrope pour les titres et les montants (300, fin, pour les KPI), Inter pour tout le reste, chiffres tabulaires partout.
- Une animation signature, le pipeline qui se recompose (Flip) au changement de période ; mini-courbes tracées une fois ; aucune boucle.
- Pilules partout où l'on choisit : onglets, segments, pastilles, rail.

## Colors

Une palette « studio » : neutres gris-lavande très clairs, un indigo qui agit, un noir qui confirme, et des signaux qui n'apparaissent que là où ils veulent dire quelque chose ; chaque signal a une variante texte (AA sur blanc) et une variante graphique.

### Primary
- **Indigo d'action** (accent): bouton d'action principal, carte d'action principale, segment de période actif, barres de part des fournisseurs, étape « Approuvée » du pipeline, icônes de titre, anneau de focus, curseur de saisie.
- **Indigo appuyé** (accent-fort): survol de l'indigo d'action, texte des pastilles « Démo » et de l'avatar du compte.
- **Indigo du rail** (menu-debut): aplat du rail, du menu mobile et de la tuile de marque de la connexion, bande des quatre KPI, icône de l'entrée active du rail, favicon ; **Indigo profond** (menu-fin) en survol du bouton « Enregistrer ».
- **Lavande** (lavande) et **Lavande appuyée** (lavande-survol): fond des pastilles « Démo » et de l'avatar du compte, survol des boutons à contour ; la lavande appuyée colore la sélection de texte.
- **Lavande pâle** (lavande-pale): survol des étiquettes blanches des agents en contexte.

### Secondary
- **Sarcelle positif** (positif) sur **vert d'eau** (positif-doux): montants positifs, variation favorable, statut « Comptabilisée ».
- **Sarcelle de série** (serie): étape « Comptabilisée · réalisée » du pipeline, tranche de l'anneau de répartition.

### Tertiary
- **Cyan** (cyan): tranche de l'anneau de répartition ; jamais pour du texte.
- **Rose-rouge** (negatif / serie-negatif / negatif-doux): montants négatifs, variation défavorable, erreurs, bouton « Effacer ».
- **Ambre en traitement** (traitement / traitement-point / traitement-doux): « En attente de validation », « à valider », réponses de l'assistant ; le point ambre sert aux puces et à la première étape du pipeline.

### Neutral
- **Gris lavande** (fond): fond de l'application et de la barre supérieure, colonnes du pipeline, tuiles internes, survol des lignes de tableau.
- **Blanc** (surface): cartes, champs, boutons à contour, onglet actif.
- **Blanc sur indigo** (sur-indigo): un seul jeton pour le texte, les icônes, la pastille active du rail et l'anneau de focus sur les aplats indigo et nuit.
- **Gris lavande clair** (gris-lavande): fond d'une des teintes d'avatar.
- **Encre** (encre) et **Noir** (noir), même valeur : texte principal ; le noir nomme son rôle de confirmation (bouton de barre « Nouvelle écriture », jour choisi du calendrier, info-bulles du rail), **Noir survolé** (noir-survol) au survol.
- **Encre douce** (encre-2): texte secondaire, seconde ligne de l'accueil, légendes, en-têtes de tableau.
- **Nuit** (nuit): aplat de la surveillance des approvisionnements et de la carte de saisie de l'Assistant. Dessus : **Gris sur sombre** (sur-sombre-2) pour le texte secondaire et le placeholder, **Menthe sur sombre** (positif-sur-sombre) pour l'icône positive.
- **Filet** (filet): bordures des cartes, des champs, séparateurs.

Le navigateur suit le thème : sélection en lavande appuyée sur encre, curseur de saisie indigo, barres de défilement fines (pouce encre à 28 %, 45 % au survol, piste transparente, pilule). `theme-color` est le gris lavande du fond ; le favicon est un carré indigo du rail.

### Named Rules
**La règle de l'indigo qui agit.** L'indigo couvre le rail, la bande des KPI et ce qui se touche pour agir ou choisir. Une surface indigo qui ne guide ni n'agit est retirée.

**La règle du noir qui confirme.** Le noir n'est pas une couleur de fond de page : il marque une confirmation ou un choix posé (bouton de barre, jour choisi, info-bulle). Une seule action noire par barre d'outils.

**La règle des deux variantes.** Toute couleur de signal existe en version texte (≥ 4,5:1 sur blanc) et en version graphique (≥ 3:1). Un montant s'écrit toujours avec la variante texte.

**La règle du libellé.** Une étape, une priorité ou un statut n'est jamais porté par la couleur seule : point coloré + libellé (« En attente de validation »), et les étapes du pipeline sont décrites en texte (« Étape 2 sur 3 »).

## Typography

**Display Font:** Manrope (avec system-ui, -apple-system, sans-serif), graisses chargées 300, 400, 600 et 700
**Body Font:** Inter (avec system-ui, -apple-system, sans-serif), graisses 400, 500 et 600

**Character:** Une géométrique ronde et ouverte pour les titres et les montants, une grotesque neutre et nette pour le texte dense. Ensemble : premium sans emphase, aucune capitale espacée, aucun italique.

### Hierarchy
- **Display** (700, 40 px au bureau, 30 px au téléphone, interligne 1,1, approche −0,025em): l'accueil « Bonjour, … » sur deux lignes, la seconde (« Que réglez-vous aujourd'hui ? ») en encre douce. Un par écran.
- **Headline** (700, 28 px, 22 px au téléphone): titre de l'Assistant ; 24 px pour la connexion.
- **Chiffre KPI** (300, 28 px, 22 px au téléphone, 24 px de 1280 à 1536 px quand les quatre KPI sont de front ; approche −0,02em, tabulaire): gros chiffres fins de la bande indigo.
- **Title** (600, 17 px): titres de sections et de cartes (« Vue d'ensemble », « Pipeline des engagements »), souvent précédés d'une icône indigo de 16 px ; 20 px pour la question de la carte de saisie de l'Assistant.
- **Title-sm** (600, 15 px): titres des cartes d'action, montants des cartes du pipeline, page du fil d'Ariane, dates du calendrier.
- **Body** (400, 15 px, interligne 1,6): saisie de l'Assistant, champs de la connexion, recherche de la palette.
- **Body-sm** (400, 14 px): messages de conversation, entrées du menu et de la palette, états vides.
- **Label** (600, 13 px): la taille de travail : boutons, onglets, segments, intitulés, cellules de tableau. En 400–500 pour les sous-titres et la date du jour.
- **Caption** (400, 12 px): métadonnées (contrepartie, catégorie, date), en-têtes de tableau, totaux de colonnes, pastilles de variation. C'est le plancher.

### Named Rules
**La règle du chiffre tabulaire.** Tout montant, pourcentage, date ou compteur est en chiffres tabulaires ; les montants de premier plan sont en Manrope.

**La règle du chiffre fin.** Les montants de premier plan des KPI sont en Manrope 300, grands et fins ; les montants de travail (pipeline, tableaux) restent en 600.

**La règle du montant exact.** Un montant est écrit à sa valeur finale dès le premier rendu, en dollars complets (« 239 800,00 $ »), jamais compté de 0 ni arrondi en « k $ ».

## Layout

Largeur utile de 1480 px au plus, gouttière de 12 px au téléphone, 24 px dès 640 px ; au bureau, la page colle au rail (12 px à gauche, 32 px à droite). Le rail occupe une colonne de 96 px : un ruban de 44 px de boutons ronds dans un aplat indigo à 28 px de rayon, flottant à 16 px du bord, collant sur toute la hauteur. La barre supérieure fait 72 px, sur le fond : fil d'Ariane, onglets de raccourci (dès 1280 px), bouton ⌘K à droite, volet des agents et compte.

Le tableau de bord se lit en rangées : accueil et cartes d'action (`1fr / 1,5fr` dès 1280 px, sinon empilés ; au téléphone les cartes d'action défilent horizontalement, 64 vw chacune, avec aimantation) ; titre « Vue d'ensemble » avec la période et les actions ; bande indigo des quatre KPI (2 × 2, quatre de front dès 1280 px) puis pipeline pleine largeur ; fournisseurs et calendrier (`1,9fr / 1fr` ; fournisseurs en liste sous 640 px, une ligne par fournisseur avec part et montant exact, en tableau au-dessus) ; répartition, perspectives et surveillance (deux colonnes dès 768 px, trois dès 1280 px) ; journal en pleine largeur (liste empilée sous 640 px, tableau au-dessus).

Le pipeline a trois colonnes côte à côte dès 768 px et s'empile en dessous. Le rythme vertical est de 16 px entre rangées au téléphone, 20 px dès 640 px ; l'intérieur des cartes est de 16 px puis 20 ou 24 px. Les écarts internes courants sont 8, 10, 12 et 16 px.

Sous 1024 px, le rail cède la place à un menu tiroir de 296 px (85 vw au plus) en aplat indigo, avec libellés. L'Assistant occupe la hauteur restante (`100dvh − 72 px`), volet des 9 agents à droite.

**La règle de la place réservée.** Un bloc qui attend ses données garde la hauteur de son état final (pipeline : 22 rem ; KPI : courbe et ligne de variation réservées). L'arrivée des données ne décale rien.

## Elevation & Depth

Profondeur douce et diffuse : les cartes blanches se détachent du fond par une ombre très étalée et un filet presque invisible ; au survol elles montent de 4 px et l'ombre s'allonge. Les surfaces indigo portent une ombre teintée indigo qui les pose sur la page ; les surfaces nuit une ombre longue et sombre. Ni verre dépoli, ni flou d'arrière-plan, ni dégradé de fond.

### Shadow Vocabulary
- **Pose de carte** (`box-shadow: 0 1px 2px rgb(20 19 43 / 0.03), 0 18px 40px -30px rgb(20 19 43 / 0.28)`): toutes les cartes blanches.
- **Soulèvement** (`box-shadow: 0 1px 2px rgb(20 19 43 / 0.03), 0 24px 44px -26px rgb(20 19 43 / 0.32)` avec `translate: 0 -4px`): survol des cartes soulevables (cartes d'action, cartes du pipeline, KPI), pointeur fin seulement.
- **Pose indigo** (`box-shadow: 0 24px 48px -28px rgba(75,51,217,0.9)`): bande des KPI ; variante `0 22px 40px -24px` sur la carte d'action principale.
- **Rail** (`box-shadow: 0 24px 48px -24px rgba(17,17,24,0.75)`): le rail flottant.
- **Ancrage nuit** (`box-shadow: 0 18px 40px -28px rgb(17 17 24 / 0.7)`): surveillance et carte de saisie.
- **Pastille** (`box-shadow: 0 4px 14px -8px rgba(20,19,43,0.45)`): onglet actif, pastille d'origine des chiffres.

### Named Rules
**La règle de l'opaque.** Toute surface est un aplat opaque. Les seules transparences admises sont les tuiles blanches à 8–9 % sur indigo et sur nuit, les survols blancs à 10 % dans le rail et les voiles des tiroirs et de la palette.

**La règle du soulèvement.** Ce qui se touche monte de 4 px au survol (pointeur fin) et se tasse à 96 % à l'appui ; rien d'autre ne bouge sous le curseur.

## Shapes

Formes rondes et généreuses. Champs, boutons de l'Assistant, cartes du pipeline et tuiles internes : 12 px ; colonnes du pipeline, jours du calendrier, bulles de message, tuiles de la surveillance : 16 px ; cartes et panneaux : 20 px ; bande des KPI : 24 px (ses KPI internes 17,6 px) ; rail : 28 px. Tout ce qui se choisit est une pilule : onglets, segments, pastilles, boutons de la barre, boutons du rail, avatar du compte. Les avatars en initiales sont des disques (tableau des fournisseurs) ou des carrés à 12 px (cartes du pipeline). Les bulles de conversation réduisent leur coin du côté de l'auteur. Les étapes du pipeline sont des traits de 4 px en pilule. Un tireté de 15 % d'encre signale une colonne vide ou un emplacement « non connecté ».

## Components

### Buttons
Compacts et ronds, avec une réponse immédiate au toucher.
- **Shape:** pilule dans la barre et sur le tableau de bord, 12 px dans l'Assistant et la connexion ; hauteur 40 px (48 px à la connexion, 44 px sous pointeur grossier).
- **Action principale:** aplat indigo, texte blanc, label 13 px 600, icône de 16 px ; survol indigo appuyé (« Envoyer la demande », « Se connecter »).
- **Sombre:** aplat noir, texte blanc ; l'action de la barre d'outils (« Nouvelle écriture »).
- **Contour:** blanc, filet, texte encre, icône indigo ; survol lavande (« Actualiser »).
- **Destructif:** blanc, contour rose-rouge à 30 %, texte rose-rouge, survol rose doux.
- **Hover / Focus:** couleurs en 160 ms ; à l'appui, échelle 0,96 en 120 ms (`cubic-bezier(0.2, 0, 0, 1)`). Focus : contour 2 px indigo décalé de 2 px (blanc sur indigo et sur nuit). Désactivé : opacité 60 %.

### Chips
- **Segments de période:** groupe en pilule blanche à filet, padding 4 px ; segment actif indigo plein, repos en encre, survol lavande ; `aria-pressed`.
- **Pastille « Démo »:** lavande, indigo appuyé, 12 px 600, pilule ; sur chaque bloc chiffré de démonstration, y compris dans la bande indigo.
- **Pastille de variation:** pilule vert d'eau (favorable) ou rose doux (défavorable), flèche de 12 px et pourcentage signé, suivie de la comparaison (« oct. vs sept. »). Le sens favorable dépend de l'indicateur (une hausse des dépenses est défavorable).
- **Origine des chiffres:** pilule blanche avec pose de pastille, icône indigo (« Démonstration · jeu de test isolé » / « Écritures réelles »).
- **Statut:** pilule douce de la couleur du signal (vert d'eau « Comptabilisée », lavande « Approuvée », ambre « En attente »).

### Cards / Containers
- **Corner Style:** 20 px.
- **Background:** blanc sur gris lavande ; tuiles et colonnes internes en gris lavande.
- **Shadow Strategy:** pose de carte ; soulèvement pour les cartes qui se touchent.
- **Border:** 1 px filet.
- **Internal Padding:** 16 px au téléphone, 20 à 24 px dès 640 px ; titre en Title, sous-titre en Label 400 encre douce, pastille « Démo » à droite.
- **Cartes d'action:** trois boutons-cartes avec une illustration au trait (indigo et lavande, 96 × 64 px), une flèche qui glisse au survol, un titre en Title-sm et le module visé en Caption ; la première est indigo pleine, texte blanc, illustration inversée.
- **Bande des KPI:** aplat indigo à 24 px au-dessus du pipeline, quatre KPI en tuiles blanches à 9 % : icône dans un carré blanc à 15 %, intitulé, gros chiffre fin blanc, mini-courbe blanche, pastille de variation ou pastille ambre « n à valider ».
- **Panneau nuit:** aplat nuit, texte blanc, tuiles blanches à 8 % ; réservé à la surveillance des approvisionnements et à la saisie de l'Assistant.

### Inputs / Fields
- **Style:** blanc, filet 1 px, 12 px de rayon, 40 px de haut (44 px à la connexion, texte 15 px), libellé 13–14 px 600 au-dessus.
- **Focus:** contour 2 px indigo décalé de 2 px ; la carte de saisie nuit de l'Assistant prend un anneau blanc de 2 px.
- **Error:** bandeau rose doux à 12 px, texte rose-rouge 600, `role="alert"`.

### Navigation
- **Rail (bureau):** aplat indigo à 28 px, marque en carré blanc à 10 % de 44 px, séparateur, dix boutons ronds de 44 px avec icône de 18 px. Repos : blanc à 80 %, survol blanc à 10 %. Actif : pastille blanche pleine qui glisse d'une entrée à l'autre (ressort 460 / 34), icône indigo, petit repère blanc sur le bord droit. Le libellé est dans le bouton (texte masqué) et dans une info-bulle noire qui glisse au survol et au focus.
- **Barre supérieure:** fil d'Ariane (« Achats › » en encre douce, page en Title-sm), onglets de raccourci en pilules dont l'actif est une pilule blanche posée qui glisse (ressort 460 / 36), bouton de recherche « ⌘K » en pilule blanche à filet, compte en pilule avec avatar lavande.
- **Palette ⌘K:** ⌘K ou Ctrl K ouvre une carte blanche de 512 px au plus, à 12 vh du haut, sur un voile encre à 35 % ; champ de recherche de 56 px en Body, liste de modules en lignes de 44 px, ligne active marquée, touche Échap ; dialogue modal avec piège à focus (Tab et Maj+Tab bouclent), Échap ferme et rend le focus au bouton d'origine.
- **Téléphone:** tiroir indigo de 296 px avec marque et libellés, entrée active en pilule blanche ; ouverture en glissement depuis la gauche sur un voile.

### Pipeline des engagements (composant signature)
Carte blanche, trois colonnes gris lavande à 16 px, une par étape de validation réelle du journal : « En attente de validation » (point ambre), « Approuvée · engagée » (point indigo), « Comptabilisée · réalisée » (point sarcelle). En tête de colonne : point, libellé, compteur en pilule blanche, total exact. Chaque écriture est une carte blanche à 12 px, soulevable : avatar carré en initiales de la contrepartie, libellé, contrepartie et catégorie, montant en Title-sm, date, et trois traits d'étape remplis jusqu'à l'étape atteinte. Colonne vide : tireté « Aucune écriture à cette étape ». Une ligne en Caption dit ce qui n'est pas connecté.

Au changement de période 3/6/12 mois, les cartes qui sortent s'effacent sur place (opacité 0, échelle 0,94, 0,3 s), celles qui restent glissent vers leur nouvelle place (Flip, 0,55 s, power3.inOut, décalage 30 ms), celles qui arrivent se posent depuis une opacité de 0,35, et les totaux remontent de 6 px. Tant que Flip n'est pas chargé, et sous `prefers-reduced-motion`, l'état final s'affiche directement.

### Avatars en initiales
Deux lettres calculées sur un vrai nom, en Manrope 600 à 36 % de la taille, sur une paire de teintes douces choisie de façon stable par le nom (lavande, vert d'eau, rose, cyan, ambre, lilas). Jamais de photo ni de nom inventé.

### Calendrier de la semaine
Carte blanche, sept jours en colonnes, jour choisi en pastille noire à 16 px, point indigo sous les jours qui ont des écritures ; flèches rondes pour changer de semaine ; dessous, les écritures du jour avec un trait coloré et le montant signé.

### Mouvement d'écran
Une entrée par montage : le titre monte mot à mot sous masque (0,6 s, décalage 50 ms), puis les blocs montent de 16 px (10 px au téléphone) depuis une opacité de 0,35, jamais 0 (0,55 s, décalage 60 ms). Les blocs plus bas glissent de 24 px en place à leur arrivée, sans baisse d'opacité ; les barres de part se déploient en `scaleX`. Les mini-courbes se tracent une fois (1,3 s). Les plugins (ScrollTrigger, Flip) et les fonctions de Motion sont chargés quand la page est au repos ou au premier geste : d'ici là, tout est affiché à l'état final. Seuls `transform` et `opacity` sont animés ; tout est coupé sous `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** poser chaque bloc sur une carte blanche opaque (20 px de rayon, filet, pose de carte) sur le gris lavande `#f5f5f9`.
- **Do** réserver l'indigo au rail, à la bande des KPI, à l'action et à la sélection, et le noir à la confirmation.
- **Do** écrire chaque montant à sa valeur exacte dès le premier rendu, en chiffres tabulaires, et marquer chaque bloc de démonstration de la pastille « Démo ».
- **Do** calculer une variation sur les deux derniers mois complets et le dire (« oct. vs sept. ») ; si le mois précédent est nul, l'écrire au lieu d'un pourcentage.
- **Do** dériver colonnes, avatars et totaux du journal réel ; garder « Non connecté » et « Module à développer » visibles là où un module manque.
- **Do** faire répondre ce qui se touche : soulèvement de 4 px au survol, échelle 0,96 à l'appui, anneau de focus de 2 px, cible de 44 px sous pointeur grossier.
- **Do** n'animer que `transform` et `opacity`, partir d'un état lisible (opacité ≥ 0,35) et tout couper sous `prefers-reduced-motion`.

### Don't:
- **Don't** ajouter de thème sombre ni de fond de page sombre : le sombre est réservé à la surveillance, à la saisie de l'Assistant et aux confirmations.
- **Don't** utiliser de verre dépoli, de flou d'arrière-plan ni de dégradé de fond.
- **Don't** faire tourner une animation en boucle, ni recompter des montants de 0 à leur valeur.
- **Don't** reprendre des références leurs textes, noms, visuels ou chiffres : seulement le style.
- **Don't** écrire un montant avec une variante graphique (serie, cyan, serie-negatif, traitement-point).
- **Don't** présenter des montants de maquette comme réels, ni inventer une carte, un nom ou une photo.
