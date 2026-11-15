# Brief : assistant-projet-demo

> Prérempli à partir du dépôt zakibelm/mon-project-assistant-ai (commit `40bc038`, fichier `demo/index.html`).
> Les lignes marquées **[à confirmer]** sont des hypothèses : corrigez-les, l'agent en tiendra compte.

## Le produit

- **Ce que c'est, en une phrase** : Assistant Projet, un outil de PMO « IA d'abord » : l'assistant reçoit le contexte des projets, répartit le travail, suit les tâches, demande pourquoi elles sont en retard et apprend de ces explications (voir `docs/vision.md` du dépôt).
- **À qui ça s'adresse** : un bureau de projets (PMO) qui gère plusieurs projets en même temps : chefs de projet, membres d'équipe (développeurs, communication…).
- **Ce que la page doit obtenir** : faire comprendre et essayer l'outil sans installation (démo interactive, réponses de l'assistant préparées à l'avance, données d'exemple).

## La marque

- **Couleurs imposées** : aucune connue **[à confirmer]** (l'agent relèvera celles de la démo actuelle).
- **Polices imposées** : aucune connue (la démo utilise Bricolage Grotesque, IBM Plex Sans et IBM Plex Mono).
- **Logo ou éléments à garder** : le nom « Assistant Projet » ; le bandeau « Démo interactive » avec « Voir comme » (changer d'utilisateur) et « Recommencer la démo ».
- **Ton souhaité** : **[à confirmer]**
- **DESIGN.md de référence** :
- **Ce que vous ne voulez surtout pas** :

## Les contraintes

- **Ce qu'il ne faut pas toucher** : toute la logique de la démo (données d'exemple, calcul du point du jour, actions « Je m'en occupe », nouvelle date, réassignation, relance, « Annuler », création de projet depuis un brief, notes / évaluations / validation réservée au chef de projet, leçons apprises, recherche dans les bases de connaissances, contrôle de la clé OpenRouter dans Paramètres) et les textes produits par cette logique. Le rendu (gabarits HTML générés par le script, CSS) peut changer.
- **Textes** : à décider pendant l'audit.
- **Effets** : à décider pendant l'audit (une page vivante, voir le skill `motion-site`).
- **Bibliothèques interdites ou imposées** : aucune. La démo est un fichier autonome, sans dépendance.
- **Navigateurs ou appareils à soutenir en priorité** : **[à confirmer]**

## Lancement

- **Commande de démarrage** : aucune, page statique autonome (`index.html`).
- **Pages ou écrans à refaire** : la démo entière (Aujourd'hui, projets, nouveau projet, leçons apprises, documents, paramètres).
