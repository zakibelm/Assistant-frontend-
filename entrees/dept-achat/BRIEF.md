# Brief : dept-achat

> Prérempli à partir du dépôt zakibelm/D-partement-A (commit `02a9e2b`), de `docs/design/charte-originale-v35.md`, `docs/design/directives-lot-design.md` et `SUIVI.md`.
> Les lignes marquées **[à confirmer]** sont des hypothèses : corrigez-les, l'agent en tiendra compte.

## Le produit

- **Ce que c'est, en une phrase** : Dept achat, une plateforme SaaS de gestion des achats départementaux (approbations, commandes, fournisseurs, stocks) avec un assistant IA qui orchestre neuf agents spécialisés.
- **À qui ça s'adresse** : les acheteurs et responsables d'un département achats (rôles admin, acheteur, lecteur), au Québec et au Canada (fr-CA, CAD, fuseau America/Toronto).
- **Ce que la page doit obtenir** : un cockpit d'acheteur lisible tout de suite (budget, engagé, réalisé, économies confirmées vs estimées, surveillance des approvisionnements, alertes), et un assistant IA central pour agir.

## La marque

- **Couleurs imposées** : aucune figée. Repères actuels : fond lavande clair `#F8F7FC`, menu gauche bleu nuit → violet (`#12122B` → `#24194C`), lavande douce `#DCD7FA`, accent violet `#7461ED` (proposition, `#5A45D6` pour les boutons). Priorités : haute rouge, moyenne jaune, faible vert, toujours avec un libellé.
- **Polices imposées** : aucune connue **[à confirmer]**.
- **Logo ou éléments à garder** : le nom « Dept achat » ; menu gauche rétractable à 10 entrées ; page Assistant IA avec conversation centrale et volet droit des 9 agents, rétractables indépendamment ; panneau sombre « Surveillance des approvisionnements ».
- **Ton souhaité** : professionnel, dense mais lisible ; « agréable, lisible tout de suite, captivant ».
- **DESIGN.md de référence** : `docs/design/charte-originale-v35.md` (charte acceptée comme base à affiner, pas comme version figée) et `docs/design/reference-v35-dashboard-achats.png`.
- **Ce que vous ne voulez surtout pas** : des montants de maquette présentés comme réels ; « Aucune donnée », « Non connecté » et « Démonstration » doivent rester distincts. Pas d'animation en boucle sur le contenu.

## Les contraintes

- **Ce qu'il ne faut pas toucher** : tout le serveur (`server/`, `server.ts`), l'authentification (CSRF, rôles, sessions), les services (`src/services/`), les données et la logique des pages, la persistance des conversations (`dept_achat.conversations.v1`), les états honnêtes (« Non connecté », « Module à développer »), l'accessibilité existante des volets (`inert`, `aria-hidden`, `Escape`, retour du focus). Les tests existants (`npm test`) doivent rester verts.
- **Textes** : à décider pendant l'audit ; les libellés d'état et les messages produits par l'API ne changent pas.
- **Effets** : oui, décision du propriétaire du 2026-11-17 (Motion + GSAP, plus marqués que la charte), coupés sous `prefers-reduced-motion`.
- **Bibliothèques interdites ou imposées** : aucune dépendance Gemini. Déjà présentes : React 19, Vite 8, Tailwind 4, Motion, GSAP, lucide-react.
- **Navigateurs ou appareils à soutenir en priorité** : bureau d'abord, puis tablette et téléphone (jamais capturés jusqu'ici) **[à confirmer]**.

## Lancement

- **Commande de démarrage** : `npm ci`, puis `npm run dev` (Express + Vite, `tsx server.ts`). Connexion obligatoire : définir `ADMIN_BOOTSTRAP_EMAIL` et `ADMIN_BOOTSTRAP_PASSWORD` (voir `.env.example`) pour créer le premier administrateur.
- **Pages ou écrans à refaire** : connexion, tableau de bord achats, Assistant IA / Orchestrateur, la page « module à développer » (gabarit des 8 autres modules), barre supérieure et menu gauche.
- **Intégration** : la règle du projet est « tout sur `main` » (`SUIVI.md`) **[à confirmer au moment de la livraison]**.
