# Revue du code : Tend (entrees/tend)

- Règles : Vercel Web Interface Guidelines, `command.md` récupéré le 2026-11-23 (identique à `.claude/skills/web-design-guidelines/regles-figees.md`).
- Code revu : `index.html` et le build Vite minifié `tend/assets/*` (pas de sources). Les numéros de ligne renvoient à une copie **formatée avec Prettier 3.3.3** (hors dépôt) ; pour les fichiers d'une ligne, le sélecteur ou l'extrait est cité.
- Rejeu : Playwright (Chromium 159), horloge figée au 23/11/2026 10 h 30 sauf mention ; preuves dans `references/tend/revue-code/`, `references/tend/avant-*.json`, `references/tend/interactions/`.
- Légende : **confirmé** (rejoué, preuve jointe) · **non confirmé** (vu dans le code, pas reproduit) · **conforme** (règle respectée, vérifiée).

## index.html

- `index.html` (script en tête) + `index-C_0VME2I.css:208` `html.js:not(.failsafe) .app{visibility:hidden}` — toute la coquille est cachée jusqu'à la fin du JavaScript (filet de sécurité à 4 s). **Confirmé** : Lighthouse mobile LCP 3 761 ms (médiane de 3 passages), FCP 1 430 ms, alors que le poids total n'est que de 306 Ko.
- `index.html` `<link href="https://fonts.googleapis.com/…Geist…">` — police critique chargée par CSS externe, sans `preload` des fichiers. Conforme sur `preconnect`, `display=swap`. Contribue au LCP mobile.
- `index.html` `<meta name="theme-color" content="#eef2ef">` — **conforme** : mis à jour en sombre par `index-DwjwKIcQ.js:9056`.
- `index.html` `<a class="cc-preview-pill">` « Buy this template » — ajout de la boutique, pas du produit. **Confirmé** : sur mobile il recouvre la barre d'onglets et le toast « Undo » (`revue-code/today-1030-mobile.png`, `avant--schedule-mobile.png`).
- `index.html` liens `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png` — absents de la copie locale (404) ; c'est la cause de « Browser errors were logged » dans Lighthouse. Artefact de la copie, **pas** un défaut du produit en ligne.
- `index.html` `<meta name="robots" content="noindex">` — explique SEO 60 ; normal pour une démo et pour un outil interne.
- `index.html` skip link « Skip to content » — **conforme** (premier arrêt au Tab, contour visible).

## index-C_0VME2I.css (coquille, composants)

- `:171` `:focus-visible{outline:2px solid var(--primary);outline-offset:2px}` — **conforme**. `interactions.cjs` : 80 arrêts au Tab, 0 sans focus visible.
- `:869`, `:1612`, `:1931`, `:1966`, `:2084` `outline:none` — chaque fois remplacé (`:focus-within`, `:focus-visible`, fond). **Conforme**, rejoué au clavier.
- `:2659` `@media (prefers-reduced-motion:reduce){*{transition-duration:0s!important;animation-duration:0s!important}}` + `index-DwjwKIcQ.js:6234` (durées GSAP à 0) — **conforme, confirmé** : 0 animation en boucle et 0 tween actif sur les 7 vues en mouvement réduit.
- `:818` `.btn--xs{height:28px;font-size:12px}` — boutons « Call in » / « Finish » de 28 px de haut sur bureau, cibles < 44 px. **Confirmé** : 120 commandes sur 155 sous 44 px sur Today en bureau, 88 sur 154 en mobile (`preuves.cjs`).
- Aucune règle `touch-action: manipulation` ni `-webkit-tap-highlight-color` dans tout le build. **Confirmé** : `touch-action` calculé `auto` sur `[data-step]`.
- 90 déclarations `font-size` à 10,5 / 11 / 11,5 px dans le build. **Confirmé** sur Today : 62 textes à 11 px, 59 à 11,5 px, 5 à 10,5 px en mobile (badges, sous-lignes des cartes, légendes).
- Jetons clairs `--wa:#1fa855` sous texte blanc (bouton « Remind tomorrow », `.btn--wa`) : **3,09:1**, sous AA. **Confirmé** par axe-core (`span[data-k="remindLabel"]`, `.btn--wa > span`). `--warn:#b8700f` sur surface : 3,81:1 (badges « warn »), **confirmé** par axe-core sur Patients et Schedule.
- `color-scheme` défini — **conforme**. Thème sombre complet et contrasté (texte 16:1, secondaire 7,6:1).

## today-rY2azoiN.css / today-D1rpBgY4.js (écran Today)

- `today-rY2azoiN.css:833-846` (≤ 760 px) les 4 colonnes du flux deviennent un carrousel horizontal `scroll-snap`, barre de défilement masquée, colonne à 80 % de large, ordre « Expected → Waiting room → In consult → Seen ». **Confirmé** : en 390 px, seule « Expected » est entière, « Waiting room » coupée, « In consult » et « Seen » hors écran (`lanesVisibles`), sans indicateur de position. Sur mobile, la colonne qui demande une action (salle d'attente) n'est pas visible.
- `today-rY2azoiN.css:170-181` `.td-card__who b{text-overflow:ellipsis}` dans des colonnes de 4 × ~170 px à 1 440 px. **Confirmé** : 24 noms ou sous-lignes tronqués sur 19 cartes (« Paolo Mitch… », « 4:45 PM · Dr. F »), `revue-code/today-1030-bureau.png`.
- `today-rY2azoiN.css:380` `.td-blk` blocs de la frise « Clinicians today » de 15 à 21 px de large. **Confirmé** : axe-core `target-size` (47 cibles en bureau) ; chaque bloc ouvre pourtant un rendez-vous.
- `today-rY2azoiN.css` (règle `border-left:3px solid var(--c)`) — bande latérale colorée sur les cartes ; signalé par le détecteur d'impeccable (side-tab). Mineur.
- `today-D1rpBgY4.js` cartes `<article>` avec un `<button class="td-card__open" aria-label="Noah Bennett, 10:40 AM with Dr. Okafor">` en surcouche — **conforme** : ouvrable au clavier, ouvre le tiroir (`revue-code/carte-drawer.png`).
- Toast « Samuel seen · Undo » avec `role="status" aria-live="polite"` — **conforme, confirmé** : l'annulation remet le patient en consultation (scénario, attente `annulation`).

## index-DwjwKIcQ.js (cœur, 184 Ko : GSAP, état, routeur, formulaires)

- `:6262-6292` titre « Good afternoon, Nadia » découpé lettre par lettre (`<span class="ch">` par caractère, `aria-hidden`, `aria-label` sur le `h1`). Accessible, mais effet gadget qui retarde le texte principal. **Confirmé** dans le DOM.
- `:6465-6480` boutons `.magnetic` qui suivent le pointeur (`quickTo` x/y). Gadget ; désactivé au tactile et en mouvement réduit (conforme). **Confirmé** dans le code.
- `:8058-8066` à chaque changement, tout l'état (900 patients, 5 691 rendez-vous) est sérialisé dans `localStorage` (250 ms après). **Confirmé** : 1,84 Mo écrits par action, ~5 ms de `JSON.stringify` + ~17 ms de `setItem` sur le fil principal. Acceptable pour une démo, à surveiller si le produit est branché à de vraies données.
- `:8744` liste `<select name="patient">` de **900 options** dans « New appointment ». **Confirmé** (`revue-code/modal-bureau.png`) : pas de recherche dans la liste, alors que la recherche ⌘K existe ailleurs.
- `:8751-8771` validation : un seul message `role="alert"` en bas du formulaire, champ fautif focalisé, mais ni `aria-invalid` ni `aria-describedby`, et le conflit d'horaire ne focalise pas le champ « Time ». **Confirmé** (scénario : « Time is required. », « Dr. Rahman already has Ayesha Islam at 2:10 PM. Pick another time. »). Les messages disent quoi faire : conforme sur ce point.
- `:10294`, `:10302` `aria-label="Inbox, 6 unread"` sur un lien dont le texte visible est « Inbox 6 ». **Confirmé** par axe-core `label-content-name-mismatch` (toutes les vues) : la commande vocale « clique Inbox 6 » peut échouer. Mineur.
- Dialogs natifs `<dialog>` (recherche, modale, tiroir) — **conforme, confirmé** : focus envoyé dans la modale (`SELECT:patient`), Échap ferme, focus rendu au bouton d'origine (`new-appt`).
- Formats : 21 appels `Intl.*` / `toLocale*` — conforme ; l'interface reste en anglais US (textes produits par le script).

## Vues secondaires (CSS et JS chargés à la demande)

- `inbox-uSRulYbE.css` heure des conversations (`.ib-row__top > time`) sous AA. **Confirmé** par axe-core (6 en mobile, 13 en bureau).
- `patients-B1Ct_RWM.css` / `patients-DgUJnzR9.js` table de 900 patients : 64 textes sous AA (âge en gris pâle, étiquettes « pediatric »). **Confirmé** par axe-core.
- `campaigns-2hk80XtZ.css` onglet `button[data-value="templates"]` et boutons des bulles WhatsApp sous AA. **Confirmé** (7).
- `settings-BZ16vYlf.css` `.field__hint` sous AA. **Confirmé** (3).
- Barre d'onglets mobile : `button[aria-label="More pages"]` cible trop petite ou trop serrée. **Confirmé** par axe-core (Inbox, Schedule, Settings en mobile).
- Débordement horizontal : **aucun**, sur les 7 vues × 3 tailles, ni au zoom 200 % et 400 % (`avant-controle.json`, `avant-interactions.json`). Console : **0** erreur ou avertissement dans les 21 captures.

## Non confirmés

- « Remind tomorrow · 48 » (en-tête) et « Send 48 reminders » (carte) donnent le même nombre ; à 10 h 30 l'en-tête affiche 51 puis le toast « Sending 51 WhatsApp reminders ». Pas d'incohérence reproduite.
- La courbe « Visits » chute près de 0 les week-ends (15-16 novembre), ce qui peut se lire comme une panne. Constat de lecture, pas de défaut technique.
