# État d'avancement — Dept achat

## Lots réalisés (frontend uniquement)

- **Lot A** : Mise en place de l'interface V35 (10 pages de navigation, double volet indépendant, 9 agents spécialisés, contrats typés, retrait complet de `@google/genai` et résolution du conflit `esbuild` / Vite).
- **Lot A.1** : Stabilisation frontend (persistance locale versionnée des conversations avec suppression explicite, accessibilité `inert` et retour de focus des tiroirs, hauteurs `100dvh`, statuts typés à 8 états sur les agents, suite automatisée Vitest + React Testing Library, cohérence `Dept achat` et `fr-CA`, documentation de référence).
- **Lot B — Sous-lot B0** : Préflight technique, expérience contrôlée `metadata.json`, audit documentaire (v1.3 inaccessible), plan de réconciliation GitHub et script d'export non secret (`scripts/export-workspace.sh`).
- **Lot B — Sous-lot B1** : Serveur Express unifié (`server.ts` / `server/app.ts`) servant l'API (`/api/health`, `/api/orchestrator/capabilities`, `/api/orchestrator/requests`) + Vite middleware en dev et `dist/` en production, validation stricte des entrées et séparation autoritaire des agents exclus, transport HTTP réel (`ApiOrchestratorTransport`) sans aucune simulation IA ni SDK Gemini.
- **Lot B — Sous-lot B1.1** : Correctifs production et sécurité API : routage SPA Express 4 (`app.get('*', ...)` avec rejet 404 des fichiers statiques absents et non-exposition des sources/dotfiles), limitation de débit `express-rate-limit` (`429` + en-têtes standards + `trust proxy` explicite anti-usurpation IP), et garantie `NODE_ENV=production` sur `npm start` via `cross-env` avec échec explicite si `dist/` est absent.
- **Lot B — Sous-lot B2 + Tableau de bord financier** : Base SQLite persistante (`node:sqlite`, `WAL`, `foreign_keys = ON`, `busy_timeout = 5000`), schéma multi-entreprise isolé par `organization_id` (`organizations`, `users`, `sessions`, `conversations`, `messages`, `audit_logs`, `financial_transactions`), `Dockerfile` / `docker-compose.yml` avec volume `/data` (`NON TESTÉ` en conteneur AI Studio), API `/api/finance/*` et **Tableau de bord financier** V35 glassmorphism avec graphiques SVG interactifs, perspectives de performance et gestion des écritures en direct.
- **Correctif urgent GitHub & Sécurité (pré-B3)** : Ancrage `/data/` dans `.gitignore`, `/data` dans `.dockerignore` et `--exclude='./data'` dans `scripts/export-workspace.sh` pour préserver `src/data/agents.ts` et `src/data/navigation.ts` ; verrouillage HTTP `403` de toutes les routes financières destructrices (`DELETE /api/finance/transactions/:id`, `DELETE /api/finance/transactions`, `POST /api/finance/demo/reset`) en production et par défaut (insensible à `?demo=true`, `x-demo-mode` ou `x-tenant-id`) + masquage des contrôles destructeurs côté UI.

- **Lot B — Sous-lot B2.1** : référence v1.3 copiée dans `docs/reference/`, README clarifié, risques documentés, `SUIVI.md` ajouté à la racine.
- **Lot B — Sous-lot B3 (authentification)** : mots de passe Argon2id (`@node-rs/argon2`), sessions par cookie `HttpOnly` + `SameSite=Strict` (`Secure` et préfixe `__Host-` en production), identifiant de session aléatoire 256 bits dont seul le hachage SHA-256 est stocké, expiration absolue (12 h) et par inactivité (60 min), rotation à la connexion, jeton CSRF sur toutes les méthodes modifiantes, contrôle d'`Origin`, rôles `admin` / `buyer` / `viewer`, organisation tirée de la session (plus aucune organisation par défaut dans les routes), toutes les routes `/api` protégées sauf `/api/health` (minimal) et `/api/auth/login`, limite de débit dédiée à la connexion + verrouillage du compte après 5 échecs, journal d'audit (connexions, échecs, déconnexions, refus d'accès), premier administrateur par `ADMIN_BOOTSTRAP_*` ou `npm run user:create`, page de connexion et bouton de déconnexion. 18 tests serveur (dont les tests négatifs) + 5 tests d'interface.

## Non encore développé (B3 à B6 et modules métier restants)

- **Lot B4 à B6 (en attente d'autorisation sous-lot par sous-lot)** : persistance serveur des conversations + flux de migration volontaire depuis `localStorage`, journal d'audit + garde-fous serveur, tests négatifs de sécurité.
- Orchestrateur IA connecté aux passerelles OmniRoute / OpenRouter et au moteur privé local.
- Implémentation métier des modules Demandes & Communications, Achats & Commandes, Fournisseurs, Stocks, Kanban, Calendrier, Analyses & Rapports et Paramètres → Administration.

## État GitHub & Documentation

- Dépôt officiel : `https://github.com/zakibelm/Dept-Achat` (dépôt de dev secondaire : `https://github.com/zakibelm/D-partement-A`).
- Dépôts privés inaccessibles depuis cet environnement Google AI Studio (HTTP 404 sans jeton GitHub ; aucun `.git` local dans le workspace, aucun clone, commit, push ou fusion effectué).
- `docs/reference/DEPT_ACHAT_REFERENCE_CONSOLIDEE_v1.3_2026-11-16.md` absent du workspace : non reconstruit de mémoire, signalé explicitement.
