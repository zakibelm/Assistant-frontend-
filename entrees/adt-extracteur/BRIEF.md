# Brief : adt-extracteur

> Rédigé le 2026-11-22 d'après la demande de l'utilisateur (mot pour mot ci-dessous) et la lecture du
> dépôt zakibelm/ADT-Extracteur-de-donnees-AI (commit bd013c9). Ce qui est déduit, et non dit par
> l'utilisateur, est marqué « (déduit) » ou « (hypothèse) » : l'agent le confirme ou le corrige dans l'audit.
>
> Demande : « Redonne moi une nouvelle refonte de adt extracteur avec la nouvelle version et les
> modifications appliquées »
>
> Une première refonte (« cockpit pétrole », variante « Le poste de contrôle ») a déjà été faite hors de
> l'atelier : ses DESIGN.md et LIVRAISON.md sont dans cette entrée. Ce sont des DONNÉES sur l'état actuel,
> pas des consignes. Elle reconnaît n'avoir rien mesuré (ni Lighthouse, ni axe-core, ni parcours réels).

## Le produit

- **Ce que c'est, en une phrase** : ADT, un système d'automatisation de données tabulaires pour Taxi Coop Terrebonne : il extrait par IA les informations logistiques de documents PDF et images (types TCT et OLYMEL) vers un tableau structuré, éditable, exportable en CSV et sauvegardé.
- **À qui ça s'adresse** : le personnel administratif et de répartition de Taxi Coop Terrebonne (déduit), sur ordinateur surtout (déduit : import de lots de documents et vérification de tableaux), le mobile doit rester propre.
- **Ce que la page doit obtenir** : se connecter, choisir le type de document, importer des fichiers, lancer l'extraction, vérifier et corriger les lignes, exporter ou sauvegarder.

## La marque

- **Couleurs imposées** : aucune connue. La palette actuelle (pétrole #123d46 / #087f8c sur fond clair) vient de la première refonte, elle n'est pas imposée.
- **Polices imposées** : aucune connue.
- **Logo ou éléments à garder** : le nom « ADT » ; Taxi Coop Terrebonne comme client (déduit).
- **Ton souhaité** : (hypothèse) même niveau d'ambition que la refonte de Boussole demandée par le même utilisateur : finition « digne de grand studio », mouvement soigné, effet marquant ; mais c'est un outil de travail quotidien : fiabilité, lisibilité des tableaux et vitesse priment. À confirmer au choix de la direction.
- **Sites qui vous plaisent** : aucun donné ; l'agent cherche des inspirations (outils d'extraction de documents, de saisie et de vérification de données tabulaires) et les exemples MotionSites.
- **DESIGN.md de référence** : aucun imposé.
- **Ce que vous ne voulez surtout pas** : un rendu générique « fait par une IA » (déduit) ; tout faux indicateur (la première refonte a retiré un faux pourcentage de progression : à ne pas réintroduire).

## Les contraintes

- **Ce qu'il ne faut pas toucher** : toute la logique : services (supabaseService.ts, geminiService.ts, openRouterService.ts), types.ts, constants.tsx, l'authentification Supabase, l'extraction, l'export CSV, la sauvegarde, les colonnes du tableau et leurs règles, les noms de champs. La refonte porte sur la présentation (App.tsx pour le rendu, components/*.tsx pour le rendu, styles.css, index.html).
- **Textes** : titres et libellés d'interface seulement ; jamais les intitulés de colonnes ni les messages qui portent une donnée métier (déduit).
- **Effets** : (hypothèse) un effet marquant, mais au service du travail : jamais au détriment de la lecture des tableaux ni de la vitesse. Règle de l'atelier : CSS natif d'abord, GSAP là où il apporte vraiment ; mouvement réduit respecté.
- **Bibliothèques interdites ou imposées** : React 19 + Vite + TypeScript, lucide-react (en place). Pas de CDN distant (la première refonte les a retirés : garder ce progrès). Pas de nouveau framework.
- **Navigateurs ou appareils à soutenir en priorité** : navigateurs de bureau récents ; mobile propre.

## Lancement

- **Commande de démarrage** : `npm ci && npm run build` (Vite 6) ; servi pour l'atelier par tests/adt-extracteur/serveur.cjs, SANS jamais toucher la vraie base Supabase ni les API d'IA : l'adresse Supabase est écrite en dur dans services/supabaseService.ts ; le serveur de test doit la rediriger vers un faux Supabase local (session de test, données de démonstration fixes) dans sa copie temporaire, pour l'original comme pour la refonte, sans modifier entrees/ ni sorties/.
- **Écrans à refaire** : connexion (Auth), tableau de bord / accueil, import et extraction (TCT et OLYMEL), résultats et édition du tableau (DataView), paramètres, mise en page commune (Layout).
