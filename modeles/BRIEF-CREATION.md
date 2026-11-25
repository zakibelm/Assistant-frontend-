# Brief de création : <nom de l'interface>

> Pour une interface **neuve** (`/creation <nom>` ou `/inspiration <nom>`). Copiez ce fichier dans
> `entrees/<nom>/BRIEF.md` et remplissez ce que vous savez. Une ligne suffit par rubrique ; laissez
> vide ce que vous ignorez : l'agent fera une hypothèse et la signalera.
> Pour une interface qui existe déjà, utilisez `modeles/BRIEF.md` et `/refonte`.

## Le produit

- **Ce que c'est, en une phrase** :
- **À qui ça s'adresse** (qui, dans quel contexte, sur quel appareil surtout) :
- **Ce que la page doit obtenir** (inscription, achat, prise de contact, réservation…) :
- **Pourquoi on devrait vous croire** (chiffres réels, clients, témoignages, démonstration) :

## Le contenu

- **Pages ou écrans** (une page d'accueil, un tableau de bord, un formulaire…) :
- **Sections souhaitées, dans l'ordre si vous le savez** :
- **Textes** : fournis (joindre un fichier dans `entrees/<nom>/`) / à rédiger par l'agent / mélange :
- **Images, logo, vidéos** à utiliser (déposés dans `entrees/<nom>/medias/`) :

## Les parcours (ce que l'interface doit faire)

> Ils deviennent les « attentes » du test de logique : la livraison est refusée si l'un ne marche pas.

- **Parcours principal** (ex. « remplir le formulaire de contact ; un formulaire incomplet est refusé avec un message ») :
- **Autres parcours** (menu, filtres, onglets, connexion…) :
- **Où vont les données** (rien / adresse e-mail / API existante : URL et format) :

## La marque

- **Couleurs imposées** (hex si possible) :
- **Polices imposées** :
- **Ton souhaité** (3 adjectifs) :
- **DESIGN.md de référence** (facultatif : un fichier, ou une entrée de https://github.com/VoltAgent/awesome-design-md) :
- **Ce que vous ne voulez surtout pas** :

## Les inspirations (mode `/inspiration`)

> Déposez vidéos, gifs et captures dans `entrees/<nom>/inspirations/`, et listez les liens dans
> `entrees/<nom>/inspirations.json` (modèle : `modeles/inspirations.json`). Pour chacune : ce qui vous
> plaît. L'agent en tire des principes et mesure leur mouvement (Reanimate) pour écrire le sien,
> jamais l'apparence (textes, images, logo, polices, couleurs).

- **Ce qui vous plaît dans chaque référence** (« l'entrée du titre », « le défilement des logos »…) :
- **Animation de référence dont le mouvement doit vous inspirer** (lien, vidéo ou gif, et le moment précis, ex. 0:03 à 0:05) :

## Les contraintes

- **Stack** (imposée, ou « au choix de l'agent » : par défaut HTML + CSS + JavaScript sans build) :
- **Effets** : niveau souhaité (sobre / un effet marquant / spectaculaire) :
- **Bibliothèques interdites ou imposées** :
- **Navigateurs ou appareils à soutenir en priorité** :
- **Textes juridiques obligatoires** (mentions, consentement…) :
