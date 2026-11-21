# Revue du code — z12-ai-cfo (application React derrière la connexion)

Règles : Web Interface Guidelines de Vercel, version figée `.claude/skills/web-design-guidelines/regles-figees.md`
(commit `434b7f9` de vercel-labs/web-interface-guidelines), choisie pour une revue reproductible.
Fichiers relus : `App.tsx`, `src/components/*.tsx`, `index.html`, `vite.config.ts`, `nginx.conf`.
Rejeu : `tests/z12-ai-cfo/serveur.cjs` (vrai backend FastAPI + PostgreSQL jetable, compte administrateur de test),
script Playwright, résultats bruts dans `revue/constats-rejoues.json`, captures dans `revue/`.

Statut : **confirmé** (rejoué dans le navigateur, preuve citée), **non confirmé** (lu dans le code, pas rejoué), **infirmé**.

## Accessibilité

- `App.tsx:2082`, `App.tsx:2091` — les 9 entrées du menu sont des `<div onClick>` (pas de `<button>`/lien, `tabIndex` -1). **Confirmé** : 20 appuis sur Tab ne passent jamais par le menu (`tab20`, `navItemsFocusables` tous à -1) ; au clavier, impossible de changer d'écran.
- `App.tsx:2072` (bouton du menu repliable, `.brand > button`) et `App.tsx:2134` (bouton de thème du pied de menu) — boutons sans nom accessible. **Confirmé** : axe-core `button-name`, critique (mobile et bureau) ; `boutonTheme` : texte vide, ni `aria-label` ni `title`.
- `App.tsx:2127` — « Quitter » visible, nom accessible « Se déconnecter ». **Confirmé** : axe `label-content-name-mismatch`, grave.
- `App.tsx:86` (`.nav-section`, `--ink-3` #7A7567 sur #16140F) — contraste insuffisant. **Confirmé** : axe `color-contrast`, grave.
- `App.tsx:131` (`.thread`) — zone défilante sans accès clavier en mobile. **Confirmé** : axe `scrollable-region-focusable`, grave (mobile).
- `src/components/Studio.tsx:399` (onglets Workflow/Sources/Coût), `Studio.tsx:433` et `Studio.tsx:454` (historique des conversations) — `<div onClick>` sans rôle ni clavier. Non confirmé (panneau masqué sous 1180 px, non atteint dans les 20 Tab).
- `src/components/Avatar.tsx:22` — avatar à initiales avec `title` seulement : pas d'image, pas de nom accessible distinct. Confirmé : `avatarsPhotos` = 0 (aucun portrait dans l'application).
- `src/components/LoginView.tsx:177` — message d'erreur en `role="alert"` : correct. Les champs ont `htmlFor`, `type`, `autocomplete` : conformes.

## Focus

- `App.tsx:63` — `input,textarea{outline:none}` sans remplacement sur le champ de saisie du Studio. **Confirmé** : outils/interactions.cjs « focus invisible : textarea », `focusTextarea` = `none` ; capture `revue/focus-composer-bureau.png` (seul le cadre `.composer:focus-within` change, de façon peu visible).
- Aucune règle `:focus-visible` dans tout le CSS de l'application (`App.tsx:20-529`). Confirmé par lecture ; les boutons gardent l'anneau par défaut du navigateur.

## Formulaires

- `LoginView.tsx:143` — courriel sans `spellCheck={false}`. Non confirmé (mineur).
- `App.tsx:2610`, `App.tsx:539` — textes d'aide terminés par « ... » au lieu de « … ». Confirmé par lecture.
- `LoginView.tsx:177` — erreur globale sous le formulaire, le focus ne va pas au premier champ en erreur. Non confirmé.

## Animation

- Aucune prise en charge de `prefers-reduced-motion` (`App.tsx:261`, `288`, `527`, `528` : `pulse`, `shimmer`, `statusPulse`, `agentGlow` en boucle). Confirmé par lecture ; interactions.cjs mesure 0 animation en boucle au repos (elles n'apparaissent que pendant un traitement).
- `transition:.12s` (= `all`) sur `.nav-item` `App.tsx:83`, `.agent-row` `:95`, `.icon-btn` `:125`, `.plan-cell` `:158`, `.tool-chip` `:225`, `.qp` `:235`, `.doc-row` `:269`, `.meter-fill` `:283` (`transition:.5s` sur une largeur). Confirmé par lecture.
- Aucun moteur d'animation (ni GSAP ni Motion dans `package.json`) : l'application est statique hormis quelques pulsations. Confirmé.

## Typographie

- Polices « Geist », « Geist Mono » et « Instrument Serif » déclarées partout mais **jamais chargées** (aucun `@font-face`, aucun lien). **Confirmé** : `document.fonts` vide, rendu en police système. La CSP de `nginx.conf` (`font-src 'self' data:`) interdit d'ailleurs Google Fonts : il faudra auto-héberger.
- Caractères corrompus (encodage) visibles : « single à 1 agent » (`Studio.tsx:191`, « → » attendu), « é l'instant » (`uiHelpers` via `fmtTime`), « =4 URGENT », « é TYPE », « running& », `orch-mark` affichant « , » (`Studio.tsx:222`), « Coût à mai », « Aperçu — Cabinet Belmeddah CPA à 14 mai 2026 » (`DashboardView.tsx:11`). **Confirmé** : `metaFil` = « single à 1 agent », `heure` = « é l'instant », capture `revue/mojibake-studio-bureau.png`.
- Chiffres du tableau de bord sans `tabular-nums` (`App.tsx:313` et suivantes). Non confirmé visuellement.

## Contenu

- `DashboardView.tsx:11-80`, `App.tsx:2226` (Gouvernance) — données codées en dur et fictives (« Cabinet Belmeddah CPA », 147 conversations, journal d'audit inventé) présentées comme réelles. **Confirmé** : `dashboardSousTitre`.
- `TeamView.tsx:11`, `TeamView.tsx:23` — « Claude Sonnet 4.5 » / « sonnet-4-5 » alors que le modèle configuré est `deepseek/deepseek-v4-pro` (`App.tsx:1245` étiquette aussi `deepseek-v4-pro` comme « Claude Sonnet 4.5 »). Confirmé par lecture.
- `DashboardView.tsx:12`, `TeamView.tsx:12`, `TeamView.tsx:24` — boutons « Exporter », « Nouvelle analyse », « Diagramme d'Équipe », « éditer prompt » sans action. Confirmé (`dashboardBoutons`, aucun gestionnaire).
- Emojis comme icônes dans les suggestions et les puces (`Studio.tsx:153-159`, `App.tsx:2838`). Confirmé par lecture.

## Images et performance

- `App.tsx:2068` — `logo.png` de **2,4 Mo** (1536×1024) affiché en 63×42 px, sans `width`/`height`. **Confirmé** : `logo` naturel 1536x1024 / affiché 63x42 ; Lighthouse mobile LCP 16,1 s, poids 2,9 Mo.
- `App.tsx:1-6` — Sentry initialisé avec un DSN de production codé en dur et `environment: "production"` même en développement ou en test. Confirmé par lecture (aucun envoi observé pendant les tests).

## Navigation et état

- La vue courante vit dans `localStorage` (`z12-view`), pas dans l'URL : pas de lien direct vers un écran, le bouton Retour ne change pas d'écran. Confirmé (navigation du scénario par `localStorage`).
- `App.tsx:922-940` — `ConsentBanner` (Loi 25), `PrivacyPolicy`, `MemoryPanel` et `WhatsAppPanel` sont rendus **à l'intérieur** de `TweaksPanel`, qui renvoie `null` tant qu'un outil d'édition externe ne l'a pas ouvert (`App.tsx:900`). **Confirmé** : consentement effacé puis page rechargée, `banniereConsentementVisible` = 0. Logique et consentement : hors périmètre de la refonte (brief), à signaler.
- Le bouton de thème (`App.tsx:2134`) bascule `z12-dark` sans effet : le thème réel dépend de `tweaks.theme`, joignable seulement par le panneau caché ; la langue anglaise aussi. Confirmé par lecture (`App.tsx:3016`).

## Mise en page et tactile

- `App.tsx:73` + `App.tsx:455` — la grille `248px 1fr` n'a aucune variante sous 720 px : sur téléphone, le menu garde 248 px et le Studio n'a plus que 142 px (champ de saisie : 82 px). **Confirmé** : `mobile` = { roster 248, studio 142, composer 82 }, capture `revue/mobile-studio.png`, `avant-mobile.png`.
- Cibles tactiles < 44 px : 14 contrôles du Studio en mobile (`ciblesMobile`). Confirmé.
- Pas de `touch-action: manipulation`, pas de `color-scheme: dark`, `theme-color` (#16a34a) différent du fond (#0E0D0B). Confirmé par lecture (`index.html:13`).

## Détecteur d'impeccable

`impeccable detect` sur `src/` et `App.tsx` (analyse par motifs) : 49 constats, tous `overused-font` (Geist / Geist Mono). Le détecteur n'a pas pu analyser la page rendue (application derrière connexion) : ses règles de contraste et de taille de texte n'ont pas tourné ; axe-core et Lighthouse les couvrent.
