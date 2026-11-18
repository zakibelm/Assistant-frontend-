# Architecture et Décisions Préliminaires — Lot B (Sous-lot B0)

Produit : **Dept achat**  
Dépôt officiel : `https://github.com/zakibelm/Dept-Achat`  
Statut : **Préflight B0 — En attente d'autorisation pour B1**

---

## 1. Bilan du préflight B0

### 1.1 Audit de `metadata.json` et conformité sans Gemini (B0.1)

- **Expérience contrôlée réalisée** : `metadata.json` contenait `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`.
  - Test effectué : remplacement temporaire par `"majorCapabilities": []` puis exécution de `npm run build` (`vite build` terminé sans erreur en 955 ms).
  - Restauration de `metadata.json` : les contraintes système du conteneur Google AI Studio exigent la conservation de `"MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"` dans `metadata.json` pour le fonctionnement de l'environnement hôte.
- **Preuve de non-intégration dans le produit** :
  - Aucune dépendance `@google/genai`, `@google/generative-ai`, `google-genai` ou `google-generativeai` dans `package.json` ni `package-lock.json`.
  - Aucune variable `GEMINI_API_KEY` dans `.env.example` ni dans le code source (`src/`, `index.html`, `dist/`).
  - Aucun appel réseau vers Gemini observé lors du contrôle navigateur Playwright.
  - **Décision B0.1** : `metadata.json` demeure inchangé en tant que métadonnée d'hébergement AI Studio uniquement ; aucun code produit ne dépend de Gemini.

### 1.2 Audit documentaire et référence fonctionnelle v1.3 (B0.2)

- Documents présents et vérifiés :
  - `README.md`
  - `docs/architecture/FRONTEND.md`
  - `docs/architecture/ORCHESTRATOR_CONTRACTS.md`
  - `docs/testing/LOT_A_VALIDATION.md`
  - `docs/roadmap/STATUS.md`
- **Absence critique constatée** : `DEPT_ACHAT_REFERENCE_CONSOLIDEE_v1.3_2026-11-16.md` est **absent** du workspace et inaccessible via GitHub (dépôt privé).
- **Conséquence** : la conformité complète à la v1.3 demeure explicitement **non vérifiée**. Le Lot B s'appuiera strictement sur les spécifications autonomes fournies dans les prompts du Lot B sans inventer le contenu manquant de la v1.3.

### 1.3 Inventaire de l'environnement d'exécution (B0.2)

- **Node.js** : `v22.23.2` avec module standard intégré **`node:sqlite`** (`DatabaseSync`, `StatementSync`, `backup`, `constants`).
- **Git** : `/usr/bin/git` disponible localement (aucun dossier `.git` initialisé dans ce workspace).
- **Outils absents du conteneur AI Studio** : `docker`, `docker-compose`, `sqlite3` CLI.
  - Conséquence pour **B2 / B6** : `Dockerfile` et `docker-compose.yml` pourront être rédigés et audités statiquement, mais leur exécution réelle en conteneur Docker devra être marquée `NON TESTÉ` dans AI Studio et exécutée sur poste local ou CI.

### 1.4 Réconciliation GitHub et sauvegarde reproductible (B0.3)

- Vérification réseau effectuée :
  - `https://api.github.com/repos/zakibelm/Dept-Achat` → `HTTP 404` (dépôt privé sans authentification).
  - `https://api.github.com/repos/zakibelm/D-partement-A` → `HTTP 404` (dépôt secondaire historique privé sans authentification).
- **Règles appliquées** :
  - Aucun troisième dépôt créé, aucun `git init` sauvage, aucun renommage de `zakibelm/D-partement-A`, aucun push ou merge dans `main`.
- **Plan de réconciliation sans conflit** (à exécuter par le propriétaire disposant des droits Git) :
  1. Exporter une archive propre non secrète depuis AI Studio via `bash scripts/export-workspace.sh`.
  2. Cloner `zakibelm/Dept-Achat` en local sur une branche dédiée (`git checkout -b integration/lot-a-lot-b`) et inspecter le diff par rapport au contenu existant du dépôt officiel et des éventuels éléments utiles de `zakibelm/D-partement-A`.
  3. Valider le diff et les tests (`npm ci && npm run lint && npm test && npm run build`) avant toute fusion dans `main`.

---

## 2. Décisions architecturales soumises à approbation avant B1

### Décision 1 — Architecture multi-entreprise SQLite (pour B2)

- **Option A — 1 fichier SQLite par organisation** (`data/tenants/<org_id>.db`) :
  - *Avantages* : isolation physique forte, export/suppression d'une entreprise par simple copie/suppression de fichier.
  - *Inconvénients* : gestion complexe d'un pool dynamique de connexions (`DatabaseSync`), migrations devant boucler sur N fichiers avec risque de désynchronisation partielle, requêtes globales transverses (ex. session utilisateur multi-org, audit global de sécurité) impossibles en une transaction atomique SQLite.
- **Option B (Recommandée) — Base SQLite unique partagée avec isolation logique stricte par `organization_id`** :
  - *Avantages* : schéma unique migré atomiquement au démarrage, transactions ACID complètes entre utilisateurs/organisations/sessions/audits, sauvegarde cohérente en une opération (`.backup()`), pool de connexion unique compatible avec SQLite WAL.
  - *Mesures obligatoires de sécurisation* :
    1. Toute table métier multi-tenant porte `organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE` avec index composites `(organization_id, ...)`.
    2. Les dépôts de données (`repositories`) exigent explicitement un `TenantContext` dérivé côté serveur uniquement depuis la session authentifiée (jamais depuis le corps JSON ou les paramètres de requête non vérifiés).
    3. Des tests négatifs dédiés en B6 vérifieront qu'un utilisateur de l'organisation A ne peut ni lire, ni modifier, ni supprimer une ressource de l'organisation B (`HTTP 403` / `404`).

### Décision 2 — Pilote SQLite et algorithme de hachage des mots de passe (pour B2 / B3)

- **SQLite** : utiliser **`node:sqlite`** intégré à Node.js `v22.23.2` (aucune dépendance C++ à compiler, activation systématique de `PRAGMA journal_mode = WAL`, `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 5000`, `PRAGMA synchronous = NORMAL`).
- **Hachage des mots de passe** : utiliser **Argon2id** (`@node-rs/argon2`) comme choix prioritaire ; vérifier lors de B3 la disponibilité du binaire natif dans l'environnement Linux x64/ARM courant (avec fallback documenté vers `node:crypto` `scrypt` uniquement si le précompilé échoue dans le conteneur).

### Décision 3 — Serveur unifié Express + Vite sur le port 3000 (pour B1)

- En **B1**, `"dev"` dans `package.json` passera à `"tsx server.ts"` (et `"start"` à `"node --import tsx server.ts"` ou build serveur compilé), exposant :
  - `/api/*` via Express (JSON strict avec limite de taille, en-têtes de sécurité, CORS désactivé par défaut grâce à la même origine),
  - le frontend React via `vite.middlewares` en développement et via `dist/` en production.
- **Motivation sécurité** : servir API et frontend sur la même origine (`port 3000`) est indispensable pour sécuriser les cookies de session `HttpOnly`, `SameSite=Lax` (ou `Strict`) et la protection CSRF en B3.

### Décision 4 — Périmètre Lot B et gestion des modules absents

- B1 à B6 couvrent uniquement : serveur Express + contrat API orchestrateur, SQLite persistant + configuration Docker, authentification/organisations/RBAC, persistance des conversations + flux d'import volontaire avec consentement depuis `localStorage` (`dept_achat.conversations.v1`), journal d'audit + garde-fous serveur, et suite de tests de sécurité/négatifs.
- Les modules **Communications**, **Achats & Commandes**, **Fournisseurs**, **Stocks**, **Kanban**, **Calendrier**, **Analyses** et **RAG** restent hors périmètre Lot B.

### Note d'architecture B1.1 — Limitation de débit, proxy inverse et mode production

- **Routage SPA Express 4** : en mode production (`NODE_ENV=production` via `cross-env` dans `npm start`), `server/app.ts` sert `dist/`, renvoie JSON `404` pour `/api/*`, renvoie `404` pour les fichiers statiques absents (avec extension ou `/assets/*`), et sert `dist/index.html` uniquement pour les routes SPA via `app.get('*', ...)`. Si `dist/index.html` est absent, le démarrage échoue explicitement.
- **Limitation de débit (`express-rate-limit`)** :
  - `POST /api/orchestrator/requests` est limité par défaut à `10` requêtes / minute / IP (`ORCHESTRATOR_RATE_LIMIT_MAX`, `ORCHESTRATOR_RATE_LIMIT_WINDOW_MS`) avec en-têtes `RateLimit` standards (`draft-7`) et réponse structurée `429` (`RATE_LIMIT_EXCEEDED`).
  - `GET /api/health` et `GET /api/orchestrator/capabilities` utilisent une politique distincte (`HEALTH_RATE_LIMIT_MAX`, défaut `60`/min).
  - **Proxy inverse** : `trust proxy` est `false` par défaut (`TRUST_PROXY="false"`), empêchant toute usurpation via `X-Forwarded-For` / `X-Real-IP`. Seul un nombre entier explicite de sauts proxy est accepté (jamais `true` aveuglément).
  - **Stockage MVP mono-processus** : le `MemoryStore` intégré convient uniquement à une instance Node.js unique ; en déploiement multi-instances, un magasin partagé (Redis ou SQLite partagé) devra être branché.
  - **Limite de sécurité subsistante** : cette limitation de débit ne remplace pas l'authentification, les quotas par organisation ni le contrôle RBAC prévus en **B3**. Le serveur n'est donc pas encore prêt pour une exposition publique à des utilisateurs réels.

## Risques connus avant B3 (audit du 2026-11-17)

- ~~Aucune authentification~~ **Corrigé en B3** : toutes les routes `/api` exigent une session, sauf `/api/health` (minimal) et `/api/auth/login`. Le serveur reste néanmoins à héberger derrière HTTPS (cookie `Secure`) : voir « Avant un déploiement » ci-dessous.
- ~~Écriture anonyme~~ **Corrigé en B3** : l'écriture exige une session `admin` ou `buyer` et un jeton CSRF.
- **Docker non testé** de bout en bout dans l'environnement d'audit (aucun démon Docker disponible).
- **Garde-fou d'export** : après toute modification de `.gitignore` / `.dockerignore`, exécuter `git ls-files src server` et vérifier qu'aucun fichier source n'est exclu (le motif `data/` avait exclu `src/data/`, corrigé en `/data/`).


## Sous-lot B3 — Authentification (2026-11-17)

### Modèle de sécurité

| Élément | Choix |
|---|---|
| Mots de passe | Argon2id (19 MiB, 2 itérations, 1 voie), 12 à 128 caractères |
| Session | identifiant aléatoire 256 bits ; seul son SHA-256 est stocké ; cookie `HttpOnly`, `SameSite=Strict`, `Secure` + préfixe `__Host-` en production |
| Durée | absolue 12 h (`SESSION_ABSOLUTE_HOURS`), inactivité 60 min (`SESSION_IDLE_MINUTES`) |
| CSRF | jeton par session, en-tête `X-CSRF-Token` sur POST/PUT/PATCH/DELETE ; contrôle d'`Origin` en plus |
| Anti-fixation | toute session présentée avant `login` est détruite ; nouvel identifiant à chaque connexion |
| Force brute | limite de débit de connexion (10 échecs / 15 min par adresse) + verrouillage du compte 15 min après 5 échecs ; réponse identique pour compte inconnu, mot de passe erroné, compte verrouillé ou désactivé |
| Organisation | uniquement celle de la session ; en-têtes et corps JSON ignorés ; courriel unique globalement (insensible à la casse) |
| Journal d'audit | `auth.login.success`, `auth.login.failure`, `auth.account.locked`, `auth.logout`, `access.denied` — jamais de mot de passe, hachage ni jeton |

### Matrice rôle / route

| Route | admin | buyer | viewer |
|---|---|---|---|
| `GET /api/health` (minimal, public) | ✔ | ✔ | ✔ |
| `GET /api/health` (détails) | ✔ | — | — |
| `POST /api/auth/login` (public) | ✔ | ✔ | ✔ |
| `GET /api/auth/me`, `POST /api/auth/logout` | ✔ | ✔ | ✔ |
| `GET /api/orchestrator/capabilities` | ✔ | ✔ | ✔ |
| `POST /api/orchestrator/requests` | ✔ | ✔ | ✘ 403 |
| `GET /api/finance/overview` | ✔ | ✔ | ✔ |
| `POST /api/finance/transactions` | ✔ | ✔ | ✘ 403 |
| `DELETE /api/finance/transactions[/:id]`, `POST /api/finance/demo/reset` | ✔ (et mode démo hors production) | ✘ 403 | ✘ 403 |
| `GET /api/audit-logs` (organisation de l'admin) | ✔ | ✘ 403 | ✘ 403 |

### Créer des utilisateurs

- **Premier administrateur** : définir `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD` avant le premier démarrage ; il n'est créé que si aucun utilisateur n'existe. Retirer ensuite ces variables.
- **Autres utilisateurs / autres organisations** : `NEW_USER_EMAIL=… NEW_USER_PASSWORD=… NEW_USER_ROLE=buyer npm run user:create` (variables `NEW_USER_NAME`, `NEW_USER_ORG_SLUG`, `NEW_USER_ORG_NAME` facultatives). Le mot de passe passe par l'environnement, jamais par un argument de ligne de commande.

### Limites connues de B3 (à traiter plus tard)

- Pas encore d'interface d'administration des utilisateurs ni de changement de rôle (donc pas d'événement d'audit de changement de rôle) ni de changement de mot de passe : création par script seulement.
- Pas d'authentification à deux facteurs.
- Limite de débit en mémoire (un seul processus) : à remplacer par un stockage partagé si plusieurs instances.
- **Avant un déploiement** : placer le serveur derrière HTTPS (reverse proxy), définir `TRUST_PROXY` au nombre exact de proxys, ne pas définir `SESSION_COOKIE_SECURE=false`, et tester le conteneur Docker (non testé à ce jour).
- Conversations toujours dans le `localStorage` du navigateur (B4).
