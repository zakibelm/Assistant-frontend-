# Revue du code d'ADT selon les Web Interface Guidelines

- **Règles** : Vercel Web Interface Guidelines, copie figée de l'atelier (`.claude/skills/web-design-guidelines/regles-figees.md`, skill 1.0.0). Pas de téléchargement des règles en ligne pour cette revue : la version figée fait foi.
- **Code relu** : `entrees/adt-extracteur/` (commit `51eaf8e`, branche `travaux/adt-extracteur`) : `App.tsx`, `components/Auth.tsx`, `components/Layout.tsx`, `components/DataView.tsx`, `styles.css`, `index.html`, et pour les effets visibles `services/*.ts` (lus, jamais modifiés).
- **Rejoué dans le navigateur** : serveur de test `tests/adt-extracteur/serveur.cjs` (faux Supabase, build « sans clé » et build « IA locale »), Playwright 1440×900 et 390×844 tactile. Scripts de sonde dans le scratchpad de la session ; captures citées dans `references/adt-extracteur/` et `references/adt-extracteur/interactions/`.
- Statuts : **confirmé** (rejoué, preuve donnée), **lecture seule** (vu dans le code, pas rejouable sans changer la logique), **non confirmé** (gardé, marqué comme tel).

## components/DataView.tsx

| Constat | Règle | Statut et preuve |
| --- | --- | --- |
| `components/DataView.tsx:58-71` — export CSV par `data:` + `encodeURI` : un `#` dans une valeur coupe le fichier (fragment d'URL) ; guillemets non échappés ; pas de BOM (accents mal lus par Excel) | Content Handling (contenu saisi par l'utilisateur) | **Confirmé** : valeur « Quai #3, porte "B" » en ligne 1 → le lien ne contient plus que 2 lignes avant le `#` sur 5 attendues ; aucun BOM. **Logique métier : signalé, pas corrigé.** |
| `components/DataView.tsx:48` — `alert()` natif en cas d'échec de sauvegarde, en plus du bandeau `role="alert"` (l. 121) : double message, boîte bloquante | Async updates / erreurs avec action suivante | **Confirmé** : panne simulée (500) → dialogue « Erreur lors de la sauvegarde sur Supabase: panne simulée » + bandeau. Comportement observé par le scénario (dialogues) : changement à faire valider. |
| `components/DataView.tsx:158-183` — édition en ligne : 17 champs de 130 px minimum apparaissent dans la ligne ; le tableau passe de 2 471 px à 3 144 px de large ; la touche Entrée ne valide pas | Content Handling ; Forms (soumission) | **Confirmé** (mesure `scrollWidth` avant/après « Modifier la ligne 1 » ; Entrée laisse 17 champs ouverts). |
| `components/DataView.tsx:141-151` + `styles.css:899-911` — en-têtes à 10 px, numéros de ligne à 10 px, cellules à 12 px, ligne de 61 px | Typography | **Confirmé** (styles calculés ; 4 lignes visibles à 1440×900 sous les en-têtes de page). |
| `styles.css:883-891` — défilement horizontal sans indice visuel (aucune ombre ni bord estompé) ; 10 colonnes sur 20 visibles à 1440 px, 4 sur 20 à 390 px | Safe Areas & Layout (débordement) ; guide `scrollability-affordance-hints` | **Confirmé** (`scrollWidth` 2 471 px pour `clientWidth` 1 100 px / 352 px ; aucun `box-shadow` ni dégradé). |
| `styles.css:936-939` — `.table-value` tronqué par points de suspension à 260 px sans `title` ni autre moyen de lire la valeur entière hors édition | Content Handling (texte long) | **Non confirmé** avec les données de démonstration (adresses ≤ 40 caractères tiennent) ; probable sur de vrais relevés. |
| `components/DataView.tsx:45` — après sauvegarde, retour automatique à l'accueil au bout de 1,5 s, sans action de l'utilisateur | Navigation & State | **Confirmé** (le tableau disparaît ~1,5 s après « Les données ont été enregistrées. »). Logique : signalé. |

## App.tsx

| Constat | Règle | Statut et preuve |
| --- | --- | --- |
| `App.tsx:158-161` — message affiché quand l'extraction n'a pas pu partir faute de clé : « L'IA n'a trouvé aucune donnée valide. Vérifiez la qualité de l'image. » : cause fausse, action inutile | Content & Copy (erreur avec cause et action) | **Confirmé** (scénario, `erreurSansCle`). Cause réelle : `services/geminiService.ts:10` lance `new GoogleGenAI` sans clé, l'exception est avalée l. 146-152. Texte produit par le script : **signalé**, décision demandée. |
| `App.tsx:114-131` — intervalle de « progression » jamais arrêté quand l'extraction échoue (le `clearInterval` est sauté par l'exception) ; la valeur `progress` n'est plus affichée (faux pourcentage retiré par la première refonte) | Performance | **Lecture seule** (fuite d'un minuteur de 500 ms par fichier échoué, sans effet visible). Aucun pourcentage affiché : **confirmé** (attente `pourcentageAffiche: false`). |
| `App.tsx:470-483` — pendant l'extraction le bouton se désactive ; le focus est perdu (`BODY` en 390 px) et le Tab suivant repart du haut : le lien « Aller au contenu » surgit par-dessus l'en-tête | Focus States | **Confirmé** (`document.activeElement` = BODY après extraction mobile ; captures `interactions/avant-erreur-sans-cle-mobile.png`, `avant-resultats-tct-mobile.png`). |
| `App.tsx:349-361` — « Nouvelle session » efface le tableau et toutes les modifications, sans confirmation ni annulation | Navigation & State (action destructrice) | **Confirmé** (aucun dialogue, tableau retiré). |
| `App.tsx:419-422` — aperçu `<img>` sans `width`/`height` | Images | **Confirmé par lecture** ; sans effet de décalage mesuré (CLS 0) car la vignette a une taille CSS fixe. |
| `App.tsx:391` — `accept="image/*"` alors que le brief parle de PDF et d'images | (produit) | **Confirmé par lecture** : un PDF n'est pas proposé dans le sélecteur. Logique : signalé. |
| `App.tsx:216-305` — vue d'ensemble : bandeau promotionnel (« Moins de saisie. Plus de temps sur le terrain. »), illustration décorative, frise « 01 Importez / 02 Extrayez / 03 Vérifiez » ; les deux vraies actions (TCT, Olymel) sont sous la ligne de flottaison en mobile | Content & Copy ; guide `content-first-noise-reduction` | **Confirmé** (capture `avant-mobile.png` : les cartes TCT/Olymel commencent à ~750 px). |

## components/Auth.tsx

| Constat | Règle | Statut et preuve |
| --- | --- | --- |
| `components/Auth.tsx:46-48` — le refus de connexion renvoie à « S'inscrire ici », libellé qui n'existe nulle part (le bouton s'appelle « Créer un compte ») | Content & Copy | **Confirmé** (scénario, `connexionRefusee`). Texte produit par le script : signalé. |
| `components/Auth.tsx:150-176` — champ dôme : `type="text"` sans `inputmode="numeric"` ni `spellCheck={false}` ; placeholders sans « … » | Forms | **Confirmé par lecture** (clavier alphabétique sur mobile pour un numéro). |
| `components/Auth.tsx:29, 57` — l'état `phone` existe et part dans les métadonnées d'inscription, mais aucun champ ne le saisit | Forms | **Lecture seule** (inscription : `phone: ""` envoyé). Logique : signalé. |
| `styles.css` (`.auth-footnote`, `.auth-form-wrap > .eyebrow`) — contraste insuffisant | Accessibilité (contraste) | **Confirmé** (axe-core, grave, mobile et bureau). |

## components/Layout.tsx

| Constat | Règle | Statut et preuve |
| --- | --- | --- |
| `components/Layout.tsx:120-133` — bouton « Réduire la navigation » de 36 × 36 px | Touch & Interaction (cible ≥ 44 px) | **Confirmé** (mesure). |
| `components/Layout.tsx:82-86, 146, 151-154` — carte « Du document à l'action. », mention « ADT WORKSPACE », pied de page « Importez. Vérifiez. Avancez. » : textes décoratifs, plusieurs sous le seuil de contraste | Content & Copy ; contraste | **Confirmé** (axe-core : `.topbar > span`, `.topbar-end`, pied de page). |
| `components/Layout.tsx:112` — déconnexion immédiate, sans confirmation | Navigation & State | **Confirmé** ; acceptable pour une déconnexion (aucune donnée perdue hors tableau non sauvegardé — à signaler si un tableau est ouvert). |

## styles.css et index.html

| Constat | Règle | Statut et preuve |
| --- | --- | --- |
| `styles.css` — 30+ textes entre 7 et 11 px (version 8 px, libellés de navigation mobile 9 px, surtitres 10,4 px, en-têtes 10 px, note de connexion 9 px) | Typography | **Confirmé** (sonde : styles calculés ; Lighthouse « Document doesn't use legible font sizes »). |
| `styles.css:79-85` et suivants — surtitres en capitales espacées (`letter-spacing: 1.7px`) à chaque écran | Content & Copy (bruit) | **Confirmé** (11 surtitres). |
| `styles.css:1-9` — `Inter` déclarée mais jamais chargée : rendu en police système chez les utilisateurs | Performance (polices) | **Confirmé par lecture** (aucun `@font-face`, aucune feuille de polices). |
| `styles.css:379-381, 533-535, 1516-1527` — transitions listées (pas de `transition: all`) et `prefers-reduced-motion` respecté | Animation | **Conforme**. |
| `index.html:12-23` — `importmap` vers esm.sh resté dans la page (code mort : Vite regroupe tout) | Performance ; brief (« pas de CDN distant ») | **Confirmé** (présent dans le build ; aucune requête externe observée). |
| Build : un seul paquet JavaScript de 780 Ko (SDK Gemini + Supabase + application), aucun découpage | Performance | **Confirmé** (Lighthouse mobile : LCP 4,8 s, performance 70). |
| `index.html:7` — `theme-color` #10383d sans rapport avec le fond clair de la page | Dark Mode & Theming | **Confirmé par lecture**. |

## Modernité du code (Modern Web Guidance)

`node outils/modernite.cjs adt-extracteur avant` : **0 constat** (legacy-scan ne couvre qu'environ 20 % des guides ; un résultat vide ne prouve rien). Relecture manuelle guidée par les guides (`npx modern-web-guidance search`, version figée de l'atelier) :

| Ce qui est ancien | Fichier | Effet pour les utilisateurs | Risque | Guide |
| --- | --- | --- | --- | --- |
| Boîte `alert()` du navigateur pour une erreur | `components/DataView.tsx:48` | Une fenêtre bloque l'écran, sans mise en forme, en plus du bandeau d'erreur | Moyen : à changer seulement si validé (comportement observé) | `dialog`, `persistent-toast-notifications` |
| Fichier CSV construit en lien `data:` avec `encodeURI` | `components/DataView.tsx:62-71` | Un `#` dans une cellule tronque le fichier exporté ; accents mal lus dans Excel | Élevé pour la donnée ; logique métier : signalé, pas corrigé | (pas de guide couvrant ; solution connue : `Blob` + `URL.createObjectURL`) |
| Tableau large sans indice de défilement | `styles.css:883-891` | On ne voit pas qu'il reste 7 à 16 colonnes à droite | Faible, présentation | `scrollability-affordance-hints`, `responsive-table` |
| Texte long tronqué sans moyen de le lire | `styles.css:930-937` | Adresse coupée par « … » sans info-bulle | Faible, présentation | `single-line-overflow` |
| Identifiants par `Math.random().toString(36).substr(2, 9)` (`substr` obsolète) | `App.tsx:81, 142` | Aucun visible ; collision improbable | Faible ; logique : signalé | — (`crypto.randomUUID()` existe) |
| Pourcentage simulé par `setInterval` (non affiché) | `App.tsx:114-131` | Aucun visible ; minuteur qui tourne après un échec | Faible ; logique : signalé | `progress` (indicateur indéterminé honnête) |
| `importmap` vers un CDN, inutilisée | `index.html:12-23` | Aucun visible ; contredit « pas de CDN » | Faible, présentation (index.html est dans le périmètre) | `html` (priorité des ressources) |
| Grille et édition d'un tableau de 17 colonnes rendues en entier à chaque frappe (état contrôlé de toutes les lignes) | `components/DataView.tsx:33-37` | Saisie fluide avec 4 lignes ; à surveiller avec des relevés de 100+ lignes | Faible aujourd'hui | `interactions-in-complex-layouts` |
