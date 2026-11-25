# Brief de création : dept-achat-vitrine

> Prérempli par l'agent à partir de la demande (« un design semblable à landingpageworks.com, pour Dept achat »)
> et des documents du produit (`archives/travaux-2026-11` : README, BRIEF de l'application, stratégie MVP,
> charte V35 copiée ici dans `charte-originale-v35.md`). Les lignes **[à confirmer]** sont des hypothèses.

## Le produit

- **Ce que c'est, en une phrase** : Dept achat, une plateforme de gestion des achats départementaux (approbations, commandes, fournisseurs, stocks) avec un assistant IA qui orchestre neuf agents spécialisés, posée par-dessus les outils existants (pas de migration ERP).
- **À qui ça s'adresse** : responsables et acheteurs d'un département achats, au Québec et au Canada (fr-CA, CAD). Lecture surtout sur ordinateur au bureau, puis téléphone quand le lien est partagé **[à confirmer]**.
- **Ce que la page doit obtenir** : des demandes de démonstration et des candidatures de **pilotes** (le produit cherche ses premiers pilotes, idéalement payants).
- **Pourquoi on devrait vous croire** : pas encore de clients ni de chiffres réels. La preuve est le produit lui-même, montré honnêtement : le cockpit de l'acheteur, l'assistant et ses 9 agents, les garde-fous (calculs vérifiables, aucun chiffre inventé, validation humaine, confidentialité, moteur privé local possible). **Aucun logo client, témoignage ou chiffre de résultat inventé.**

## Le contenu

- **Pages ou écrans** : une page d'accueil (vitrine), une seule page.
- **Sections souhaitées, dans l'ordre si vous le savez** : au choix de l'agent, dans l'esprit de la référence : accroche courte et deux actions ; preuve visible par le produit ; « comment on pense » (principes numérotés) ; ce que fait Dept achat (modules numérotés, avec leur état réel : disponible, en pilote, à venir) ; garde-fous et confidentialité ; questions fréquentes numérotées ; formulaire de demande de démonstration ou de pilote.
- **Textes** : à rédiger par l'agent en français canadien, d'après les documents du produit ; signalés comme propositions.
- **Images, logo, vidéos** : captures réelles de l'application livrée dans `entrees/dept-achat-vitrine/medias/` (tableau de bord, Assistant IA). Pas de logo dessiné : le nom « Dept achat » en texte **[à confirmer]**.

## Les parcours (ce que l'interface doit faire)

- **Parcours principal** : demander une démonstration ou un pilote par un formulaire (nom, courriel professionnel, organisation, taille du service achats, message facultatif). Un formulaire incomplet ou un courriel invalide est refusé avec un message clair ; un formulaire valide affiche une confirmation.
- **Autres parcours** : navigation par ancres vers les sections ; questions fréquentes dépliables au clavier ; les deux boutons d'action du premier écran mènent au formulaire et à la démonstration du produit.
- **Où vont les données** : nulle part pour l'instant (aucun serveur) : la confirmation dit honnêtement que la demande est préparée, sans prétendre l'avoir envoyée **[à confirmer : adresse courriel de destination]**.

## La marque

- **Couleurs imposées** : aucune figée. Repères de l'application : fond lavande clair `#F8F7FC`, bleu nuit → violet `#12122B` → `#24194C`, lavande `#DCD7FA`, accent violet `#7461ED` / `#5A45D6`. La vitrine peut s'en écarter si la direction le justifie, en restant reconnaissable à côté de l'application.
- **Polices imposées** : aucune.
- **Ton souhaité** (3 adjectifs) : direct, concret, rassurant.
- **DESIGN.md de référence** : `entrees/dept-achat-vitrine/charte-originale-v35.md` (charte de l'application, pour la cohérence).
- **Ce que vous ne voulez surtout pas** : des montants, logos ou témoignages de maquette présentés comme réels ; une copie de landingpageworks.com (ni son colibri, ni ses textes, ni ses couleurs) ; une animation en boucle sur le contenu.

## Les inspirations (mode `/inspiration`)

- **Ce qui vous plaît dans la référence** : landingpageworks.com : l'accroche très courte, la preuve par des démonstrations visibles, la numérotation systématique des sections, le rythme de catalogue, les bandeaux, le ton direct et mesurable, la transparence des démos étiquetées.
- **Animation de référence dont le mouvement doit vous inspirer** : les bandeaux qui défilent et l'entrée du premier écran de landingpageworks.com.

## Les contraintes

- **Stack** : au choix de l'agent : par défaut HTML + CSS + JavaScript sans build.
- **Effets** : un effet marquant (décision du propriétaire pour l'application : effets plus marqués, coupés sous `prefers-reduced-motion`).
- **Bibliothèques interdites ou imposées** : aucune dépendance Gemini.
- **Navigateurs ou appareils à soutenir en priorité** : bureau, puis téléphone et tablette.
- **Textes juridiques obligatoires** : mention de confidentialité du formulaire (Loi 25 du Québec) **[à confirmer]**.
