# Revue du code : assistant-projet-demo

- Fichier : `entrees/assistant-projet-demo/index.html` (1152 lignes, HTML autonome, sans build)
- Règles : Vercel Web Interface Guidelines, copie figée `.claude/skills/web-design-guidelines/regles-figees.md` (licence `LICENSE-guidelines`)
- Rejeu : Chromium (Playwright) via le script du scratchpad `rejeu/rejeu.cjs` et `rejeu/etroit.cjs` ; mesures d'avant dans `avant-controle.json` et `lighthouse-avant.json`.
- Légende : **confirmé** = rejoué et mesuré dans le navigateur ; **non rejoué** = constat de lecture du code seulement.

## Document et mise en page

- `index.html:1` — Pas de `<!DOCTYPE html>`, pas de `<html lang>`, pas de `<meta charset>` ni de `<meta name="viewport">` (le fichier était une page d'artefact dont l'hôte fournissait le squelette ; la ligne 2 `claude:viewport-fit-sides` n'a aucun effet hors de cet hôte). **Confirmé** : `document.compatMode = "BackCompat"` (mode quirks), `lang = ""`, `body` garde sa marge par défaut de 8 px (bande claire autour du bandeau, visible sur `avant-bureau.png`). Sur un vrai téléphone (émulation `isMobile`), la page est rendue en 980 px de large puis réduite : texte de 11 à 15 px affiché à environ 40 % (capture `rejeu/mobile-premier-ecran.png`). Lighthouse : « Page lacks the HTML doctype », « `<html>` element does not have a `[lang]` », « Document doesn't use legible font sizes » (mobile).
- `index.html:46-52` — `.topbar` collante qui contient 6 boutons de navigation sans repli. **Confirmé** à 390 px : bandeau démo 171 px + barre 348 px ; une fois la page défilée, la barre collante (348 px) et la visite guidée fixe (146 px) laissent **338 px utiles sur 844** (capture `rejeu/etroit-defile.png`). Les libellés « Lancement du site web » se cassent sur 3 lignes.
- `index.html:276-298`, `1137-1140` — Visite guidée fixée en bas, toujours ouverte au chargement et rouverte par « Recommencer la démo » ; `reserveTourSpace()` réserve sa hauteur en bas de page mais elle recouvre le milieu de l'écran pendant la lecture (**confirmé**, `avant-mobile.png` et `avant-bureau.png` : la boîte couvre la première carte du point du jour).
- `index.html:122`, `204-205` — `table.wide{min-width:820px}` dans `.tscroll{overflow-x:auto}` : sur mobile, le tableau du projet défile horizontalement ; les colonnes Notes, Évaluation et Validé (le cœur du cycle « explication → leçon ») sont hors écran. **Non rejoué en largeur réelle** (le rejeu `isMobile` a été faussé par l'absence de viewport) ; la règle CSS est sans ambiguïté.
- `index.html:227` — `.chat{max-height:calc(100vh - 330px);top:120px}` : constantes calées sur la hauteur de la barre de bureau. Non rejoué.

## Focus et clavier

- `index.html:966` (`render()` → `m.innerHTML = …`) — Chaque action reconstruit tout `#main`. **Confirmé** : après « Je m'en occupe » au clavier (Entrée), `document.activeElement` = `BODY`. L'utilisateur clavier repart du haut de la page après chaque geste ; le lecteur d'écran n'a aucun repère sur ce qui a changé.
- `index.html:69` — `.ask input:focus{outline:none}` sans remplacement (ni `:focus-within` sur le formulaire). **Confirmé** : contour `none`, formulaire inchangé. Le champ principal de l'accueil n'a pas de focus visible.
- `index.html:245` — `.intake-box textarea:focus{outline:none}`, même défaut sur le champ du brief (« Nouveau projet »). Non rejoué (même règle).
- `index.html:253` — `.title-input:focus{outline:none;border-bottom-color:var(--accent)}` : remplacement par la bordure, acceptable.
- `index.html:913` — Statut en `<button class="pill">` qui fait tourner le statut à chaque clic (`data-cycle`) ; la seule explication est un `title`. Pas d'`aria-label` qui annonce l'action ni l'état suivant. Non rejoué.

## Contraste (WCAG AA)

- `index.html:13`, `82`, `97-98`, `219` — `--st-doing` / `--sev2` `#C98A0B` utilisé en texte : chip « À surveiller », types « Surcharge » et « Livrable » des cartes. **Confirmé** : **2,95:1** sur blanc (texte de 11 px). Pastille « En cours » (texte blanc sur `#C98A0B`) : **2,95:1** ; « À faire » (blanc sur `#8A979E`) : **3,0:1** ; « Terminé » (blanc sur `#2E8B57`) et libellé « Validé » : **4,25:1**. Lighthouse : « Background and foreground colors do not have a sufficient contrast ratio ».
- Le reste est correct (texte secondaire `#5A6A70` : 5,1 à 5,6:1 ; accent `#0B6E6C` : 6,1:1).

## Cibles tactiles

- **Confirmé** à 390 px : 24 contrôles visibles sous 44 px au premier écran. Exemples : sélecteur « Voir comme » 161×25, « Recommencer la démo » 146×24, onglets de navigation 35 px de haut, boutons des cartes 38 px, lien « + Démarrer un nouveau projet » 23 px.
- `index.html:133`, `140` — Étoiles d'évaluation **20×17 px** et case « Validé » **16×16 px** (confirmé, panneau de note) : ce sont les deux gestes du chef de projet.
- Aucun `touch-action: manipulation` ni état `:active` sur les boutons (`index.html:102-109`) : aucune réponse visuelle au toucher. Non rejoué (lecture du CSS : seuls `:hover` existent).

## États et contenus

- `index.html:837` — Le message « Lecture seule : seul un chef de projet peut modifier ces paramètres. » utilise `class="msg error"`, qui n'existe pas dans le CSS de la page (seul `.msg` du fil de discussion s'applique). **Confirmé** : texte de couleur normale, fond transparent, sans rien qui le signale comme un avertissement.
- `index.html:922` — `#log` porte `aria-live="polite"` mais il est recréé par `innerHTML` à chaque rendu : les nouvelles réponses ne sont pas annoncées de façon fiable (la région elle-même est remplacée). Non rejoué avec un lecteur d'écran.
- `index.html:320` — Toast `role="status"` conservé dans le DOM, texte remplacé : correct. Mais il est posé à `bottom:150px` fixe (`index.html:302`) et peut chevaucher la visite guidée sur mobile. Non rejoué.
- `index.html:912` — Emoji `💬` comme icône du dernier commentaire, non masqué aux technologies d'assistance.
- `index.html:837`, `912` et suivantes — Nombreux `style="…"` en ligne dans les gabarits (marges, `flex:1`) : la mise en page est dispersée entre CSS et script.
- `index.html:56-58`, `57` — Étiquette « exemple » en 9,5 px majuscules espacées, répétée dans la navigation, les cartes et les titres : bruit visuel, taille sous le minimum lisible.

## Mouvement

- `index.html:287` — `.need .stars button{animation:pulse … infinite}` n'est pas couvert par le bloc `prefers-reduced-motion` de la ligne 301. **Confirmé** : sous `reduce`, `animation: pulse infinite` reste actif sur les étoiles.
- `index.html:968`, `983`, `1043`, `1080` — `scrollIntoView({behavior:"smooth"})` sans test de `prefers-reduced-motion`. Non rejoué.
- `index.html:216-217` — Seul retour d'un changement : surlignage `flash` de la ligne de tableau (1,6 s, anime `background`). Sur l'accueil, une carte réglée change d'un coup (« ✓ Réglé ») sans transition : le geste principal du produit n'a aucun retour de mouvement. L'interface est **statique** au sens de `motion-site` : ni entrée, ni micro-interactions, ni transitions d'état.

## Formulaires

- `index.html:685`, `854`, `897`, `926` — Champs `#askq`, `#k-q`, `#pdoc-q`, `#chatq` sans `name` ni `autocomplete="off"` ; le bouton « Demander » (`class="go"`) n'a pas de `type`. Non bloquant (le script lit les ids).
- `index.html:840` — Champ de clé : `type="password"`, `autocomplete="off"`, `spellcheck="false"`, placeholder « sk-or-… » : correct. L'erreur « Une clé OpenRouter commence par « sk-or- » » s'affiche en bas de page (`index.html:859`), loin du champ, sans `aria-describedby`. **Confirmé** par le scénario (état `cle-refusee`).
- `index.html:893`, `1009` — Erreurs du document ajoutées dans `#doc-err` sans `role="alert"` (contrairement à `#note-err`). Non rejoué.

## Console et réseau

- Aucune erreur de page ni requête en échec dans Playwright (`avant-controle.json` : console vide aux trois tailles). Lighthouse signale toutefois « Browser errors were logged to the console » : probablement la requête automatique de `/favicon.ico` (404) du serveur de test, page sans `<link rel="icon">`. Non confirmé par le rejeu (aucune requête 4xx interceptée).

## Faux positif du détecteur

- `impeccable detect` : « low-contrast 1,3:1, texte #000000 sur #122027 » = surface du thème sombre lue sans la couleur de texte du thème : non reproduit. « cramped-padding » sur `.demo-band` : le bandeau colle bien au haut de la page à cause de la marge par défaut du `body` (voir plus haut).
