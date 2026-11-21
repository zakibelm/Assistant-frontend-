# Brief : z12-ai-cfo

> Source : https://github.com/zakibelm/Z12-Ai-Cfo-Claude-Code-v1 (commit 0640832), copié sans son dossier .git.
> Surface à refaire, choisie par l'utilisateur : **l'application** derrière la connexion (pas public/landing.html, pas studio-demo.html).

## Le produit

- **Ce que c'est, en une phrase** : Z12 AI CFO Suite, un bureau CPA virtuel : un orchestrateur et 9 spécialistes IA nommés (fiscalité, audit, trésorerie, conformité, analyse, M&A, OCR, veille, subventions) pour les PME québécoises.
- **À qui ça s'adresse** : dirigeants et comptables de PME au Québec ; usage surtout sur ordinateur, mais doit rester bon sur téléphone.
- **Ce que la page doit obtenir** : se connecter, poser une question à l'orchestrateur, suivre le travail des spécialistes, gérer documents, dossiers clients et budgets.

## La marque

- **Couleurs imposées** : (non précisé ; logo et bannières dans public/)
- **Polices imposées** : (non précisé)
- **Logo ou éléments à garder** : logo Z12 (public/z12-logo.png, logo.svg), les noms et titres des 9 spécialistes.
- **Ton souhaité** : premium, immersif, vivant.
- **Sites qui vous plaisent** : (non précisé)
- **Ce que vous ne voulez surtout pas** : (non précisé)

## Demande de l'utilisateur, mot pour mot

« amélioré le design avec des animation gsap react motion js et plus je veux un design immersif avec des avatar réels et plus et un design premium »

## Les contraintes

- **Ce qu'il ne faut pas toucher** : la logique métier (appels API, authentification, orchestration, budgets, consentement Loi 25, politique de confidentialité).
- **Textes** : (non précisé ; textes juridiques intouchables)
- **Effets** : spectaculaire maîtrisé : GSAP, Motion (React), animations au défilement et micro-interactions demandés explicitement.
- **Bibliothèques interdites ou imposées** : GSAP et Motion souhaités.
- **Avatars** : « avatars réels » pour les spécialistes (photos de personnes plutôt que des initiales) ; photos disponibles dans public/team-member-*.jpg.
- **Navigateurs ou appareils à soutenir en priorité** : (non précisé)

## Lancement

- **Commande de démarrage** : frontend `npm ci && npm run dev` (Vite, port 3000) ; backend FastAPI dans backend/ (PostgreSQL et clé OpenRouter en production, voir docker-compose.yml et .env.example).
- **Pages ou écrans à refaire** : connexion, tableau de bord, chat orchestrateur, équipe des spécialistes, studio, documents, réglages.

## Ajout du 2026-11-21 : la page d'accueil entre dans le périmètre

Demande de l'utilisateur, mot pour mot : « Manque le landing page avec animation video et un effet immersif un effet waow digne d un grand bureau de cpa »

- **Surface ajoutée** : `public/landing.html`, la porte d'entrée publique (`/` y renvoie tant qu'on n'est pas connecté). Elle sera livrée avec l'application, dans le même système de design.
- **Ce qu'elle doit obtenir** : donner envie d'entrer (connexion, demande de démo ou d'invitation), et la crédibilité d'un grand cabinet CPA.
- **Effets** : spectaculaire assumé sur cette page : animation autour de la vidéo (`public/hero-video.mp4`, poster `hero-poster.jpg`), immersion, effet « waouh ».
