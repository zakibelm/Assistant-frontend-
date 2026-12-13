# Brief : atelier (Mon-Dev-Z12)

> Source : `apps/web/` du dépôt public `zakibelm/Mon-Dev-Z12-` (commit 5ce8aaa), déployé sur
> https://mondev.z12.agency/#/atelier (protégé par mot de passe HTTP : non accessible depuis
> l'atelier, d'où le dépôt du code). `_reference-serveur/` contient le serveur d'API (`server.cjs`)
> pour comprendre les réponses JSON attendues : il ne fait pas partie de la refonte.

## Le produit

- **Ce que c'est, en une phrase** : une plateforme personnelle où des agents IA (Claude, ChatGPT) construisent et auditent des projets ; la page Atelier est le poste de pilotage (projets, tours, plan, directions, aperçu, fichiers, crédit).
- **À qui ça s'adresse** : le propriétaire (usage personnel), sur ordinateur et souvent sur téléphone.
- **Ce que la page doit obtenir** : lancer un projet, suivre les tours, répondre aux clarifications, choisir une direction, appliquer, télécharger.

## La marque

- **Couleurs imposées** : aucune (actuel : accent bleu #2457d6, thème clair et sombre système).
- **Polices imposées** : aucune.
- **Logo ou éléments à garder** : le nom « Mon-Dev-Z12 ».
- **Ton souhaité** : moderne, technique, vivant.
- **Demande de l'utilisateur, mot pour mot** : « design plus modern avec des animations glasmorphism gsap et plus ».
- **Ce que vous ne voulez surtout pas** :

## Les contraintes

- **Ce qu'il ne faut pas toucher** : les appels d'API (`/api/...`), leurs charges utiles, la route par hash (`#/atelier`, `#/parametres`…), le comportement des boutons.
- **Textes** : hypothèse : titres et libellés peuvent être retouchés, pas les messages fonctionnels.
- **Effets** : spectaculaire demandé (glassmorphism, GSAP), dans la limite de la lisibilité et des performances.
- **Bibliothèques imposées** : GSAP.
- **Navigateurs ou appareils à soutenir en priorité** : Chrome bureau et mobile.

## Lancement

- **Commande de démarrage** : site statique (index.html + scripts), mais la page appelle une API : il faut des réponses factices (bouchons de `/api/turns`, `/api/credit`, `/api/projects/...`) pour l'afficher remplie.
- **Pages ou écrans à refaire** : à terme toute l'interface ; **ce travail commence par la page Atelier (`#/atelier`)**, les pages Paramètres viendront ensuite.
