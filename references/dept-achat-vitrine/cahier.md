# Cahier des charges : vitrine Dept achat

Mode : **inspiration** (`entrees/dept-achat-vitrine/` : `BRIEF.md`, `inspirations.json`, `charte-originale-v35.md`, `medias/`).
Rédigé le 2026-11-25, phase ANALYSE. Les textes ci-dessous sont des **propositions** de l'agent, en français canadien, tirées du brief et des documents du produit (`origin/archives/travaux-2026-11` : `docs/roadmap/STATUS.md`, `docs/reference/03-strategie-mvp-proposition.md`). Les mentions **[à confirmer]** attendent le propriétaire ; les plus structurantes sont posées comme décisions au point de validation 1.

## 1. Analyse du brief

**Ce que le brief demande**
- Une page vitrine unique qui présente Dept achat et obtient des **demandes de démonstration** et des **candidatures de pilotes**.
- L'esprit de landingpageworks.com : accroche très courte et deux actions, preuve visible, numérotation systématique (principes, modules, questions), rythme de catalogue, bandeaux, ton direct et mesurable, démonstrations étiquetées.
- La preuve par le produit montré honnêtement : aucun client, pilote, logo, témoignage ni résultat inventé.

**Ce qu'il laisse ouvert** (devenu décisions recommandées, voir § 8)
- appareil prioritaire (hypothèse retenue : bureau d'abord, téléphone soigné car le lien sera partagé) ;
- adresse de destination du formulaire (inconnue : la confirmation reste honnête) ;
- logo (nom en texte, avec ou sans la pastille panier de l'application) ;
- mention Loi 25 (forme) ;
- nombre et contenu des bandeaux, engagements chiffrés, accroche.

**Risques**
| Risque | Effet | Parade prévue |
|---|---|---|
| Aucune preuve sociale | La page peut paraître vide ou « trop belle » | Preuve par le produit (captures réelles annotées, démonstration étiquetée), garde-fous concrets, programme pilote décrit précisément, FAQ franche (« Avez-vous déjà des clients ? Pas encore. ») |
| Chiffres de démonstration pris pour des résultats | Perte de confiance, risque légal | Tout montant dans le HTML vit dans un bloc `data-donnees="demo"` qui porte l'étiquette « Données de démonstration » ; testé par le scénario |
| Statut réel des modules flou | Promesse non tenue | Chaque module porte un état (`disponible`, `pilote`, `a-venir`) tiré de `STATUS.md` ; liste à confirmer |
| Formulaire sans serveur | Une confirmation « envoyée » serait fausse | Confirmation « préparée, pas encore transmise » ; aucune requête réseau à l'envoi (testé) |
| Mouvement en boucle (bandeaux) | Gêne de lecture, WCAG 2.2.2 | Contenu décoratif doublé (`aria-hidden`), bouton pause, arrêt hors écran, arrêt complet sous mouvement réduit |
| Ressemblance avec la référence | Copie | Aucun colibri, texte, couleur, image ni police de landingpageworks ; pas de mot d'accent en serif italique (sa signature typographique) ; test de reconnaissance à chaque point de validation |

**Hypothèses**
- Stack : HTML + CSS + JavaScript sans build (brief), mouvement en CSS natif d'abord puis GSAP 3.13 et Lenis si besoin (`motion-site`). Aucune dépendance Gemini.
- Langue `fr-CA`, devise CAD (format `582 500,00 $`), fuseau America/Toronto.
- Captures réelles disponibles : `medias/apres-tableau-de-bord-anime.png` (tableau de bord, badge « Démonstration · jeu de test isolé ») et `medias/apres-orchestrateur.png` (Assistant IA, 3/9 agents autorisés, « Aucun serveur IA connecté »).

## 2. Page et sections, dans l'ordre

Une seule page (`index.html`). Numérotation visible : principes `01–04`, modules `001–010`, questions `Q.01–Q.08`.

| # | Section | id | Ce qu'elle prouve |
|---|---|---|---|
| 0 | En-tête : nom « Dept achat », ancres, bouton « Demander une démonstration » | `entete` | où aller |
| 1 | Premier écran : surtitre, accroche, phrase, 2 actions, 3 puces de confiance | `accueil` | ce que c'est, pour qui, quoi faire |
| 1b | Bandeau de mots-clés métier (décision 2) | `data-bandeau` | rythme, étendue du métier |
| 2 | Le produit, tel qu'il est : captures réelles annotées + démonstration manipulable étiquetée | `produit` | la preuve |
| 3 | Comment on pense : 4 principes numérotés | `principes` | la méthode |
| 4 | Ce que fait Dept achat : 10 modules numérotés avec leur état réel | `modules` | le périmètre honnête |
| 5 | Garde-fous et confidentialité | `garde-fous` | la confiance |
| 6 | Programme pilote (et engagements, décision 7) | `pilote` | ce qu'on propose concrètement |
| 7 | Questions fréquentes | `faq` | les objections |
| 8 | Formulaire de demande | `demande` | l'action |
| 9 | Pied de page : nom, `fr-CA`, mention « Toutes les données affichées sur cette page sont des données de démonstration. » | `pied` | transparence |

## 3. Contenu réel (propositions)

### 0. En-tête
- Nom : **Dept achat** (texte ; décision 6 : pastille panier de l'application à gauche, recommandée).
- Ancres : Produit (`#produit`) · Principes (`#principes`) · Modules (`#modules`) · Garde-fous (`#garde-fous`) · Pilote (`#pilote`) · Questions (`#faq`).
- Bouton : « Demander une démonstration » → `#demande`.

### 1. Premier écran
- Surtitre : « Gestion des achats départementaux · Québec et Canada »
- Accroche (décision 1) : **« Le département achats, sans angle mort. »** (option B : « Chaque achat préparé. Chaque chiffre vérifiable. »)
- Phrase : « Dept achat réunit demandes, commandes, fournisseurs et stocks dans un seul cockpit, posé sur vos outils actuels. Un assistant et neuf agents préparent le travail ; chaque chiffre se vérifie, chaque décision reste la vôtre. »
- Actions : « Demander une démonstration » (`#cta-demande` → `#demande`) ; « Voir le produit » (`#cta-produit` → `#produit`).
- Puces de confiance : « Aucun chiffre inventé » · « Validation humaine avant tout envoi » · « Sans migration d'ERP ».

### 1b. Bandeau (décision 2, option A recommandée)
Mots-clés, en capitales, doublés pour la boucle, `aria-hidden="true"` : DEMANDES · DEVIS · COÛT COMPLET · APPROBATIONS · BONS DE COMMANDE · FOURNISSEURS · RÉCEPTIONS · STOCKS · ÉCHÉANCES · AUDIT.
Équivalent lisible pour les lecteurs d'écran : la liste des modules (section 4). Bouton « Mettre le bandeau en pause » (`data-bandeau-pause`).

### 2. Le produit, tel qu'il est (`#produit`, `data-preuve`)
- Titre : « Le produit, tel qu'il est aujourd'hui. »
- Introduction : « Pas de maquette retouchée : voici l'application. Les montants viennent d'un jeu de test isolé ; rien ici ne décrit un client réel. »
- Capture 1 (tableau de bord), légende : « Capture réelle · données de démonstration (jeu de test isolé). » Annotations numérotées :
  1. « Démonstration · jeu de test isolé » : la source est affichée sur l'écran même.
  2. « Économies confirmées » et « estimées (non confirmées) » sont deux chiffres distincts.
  3. « Non connecté » : quand un module n'a pas de données, l'écran le dit au lieu d'inventer.
  4. « Budget, engagé et réalisé calculés à partir du journal des écritures » : chaque total remonte à des écritures.
- Capture 2 (Assistant IA), légende : « Capture réelle · 3 agents sur 9 autorisés, aucun serveur IA connecté. » Annotations : la conversation unique ; le volet des 9 agents (Reach, RAG/Documents, Normalisation, Comparateur, Analyse, Planification, Recommandations, Commandes, Communication) ; « Gouvernance & validation humaine ».
- Démonstration manipulable (`data-demo`, `data-donnees="demo"`, étiquette « Données de démonstration ») : selon la direction, un mini-cockpit ou un registre ; tous les montants sont fictifs et étiquetés.

### 3. Comment on pense (`#principes`)
- 01 **Aucun chiffre inventé.** Un montant affiché vient d'une source qu'on peut ouvrir. Sinon, l'écran écrit « aucune donnée ».
- 02 **Vous gardez la signature.** Les agents cherchent, comparent et rédigent. Rien ne part sans l'approbation d'une personne.
- 03 **Par-dessus vos outils.** Pas de migration d'ERP : Dept achat se branche sur ce que vous utilisez déjà.
- 04 **Vos données restent les vôtres.** Chaque organisation est isolée ; un moteur privé local est possible.

### 4. Ce que fait Dept achat (`#modules`)
États tirés de `docs/roadmap/STATUS.md` et de la stratégie MVP. **[à confirmer]** par le propriétaire avant la livraison.

| N° | Module | Ce qu'il fait | État (`data-etat`) |
|---|---|---|---|
| 001 | Tableau de bord achats | Budget, engagé, réalisé ; économies estimées distinctes des confirmées ; période et source affichées | `disponible` (en démonstration) |
| 002 | Assistant IA et orchestrateur | Une conversation, neuf agents à autoriser au cas par cas | `pilote` (interface prête, agents connectés avec les pilotes) |
| 003 | Comparaison de devis | Coût complet sourcé : prix, délais, conditions, garanties | `pilote` (premier module candidat) |
| 004 | Communications fournisseurs | Tri des courriels, brouillons soumis à validation | `pilote` (module candidat) |
| 005 | Demandes et approbations | Du besoin à l'approbation, avec l'historique | `a-venir` |
| 006 | Achats et commandes | Bons de commande préparés, envoyés après visa | `a-venir` |
| 007 | Fournisseurs et sourcing | Fiches, qualité, repérage de nouveaux fournisseurs | `a-venir` |
| 008 | Stocks et approvisionnements | Ruptures prévues, retards, réceptions du jour | `a-venir` |
| 009 | Kanban et calendrier | Suivi des dossiers et échéances (synchronisation Outlook ou Google envisagée) | `a-venir` |
| 010 | Analyses et rapports | Dépenses par fournisseur, répartition, comparatifs | `a-venir` |

Libellés visibles : « Disponible en démonstration », « En pilote », « À venir » (l'état n'est jamais porté par la couleur seule).

### 5. Garde-fous et confidentialité (`#garde-fous`)
Chaque élément porte `data-garde-fou`.
- **Calculs vérifiables** : chaque total indique sa période, sa source et sa date d'actualisation.
- **Zéro chiffre inventé** : sans données, l'écran affiche « aucune donnée » ou « non connecté », jamais une estimation déguisée.
- **Validation humaine** : un courriel, un bon de commande ou une recommandation ne sort qu'après approbation.
- **Accès protégés** : comptes par rôle (administrateur, acheteur, lecteur), sessions sécurisées, mots de passe chiffrés (Argon2id), journal des connexions et des refus d'accès.
- **Données isolées** : chaque organisation est séparée des autres ; vos documents ne servent pas à d'autres clients.
- **Moteur privé possible** : l'IA peut tourner sur un moteur local plutôt qu'en nuage, décision prise avec vous.
- **Sans dépendance Gemini** (fait technique de la charte, formulé sobrement : « Aucun SDK d'IA imposé dans le produit. »).

### 6. Programme pilote (`#pilote`)
- Titre : « Devenir pilote. »
- Texte : « Nous cherchons nos premiers départements achats pilotes. Un pilote, c'est un module, vos vrais documents anonymisés et des mesures écrites d'avance. »
- Déroulé (d'après la stratégie MVP) : 1. Entretien et choix du cas d'usage (2 semaines) ; 2. Premier module livré de bout en bout (4 semaines) ; 3. Pilote réel et mesures (4 semaines).
- Ce qu'on mesure : précision d'extraction, chiffres inventés (cible : zéro), temps gagné par acheteur.
- Engagements (décision 7, recommandée) : « 0 chiffre inventé » · « 100 % des envois validés par une personne » · « Réponse sous 2 jours ouvrables » **[à confirmer : délai]**. Ce sont des engagements, pas des résultats.

### 7. Questions fréquentes (`#faq`, `details`/`summary`)
- Q.01 **Avez-vous déjà des clients ?** Pas encore. Nous cherchons nos premiers pilotes ; c'est pour cela que tout ce que vous voyez ici est étiqueté « démonstration ».
- Q.02 **Faut-il remplacer notre ERP ?** Non. Dept achat se pose par-dessus vos outils ; le pilote commence par un seul module.
- Q.03 **D'où viennent les chiffres affichés ?** De vos écritures et documents. Chaque total montre sa source ; sans source, l'écran l'indique.
- Q.04 **L'IA peut-elle commander à notre place ?** Non. Les agents préparent ; une personne approuve chaque envoi.
- Q.05 **Où sont nos données ?** Isolées par organisation, en nuage ou sur un moteur privé local, selon ce que vous choisissez avec nous.
- Q.06 **Que comprend un pilote ?** Environ dix semaines, un module, des mesures convenues au départ. Les conditions se discutent au premier appel.
- Q.07 **Quelles langues, quelle devise ?** Français canadien, dollars canadiens, fuseau de l'Est. **[à confirmer : anglais]**
- Q.08 **Quels agents sont disponibles ?** L'interface présente neuf agents ; ils sont connectés un à un, avec les pilotes, selon le cas d'usage retenu.

### 8. Formulaire (`#demande`)
- Titre : « Parlons de vos achats. »
- Texte : « Dites-nous ce que vous voulez voir. Nous répondons par courriel. »
- Champs (contrat § 5) : type de demande (pastilles « Une démonstration » / « Devenir pilote »), nom, courriel professionnel, organisation, taille du service achats (« 1 à 3 personnes », « 4 à 10 », « 11 à 25 », « Plus de 25 »), message (facultatif).
- Bouton : « Préparer ma demande ».
- Mention Loi 25 (décision 5) sous le bouton, `data-confidentialite` : « Vos renseignements personnels servent uniquement à répondre à cette demande. Ils ne sont ni vendus ni partagés. Pour les consulter ou les faire supprimer : [adresse à confirmer]. »
- Messages (`#demande-statut`, `role="status"`) :
  - incomplet : « Il manque : <liste des champs>. » et focus sur le premier champ manquant (`aria-invalid="true"`) ;
  - courriel invalide : « Ce courriel ne semble pas valide. Exemple : prenom.nom@organisation.ca » ;
  - valide (décision 4) : « Demande préparée. Elle n'est pas encore transmise : la réception en ligne sera branchée avant la mise en ligne. » + résumé de la demande.

### 9. Pied de page
« Dept achat · Gestion des achats départementaux · fr-CA » ; « Toutes les données affichées sur cette page sont des données de démonstration. » ; ancres.

## 4. Parcours critiques
1. **Demander une démonstration ou un pilote** : premier écran → « Demander une démonstration » → formulaire → refus clair si incomplet ou courriel invalide → confirmation honnête si valide. Aucune requête réseau à l'envoi.
2. **Voir le produit** : premier écran → « Voir le produit » → section `#produit`.
3. **Naviguer par ancres** : chaque lien `#…` mène à une section existante.
4. **Lire les questions au clavier** : Tab jusqu'à une question, Entrée l'ouvre, Entrée la referme.
5. **Comprendre l'état réel** : chaque module affiche un état parmi trois.

## 5. Contrat (ids, `name`, attributs que toute variante et la livraison garderont)

| Élément | Contrat |
|---|---|
| Sections | `#entete`, `#accueil`, `#produit`, `#principes`, `#modules`, `#garde-fous`, `#pilote`, `#faq`, `#demande`, `#pied` |
| Actions du premier écran | `a#cta-demande[href="#demande"]`, `a#cta-produit[href="#produit"]` |
| Preuve | `#produit [data-preuve]` ; démonstration `[data-demo]` |
| Données fictives | tout bloc contenant un montant porte `data-donnees="demo"` et contient le texte « données de démonstration » (casse libre) ; **aucun montant en `$` hors de ces blocs** |
| Principes | `#principes li` (au moins 4) |
| Modules | `#modules [data-module]` (au moins 8), chacun avec `data-etat` ∈ `disponible`, `pilote`, `a-venir` |
| Garde-fous | `#garde-fous [data-garde-fou]` (au moins 4) |
| Questions | `#faq details > summary` (au moins 6), ouvrables au clavier |
| Formulaire | `form#form-demande[novalidate]` ; champs `name="type"` (radios `demonstration`, `pilote`), `name="nom"`, `name="courriel"`, `name="organisation"`, `name="taille"` (`select`), `name="message"` ; `button[type="submit"]` |
| Statut | `#demande-statut` (`role="status"`) |
| Confidentialité | `#demande [data-confidentialite]` contenant « renseignements personnels » |
| Bandeau (si retenu) | `[data-bandeau]` avec `aria-hidden="true"` sur la piste et un `button[data-bandeau-pause]` |
| Script | aucune fonction globale imposée ; aucun `alert()` ; aucune requête réseau à l'envoi du formulaire |

Si la décision 3 retient un formulaire en deux étapes (option B), le scénario sera adapté (bouton `[data-etape-suivante]`) avant toute variante.

## 6. États
| État | Où | Rendu attendu |
|---|---|---|
| Vide | modules à venir, panneau « non connecté » des captures | libellé explicite, jamais une valeur inventée |
| Chargement | captures (`loading="lazy"` hors premier écran, dimensions réservées) | aucune secousse de mise en page |
| Erreur | formulaire incomplet, courriel invalide | message dans `#demande-statut`, champ marqué `aria-invalid`, focus déplacé |
| Succès | formulaire valide | confirmation « préparée, pas encore transmise » + résumé |
| Mouvement réduit | toute la page | état final direct, bandeau arrêté, aucune information perdue |
| Sans JavaScript | toute la page | tout le contenu lisible ; le formulaire indique qu'il demande JavaScript |
