# Brief : react-app (Frais+)

> Produit fictif, créé pour tester l'atelier sur une application React + Vite avec build.
> Le design est volontairement banal ; la logique métier, elle, est propre et doit être conservée.

## Le produit

- **Ce que c'est, en une phrase** : Frais+, une application de suivi des notes de frais (produit fictif de test).
- **À qui ça s'adresse** : des salariés qui saisissent leurs dépenses professionnelles, souvent sur téléphone juste après la dépense, puis les relisent sur ordinateur.
- **Ce que la page doit obtenir** : saisir une dépense sans erreur, retrouver ses dépenses et le total du mois d'un coup d'œil.

## La marque

- **Couleurs imposées** : aucune.
- **Polices imposées** : aucune.
- **Logo ou éléments à garder** : le nom « Frais+ ».
- **Ton souhaité** : sobre, fiable, rapide.
- **Sites qui vous plaisent** :
- **Ce que vous ne voulez surtout pas** : l'aspect « généré » actuel (dégradé violet, emoji partout, tout centré).

## Les contraintes

- **Ce qu'il ne faut pas toucher** :
  - tout le dossier `src/logique/` (API simulée, validation, mise en forme, hook de chargement) ;
  - les `name` des champs du formulaire : `montant`, `libelle`, `date`, `categorie` ;
  - les routes : `/`, `/depenses`, `/depenses/nouvelle`, `/depenses/:id`, et la page 404 pour toute autre route ;
  - les attributs `data-etat` (`chargement`, `pret`, `erreur`, `vide`) sur le conteneur principal de chaque page qui charge ;
  - le lien entre chaque champ et son message d'erreur (`aria-describedby`), et `aria-invalid` sur les champs fautifs ;
  - le bouton « Réessayer » de l'état d'erreur, le message de confirmation (`role="status"`) après un ajout ;
  - le tableau de la liste (un `<table>`, une ligne par dépense, le libellé en lien vers le détail).
- **Textes** : oui, sauf les messages produits par `src/logique/` et les mots « Réessayer » et « Page introuvable ».
- **Effets** : sobre.
- **Bibliothèques interdites ou imposées** : React 18, React Router 6 et Vite 5 imposés ; pas de Tailwind ni de bibliothèque de composants.
- **Navigateurs ou appareils à soutenir en priorité** : mobile d'abord, puis bureau.

## Lancement

- **Commande de démarrage** : `npm ci && npm run dev` (port 5173) ; build : `npm run build`, sortie dans `dist/` (application monopage, repli sur `index.html`). Voir `atelier.json`.
- **Pages ou écrans à refaire** : toutes (accueil, liste, formulaire, détail, 404). L'erreur s'obtient avec `?erreur=1` dans l'URL.
