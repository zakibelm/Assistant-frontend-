# Revue du code — Boussole (entrées, avant refonte)

Règles : Web Interface Guidelines de Vercel, copie figée locale `.claude/skills/web-design-guidelines/regles-figees.md` (191 lignes, lue le 2026-11-22). Fichiers : `entrees/boussole/src/boussole/ui/templates/*.html`.
Rejeu : navigateur Playwright (Chromium) sur le vrai serveur (`tests/boussole/serveur.cjs`), mobile 390 px, 320 px, bureau 1440 px. Preuves : captures `references/boussole/avant-*.png`, `references/boussole/interactions/`, rapports `avant-controle.json`, `avant-accessibilite.json`, `avant-interactions.json`, `lighthouse-avant.json`.

## Focus et clavier
- `base.html:44-48` — aucune règle `:focus-visible` : le focus repose sur l'anneau par défaut du navigateur, différent d'un navigateur à l'autre et peu visible sur le bouton plein bleu. **Confirmé partiellement** : `interactions.cjs` trouve 8 arrêts au Tab, tous avec un changement visible (anneau natif) ; aucune règle de l'interface ne le garantit.
- `_skill.html:67` — `onclick="this.closest('td').innerHTML = ''"` : fermer le panneau détruit le contenu sans rendre le focus au bouton « modifier » ; le focus tombe sur `body`. Non rejoué au clavier (à vérifier en variante).

## Formulaires
- `project.html:41` — champ `reason` sans étiquette ni `aria-label` (seulement un placeholder). **Confirmé** (rejeu : `labels.length = 0`, pas d'`aria-label`). axe l'accepte grâce au placeholder, la règle WIG non.
- `project.html:41`, `project.html:79` — placeholders à 4,3:1 sur `#f6f7f9` (< 4,5:1). **Confirmé** par le détecteur d'impeccable.
- `_key.html:10` — `style="min-width: 320px"` sur `api_key` : débordement de page à 320 px. **Confirmé** (`/settings` à 320 px : 357 px de large).
- `projects.html:9`, `project.html:50` — `onsubmit` désactive le bouton et affiche « Le sélecteur lit le PMBOK… » : bon principe (pas de double envoi), mais le message n'est pas annoncé (`hidden` retiré sans région vivante).
- `_skill.html:28` — libellé de bouton avec émoji « ✨ » : l'émoji est lu par les lecteurs d'écran (« étincelles »), signe typique d'interface générée.

## Contenu dynamique (HTMX)
- `project.html:84` (`#answers`), `_agent_row.html:19` (`#status-*`), `settings.html:9` (`#key-section`) — aucune région `aria-live` / `role="status"` : une réponse d'agent, un « ✓ modèle enregistré » ou une erreur de clé arrivent sans être annoncés. **Confirmé** (0 région vivante sur la page projet).
- `_answer.html:8` — avertissement « ⚠ … ne cite aucune des sources » rendu comme une simple ligne rouge, au même rang qu'une erreur. Non rejoué (exige une clé).

## Mise en page et responsive
- `base.html:90` — `nav` sans retour à la ligne ni repli : 333 px à 320 px de large. **Confirmé** (zoom 400 % : débordement 333 px, `interactions.cjs`).
- `settings.html:82-94` + `_agent_row.html` — tableau à 5 colonnes dans `.table-wrap { overflow-x: auto }` : sur mobile 757 px de tableau dans 316 px visibles, le bouton « modifier » du skill est à 715 px, hors écran, sans indice de défilement. **Confirmé** (`avant-settings-mobile.png`).
- `base.html:52` — cibles tactiles : 26 commandes de moins de 44 px sur `/settings`, 10 sur la page projet (mesure à 390 px). **Confirmé**.
- `project.html:33`, `base.html:77` — justification de l'agent à 14 px sur toute la largeur (≈ 145 caractères par ligne). **Confirmé** (détecteur : `line-length`).

## États et hiérarchie
- `project.html:6` — l'en-tête dit « Approche : à décider » alors qu'une proposition « Approche hybride » attend la décision juste en dessous : l'état le plus important de la page n'est pas dans son en-tête. **Confirmé** (`avant-projects-…002-bureau.png`).
- `project.html:10-27`, `base.html:72-75` — cartes dans des cartes (tuiles bordées dans une carte bordée). **Confirmé** (détecteur : `nested-cards`, 5 cas).
- `base.html:32` — `h3` en capitales espacées (`text-transform: uppercase; letter-spacing: .04em`) : signe d'interface générée, et lecture plus lente en français accentué.
- `settings.html:15` — `.meter` avec `aria-label` sur un `div` sans rôle. **Confirmé** par axe-core (`aria-prohibited-attr`, grave, mobile et bureau) : il faut `role="meter"` (ou `progressbar`) avec `aria-valuenow/min/max`, ou l'élément natif `<meter>`.
- `base.html:90` — logo en émoji « 🧭 » : rendu différent selon le système, aucune marque propre.

## Performance et métadonnées
- `base.html:3-8` — pas de `<meta name="description">` (SEO 90) ni de favicon (`/favicon.ico` → 404, erreur console comptée par Lighthouse : bonnes pratiques 96). **Confirmé**.
- Les pages d'erreur répondent 404 : l'erreur console « Failed to load resource: 404 » sur `/projects/<inconnu>` est attendue (c'est le document lui-même), pas un défaut.

## Mouvement
- Aucune animation, aucune transition (ni sur les boutons, ni sur l'arrivée des fragments HTMX). Rien à respecter pour `prefers-reduced-motion` aujourd'hui ; la refonte devra l'ajouter.

## Défaut d'application (hors refonte, logique Python)
- `src/boussole/api/settings_routes.py` (`_models` → `KeyringSecretStore`) — sur un serveur sans trousseau système, `GET /settings` renvoie **500** (`keyring.errors.NoKeyringError` non gérée). **Confirmé** le 2026-11-22 (preuve : `references/boussole/constat-settings-500.txt`). Le serveur de test l'évite avec `PYTHON_KEYRING_BACKEND=keyring.backends.null.Keyring`. À signaler au mainteneur ; la refonte ne le corrige pas.

## Modernité du code (Modern Web Guidance, `legacy-scan`)
- `node outils/modernite.cjs boussole avant` : **0 constat**. Rappel : l'outil couvre environ 20 % des guides. Relevé à la main, à traiter pendant la refonte avec les guides correspondants : `<div class="meter">` au lieu de `<meter>` ; fermeture du panneau par `innerHTML = ''` (à remplacer par l'échange HTMX existant ou `<details>`) ; aucun `text-wrap: pretty/balance` ; aucun `color-scheme` sur les contrôles en dehors de `:root` (présent, correct).
