# Brief : boussole

> Rédigé le 2026-11-22 d'après la demande de l'utilisateur (mot pour mot ci-dessous) et la lecture du
> dépôt zakibelm/boussole (commit 7205e0f). Ce qui est déduit, et non dit par l'utilisateur, est marqué
> « (déduit) » : l'agent le confirme ou le corrige dans l'audit.
>
> Demande : « refonte de design pour cette solution https://github.com/zakibelm/Boussole avec des
> animation morphism gsap motion un effet waow digne de grand startup UI ux »

## Le produit

- **Ce que c'est, en une phrase** : Boussole, un assistant IA de gestion de projet (un PMO piloté par agents), aligné sur le PMBOK Guide 8e édition ; l'humain décide, l'IA exécute ou conseille selon un niveau d'autonomie par type d'action.
- **À qui ça s'adresse** : le CEO et le responsable PMO (décident), les chefs de projet (déduit, d'après docs/architecture/architecture.md) ; sur ordinateur surtout (déduit : outil de travail), mais le mobile doit rester propre.
- **Ce que la page doit obtenir** : créer un projet, obtenir une proposition d'approche (prédictive, agile, hybride…), décider ou refuser de façon tracée et signée, poser une question à un agent, régler les agents, les modèles et la clé d'API.

## La marque

- **Couleurs imposées** : aucune connue.
- **Polices imposées** : aucune connue.
- **Logo ou éléments à garder** : le nom « Boussole » ; l'idée de cap et d'orientation (déduit du nom).
- **Ton souhaité** : effet « waouh », niveau des grandes startups, premium (dit) ; fiable et sérieux, car l'outil engage des décisions de projet tracées (déduit).
- **Sites qui vous plaisent** : aucun donné. L'agent cherche des inspirations (outils de pilotage de projet et produits IA de référence) et les exemples MotionSites.
- **DESIGN.md de référence** : aucun imposé ; l'agent peut en proposer un.
- **Ce que vous ne voulez surtout pas** : un rendu générique « fait par une IA » (déduit de la demande).

## Les contraintes

- **Ce qu'il ne faut pas toucher** : toute la logique Python (agents, décisions, signatures, journal d'audit, niveaux d'autonomie, routes et champs des formulaires, attributs HTMX hx-*). La refonte porte sur les gabarits Jinja2 (src/boussole/ui/templates/) et leurs styles et scripts.
- **Textes** : seulement les titres et les libellés d'interface ; jamais les textes réglementaires (journal, signature, Loi 25) ni les messages d'erreur métier (déduit : textes qui engagent).
- **Effets** : spectaculaire (dit : « effet waouh »), avec « morphism » (verre ou relief, à proposer en direction) et du mouvement GSAP (dit). Règle de l'atelier : CSS natif d'abord, GSAP là où il apporte vraiment quelque chose (chorégraphie, SplitText, Flip) ; mouvement réduit respecté.
- **Bibliothèques interdites ou imposées** : HTMX 2.0.3 est imposé (déjà en place, servi localement). GSAP souhaité. Pas de framework JS ajouté (pas de React) : l'interface reste rendue par le serveur.
- **Navigateurs ou appareils à soutenir en priorité** : navigateurs de bureau récents (Chrome, Edge, Firefox, Safari), mobile propre.

## Lancement

- **Commande de démarrage** : application FastAPI + Jinja2 + HTMX, Python 3.12 (`uv sync`), base SQLite en mode léger ; lancée pour l'atelier par tests/boussole/serveur.cjs (base jetable, sans clé d'IA, données de démonstration fixes).
- **Pages ou écrans à refaire** : /projects (liste et création), /projects/<id> (approche, décisions, question à un agent), /settings (clé d'API, modèles et compétences des agents), la page d'erreur, et la mise en page commune (base.html).
