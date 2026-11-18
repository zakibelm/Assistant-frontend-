# Suivi du projet — Dept achat (D-partement-A)

> **À lire en premier à chaque reprise de travail.** Mis à jour : 2026-11-17 (B3 terminé, D1 + D2 design faits, animations réactivées).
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

## Lot design — reste à faire

- Pages Kanban, Calendrier, Fournisseurs, Stocks, Commandes, Communications, Analyses : cartes et tableaux au même style quand leurs modules existeront (aujourd'hui : page « module à développer »).
- Contrastes, clavier et responsive mobile/tablette : à tester avec captures dédiées (seul le bureau 1672 px a été capturé).
- **Animations : décision du propriétaire (2026-11-17) = oui** (Motion + GSAP, plus marquées que la charte). La directive « sans animation » du kit (`docs/design/directives-lot-design.md`) est abandonnée. Principe : agréable, lisible tout de suite, captivant ; aucune animation en boucle sur le contenu. L'accent `#7461ed` reste une proposition (boutons : `#5a45d6`, plus contrasté).
- **Écart avec les directives** : elles demandent une branche et une PR ; la règle du projet (tout sur `main`) prévaut.

## Risques connus avant déploiement

- Avant tout déploiement : HTTPS devant le serveur, `TRUST_PROXY` réglé, test Docker.
- Pas d'interface d'administration des utilisateurs ni d'authentification à deux facteurs.
- Docker jamais testé de bout en bout.
- Rien n'est déployé ; aucune donnée réelle ; aucune IA connectée.
