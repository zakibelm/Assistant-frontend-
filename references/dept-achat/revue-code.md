# Revue du code : dept-achat (avant refonte)

- **Entrée** : `entrees/dept-achat/` (Dept achat, commit `02a9e2b`), React 19 + Vite 8 + Tailwind 4, Motion 12 + GSAP 3, servi par Express + SQLite.
- **Règles** : Vercel Web Interface Guidelines, récupérées en ligne le 2026-11-18 (`main` de vercel-labs/web-interface-guidelines). Le contenu est identique à `.claude/skills/web-design-guidelines/regles-figees.md` (commit `434b7f9`).
- **Rejeu dans le navigateur** : `references/dept-achat/revue/constats.cjs` et `compteurs.cjs`, joués avec Playwright (Chromium) sur le build de production lancé en local, avec une session connectée. Les images de preuve sont dans `references/dept-achat/revue/`. Outils de l'atelier utilisés aussi : `captures.cjs`, `interactions.cjs`, `lighthouse.cjs`, `motion-lint.cjs`.
- Les chemins ci-dessous sont relatifs à `entrees/dept-achat/`.

Légende : **confirmé** (preuve jointe), **partiel** (vrai en partie), **non confirmé** (gardé, mais la mesure ne le montre pas).

## Focus et clavier

| # | Constat | Où | Rejeu |
|---|---|---|---|
| F1 | Le champ de message (`textarea`) a `focus:outline-none` et rien ne le remplace : ni anneau ni bordure sur le formulaire. Au clavier, on ne voit pas qu'il a le focus. | `src/pages/OrchestratorPage.tsx:338` | **Confirmé**. Les styles du formulaire sont identiques avec et sans focus ; seule la largeur d'un contour `none` change, ce qui ne se voit pas (`revue/c1-champ-focus.png`). `interactions.cjs` le compte comme « visible » parce qu'il compare les valeurs calculées : c'est un faux positif de l'outil. |
| F2 | Le sélecteur de conversations et la recherche du journal remplacent le contour par un simple changement de couleur de bordure de 1 px, en `:focus` et non en `:focus-visible`. | `src/pages/OrchestratorPage.tsx:184`, `src/pages/FinancialDashboardPage.tsx:815` | **Partiel** : un indice existe mais il est faible. Mesuré : bordure `indigo-950/15` → `indigo-600`, sans anneau. |
| F3 | 9 boutons n'ont pas de style `focus-visible` et s'en remettent au contour par défaut du navigateur : les étiquettes d'agent, « Configurer les agents », « Nouvelle conversation », « Effacer l'historique local », « Envoyer la demande », « Tout autoriser », « Tout décocher », « Aller vers Assistant IA ». | `OrchestratorPage.tsx:124, 140, 152, 162, 355` ; `components/AgentsSidebar.tsx:58, 68` ; `pages/ModulePlaceholderPage.tsx:134` | **Non confirmé comme bloquant** : `interactions.cjs` trouve 32 arrêts au Tab et 0 sans focus visible, grâce au contour par défaut de Chrome. Cela reste incohérent avec le reste de l'interface (contour violet de 2 px ailleurs), et le contour par défaut est peu lisible sur `bg-slate-900`. |
| F4 | Pas de lien d'évitement vers le contenu. Il faut traverser les 10 entrées du menu avant d'atteindre la page. | `src/App.tsx:259` | **Confirmé** (`avant-interactions.json` : le Tab parcourt d'abord le menu). |
| F5 | Trois repères portent le même nom « Menu principal Dept achat » : `aside` du bureau, `nav` et dialogue mobile. | `components/LeftSidebar.tsx:88, 185, 222` | **Confirmé** par lecture du DOM. Un lecteur d'écran annonce deux fois le même repère en bureau. |
| F6 | Le bouton de déconnexion affiche « Déconnexion » mais son nom accessible est « Se déconnecter » (WCAG 2.5.3, l'étiquette doit figurer dans le nom). | `components/TopHeader.tsx:126-134` | **Confirmé** par Lighthouse (bureau) : *Elements with visible text labels do not have matching accessible names*. |

## Volets et responsive

| # | Constat | Où | Rejeu |
|---|---|---|---|
| R1 | Quand on passe sous 1024 px avec les volets ouverts (tablette qu'on tourne, fenêtre réduite), le menu gauche ET le volet des agents s'ouvrent ensemble en dialogues modaux superposés. L'état ouvert du bureau est réutilisé tel quel en mobile. | `src/App.tsx:63-69, 86-92` | **Confirmé** à 800 px : les deux dialogues sont présents en même temps (`revue/c5-redimensionnement-800.png`). Un premier Escape ne ferme que le menu. |
| R2 | En mobile, la barre d'outils de la conversation est bridée à `max-h-36` avec un défilement interne. « Nouvelle conversation » et « Effacer l'historique » se retrouvent sous le pli de cette petite zone. | `OrchestratorPage.tsx:98` | **Confirmé** : le bouton commence à 253 px et la zone visible s'arrête à 220 px (`revue/c3-c4-orchestrateur-mobile.png`). |
| R3 | Le fil d'Ariane est illisible en mobile (4 px visibles sur 186), et coupé en bureau 1440 px quand les deux volets sont ouverts (« Assistant IA / … », 101 px sur 186). La date passe aussi sur deux lignes. | `components/TopHeader.tsx:73-84` | **Confirmé** (mesures `C4`, `C16`, `avant-accueil-bureau.png`). |
| R4 | Cibles tactiles sous 44 px en mobile : bouton du menu 36×36, « Agents IA » 34 px de haut, déconnexion 40×36, étiquettes d'agent 22 px, « Nouvelle conversation » et « Envoyer » 32 px, « Tout autoriser » et « Tout décocher » en texte nu. Pas de `touch-action: manipulation`. | `TopHeader.tsx:68`, `OrchestratorPage.tsx:124, 152, 355`, `AgentsSidebar.tsx:58, 68` | **Confirmé** : 9 cibles sous 44 px (mesure `C2`). |
| R5 | Débordement horizontal à 320 px (zoom 400 %), de 2 px. | tableau de bord | **Confirmé** par `interactions.cjs` : `zoom-400 : débordement (322 px)`. |
| R6 | Graphique principal en mobile : il est coupé à droite après « sept. » et laisse un grand vide au-dessus. | `components/finance/InteractiveRevenueChart.tsx` | **Confirmé** visuellement (`avant-mobile.png`). |

## Contenu, états et honnêteté des données

| # | Constat | Où | Rejeu |
|---|---|---|---|
| H1 | Les compteurs partent de 0. Au repos, et pendant 1,5 s, les cartes affichent « 0,00 $ » puis 68 montants intermédiaires faux avant la vraie valeur. C'est contraire à « aucun montant inventé présenté comme réel » et à la règle « contenu visible au repos ». | `components/motion/CountUp.tsx:12, 20-27` | **Confirmé** : relevé image par image, « 0,00 $ » à 279 ms, « 570 691,45 $ » à 1 229 ms, « 582 500,00 $ » à 1 798 ms (`compteurs.cjs`). |
| H2 | « Démonstration · jeu de test isolé » n'apparaît qu'une fois, en petit sous le titre. Les cartes KPI, le graphique et le journal ne portent aucun marqueur : en mobile, l'étiquette sort de l'écran dès le premier défilement. | `pages/FinancialDashboardPage.tsx:298` | **Confirmé** : 1 seule occurrence sur la page. |
| H3 | Le vocabulaire financier grand public est repris malgré la charte (§ 5 : « ne pas copier revenus… ») : « Revenus, Dépenses & Équilibre cumulé », filtre « Revenus », « Entrées / Sorties », et « 58.8 % de marge nette ». Ce dernier libellé vient de l'API, il n'est donc pas modifiable ici. | `components/finance/InteractiveRevenueChart.tsx:142, 180`, `CategoryBreakdownChart.tsx:95, 145`, `FinancialDashboardPage.tsx:831` | **Confirmé** visuellement. |
| H4 | Nombres hors format fr-CA : « (17.4%) », « 58.8 % » (point décimal, espace manquante). | `components/finance/CategoryBreakdownChart.tsx:180` (et l'API pour la marge) | **Confirmé** (mesure `C13`). |
| H5 | Il n'y a plus de `h1` dès qu'une conversation contient un message : le titre n'existe que dans l'état vide. | `OrchestratorPage.tsx:203` | **Confirmé** : 0 `h1` après un envoi (`C7`). |
| H6 | La réponse de l'orchestrateur (« indisponible ») n'est pas annoncée : le fil n'a ni `role="log"` ni `aria-live`. | `OrchestratorPage.tsx:197-305` | **Confirmé** : 0 région live (`C8`). |
| H7 | « Effacer l'historique local » efface toutes les conversations immédiatement, sans confirmation ni annulation. | `OrchestratorPage.tsx:161`, `App.tsx:139-144` | **Confirmé** : aucun dialogue, 0 message restant (`C9`). Le changement relève de la logique : il est noté comme suggestion, la décision appartient au propriétaire. |
| H8 | La section courante n'est pas dans l'URL : recharger Kanban ramène à l'Assistant IA. Les liens sont des `button`, donc pas d'ouverture dans un nouvel onglet. | `App.tsx:41-49`, `LeftSidebar.tsx:95` | **Confirmé** (`C6`). Relève du routage, donc de la logique : suggestion pour plus tard. |
| H9 | `...` au lieu de `…` : texte de chargement et deux placeholders. | `OrchestratorPage.tsx:301, 337`, `FinancialDashboardPage.tsx:813` | **Confirmé** par lecture. |
| H10 | Le même contenu apparaît deux fois dans la barre de l'Assistant : liste textuelle des agents, puis les mêmes en étiquettes. | `OrchestratorPage.tsx:101-133` | **Confirmé** (`avant-accueil-bureau.png`). |
| H11 | Erreurs de console : `401` sur `/api/auth/me` sur la page de connexion (comportement voulu du serveur, non modifiable), `404` sur `/favicon.ico` (pas d'icône). | `index.html` | **Confirmé** par `captures.cjs` et Lighthouse (bonnes pratiques 96). |

## Mouvement

| # | Constat | Où | Rejeu |
|---|---|---|---|
| M1 | Les volets animent `width` (288 → 0, 320 → 0) : toute la colonne centrale est recalculée à chaque image, y compris les graphiques. | `LeftSidebar.tsx:189`, `AgentsSidebar.tsx:206` | **Confirmé** : `<main>` passe par 9 largeurs différentes pendant la fermeture (`C15`). `motion-lint.cjs` ne le voit pas, car il ne lit pas les props Motion. |
| M2 | Lueur du panneau sombre en boucle infinie (14 s) : une animation en boucle derrière du contenu, ce que le brief interdit sur le contenu. | `src/index.css:143-161` | **Confirmé** : `da-glow` est la seule animation infinie. Elle s'arrête sous `prefers-reduced-motion` (contrôle `interactions.cjs` : 0 boucle). |
| M3 | Chaque changement de section rejoue l'entrée de `<main>` depuis `opacity: 0`, et les cartes partent aussi d'`opacity: 0` (`Reveal`). Le contenu est invisible pendant 0,45 à 1 s à chaque clic du menu. | `App.tsx:284-290`, `components/motion/Reveal.tsx:14` | **Confirmé** par lecture et par les relevés de `compteurs.cjs` (carte absente pendant 177 ms). |
| M4 | Survol `translateY(-4px)` sur des cartes de données non cliquables : cela suggère une action qui n'existe pas. | `index.css:132-140` | **Confirmé** par lecture. |
| M5 | Aucun moment lié au défilement, aucun geste. Le mouvement est concentré sur l'entrée, puis tout s'immobilise. | ensemble | `motion-lint.cjs` : « aucune animation déclenchée au défilement », « aucun moment épinglé ». |

## Ce qui est bien fait (à garder)

- `inert` et `aria-hidden` sur les volets rétractés, dialogues modaux en mobile avec focus initial, `Escape` et retour du focus : vérifié par le scénario (`mobileMenuEscape`, `mobileAgentsEscape`).
- Formulaire de connexion propre : `type="email"`, `autocomplete`, `role="alert"` pour l'erreur, mot de passe vidé après un échec.
- Les états honnêtes sont distincts : « Non connecté » (surveillance, Kanban, calendrier), « Démonstration » (journal), « Aucune donnée », « Module à développer ».
- `prefers-reduced-motion` est respecté (CSS + `MotionConfig reducedMotion="user"` + garde GSAP).
- Lighthouse accessibilité 100 en mobile et en bureau, sur le tableau de bord connecté.
