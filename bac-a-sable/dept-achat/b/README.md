# Dept achat

Plateforme SaaS de gestion des achats départementaux avec suivi des approbations intégrées et orchestration d'agents IA spécialisés.

**Dépôts :** ce dépôt (`zakibelm/D-partement-A`) contient le **code** de l'application. La **documentation de référence** (cahier des charges v1.3, guide d'entretien, stratégie MVP) vit dans `https://github.com/zakibelm/Dept-Achat` et en copie dans `docs/reference/`.

## État actuel : Lot B3 (serveur Express + SQLite + authentification) — voir `docs/roadmap/STATUS.md`

L'interface du **Lot A / A.1** reste la base, désormais servie par le serveur Express (API, SQLite, limitation de débit). **Connexion obligatoire (B3).** Créer le premier administrateur via `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD` (voir `.env.example`). Ne pas exposer en ligne sans HTTPS ni test Docker. Détail de l'interface :

- Navigation métier complète à 10 entrées (`src/data/navigation.ts`).
- Page centrale **Assistant IA / Orchestrateur** (`src/pages/OrchestratorPage.tsx`) en disposition 3 zones (menu gauche rétractable, conversation centrale extensible, volet droit rétractable des 9 agents spécialisés).
- Persistance locale versionnée des conversations dans le navigateur (`dept_achat.conversations.v1`), avec création de nouvelle conversation, sélecteur par identifiant et suppression explicite de l'historique local.
- Accessibilité clavier des volets (`inert`, `aria-hidden`, `role="dialog"`, gestion de `Escape` et retour du focus vers le bouton d'ouverture).
- Hauteurs adaptatives (`100dvh` avec repli `100vh`) et support `prefers-reduced-motion`.
- Paramétrage par défaut en français canadien (`fr-CA`, fuseau `America/Toronto`, devise `CAD` configurables par organisation ultérieurement).

## Politique IA et conformité sans Gemini

- **Aucun SDK Gemini** (`@google/genai`, `@google/generative-ai`, `google-genai`, `google-generativeai`) et **aucune clé `GEMINI_API_KEY`** ne sont utilisés ni requis par l'application.
- Les futurs appels IA cloud passeront par **OmniRoute / OpenRouter** et les traitements confidentiels par un **moteur privé local** (voir `.env.example`).
- **Audit de `metadata.json`** : le champ `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]` est présent uniquement comme métadonnée plateforme exigée par le conteneur Google AI Studio. Il ne déclenche aucune installation de paquet ni aucun appel réseau Gemini dans le code produit.

## Commandes disponibles

```bash
npm ci
npm run lint
npm test
npm run build
npm run dev
```

## Limites connues

- Pas d'administration des utilisateurs dans l'interface (création par `npm run user:create`) ; l'orchestrateur IA n'est pas connecté (réponse « indisponible ») ; les conversations restent dans le `localStorage` du navigateur.
- Les 9 autres modules métier affichent un état honnête *« Module à développer · Aucune donnée connectée »*.
- Les deux dépôts ne sont pas fusionnés : la documentation de référence est copiée dans `docs/reference/` (source : `Dept-Achat`).
