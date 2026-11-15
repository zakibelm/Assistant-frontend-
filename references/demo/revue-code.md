# Revue du code : entrees/demo (Web Interface Guidelines)

- **Règles utilisées** : copie figée `.claude/skills/web-design-guidelines/regles-figees.md` (vercel-labs/web-interface-guidelines, commit `434b7f9`, licence MIT). La récupération réseau n'a pas été retentée : la copie figée rend la revue reproductible.
- **Fichiers relus** : `entrees/demo/index.html`, `entrees/demo/style.css`, `entrees/demo/app.js`.
- **Rejeu** : `references/demo/revue-code/rejouer.cjs` (Playwright, Chromium 390×844 tactile et 1440×900, plus un passage en `prefers-reduced-motion: reduce`). Preuves : captures dans `references/demo/revue-code/` et mesures citées ci-dessous.
- **Statuts** : **confirmé** (reproduit dans le navigateur, preuve donnée), **partiel** (réel mais moins grave qu'à la lecture), **non confirmé** (gardé, mais pas reproduit), **lecture seule** (constat de code sans effet mesurable à rejouer).

## Constats importants, rejoués dans le navigateur

| # | Constat | Où | Statut | Preuve |
| --- | --- | --- | --- | --- |
| 1 | Les champs du formulaire n'ont pas de `<label>` : seul le placeholder les nomme, et il disparaît dès qu'on tape | `index.html:76-78` | **confirmé** | 0 `<label>` dans la page ; `aria-label` absent sur les 3 champs |
| 2 | Le message de retour du formulaire n'est pas annoncé (`aria-live` et `role` absents) | `index.html:81` | **confirmé** | `#form-status` : `role=null`, `aria-live=null` |
| 3 | Après un envoi refusé, le focus reste sur le bouton ; l'erreur n'est pas à côté des champs et aucun champ n'est marqué `aria-invalid` | `app.js:18-20`, `index.html:81` | **confirmé** (constat sur la logique : à ne pas corriger dans `app.js`, seulement par le balisage) | élément actif après refus : `BUTTON` ; 0 `[aria-invalid]` ; `revue-code/bureau-refus.png` |
| 4 | Débordement horizontal en mobile : `.cards` en `flex` sans retour à la ligne, cartes de 250 px | `style.css:87-99` | **confirmé** | à 390 px : `scrollWidth` 489 px pour 390 px visibles ; `revue-code/mobile-debordement.png` |
| 5 | Cibles tactiles trop petites : liens de navigation de 17 px de haut ; boutons de 42 px | `style.css:21-25`, `style.css:57-67` | **confirmé** | liens 38 à 108 × 17 px ; « Commencer gratuitement » 241 × 42 px ; champs 37 px de haut |
| 6 | Pas de `touch-action: manipulation` ni d'état `:active` : rien ne répond visuellement au toucher | `style.css:57-71` | **confirmé** | `touch-action: auto` ; 0 règle `:active` |
| 7 | Pulsation infinie de la carte Pro, sans variante `prefers-reduced-motion` | `style.css:115-124` | **confirmé** | en mouvement réduit : animation `pulse` en `running`, itérations infinies ; 0 règle `prefers-reduced-motion` |
| 8 | Contraste insuffisant : descriptions des cartes `#aaa` sur blanc, pied de page `#999` sur `#f5f5f5`, chapo `#ddd` sur le début du dégradé, texte blanc sur bouton `#667eea` | `style.css:101-103`, `style.css:140-145`, `style.css:50-55`, `style.css:57-58` | **confirmé** | 2,32:1 ; 2,61:1 ; 2,69:1 ; 3,66:1 (seuil 4,5:1) |
| 9 | Aucun repère de page : `div.navbar`, pas de `<header>`, `<nav>`, `<main>`, `<footer>`, pas de lien d'évitement | `index.html:10-18`, `index.html:20-86` | **confirmé** | `main`, `nav`, `header`, `footer` : absents |
| 10 | Le bouton « Voir la démo » lance l'essai gratuit : le libellé promet autre chose que l'action | `index.html:25` | **confirmé** (logique à garder telle quelle : on ne peut changer que la présentation) | dialogue : « Essai gratuit lancé ! » |
| 11 | Pas de style de focus propre au site : seul l'anneau par défaut de Chrome est visible | `style.css` (aucune règle `:focus`) | **partiel** | l'anneau double par défaut reste visible sur le bouton du hero (`revue-code/bureau-focus-bouton.png`) ; défaut d'identité plus que d'accessibilité |
| 12 | Emojis décoratifs lus par les lecteurs d'écran (« fusée », « éclair »…) | `index.html:11`, `index.html:21`, `index.html:32,37,42` | **confirmé** | 5 éléments à emoji sans `aria-hidden` |

## Liste complète, au format de la revue

### entrees/demo/index.html

- `index.html:5` - pas de `<meta name="description">` ni de `theme-color`
- `index.html:10` - `div.navbar` → `<header>` + `<nav aria-label>` ; pas de lien d'évitement vers le contenu
- `index.html:11` - emoji 🚀 dans le logo, lu à voix haute → `aria-hidden` ou retrait ; nom de marque sans `translate="no"`
- `index.html:13` - `href="#"` « Accueil » : lien vers rien, cible tactile 17 px
- `index.html:20` - pas de `<main>` autour du contenu
- `index.html:21` - badge « Nouveau ✨ » : emoji décoratif lu, signal générique
- `index.html:22` - titre en texte dégradé : contraste non maîtrisé ; pas de `text-wrap: balance`
- `index.html:24-25` - `<button>` sans `type="button"` (sans effet ici, hors formulaire) ; « Voir la démo » déclenche `startTrial()` : libellé trompeur
- `index.html:28,49,73` - sections en `<div>` sans `aria-labelledby` ; pas de `scroll-margin-top` sur les ancres
- `index.html:32,37,42` - icônes emoji sans `aria-hidden`
- `index.html:54,60,66` - prix en `<div>` ; pas de `tabular-nums` pour comparer les montants ; « 19 €/mois » sans espace insécable
- `index.html:56,62,68` - trois boutons « Choisir » identiques pour un lecteur d'écran → préciser la formule (texte masqué ou `aria-describedby`)
- `index.html:76-78` - champs sans `<label>` ; placeholders « Nom », « Email », « Message » sans exemple ni `…` ; pas d'`autocomplete` (`name`, `email`) ; `spellcheck="false"` absent sur l'email
- `index.html:81` - `#form-status` sans `role="status"` / `aria-live="polite"`
- `index.html:84` - `div.footer` → `<footer>`

### entrees/demo/style.css

- `style.css:21-25` - liens de navigation sans état survol ni focus, 17 px de haut (< 44 px)
- `style.css:30` - dégradé violet décoratif (signe « template généré »)
- `style.css:43-48` - `-webkit-text-fill-color: transparent` : texte illisible si le dégradé ne se peint pas
- `style.css:50-55` - `#ddd` sur dégradé : 2,69:1
- `style.css:57-67` - bouton : texte blanc sur `#667eea` 3,66:1 ; halo `box-shadow` violet ; 42 px de haut ; pas de `touch-action: manipulation`
- `style.css:69-71` - `:hover` en `transform: scale(1.05)` sans transition, et pas d'état `:active` ni `:focus-visible`
- `style.css:87-99` - `.cards` en `flex` sans `flex-wrap`, cartes à largeur fixe : débordement en mobile
- `style.css:101-103` - `#aaa` sur blanc : 2,32:1
- `style.css:115-124` - animation infinie (`pulse`) sur un élément de contenu, sans `prefers-reduced-motion` ; anime `transform` mais en boucle à côté du contenu à lire
- `style.css:131-138` - champs sans style de focus, 37 px de haut
- `style.css:140-145` - `#999` sur `#f5f5f5` : 2,61:1, 12 px
- (global) - aucune règle `:focus-visible`, aucune règle `prefers-reduced-motion`, pas de `-webkit-tap-highlight-color` choisi

### entrees/demo/app.js

- `app.js:3-5` - `alert()` bloquant (logique métier : **ne pas modifier**, à signaler seulement)
- `app.js:18-20` - erreur unique, non rattachée aux champs, sans déplacement du focus (logique métier : **ne pas modifier** ; la refonte compense par le balisage : `role="status"` et `aria-live` sur `#form-status`, labels visibles)
- `app.js:23` - « merci  ! » avec deux espaces quand le nom est vide (texte produit par le script : **ne pas modifier**)

## Ce que les variantes du second tour corrigent

Les points 1, 2, 4, 5, 6, 7, 8, 9, 11 et 12 sont corrigés dans `bac-a-sable/demo/a2` et `b2` par le balisage et le style. Les points 3 et 10 relèvent de `app.js` ou de son câblage : la logique reste identique (scénario `tests/demo/scenario.cjs`), seule la présentation est corrigée (statut annoncé, libellé du second bouton d'essai).
