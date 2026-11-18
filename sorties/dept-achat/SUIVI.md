# Suivi du projet — Dept achat (D-partement-A)

> **À lire en premier à chaque reprise de travail.** Mis à jour : 2026-11-18 (refonte « Le studio indigo » intégrée localement sur `main`, relecture indépendante avant push).
> Documentation de référence : `docs/reference/` (cahier des charges v1.3, guide d'entretien, stratégie MVP).

## Règles de travail

1. **Tout se pousse sur `main`. Aucune branche.** Une seule version du dépôt, pour éviter toute confusion.
2. **Avant de commencer : récupérer `main`, lire ce fichier et `docs/reference/`, puis relire le dépôt et signaler les écarts.** Ne rien modifier avant cette révision.
   Le développement est mené avec Claude (audit, correctifs et sous-lots), directement sur `main`.
3. **Un sous-lot à la fois.** On s'arrête et on rapporte après chacun : fichiers modifiés, commandes lancées, résultats réels, ce qui n'est PAS testé.
4. Ne rien déclarer « validé » sans l'avoir exécuté (clone propre : `npm ci`, `npm run lint`, `npm test`, `npm run build`, `npm start`).
5. Après toute modification de `.gitignore` ou `.dockerignore` : `git ls-files src server` pour vérifier qu'aucun fichier source n'est exclu.
6. Interdits tant que non autorisés : nouveau module métier, connexion LLM (OmniRoute/OpenRouter/local), SDK Gemini, extension du tableau de bord financier.
7. Aucun secret versionné.

## Fait

- **Lot A / A.1** : interface (menu gauche rétractable, chat central, volet agents à droite, style V35), 10 pages, persistance locale des conversations, accessibilité, tests.
- **B0** : préflight technique et audit documentaire.
- **B1 / B1.1** : serveur Express, validation stricte, API orchestrateur (répond « indisponible », aucune simulation IA), routage SPA corrigé, limitation de débit, `NODE_ENV=production` forcé au démarrage.
- **B2** : SQLite (schéma multi-entreprise), API financière de démonstration, tableau de bord financier, `Dockerfile` / `docker-compose.yml`, routes destructrices fermées en production.
- **B2.1** : référence v1.3 copiée dans `docs/reference/`, README clarifié, risques connus documentés.
- **B3 — Authentification** : Argon2id, sessions sécurisées, CSRF, rôles admin / acheteur / lecteur, isolation par organisation tirée de la session, routes `/api` protégées, limite de débit + verrouillage, journal d'audit, premier administrateur par variables d'environnement ou `npm run user:create`, page de connexion. 50 tests passent (dont 18 serveur d’authentification et 5 d’interface). Détail et matrice des rôles : `docs/backend/LOT_B_ARCHITECTURE.md`.
- **D1 + D2 — Lot design (réf. V35) avec animations** : tokens CSS centralisés (`index.css`), menu gauche flottant arrondi avec pastille active qui glisse (Motion), barre supérieure (fil d'Ariane, date, profil), transition entre pages, tableau de bord « achats » (KPI budget / réalisé / engagé / économies confirmées vs estimées, graphique, panneau sombre de surveillance, dépenses par fournisseur, alertes d'engagements à valider, Kanban, calendrier, journal des écritures). Animations : entrée en cascade, compteurs GSAP, barres et courbes qui se dessinent, mini-courbes, barres fournisseurs, relief au survol, lueur lente sur le panneau sombre. Coupées si l'utilisateur demande `prefers-reduced-motion`. Tout ce qui n'a pas de source de données affiche « Non connecté », jamais de valeur inventée. Textes agrandis pour la lisibilité. 50 tests passent. Captures et références dans `docs/design/`.
- Audit externe du commit a7801fe : installation, lint, build, 27 tests OK sur clone propre.

## À faire (dans cet ordre)

1. **Test Docker réel** (`docker compose up --build`, puis `/api/health`) — jamais exécuté à ce jour.
2. **Lot design (suite)** — voir ci-dessous.
3. **B4 à B6** : conversations côté serveur + migration volontaire depuis `localStorage`, journal d'audit complet (consultation, export), tests négatifs de sécurité supplémentaires. À prévoir : interface d'administration des utilisateurs (création, changement de rôle avec audit, désactivation, changement de mot de passe).
4. Entretiens acheteurs (`docs/reference/02-guide-entretien-acheteur.md`) en parallèle : ils décident des deux premiers modules métier (comparateur de devis, communications).

## Lot design — refonte « Le studio indigo » (2026-11-18)

Remplace la refonte « Le cockpit » (direction 3 « Studio », variante D, références V18/V26). Validation du propriétaire : « Je me fie à ton expertise pour prendre la meilleure décision selon les bonnes pratiques » → variation des KPI sur les deux derniers mois complets (nom des mois affiché), pas de thème sombre (lot suivant), onglets Tableau de bord / Assistant IA / Achats & Commandes + recherche ⌘K.
- **Passe 1 – tokens et thème** : fond `#f5f5f9`, surfaces blanches, encre `#14132b`, texte secondaire `#5c5b73`, rail indigo `#4b33d9`, accent `#5b3fe8` ; Manrope (titres, chiffres) et Inter (texte) ; couleur du navigateur `#f5f5f9`.
- **Passe 2 – rail, onglets et ⌘K** : rail d'icônes en bureau (info-bulles, libellés en texte masqué), menu mobile inchangé dans son comportement (dialogue modal, Escape, retour du focus) ; palette « Aller à un module » (Ctrl ou ⌘ + K), vraie navigation vers les 10 modules.
- **Passe 3 – accueil, KPI et pipeline** : accueil en question, cartes d'action vers les modules, 4 KPI à montants exacts avec mini-courbe et variation (calcul d'affichage seulement), pipeline des engagements par étape de validation (statuts réels) comme geste signature, fournisseurs en initiales, calendrier semaine des écritures, surveillance « Non connecté ».
- **Passe 4 – Assistant, connexion et modules** : saisie en tête de l'Assistant, mêmes ids, mêmes messages, mêmes appels ; connexion et pages de modules par les tokens.
- **Serveur** : compression gzip des réponses (`compression`, MIT, seuil 1 Ko ; SPA, cookies et CSRF vérifiés par `src/test/compression.server.test.ts`) ; marge nette « 58,8 % » et part du premier poste « 47,2 % des sorties » au format fr-CA (`src/test/margeFrCA.server.test.ts`).
- Tests UI mis à jour pour des libellés changés : `lotA1.test.tsx`, `lotB2.ui.test.tsx`, `lotB3.ui.test.tsx`. 56 tests passent.
- Mesuré dans l'atelier après la relecture (tour 1) : logique métier identique sur 28 parcours (trois passages) ; Lighthouse mobile performance 92 / 84 / 87 (70 avant), bureau 100 ; accessibilité, bonnes pratiques et SEO 100 en mobile et bureau ; aucun débordement à 390, 820 et 1440 px ni à 200 et 400 % ; 34 arrêts clavier, tous avec focus visible ; mouvement réduit respecté.
- **Relecture, tour 1** : bande de 4 KPI puis pipeline pleine largeur, montants en chiffres fins, fournisseurs en liste sur téléphone, piège à focus dans la palette ⌘K, date après la pastille d'origine, « 47,2 % des sorties » au format fr-CA, cartes à hauteur naturelle, texte à 12 px minimum, jetons et CSS morts retirés, couleurs de l'ancienne charte passées en jetons, favicon indigo, décalages de mise en page supprimés (CLS bureau 0,15 → 0,004) ; `Jauge.tsx` et `InteractiveRevenueChart.tsx` supprimés (plus importés, aucun test dédié).
- Mouvement : SplitText au premier écran, ScrollTrigger et Flip chargés au repos, fonctions Motion au repos ou au premier geste (`initial={false}` en attendant) ; aucun rejeu des éléments déjà visibles ; aucune boucle.
- **Relecture indépendante à venir, avant le push.**
- Points connus : « Priorité moyenne » reste figée (règle métier à définir) ; le tableau de bord n'affiche plus la liste « Engagements à valider » (remplacée par le pipeline) ; un 401 attendu en console sur la page de connexion (vérification de session, déjà présent avant).

## Lot design — reste à faire

- Pages Kanban, Calendrier, Fournisseurs, Stocks, Commandes, Communications, Analyses : cartes et tableaux au même style quand leurs modules existeront (aujourd'hui : page « module à développer »).
- Relecture indépendante de la refonte « Le studio indigo » et corrections qui en découlent, puis push.
- Thème sombre (décision 2A : lot suivant).
- **Animations : décision du propriétaire (2026-11-17) = oui** (Motion + GSAP, plus marquées que la charte). La directive « sans animation » du kit (`docs/design/directives-lot-design.md`) est abandonnée. Principe : agréable, lisible tout de suite, captivant ; aucune animation en boucle sur le contenu. L'accent `#7461ed` reste une proposition (boutons : `#5a45d6`, plus contrasté).
- **Écart avec les directives** : elles demandent une branche et une PR ; la règle du projet (tout sur `main`) prévaut.

## Risques connus avant déploiement

- Avant tout déploiement : HTTPS devant le serveur, `TRUST_PROXY` réglé, test Docker.
- Pas d'interface d'administration des utilisateurs ni d'authentification à deux facteurs.
- Docker jamais testé de bout en bout.
- Rien n'est déployé ; aucune donnée réelle ; aucune IA connectée.
