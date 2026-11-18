# Dept achat — Document de référence fonctionnelle et technique consolidé

**Version :** 1.3 — 16 novembre 2026 (navigation, orchestrateur et communications consolidés)  
**Nom officiel de la solution :** Dept achat  
**Statut du document :** Référence fonctionnelle, UX et architecturale consolidée issue des décisions du projet  
**Statut du produit :** Conception et maquettes conversationnelles. **Aucune intégration au SaaS, connexion ERP/CRM, notification réelle ou exécution d'agent n'a été démontrée.**  
**Règle de lecture :** « Validé » signifie *décidé sur le plan de la conception*, et non *développé, testé ou déployé*.

---

## 1. Vision, périmètre et principes

Construire **Dept achat**, un **SaaS multi-entreprises, multi-agents, de pilotage et d'exécution des activités du département des achats**. Ce n'est ni un simple comparateur de prix, ni un système réservé à la production manufacturière.

Le système accompagne le cycle d'achats : expression et planification des besoins, suivi des demandes, sourcing fournisseur, demandes de devis, analyse et comparaison, validations, création et suivi des commandes, approvisionnement, visibilité sur les stocks, réception, qualité fournisseur, performance, contrats, calendriers, tâches et alertes.

**Principes validés :**

1. **Séparation des responsabilités :** Agent Reach collecte des renseignements externes; il ne calcule pas et ne décide pas. Les autres agents restent spécialisés.
2. **Architecture multi-agents, multi-modèles et modulaire.**
3. **RAG métier commun dans le cloud SaaS; données opérationnelles et RAG privé sur l'infrastructure du client.**
4. **Calculs financiers, KPI et calculs de stock déterministes, explicables et vérifiables**, sans laisser le LLM inventer des chiffres.
5. **L'acheteur conserve la maîtrise des actions sensibles**; aucune commande ou modification d'engagement n'est envoyée sans autorisation requise.
6. **Un cockpit métier unique** pour voir les opérations, les alertes, le Kanban et le calendrier; **la supervision technique des agents reste dans Paramètres / Administration**.
7. **Économie des appels IA :** pas de LLM quand le code suffit, modèles gratuits/économiques pour tâches simples, modèles avancés seulement si nécessaire.
8. **Cohérence visuelle globale :** priorité haute = rouge; moyenne = jaune; faible = vert.
9. **Direction visuelle validée pour le Dashboard Achats :** adaptation du style « Dashboard V35 / Clinova » au métier des achats : blanc/lavande, verre dépoli discret, barre latérale bleu nuit, panneau de surveillance foncé, animations mesurées. La maquette générée le 16 novembre 2026 est la **référence visuelle de départ**, non une capture de l'application déjà développée (voir §19).

---

## 2. Utilisateurs et droits d'accès

**Acheteur / opérateur :** consulter le dashboard, rechercher fournisseurs, enregistrer et suivre tâches/événements, analyser offres et stocks, préparer commandes, traiter alertes.

**Responsable / approbateur :** valider ou rejeter les demandes, nouveaux fournisseurs, modifications engageantes et commandes suivant les seuils d'autorisation.

**Administrateur de l'entreprise :** gérer utilisateurs, rôles, accès aux données, intégrations, dossiers autorisés, politiques de recherche, modèles et quotas selon habilitations.

**Administrateur SaaS :** exploitation technique et santé des services avec cloisonnement strict des organisations. Il ne doit pas accéder de facto aux données confidentielles d'une entreprise.

Chaque action sensible requiert une identité, une autorisation, un journal d'audit et, si nécessaire, un approbateur distinct.

---

## 3. Architecture de données : cloud commun / local privé

### 3.1 Cloud SaaS — connaissance métier commune

Le cloud héberge les méthodes générales d'approvisionnement, achats, analyse, négociation, KPI, bonnes pratiques, processus, aides et référentiels non confidentiels ainsi que les fonctions d'administration SaaS autorisées. Ce **RAG métier natif et partagé** ne doit pas assimiler les documents privés des entreprises à une base commune.

### 3.2 Environnement local — données propres à chaque client

Un **connecteur/agent local** reçoit l'autorisation d'accéder à un ou plusieurs dossiers choisis par l'entreprise. Sources envisagées : Excel/CSV, PDF, devis, factures, contrats, catalogues, exports ERP/CRM, données d'achats, production, stocks, commandes, historiques et réceptions. Des adaptateurs API ERP/CRM pourront être ajoutés.

Il assure, dans les limites de l'autorisation :

- lecture initialement **en lecture seule**, détection de changements et réindexation;
- extraction et normalisation des données, suivi de provenance et horodatage;
- stockage local des documents, historiques et index de recherche du **RAG privé**;
- recherche, calcul et interprétation sensibles en local;
- fonctionnement dégradé maîtrisé si le réseau ou le cloud est indisponible;
- révocation de l'accès et arrêt du connecteur sans supprimer les sources du client.

**Condition de confidentialité :** si une donnée ne doit jamais sortir du client, son contenu, ses extraits et son analyse par LLM doivent aussi rester locaux. Le recours à un LLM via OpenRouter / OmniRoute ne constitue **pas** en soi une garantie de résidence locale. Les transmissions agrégées ou expurgées devront respecter une politique explicite, vérifiable et configurable.

### 3.3 Isolation multi-tenant et sécurité

Prévoir isolation par entreprise, chiffrement, gestion des clés/secrets côté serveur, rôles, permissions par source et action, journal d'accès, rétention limitée, sauvegardes, désinstallation et effacement contrôlé des index locaux. Les sorties des agents ne doivent pas divulguer d'informations provenant d'une autre organisation.

### 3.4 Persistance SQLite — décision validée le 16 novembre 2026

**SQLite est retenu comme moteur de base de données du backend pour la première version**, et pour la persistance opérationnelle des composants locaux. SQLite est le **SGBD** et non, à lui seul, le serveur/API backend : la couche HTTP/API, l'authentification, l'orchestration et les traitements restent à implémenter séparément.

- **Local client** : SQLite pour tâches, événements, alertes, caches d'ingestion autorisés, historiques et métadonnées du RAG privé; documents sources et contenus confidentiels restent dans l'environnement local. Les index vectoriels seront choisis selon les besoins et tests, sans présumer que SQLite suffit à tous les volumes ou types de recherche.
- **Cloud SaaS (MVP)** : SQLite envisageable pour la configuration et les objets métier autorisés, avec isolation explicite de chaque entreprise. Une **base par entreprise** est une option à évaluer pour simplifier l'isolation; elle ne remplace pas les contrôles d'accès au niveau applicatif. Ne pas stocker les données opérationnelles privées des clients dans le cloud par défaut.
- **Concurrence** : activer WAL lorsque adapté, avec transactions courtes, `busy_timeout` et stratégie explicite pour les écritures concurrentes. SQLite accepte plusieurs lecteurs mais un seul écrivain simultané par base : mesurer la charge des API, workers et automatisations.
- **Exploitation** : fichiers sur stockage local fiable (pas de base active partagée sur lecteur réseau), contraintes SQL, clés étrangères, migrations versionnées, sauvegardes cohérentes avec WAL, restauration testée, journal d'audit et politique de rétention. Chiffrement au repos et protection des secrets à prévoir selon environnement.
- **Évolution** : conserver une couche d'accès aux données et des migrations permettant, **si la charge multi-tenant le justifie**, de migrer la base centrale vers PostgreSQL sans modifier les contrats métier ni les bases locales du client.

**Statut :** SQLite validé comme choix de départ; schéma, charges maximales, séparation exacte cloud/local et tests de concurrence encore à réaliser. Aucun backend SQLite n'a été implémenté ou vérifié dans cette conversation.

---

## 4. Architecture multi-agents — répartition des rôles

| Composant | Responsabilité principale | Limites / garde-fous |
|---|---|---|
| **Agent Reach — recherche** | Recherche produits, offres, prix, disponibilités, fournisseurs, caractéristiques et conditions; ramène liens et sources. | **Collecte uniquement** : pas de calcul final, de classement décisionnel autonome ou d'approbation. |
| **Agent RAG / recherche documentaire** | Retrouve contrats, prix historiques, factures, commandes et documents locaux; mobilise la connaissance métier commune autorisée. | Respect des périmètres local/cloud, citations et provenance. |
| **Agent Normalisation** | Contrôle correspondance des références, descriptions, unités, devises, quantités, Incoterms/conditions et comparabilité des offres. | Refuse les comparaisons non équivalentes ou les marque comme incertaines. |
| **Agent Comparateur** | Pilote un **moteur déterministe** de coût complet et de comparaison des offres. | Les formules et hypothèses sont traçables; le LLM ne calcule pas librement. |
| **Agent Analyse** | Analyse toutes les opérations d'achats : coûts, budgets, processus, qualité, fournisseurs, commandes, stocks, retards, anomalies et tendances. | S'appuie sur KPI calculés et données sourcées; ne se limite pas aux prix. |
| **Agent Planification** | Anticipe les besoins, dates, réapprovisionnements, échéances, tâches, événements et risques. Compare prévision, historiques et réalisés. | Ne modifie pas silencieusement les échéances; déclenche alertes et propositions contrôlées. |
| **Agent Recommandations** | Classe les options et présente décisions possibles, économies, risques et justifications. | Ne valide pas ni ne contracte à la place de l'acheteur. |
| **Agent Commandes / exécution** | Prépare demandes, bons de commande, relances et suivi des livraisons/réceptions. | Actions externes et engagements soumis à autorisation. |
| **Orchestrateur** | Coordonne agents, étapes, dépendances, reprises et validations. | Contrôles de permissions à chaque étape, journal d'exécution. |

**Règle :** Reach collecte → RAG retrouve → Normalisation vérifie → Comparateur calcule → Analyse interprète → Recommandations conseille → Humain approuve → Exécution autorisée.

### 4.1 Exemple d'anomalie de planification

Si la demande prévue est de 500 unités alors que l'historique comparable indique environ 200 unités, le système calcule l'écart (+150 %), vérifie la période et le contexte, relève la divergence, propose les causes possibles (saisonnalité, contrat, projet ponctuel, stock de sécurité), puis demande vérification. Il ne doit pas assimiler une valeur manquante à zéro.

### 4.2 Exemples de KPI et tableaux qualité fournisseurs

- taux de livraison à temps (OTD), taux de livraison complète (OTIF), délai réel vs contractuel;
- conformité qualité, non-conformités, retours, réclamations et incidents;
- dispersion et évolution des prix, écarts achat/budget, dépenses par catégorie;
- fiabilité fournisseurs, scores pondérés configurables;
- taux de commandes en retard, délai de cycle demande → commande, demandes en validation;
- couverture de stock, références sous seuil, risques de rupture, demandes de réapprovisionnement;
- comparaisons **prévu / historique / réel** et détection des anomalies.

Définir pour chaque KPI formule, unité, granularité, période, source, fraîcheur et gestion des données manquantes.

---

## 5. Agent Reach : fournisseurs agréés et recherche Web

**Interface demandée :** une page de conversation avec Agent Reach et une zone de configuration des sources.

- L'entreprise gère une **liste blanche de fournisseurs agréés**, avec nom, domaines/sites Web, catalogues ou liens, catégories, éventuellement conditions et identité fournisseur.
- **Mode par défaut : « uniquement la liste blanche ».** Une option de recherche élargie au Web doit être explicite et autorisée.
- Une case à cocher ou un contrôle équivalent détermine le périmètre pour la demande.
- La restriction aux domaines et accès autorisés est **enforcée côté serveur/connecteur**, pas seulement dans le navigateur.
- Les résultats séparent systématiquement **agréé** et **externe/non approuvé**; toute entrée d'un nouveau fournisseur dans la liste agréée demande une validation humaine.
- Chaque offre doit documenter référence, unité, quantité minimale, devise, prix observé, frais connus, livraison, date de collecte, lien et incertitudes. Les prix Web sont indicatifs jusqu'à confirmation.

Reach peut chercher des ordinateurs, pièces, matières premières, services, logiciels ou autres catégories : **le SaaS n'est pas cantonné à un type d'achat**.

---

## 6. Modèles IA et passerelle d'inférence

### 6.1 Décision de référence

**Choix validé : OmniRoute comme passerelle IA centrale, avec OpenRouter intégré.** Les agents utilisent une **interface d'appel unique** et l'affectation des modèles est modifiable sans toucher au code métier.

Le choix des modèles **n'est pas figé nom par nom**. L'administrateur peut assigner/réassigner un modèle principal et un modèle de secours à chaque agent, selon capacité, qualité, confidentialité, coût et contraintes du fournisseur.

### 6.2 Politique de sélection / bascule

1. Exécuter en **code/règles déterministes** ce qui ne nécessite pas un LLM.
2. Pour tâches simples (routage, classification, formatage, extraction limitée), essayer **un modèle gratuit compatible**.
3. Si échec, indisponibilité ou limite propre au modèle/fournisseur : essayer un autre modèle gratuit **dans les quotas effectivement disponibles**.
4. Si les options gratuites sont épuisées ou inadéquates : essayer un **modèle payant économique** uniquement dans le budget autorisé.
5. Pour les tâches de raisonnement complexe ou critiques : choisir un modèle validé sur nos tests, éventuellement plus puissant.
6. Si aucun modèle conforme n'est disponible : **mise en attente / erreur explicite**, jamais contournement des règles de confidentialité.

**Précision :** changer de modèle gratuit à l'intérieur d'OpenRouter ne contourne pas les quotas globaux partagés du compte. OmniRoute peut répartir des demandes vers d'autres pools *réellement indépendants* seulement si les fournisseurs et leurs conditions le permettent. Il faut mesurer les quotas effectifs et respecter les conditions d'utilisation.

### 6.3 Capacités requises pour la passerelle

- routeur par agent et par type de tâche;
- budget/plafond, décompte tokens/coûts, quotas par organisation;
- contrôle de la résidence des données et fournisseurs autorisés;
- tests de qualité en français, fiabilité des formats structurés et outils;
- latence, gestion erreurs et fallbacks avec traçabilité;
- supervision dans **Paramètres → Administration → Centre de contrôle IA**.

**Modèles locaux** : peuvent être exploités directement via un moteur local distinct pour les données privées; le choix précis et les besoins matériels sont encore à qualifier. « API unique » vise les **appels aux fournisseurs cloud**, pas l'obligation d'envoyer les documents privés à un service distant.

---

## 7. Navigation et structure de l'interface

### 7.0 Mise à jour UX confirmée — 16 novembre 2026

**Deux volets indépendants et rétractables** : à gauche, le **menu principal** ouvert/fermé par une icône « hamburger »; à droite, **uniquement dans la page de chat Orchestrateur**, la **liste des agents avec cases à cocher**, ouverte/fermée par son propre bouton. Le centre est le chat, occupant **toute la largeur disponible** quand les deux volets sont fermés. Il ne faut pas conserver des bandes latérales vides quand les volets sont repliés. Une seule interface de dialogue donne accès à l'orchestrateur et aux agents : **aucune page de chat séparée par agent n'est requise**.

**Définition opérationnelle d'une case cochée** : l'agent est autorisé à être sollicité *dans cette session*, sous réserve des permissions, de sa disponibilité et de la politique métier. Décocher empêche son invocation future dans cette session; cela **n'interrompt pas automatiquement un traitement déjà en cours** (gérer explicitement annulation, reprise et état). Le contrôle ne donne **aucun droit supplémentaire** et ne contourne jamais la validation humaine. En cas de dépendance manquante, l'orchestrateur l'explique et demande une sélection explicite au lieu de réactiver silencieusement un agent décoché.

**Terminologie de statut** : les exigences ci-dessus sont *validées en conception*, mais les contrôles React, les endpoints et les tests ne sont pas encore attestés comme développés.

### 7.1 Menu métier principal

Le **Dashboard Achats** est la page principale et le poste de travail quotidien. Les principales fonctions sont accessibles sans multiplier des écrans isolés : opérations, alertes, production/suivi des commandes, stocks et réapprovisionnement, KPI/analyses, **Kanban et calendrier**. Des pages détaillées peuvent exister pour fournisseurs, commandes, recherche et analyses.

**Principe ergonomique validé :** cockpit unifié et lisible, les modules essentiels **accessibles sans changer de contexte inutilement sur desktop**; éviter qu'un onglet ou carrousel masque systématiquement une fonction essentielle. À l'étroit sur mobile, l'interface réorganise les blocs verticalement plutôt que de les rendre illisibles. Les panneaux pourront s'agrandir pour une action détaillée.

### 7.2 Dashboard « production des achats »

Il est **métier**, pas un dashboard technique IA. Il permet d'accéder selon les données disponibles et les besoins :

- demandes et commandes : préparation, validations, émission, livraisons, réception et exceptions;
- progression vs objectifs et **prévu / réel**, tendances et écarts;
- niveaux de stock, seuils de réapprovisionnement, couverture, dates de rupture prévisionnelle;
- retards fournisseurs et réceptions, contrats à renouveler;
- KPI opérationnels, qualité fournisseurs et alertes prioritaires;
- **Kanban des tâches et calendrier synchronisé**.

Les sources structurées alimentent directement les calculs; un RAG local apporte les justificatifs. Les alertes peuvent générer des tâches affectées au Kanban, sous contrôle des autorisations.

**Référence d'interface retenue :** la maquette « Dashboard Achats — V35 adapté », intégrée au §19. Le rendu cible conserve une **barre latérale sombre compacte**, un **header de recherche / contexte**, des **cartes KPI glassmorphism**, des **graphes de tendances**, un **panneau sombre de surveillance des approvisionnements**, une **section qualité / performance fournisseurs**, un **Kanban opérationnel lisible** et un **calendrier semaine/mois avec titres et heures dans les cellules**. Tous les éléments sont métier; ne pas recopier les données fictives ni les libellés médicaux de Clinova.

### 7.3 Paramètres et administration (interface distincte)

**Paramètres → Administration → Centre de contrôle des agents IA** : états des agents, exécutions, journaux expurgés, erreurs, durées, performances, coûts, quotas, approbations et autorisations. Ce centre vise surtout l'administrateur, et **n'occupe pas la place du Dashboard Achats**.

Autres paramètres : utilisateurs/rôles, intégrations ERP/CRM et dossiers locaux, fournisseurs agréés, modèles IA, quotas/budgets, notifications et règles métier.

---

## 8. Kanban métier : structure et actions

**Le Kanban est un véritable tableau de cartes de tâches, pas une ligne synthétique par catégorie.** Une colonne représente un état du processus et contient **autant de cartes individuelles que nécessaire**, y compris plusieurs tâches le même jour.

### 8.1 Colonnes validées

1. **À venir**
2. **À faire**
3. **En suivi**
4. **En attente**
5. **À corriger / refaire**
6. **Fait**
7. **Validé**
8. **En retard** — **vue transversale automatique** des tâches non closes après échéance. Une carte garde en base son statut d'origine (ex. « En attente ») et peut être visible aussi dans « En retard ». Ne pas remplacer le vrai statut par « En retard ».

### 8.2 Carte de tâche

Champs essentiels : identifiant; titre descriptif; description/note et raison; début planifié (date, heure si utile); fin prévue/échéance; responsable humain ou agent; priorité **haute, moyenne, faible**; statut; fournisseur/commande/dossier associés; dates réelle de fin et de validation si applicable; alertes; historique.

### 8.3 Actions prévues

- **+ Ajouter une tâche** directement au-dessus du tableau;
- **Modifier / Éditer** : titre, priorité, dates, responsable, notes, statut, etc.;
- **Supprimer** avec confirmation et contrôle de permission (prévoir historisation ou archivage selon la politique); 
- **glisser-déposer** la carte d'une colonne à l'autre pour modifier son statut, **sans entrer dans le calendrier**; fournir aussi une alternative accessible au drag-and-drop;
- à chaque modification, recalcul des échéances/alertes et mise à jour du calendrier et du dashboard;
- si une action sensible est impliquée (ex. « Validé » d'une commande), appliquer le circuit de validation : le glisser-déposer visuel ne contourne pas les autorisations;
- conserver un **historique des modifications** : auteur, ancien/nouveau statut, anciennes/nouvelles dates, motifs et horodatages.

**Contrainte d'ergonomie relevée :** le défilement horizontal de certaines maquettes n'était pas utilisable. En produit, prévoir un Kanban réellement navigable (drag-and-drop, scroll fiable, adaptation écran), pas une simple largeur fixe inaccessible.

---

## 9. Calendrier opérationnel : comportement validé

### 9.1 Présentation

- **Vraie grille de calendrier du lundi au dimanche**, et non une liste verticale des jours;
- **vue Semaine par défaut** pour limiter l'encombrement;
- bascule explicite en **vue Mois** pour la visibilité élargie;
- navigation semaine/mois précédent et suivant;
- chaque cellule montre **les titres et heures** des tâches et événements associés, avec couleur de priorité — **pas seulement « 1 événement » ou « 2 événements »**;
- plusieurs titres peuvent être affichés; si l'espace manque, un indicateur « +N autres » donne accès aux autres **titres** dans un panneau détaillé;
- clic sur une cellule pour afficher toutes les tâches/événements et leurs notes.

### 9.2 Ajouter un événement / une tâche

Boutons visibles **« + Ajouter une tâche »** et **« + Ajouter un événement »**, accessibles depuis la zone Kanban/calendrier. Champs :

- titre clair (ex. « Rendez-vous client X », « Réunion fournisseur A »);
- motif / raison et note libre;
- date **et heure** de début;
- date **et heure** de fin;
- responsable / participant selon les besoins;
- priorité sélectionnable : **haute, moyenne, faible**;
- rappels configurables;
- pour une tâche, statut Kanban et liens vers commande, fournisseur ou dossier.

La date de fin ne peut précéder le début; les dates restent modifiables par l'opérateur. Les événements et tâches proviennent d'une source de données commune afin d'éviter divergences entre Kanban et calendrier.

### 9.3 Rappels et notifications

Rappels événementiels demandés : **24 h, 12 h et 1 h avant**, configurables individuellement. Pour les tâches, prévoir aussi les alertes de proximité d'échéance et retard, avec seuils configurables (ex. J-7, J-3, J-1). La diffusion (in-app, e-mail, push) devra être configurée et confirmée lors de la réalisation, avec fuseau horaire, historique et déduplication.

---

## 10. Retards, échéances et anomalies

- L'**opérateur définit les dates** de début et de fin prévues dans le formulaire; l'agent peut suggérer une modification mais pas la substituer silencieusement.
- Une tâche **non terminée** dont l'échéance est dépassée est signalée « En retard »; affichage du nombre de jours/heures de retard.
- Une tâche terminée après échéance conserve son **retard historique** pour les KPI; elle n'est plus considérée comme une tâche actuellement en retard.
- Le statut de flux (« En attente », « En suivi », etc.) et l'indicateur de retard sont **deux dimensions différentes**.
- Une alerte sur stock, fournisseur, contrat, budget ou anomalie peut proposer/créer une tâche, assigner un responsable et une échéance.
- L'agent de planification compare la situation actuelle au **prévu, historique et réel**, suggère des correctifs et actualise les alertes selon les données.

---

## 11. Priorité et couleurs — règle globale validée

| Priorité dans le formulaire | Couleur | Application |
|---|---|---|
| **Haute / prioritaire** | **Rouge** | Urgence élevée, étiquette/carte et indicateur du dashboard |
| **Moyenne** | **Jaune** | Attention, étiquette/carte et indicateur du dashboard |
| **Faible** | **Vert** | Priorité moindre, étiquette/carte et indicateur du dashboard |

Le même code couleur s'applique au **Dashboard Achats entier**, au Kanban, aux tâches et événements du calendrier et aux alertes associées. Toujours afficher **aussi un libellé ou une icône** : la couleur ne doit pas être l'unique signal. **Priorité et retard sont distincts** : une tâche de priorité faible peut être en retard; le retard doit rester visuellement identifié sans changer arbitrairement la priorité saisie par l'opérateur.

---

## 12. Règles métier et calculs (à détailler lors de l'implémentation)

- Coût complet d'achat = prix des articles après remises + transport + droits/frais + autres charges applicables; distinguer taxes récupérables/non récupérables et devises.
- Comparer à caractéristiques équivalentes et préciser le niveau d'incertitude.
- Seuil indicatif de réapprovisionnement = consommation moyenne pendant le délai d'approvisionnement + stock de sécurité; ajuster selon variabilité, stock disponible/réservé et commandes en transit.
- Couverture prévisionnelle = stock utilisable / consommation estimée lorsque le dénominateur est fiable; signaler le manque de données.
- KPI prévisions / réels, qualité fournisseurs et retards issus de formules versionnées et vérifiables.
- Les données manquantes, non synchronisées ou périmées doivent être **signalées**, jamais converties silencieusement en zéro.

---

## 13. Données de référence minimales

**Organisation** : org_id, paramètres, politique de confidentialité, rôles.  
**Fournisseur** : supplier_id, statut agréé/externe, domaines autorisés, catégories, contacts et conditions.  
**Article** : sku, référence fabricant, unité, famille d'achats, caractéristiques, devises, seuils.  
**Offre/devis** : fournisseur, référence, quantité, devise, prix, frais, Incoterm, délai, source et date de collecte.  
**Commande** : numéro, lignes, dates prévues/réelles, statuts, coûts, approbations et réceptions.  
**Stock** : site, article, quantité disponible/réservée/en transit, stock de sécurité, mise à jour.  
**Tâche** : task_id, titre, description, statut, priorité, responsable, début, échéance, complétion, source d'alerte, historique.  
**Événement** : event_id, titre, motif, note, début/fin horodatés, participants, priorité, rappels.  
**Alerte** : alert_id, type, sévérité, objet/source, date, état, action recommandée, tâche liée.  
**Execution agent** : run_id, agent, modèle/passerelle, statut, durée, coût, autorisations, traces expurgées.  

Les identifiants de tenant/organisation et politiques d'accès doivent encadrer tous les objets concernés.

---

## 14. Ce qui est décidé, ce qui existe, ce qui manque

| Sujet | Décision / état réel |
|---|---|
| Vision SaaS achats multi-agents | **Conception validée** |
| Séparation Reach / RAG / comparateur / Analyse / Planification / autres agents | **Conception validée** |
| RAG métier cloud et RAG privé local | **Principe validé; implémentation non démontrée** |
| OmniRoute + OpenRouter comme passerelle cloud | **Choix d'architecture validé; configuration et audit non réalisés ici** |
| Modèles gratuits/économiques, fallback et routage par agent | **Politique validée; limites et modèles réels à tester** |
| Dashboard Achats principal avec alertes, stocks, opérations, Kanban, calendrier | **Disposition fonctionnelle validée; prototypes conversationnels seulement** |
| Direction visuelle « V35 achats » (visuel de référence §19) | **Base graphique acceptée le 16 novembre 2026; image créée, interface non codée** |
| Centre de contrôle IA sous Paramètres → Administration | **Emplacement validé; non développé ici** |
| Kanban : colonnes, cartes individuelles, glisser-déposer, modifier/supprimer | **Exigence validée; drag-and-drop et persistance non démontrés** |
| Calendrier lundi→dimanche, semaine par défaut, mois optionnel | **Maquettes conversationnelles; pas de produit déployé** |
| Titre+heure dans chaque cellule, notes, priorité, rappel 24/12/1h | **Exigences validées; notifications réelles non créées** |
| Couleurs rouge/jaune/vert cohérentes partout | **Règle validée; intégration au code non démontrée** |
| Connexion ERP/CRM et index local | **À développer et tester** |
| Système d'identité/approbation/audit multi-entreprises | **À développer et auditer** |
| Application SaaS déployée | **Non démontrée dans cette conversation** |

**Ne pas confondre :** une maquette interactive affichée dans ChatGPT n'est ni une fonctionnalité livrée, ni une preuve d'intégration au code du SaaS.

---

## 15. Ordre de réalisation recommandé

### Phase 0 — fondations et contrats

Formaliser cas d'usage prioritaires, **schéma SQLite et migrations**, rôles, politique de confidentialité et schémas de tâche/événement/alerte. Définir les métriques d'acceptation et un jeu de données de test sans données confidentielles.

### Phase 1 — cockpit métier natif

Développer **Dashboard Achats**, Kanban réellement manipulable, calendrier semaine/mois, formulaires complets, modification/suppression avec confirmation, calculs d'échéance, code couleur, filtres et alertes simulées. **Kanban et calendrier partagent une base persistante unique**.

**Direction UI à suivre :** maquette visuelle V35 achats du §19. Reproduire ses **principes visuels** (hiérarchie, densité, palette, animations accessibles), tout en implémentant les interactions métier déjà validées et sans reprendre les chiffres fictifs.

### Phase 2 — connecteur local et calculs

Ajouter lecture locale autorisée, ingestion fichiers, synchronisation structurée ERP/CRM, RAG local, normalisation articles, moteur de calcul et KPI; valider confidentialité, fraîcheur des données et reprise sur incident.

### Phase 3 — agents et passerelle

Installer et auditer OmniRoute + OpenRouter, définir politiques de routage et de budget; intégrer Reach avec liste blanche et recherche Web autorisée; brancher agents Analyse, Planification et Recommandations. Tester qualité/latence/fallback en français.

### Phase 4 — opérations contrôlées

Intégrer bons de commande, suivis, notifications réelles, approbations, journal d'audit, contrôles multi-tenant, monitoring et déploiement pilote.

---

## 16. Critères d'acceptation pour les interfaces

1. Sur ordinateur, on voit d'emblée KPI/alertes, stocks, avancement des achats, Kanban et calendrier dans un cockpit cohérent.
2. Le Kanban présente **plusieurs cartes par colonne**; chaque carte peut être éditée, supprimée avec confirmation ou déplacée de statut par glisser-déposer (avec alternative clavier/mobile).
3. La modification d'une échéance est visible dans le Kanban, le calendrier, les alertes et les KPI appropriés.
4. La colonne « En retard » expose les tâches concernées **sans détruire leur statut métier**.
5. Le calendrier montre une grille **lundi à dimanche**; **Semaine** est la vue initiale, **Mois** est accessible.
6. Chaque cellule occupée montre **heure et titre**; jamais uniquement le nombre d'événements. Les événements supplémentaires restent accessibles avec leur titre.
7. « Ajouter une tâche » et « Ajouter un événement » acceptent titre/motif, notes, début/fin (dates et heures si pertinent), priorité et rappels.
8. L'opérateur peut modifier les dates, la priorité et l'état; les contrôles d'autorisation s'appliquent aux validations sensibles.
9. **Rouge / Jaune / Vert** = **Haute / Moyenne / Faible** partout, avec libellé complémentaire.
10. Les rappels 24 h, 12 h et 1 h, une fois développés, ne déclenchent ni doublons injustifiés ni notifications hors politique.
11. La configuration technique des agents est isolée dans **Paramètres → Administration**, non mélangée aux opérations métier.
12. Aucun document opérationnel privé ne rejoint le cloud par défaut; les accès locaux sont explicites et révocables.
13. Le dashboard produit reprend le langage visuel de la référence du §19 : **blanc/lavande, cartes glass sobres, rail latéral bleu nuit, zone de surveillance sombre**, avec lecture claire des KPI et alertes métier.
14. Les animations (apparitions en cascade, compteurs, survol, jauges) sont **fluides, désactivables via préférence de mouvement réduit**, sans gêner lecture, clic, Kanban, calendrier ni rafraîchissement.
15. Sur le tableau de bord, **toutes les sections essentielles restent visibles sur desktop** sans cacher le Kanban ou le calendrier derrière des onglets; le calendrier seul conserve son choix Semaine/Mois.

---

## 17. Décisions encore ouvertes (non bloquantes pour reprendre)

- Infrastructure minimale client pour le raisonnement local (PC CPU seul ou GPU/machine dédiée), performances et compatibilité OS.
- **SQLite retenu pour la première version** : restent à définir le schéma, la séparation en bases locales/cloud, la stratégie multi-tenant, les seuils de charge et le protocole d'échange local/cloud.
- Liste définitive des connecteurs ERP/CRM prioritaires.
- Choix définitif des modèles IA par agent et seuils de qualification/fallback, sur benchmark réel.
- Canaux et délais de notification, heures ouvrables, fuseaux, escalades.
- Seuils de validation des commandes et séparation des rôles par entreprise.
- Modalités de suppression/archivage des tâches, rétention, traçabilité et droits.
- Filtres/sauvegarde de disposition du cockpit, contraintes mobiles et accessibilité.
- Finaliser les variantes responsive et la densité des cartes par rapport au visuel V35, tout en conservant les modules métier simultanément visibles sur desktop; valider les contrastes, l'accessibilité et les performances des animations.
- Politique de données cloud expurgées/agrégées, conformité contractuelle et réglementaire.

---

## 18. Instructions de reprise lors d'une prochaine conversation

> Nous construisons un SaaS multi-entreprises de gestion des achats, avec agents IA spécialisés. Prendre le présent document Markdown **v1.3** comme **référence fonctionnelle et visuelle consolidée au 16 novembre 2026**. **SQLite est le SGBD retenu pour la première version et pour les données locales**; l'API backend et l'isolation multi-tenant restent à développer et à tester. Ne pas confondre les maquettes ChatGPT et les fonctionnalités réellement intégrées. OmniRoute avec OpenRouter est la passerelle IA cloud de référence; routage économique/gratuit pour tâches simples, modèles plus puissants au besoin; données privées et RAG opérationnel locaux. Dashboard Achats = cockpit métier unique avec KPI, alertes, stocks, commandes, Kanban et calendrier. Supervision technique IA dans Paramètres/Administration. Kanban à cartes individuelles, statuts, glisser-déposer, édition/suppression, dates et colonne de retard transversale. Calendrier en grille lundi-dimanche, semaine par défaut, mois en option, titres+heures visibles dans les cases, événements et tâches avec début/fin, priorité, notes et rappels 24h/12h/1h. Priorité haute rouge, moyenne jaune, faible verte dans toute l'interface. **Référence visuelle §19 : adaptation acceptée de « Dashboard V35 / Clinova » au Dashboard Achats**, avec maquette PNG décrite au §19 (fichier original à joindre si disponible). Intégrer les sections 21 à 27 : menu gauche rétractable, agents droits rétractables dans le chat unique Orchestrateur, communications avec validation humaine obligatoire. Reprendre à l’implémentation sans redemander ces choix.

---

## 19. Référence visuelle approuvée — Dashboard Achats inspiré de « Dashboard V35 »

**Décision utilisateur du 16 novembre 2026 :** la maquette générée et présentée est jugée **« correcte comme base de départ »**. Elle devient **référence de design à affiner**, et non maquette finale verrouillée ni application déjà implémentée.

### 19.1 Visuel à conserver avec la spécification

**Référence visuelle approuvée :** maquette « Dashboard Achats — V35 adapté ». La description détaillée ci-dessous fait foi. Le PNG original de cette maquette n’est pas inclus dans ce fichier autonome v1.3; ne pas le confondre avec les captures Clinova fournies comme inspiration.

**Ressource visuelle externe à réunir ultérieurement :** `REFERENCE_VISUELLE_DASHBOARD_ACHATS_V35.png` (maquette antérieure approuvée; non fournie dans ce livrable).

**Provenance :** adaptation visuelle générée à partir de quatre captures d'un reel « Dashboard V35 / Clinova » et du descriptif fourni par l'utilisateur. Ce n'est pas le code source du reel; la composition est adaptée aux achats. Les valeurs, noms, statistiques, montants, dates et états présentés dans l'image sont **fictifs** et ne démontrent aucune connexion réelle à SQLite, au RAG, aux agents ni à un ERP.

### 19.2 Direction artistique retenue

| Élément | Décision visuelle pour notre SaaS |
|---|---|
| Couleurs de structure | Fond très clair blanc → lavande pâle, halos lavande discrets; texte foncé lisible. |
| Navigation | Barre latérale flottante bleu nuit/violet foncé, coins fortement arrondis, icône active visible, icônes Lucide avec libellés/infobulles; adaptation responsive. |
| Cartes et panneaux | Glassmorphism modéré : cartes claires semi-translucides, bordures douces, ombres légères et grands rayons; éviter une transparence nuisible au contraste. |
| Hiérarchie typographique | Grand titre de page avec mot d'accent en italique coloré, chiffres KPI lisibles, sous-titres et états discrets. |
| Bloc de surveillance | Panneau foncé « Surveillance des approvisionnements » pour risques critiques, ruptures prévisionnelles, retards, réceptions et alertes. **Pas de moniteur médical ni d'ECG présenté comme donnée métier.** |
| Code couleur métier | Priorité **haute = rouge**, **moyenne = jaune**, **faible = vert**. Ces couleurs s'appliquent à chaque tâche, alerte, événement et indicateur de priorité; ne pas confondre variation positive/négative d'un KPI avec la priorité métier. |
| Graphiques | Courbes et aires lavande, petites tendances des KPI, barres et indicateurs de progression, scores qualité fournisseurs; chaque graphique doit être sourcé et daté. |
| Animation | Entrée des cartes en cascade, compteurs progressifs, survol des cartes (élévation légère), jauges animées et halos ambiants subtils; respecter `prefers-reduced-motion`. Les animations ne doivent jamais masquer les chiffres critiques ni créer de fausse activité « temps réel ». |
| Adaptation écran | Grille dense et lisible sur desktop, sections principales visibles ensemble; sur mobile, ordre vertical et accès fiable au Kanban et au calendrier. |

### 19.3 Composition du Dashboard Achats — correspondance avec la maquette

1. **Navigation principale :** Tableau de bord, Commandes, Fournisseurs, Stocks, Calendrier, Analyses, Paramètres. Le **Centre de contrôle IA** reste sous *Paramètres → Administration*, jamais dans ce cockpit métier.
2. **Bandeau supérieur :** fil d'Ariane, contexte/date, recherche globale (articles, commandes, fournisseurs), notifications, profil utilisateur, période et export de rapport.
3. **KPI en haut :** commandes en cours, stocks à risque, fournisseurs actifs, économies **confirmées ou estimées avec distinction explicite**; afficher unité, période, variation et fraîcheur.
4. **Visualisations analytiques :** évolution des achats (montants et volumes, prévu/réel selon la sélection), performance et qualité fournisseurs (délais, conformité, score, écarts).
5. **Surveillance des approvisionnements :** panneau foncé focalisé sur risques de rupture, retards, réceptions, alertes critiques, avec actions concrètes autorisées et liens vers objets métier.
6. **Équipe et alertes :** informations sur responsables/charge opérationnelle et liste d'alertes priorisées. Une alerte peut créer une tâche Kanban, sans doublons et avec traçabilité.
7. **Kanban opérationnel intégré :** **plusieurs cartes individuelles par colonne**, statuts À venir / À faire / En suivi / En attente / À corriger / Fait / Validé; **vue En retard** transversale. Actions Ajouter, Modifier, Supprimer, déplacer par glisser-déposer (ou action alternative). Les petites cartes de l'image ne sont qu'une indication graphique : ne pas limiter le nombre de tâches ou supprimer leurs détails.
8. **Calendrier dans le même cockpit :** **grille lundi → dimanche**, **Semaine par défaut / Mois en option**, chaque case affiche **l'heure + le titre** des tâches et événements; boutons « + Tâche » et « + Événement »; dates et heures de début/fin, motif, note, priorité, rappels 24 h / 12 h / 1 h et édition.
9. **Alertes croisées :** indicateurs et événements de stock, retards, échéances contractuelles, fournisseurs et commandes; Kanban et calendrier partagent la même source de données, les mêmes règles de priorité et le même moteur de notifications basé sur SQLite + service planificateur.

**Précision de localisation :** la capture illustrée utilise notamment une date de démonstration et des montants en euros. Le produit final doit afficher **le fuseau de l'organisation et la devise configurée par client** (par exemple CAD au Canada), et non recopier ces valeurs.

### 19.4 Animation, technologies envisagées et garde-fous

- **React + Tailwind CSS** comme base de l'interface du cockpit; **Motion / Framer Motion** pour transitions, apparitions, interactions et jauges (sous réserve de tests d'ergonomie et de performance).
- **Lucide** pour les icônes; **D3.js** ou bibliothèques de visualisation adaptées pour les graphiques métier. Les composants doivent rester fonctionnels sans effets décoratifs.
- Ajouter des animations de type count-up, entrée en cascade et hover léger; réserver les transitions de page courbes aux cas où elles ne nuisent ni à la productivité ni à l'accessibilité.
- Fournir un **mode réduction des animations**, des alternatives clavier au glisser-déposer, des indications de priorité non fondées sur la seule couleur, et une lisibilité suffisante sur les petits écrans.
- Les animations « live » ne doivent jamais suggérer une connexion de données réelle si la source n'est pas connectée : afficher une date de rafraîchissement et un état **démo / en attente / connecté / périmé**.

### 19.5 Critères de validation supplémentaires

- La première page ressemble, dans son **niveau de finition visuelle**, à la référence PNG acceptée, sans reprendre son domaine médical ni promettre une copie pixel par pixel.
- Les fonctionnalités **KPI justifiés, surveillance, analyses, qualité fournisseur, alertes, Kanban et calendrier** restent accessibles; seuls les modules réellement utiles et alimentés sont affichés sur l’accueil. On ne remplace aucun module métier par une décoration.
- Le Kanban montre réellement plusieurs tâches par état, avec action d'édition et déplacement; son défilement et ses interactions sont testés au format réel.
- Le calendrier montre les événements **par titre et heure dans la case de la journée**, et non seulement un compteur numérique.
- Les priorités rouge/jaune/vert et les retards demeurent distincts dans toutes les vues.
- Les composants affichent des données **réelles, fictives ou indisponibles** avec un statut clair; l'image est une *référence*, pas une preuve de backend fonctionnel.

---

## 20. Journal des décisions documentaires

| Date | Version | Décision | État |
|---|---|---|---|
| 16 novembre 2026 | 1.1 | SQLite retenu comme base de données backend initiale avec persistance locale, sans confondre SGBD et service API. | Conception validée; non implémenté ici. |
| 16 novembre 2026 | **1.2** | **Référence graphique V35 adaptée aux achats acceptée comme base de départ**. Règles de structure, motion, qualité et lisibilité précisées. | **Visuel de référence antérieur; intégration SaaS non réalisée**. |
| 16 novembre 2026 | **1.3** | Nom Dept achat; navigation métier; deux volets rétractables; sélection des agents et chat central; module Communications consolidé; interactions et garde-fous. | **Spécification complétée; non implémentée**. |

---



## 21. Plan de navigation de Dept achat — une page par métier, pas une page par agent

**Décision validée :** menu principal dans une **barre latérale gauche rétractable**. Chaque entrée ouvre une vue fonctionnelle; les agents sont consommés par les fonctions et par le chat central, sans multiplier les écrans « Agent X ». Le nombre précis de pages reste ajustable selon les retours utilisateurs, mais le périmètre ci-dessous doit rester accessible.

| Page / entrée de menu | Ce que l'acheteur consulte ou accomplit | Agents mobilisables / orchestrateur | État |
|---|---|---|---|
| **Tableau de bord** | Priorités du jour, alertes validées, actions, commandes bloquées, aperçu communications, Kanban/calendrier, KPI réellement utiles | Analyse, Planification, Recommandations, Communication; orchestrateur pour synthèse et navigation contextuelle | Conception; non implémenté |
| **Assistant IA / Orchestrateur** | Chat unique; poser un besoin, sélectionner les agents, voir les preuves et propositions, approuver une action selon son rôle | Tous les agents autorisés, sélectionnables dans volet droit rétractable | **Disposition validée**, fonctions à développer |
| **Demandes & communications** | Courriels reçus, synthèses, priorités suggérées, réponses en brouillon, validation des envois, demandes interservices | Communication, RAG, Planification; orchestrateur pour workflows et suivis | Module détaillé au §25 |
| **Achats & commandes** | Demandes d'achat, devis, approbations, bons de commande, livraison et réception; suivi des engagements | Normalisation, Comparateur, Commandes, Analyse et Recommandations | Conception |
| **Fournisseurs & sourcing** | Fournisseurs agréés, demandes de prix, offres, disponibilité, recherche externe autorisée | Reach, RAG, Normalisation, Comparateur, Recommandations | Conception |
| **Stocks & approvisionnements** | Couverture de stock, seuils, ruptures, réapprovisionnement, articles critiques | Analyse, Planification, Recommandations; Commandes si autorisé | Conception |
| **Kanban** | Tâches individuelles, états, responsables, dates et retards; créer/déplacer/modifier | Planification, Communication pour tâches issues d'e-mails, Analyse pour anomalies | Conception |
| **Calendrier** | Événements et échéances, vue semaine/mois, rappels et liens vers les tâches/demandes | Planification, Communication; orchestrateur pour propositions d'événements | Conception |
| **Analyses & rapports** | Prévu / réel, coûts, qualité fournisseurs, écarts, rapports de communication et dépenses; sources/date de fraîcheur | Analyse, Comparateur, Planification, Recommandations | Conception |
| **Paramètres / Administration** | Utilisateurs, rôles, connecteurs, quotas, règles, journal d'audit, modèles, Centre de contrôle IA | Supervision technique de l'orchestrateur et des agents | Conception |

**À ne pas imposer au MVP :** une page indépendante pour chaque agent, un moniteur médical, un tableau des KPI fictifs, un widget non alimenté, ou plusieurs dashboards concurrents. Les fiches de fournisseurs, commandes, communications, tâches et événements peuvent s'ouvrir en panneau détaillé, modal accessible ou route dédiée si la complexité le justifie.

### 21.1 Comportement commun des pages

- Barre supérieure : chemin de navigation, recherche contextuelle, notifications, identité/rôle, état de synchronisation et dernière actualisation lorsqu'utile.
- Chaque objet métier possède un **identifiant stable**, un propriétaire entreprise, une provenance, des dates et un statut. Il est lié aux autres vues plutôt que dupliqué.
- Cliquer une alerte ou un résultat d'agent ouvre sa **fiche source** (communication, commande, stock, tâche, calendrier) plutôt qu'une statistique déconnectée.
- Dans les pages métier, une action « Demander à l'assistant » peut ouvrir le chat unique avec **contexte limité et autorisé** de l'objet sélectionné; l'agent ne reçoit pas l'ensemble des données par défaut.
- Écrans vides intelligibles : « aucune donnée connectée », « aucun élément à traiter », « dernière synchro », « données de démonstration »; aucune valeur fictive présentée comme réelle.

## 22. Page unique « Assistant IA / Orchestrateur » — expérience validée

### 22.1 Structure de l'écran

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ☰   Dept achat   / Assistant IA          Recherche   Alertes     Profil     │
├──────────────────┬───────────────────────────────────┬───────────────────────┤
│ MENU GAUCHE      │ CHAT ORCHESTRATEUR                 │ AGENTS — VOLET DROIT  │
│ [rétractable]    │                                   │ [rétractable]         │
│ Tableau de bord  │ Demande + conversation            │ ☑ Reach              │
│ Assistant IA     │ Résultats avec sources            │ ☑ RAG                │
│ Communications   │ Plan proposé / étapes             │ ☑ Normalisation      │
│ Achats           │ Actions à valider                 │ ☑ Comparateur        │
│ Fournisseurs     │ Suivi des exécutions              │ ☑ Analyse            │
│ Stocks           │                                   │ ☑ Planification      │
│ Kanban           │ [Écrire une demande ...] [Envoyer]│ ☑ Recommandations    │
│ Calendrier       │                                   │ ☑ Commandes          │
│ Analyses         │                                   │ ☑ Communication      │
│ Paramètres       │                                   │ Statuts et coûts     │
└──────────────────┴───────────────────────────────────┴───────────────────────┘
   ☰ ferme/ouvre       CENTRE EXTENSIBLE                   bouton dédié ferme/ouvre
```

Le croquis est **fonctionnel**, pas une capture du produit. Sur mobile, les volets deviennent des panneaux superposés qui ne réduisent pas le chat à une colonne illisible. **Les deux volets se replient indépendamment**; fermés, ils ne réservent aucune largeur. Enregistrer la préférence d'ouverture par utilisateur est une recommandation d'implémentation, pas une décision déjà testée.

### 22.2 Interactions attendues

1. L'acheteur ouvre **Assistant IA**, le menu gauche peut être fermé via l'icône hamburger.
2. Il ouvre le **volet Agents** à droite et coche ceux qu'il souhaite rendre disponibles. Il peut aussi tous les laisser décochés : le chat reste utilisable pour clarifier une demande ou signaler qu'aucun agent n'est autorisé à travailler.
3. Il ferme le volet droit pour retrouver un chat large. **Les choix des agents restent actifs malgré la fermeture**.
4. L'utilisateur formule sa demande. L'orchestrateur affiche **le plan proposé, les agents requis, les étapes et les données autorisées nécessaires** lorsque cela influe sur la décision.
5. Si un agent est décoché, indisponible ou non autorisé, l'orchestrateur **n'y recourt pas silencieusement**; il propose un chemin réduit ou demande son activation à l'utilisateur.
6. Le chat affiche résultats, sources, incertitudes, calculs explicables, demandes de précision, propositions et boutons de validation uniquement si nécessaires.
7. Pour les engagements achats, les messages externes et toute action sensible, **aucune exécution n'a lieu avant validation humaine explicite**, liée à la version exacte de l'objet approuvé.
8. Après validation, une API/worker réalise l'action autorisée et journalise les changements dans SQLite; les vues concernées se mettent à jour. Une erreur n'est jamais masquée derrière un affichage « terminé ».

### 22.3 Règles d'état des agents

- Une case **cochée** = éligible pour cette conversation ou tâche; **ne signifie pas que l'agent travaille actuellement**.
- Une case **décochée** = non éligible à de nouvelles invocations dans cette portée; les travaux déjà lancés conservent leur propre statut avec commande « annuler » si le moteur le permet.
- Statuts distincts : **activé, inactif, en cours, terminé, erreur, bloqué par permission, en attente de validation**.
- Rôles/permissions entreprise, confidentialité, quotas, règles métiers et budget prennent le pas sur les cases à cocher.
- La validation d'un courriel est **toujours humaine**, y compris accusé de réception, relance et réponse automatique proposée.
- **Pas de page séparée pour configurer chaque agent** : les réglages techniques détaillés restent accessibles depuis *Paramètres → Administration → Centre de contrôle IA*.

## 23. Cartographie des interactions entre pages, agents et orchestrateur

| Déclencheur / écran | Rôle de l'orchestrateur | Agent(s) métier | Résultat consultable et synchronisé | Validation humaine |
|---|---|---|---|---|
| Courriel interservice reçu | Lance extraction selon connexion et permission | Communication, RAG si autorisé | Synthèse, priorité proposée, contact, demande et échéance dans Communications | **Avant toute réponse ou tout envoi** |
| Recherche de fournisseur | Vérifie liste blanche et portée de recherche; distribue collecte et comparaison | Reach, Normalisation, Comparateur, Recommandations | Offres avec sources, dates, coût total vérifiable, comparabilité | Pour ajouter fournisseur non agréé et engager l'achat |
| Rupture ou seuil bas | Corrèle sources et anticipe impact | Analyse, Planification, Recommandations | Risque explicite et éventuelle proposition de tâche/commande | Pour toute commande ou modification engageante |
| Déplacement Kanban | Exécute règles métier et diffuse la mise à jour | Planification au besoin; **aucun LLM** requis pour la simple écriture | Statut dans Kanban, échéance dans Calendrier, alertes recalculées | Selon permission; pas d'approbation IA pour une simple édition autorisée |
| Création / modification événement | Met à jour l'objet unique et replanifie les rappels | Planification si aide demandée; moteur déterministe sinon | Calendrier, Kanban si lié, planificateur de notifications | Selon portée de l'événement et rôle |
| Comparaison devis | Distribue extraction, validation et calculs | RAG, Normalisation, Comparateur, Analyse | Tableau de comparaison sourcé, hypothèses et incertitudes | Pour choisir/engager le fournisseur |
| Proposition bon de commande | Prépare, contrôle seuils et sollicite approbation | Commandes, RAG, Recommandations | Brouillon de BC et historique; état « à approuver » | **Oui, avant émission** |
| Analyse des dépenses | Sélectionne période et données accessibles | Analyse, Comparateur si coût complet, Recommandations | Rapport daté, calculs déterministes, sources et filtres | Non pour lecture; oui pour action externe |
| Suivi des retards | Détecte et programme escalade | Planification, Communication si réponse à préparer | Alertes, demandes de suivi, brouillons, tâches | **Oui pour tout envoi externe** |

**Architecture de principe :** page métier ou chat → API authentifiée → contrôle RBAC et périmètre → orchestrateur (seulement si multi-étapes/IA nécessaires) → outils/agents autorisés → propositions et preuves → garde d'approbation → écriture transactionnelle SQLite → événements métier et notifications → rafraîchissement des vues. Une action simple comme déplacer une carte peut appeler directement le service métier **sans** lancer un modèle IA.

### 23.1 Contrat minimal d'appel et de retour

Pour toute tâche orchestrée, journaliser au minimum `tenant_id`, `user_id`, `request_id`, `origin_page`, `record_id` (si objet métier), `allowed_agents[]`, `purpose`, `data_scope`, `status`, `created_at`, `updated_at`, `trace_id`. Retour structuré : `facts`, `sources`, `uncertainties`, `recommendations`, `proposed_actions`, `required_approvals`, `agent_runs` et `errors`. Les valeurs ne doivent pas être affichées comme faits tant que les sources et calculs ne le permettent pas.

### 23.2 Exemples de parcours concrets

**A — Email urgent :** le département Production envoie un message sans bouton « urgent ». Le connecteur récupère le courriel; l'agent Communication extrait demandeur, produit, quantité, référence et date; justifie une priorité **proposée** rouge si l'impact de rupture est vérifiable; crée un dossier « à traiter »; l'acheteur ouvre la source puis approuve ou corrige un brouillon. **Aucun courriel ne part sans validation**. Une tâche Kanban et une échéance Calendrier peuvent être créées sans doublon via leurs identifiants liés.

**B — Recherche et achat :** l'acheteur demande « comparer trois devis ». L'orchestrateur appelle les agents RAG/Normalisation/Comparateur/Recommandations autorisés; affiche tableau sourcé et coût complet calculé; prépare un bon de commande **non émis**. L'approbateur autorisé valide la version; l'agent Commandes peut alors procéder selon politique et garder une preuve de l'envoi.

**C — Échéance modifiée :** le responsable décale une réception de mardi à jeudi depuis le Kanban. Un service métier met à jour l'objet, ajuste l'événement du calendrier et reprogramme les notifications à 24 h, 12 h et 1 h; il annule les anciens rappels devenus caducs. **Pas d'agent IA nécessaire** à la synchronisation technique.

## 24. Mécanisme de validation, notifications et persistance — règles transversales

- **SQLite dans Docker** : fichier dans **volume Docker persistant**, migrations, contraintes d'unicité et transactions. Une interruption du conteneur ne doit pas détruire les données; sauvegarde cohérente et restauration testée requises.
- **Notification** : SQLite est source de vérité mais ne déclenche pas de webhook réseau à lui seul. Worker planificateur lit les événements et les changements, crée des jobs à échéance, remet une notification avec reprise sur échec et identifiant d'idempotence; des webhooks peuvent être exposés **par le backend**, pas supposés natifs SQLite.
- **Dédoublonnage** : message mail (`provider_message_id`, `thread_id`), tâche liée, événement calendrier et job de notification partagent des liens explicites; aucune création répétée lors d'un rafraîchissement.
- **Approbations d'envoi** : l'utilisateur approuve **contenu exact, destinataires, pièces jointes, canal et portée**; une modification post-approbation remet le brouillon en « à approuver »; l'identité et la date de l'approbateur sont auditées.
- **Séparation cloud/local** : les messages, pièces jointes et fichiers privés ne sont pas envoyés à OmniRoute / OpenRouter par défaut. Si l'agent cloud ne peut respecter la résidence, recourir à un traitement local autorisé ou suspendre l'analyse.
- **Protection des boîtes** : OAuth, permissions de lecture/envoi séparées, secrets serveur, quotas par boîte/département, audit, révocation, traitement des erreurs et filtre de contenu adversarial.
- **Préservation de la responsabilité humaine** : décisions opérationnelles, changements d'engagement et courriels externes exigent le niveau d'approbation configuré. Un verdict IA de haute confiance n'est jamais une approbation.

## 25. Module « Communications à traiter » — spécification détaillée intégrée

Ce chapitre reprend et fusionne le rapport de communication séparé v1.0 sans en modifier la logique de validation humaine. Il constitue désormais un **chapitre du document principal**, plutôt qu'un document externe obligatoire. Les exemples de demandes sont **illustratifs**, non des messages réellement reçus.

### 25.1 Objectif

Donner à l'acheteur une vue concise et exploitable des communications reçues, sans lui imposer de lire chaque courriel pour comprendre les urgences. L'agent IA de communication **lit, synthétise, classe et propose** ; il **n'envoie jamais** de courriel, d'accusé de réception ou de réponse sans **validation humaine explicite**.

### 25.2 Connexions à prévoir

- **Boîtes de courriel** : connexions autorisées aux comptes professionnels (par exemple Microsoft 365/Outlook ou Gmail/Google Workspace, selon les clients), avec consentement, permissions minimales et rafraîchissement contrôlé.
- **Contacts** : annuaire des personnes, départements et fournisseurs, correspondance entre adresses courriel et fiches de contacts.
- **Données métier locales** : correspondance des messages avec demandes d'achat, références, commandes, fournisseurs, stocks et dossiers ERP/CRM, sans export automatique des données confidentielles.
- **SQLite dans Docker** : persistance locale des métadonnées, demandes, statuts, références de messages, brouillons, validations, tâches, échéances et journal d'audit. Le volume SQLite doit être persistant et sauvegardé.

### 25.3 Tableau « Communications à traiter »

Chaque ligne correspond à une **demande ou conversation identifiable** et comporte :

| Champ | Utilité |
|---|---|
| Expéditeur / contact | Personne ou fournisseur concerné |
| Département / organisation | Origine de la demande |
| Objet synthétisé | Ex. : « Besoin de 15 ordinateurs pour le 25 novembre » |
| Référence liée | Commande, produit, demande, projet, si identifiable |
| Date et heure de réception | Chronologie exacte |
| Date et heure souhaitées | Échéance extraite, ou « non précisée » |
| Priorité proposée | **Haute (rouge)**, **Moyenne (jaune)**, **Faible (vert)** |
| Justification de priorité | Pourquoi l'agent classe la demande ainsi |
| Niveau de confiance | Indicateur de fiabilité et éléments manquants |
| Statut | Nouveau, À examiner, À clarifier, Brouillon prêt, À valider, Répondu, En suivi, Clos |
| Responsable | Acheteur ou responsable assigné |
| Prochaine action | Répondre, demander une précision, vérifier stock, préparer achat, relancer… |
| État de validation | Non soumis, à approuver, approuvé, rejeté |

Les priorités ne sont **pas fournies par les autres départements** : elles sont proposées par l'agent à partir des délais, conséquences, informations historiques et règles métier, puis modifiables par l'acheteur. Une priorité **haute** n'autorise jamais un envoi automatique.

### 25.4 Rapport périodique à générer

**Titre :** Rapport des communications et demandes d'achat — [période]  
**Périmètre :** [département / utilisateur / fournisseurs]  
**Généré le :** [date et heure]  
**Source :** messages effectivement synchronisés et données locales autorisées.

#### Synthèse de la période

- Messages reçus : [total réel]
- Nouvelles demandes identifiées : [total]
- Priorité haute / moyenne / faible : [totaux]
- Réponses à valider par un humain : [total]
- Communications en attente de précisions : [total]
- Retards de réponse ou d'échéance : [total]
- Demandes converties en tâches Kanban : [total]

#### Liste priorisée des demandes

| Priorité | Reçu le | De / département | Demande résumée | Échéance | Action recommandée | Statut / responsable |
|---|---|---|---|---|---|---|
| [Rouge / Jaune / Vert] | [date/heure] | [contact] | [besoin exprimé] | [date ou inconnue] | [action] | [état] |

#### Réponses à approuver

Pour chaque brouillon : destinataires, objet, texte proposé, sources consultées, actions ou promesses qu'il contient, identité de l'approbateur, et boutons **Modifier**, **Approuver et envoyer** ou **Rejeter**. Toute modification du contenu, des destinataires ou des pièces jointes après approbation exige **une nouvelle validation**.

#### Échéances et retards

Afficher les demandes proches de leur date souhaitée, les messages sans réponse nécessitant un suivi et les relances à prévoir. Les dates extraites doivent être identifiées comme **confirmées** ou **à vérifier**.

### 25.5 Parcours opérationnel

1. Le connecteur récupère les nouveaux courriels autorisés et évite les doublons (ID de message et fil de conversation).
2. L'agent de communication extrait les faits disponibles : qui, quoi, quantité, référence, pour quand, contexte et pièces jointes.
3. Il propose une priorité avec **motif et incertitude**. Si une information manque, il signale « à clarifier » au lieu d'inventer.
4. Il crée une entrée dans « Communications à traiter », et propose éventuellement une tâche dans le Kanban et une échéance dans le calendrier.
5. L'acheteur examine la synthèse, les sources et toute réponse rédigée ; il modifie, approuve ou refuse.
6. **L'envoi ne se produit qu'après une approbation humaine explicite, liée à la version exacte de la réponse et de ses destinataires.**
7. SQLite conserve l'historique et permet l'alimentation des rapports et notifications.

### 25.6 Alertes et notifications

- Signaler les courriels reçus et les demandes qui nécessitent une décision rapide, avec lien vers le résumé.
- Pour les tâches/événements datés, rappels paramétrables **24 h / 12 h / 1 h** avant l'échéance ; le calcul est fait par le service planificateur, SQLite stockant les dates et états.
- Éviter les alertes répétées : identifiants d'événement et d'envoi, horodatage, statut et recalcul après modification des dates.
- Pour les messages professionnels sensibles, éviter de divulguer un contenu confidentiel dans une notification externe.

### 25.7 Intégration à l'interface V35 Achats

- Ajouter un module **« Communications à traiter »**, de taille ajustable, dans le Dashboard Achats sans le remplir de données artificielles.
- Afficher une synthèse courte de chaque demande, un indicateur rouge/jaune/vert, son échéance et une action de consultation.
- Ouvrir une vue détaillée du message original et des éléments extraits pour validation.
- Synchroniser les tâches et échéances avec le **Kanban** et le **calendrier** sur les mêmes identifiants ; toute modification doit se refléter dans les vues concernées.
- Placer la configuration technique et la supervision des agents dans **Paramètres → Administration → Centre de contrôle IA**.

### 25.8 Sécurité et conditions de mise en œuvre

- Accès par compte et rôle ; permissions de lecture et d'envoi séparées ; audit des lectures, brouillons, modifications, validations et envois.
- Secrets OAuth et accès aux courriels chiffrés et jamais transmis au navigateur.
- Les messages, pièces jointes et données privées restent dans l'environnement local du client conformément à l'architecture hybride retenue. **Aucun envoi implicite vers OmniRoute, OpenRouter ou un autre LLM externe.** L'analyse sensible doit utiliser un traitement local, ou un mode cloud explicitement autorisé après vérification de la politique de données.
- Quotas configurables : volume de messages analysés, fréquence de synchronisation, nombre de tâches créées et seuils d'alerte ; ne jamais cacher les communications non traitées sans signaler la limite.
- Gestion des erreurs : connexion expirée, courriel incomplet, pièces jointes illisibles, source non fiable et approbation absente.

### 25.9 Statut et prochaines réalisations

**Validé en conception :** agent de communication ; synthèse des messages ; priorités suggérées ; réponses jamais envoyées sans approbation ; connexion aux courriels/contacts ; tableau priorisé et rapports ; intégration Kanban/calendrier ; règles de confidentialité locale.

**À développer et vérifier :** connecteurs courriel et contacts, schéma SQLite, dédoublonnage des fils, extraction, classification et tests de qualité, interface, moteur d'approbation, service de notifications, export de rapports, journaux, sécurité et tests de bout en bout.

**Note :** ce document définit le fonctionnement attendu. Il ne décrit pas des courriels réellement reçus ni un module déjà connecté ou déployé.


## 26. Plan de réalisation / critères d'acceptation complétés

**Lot A — structure et navigation :** barre gauche rétractable sur toutes les pages; chat central; volet agents droit uniquement dans l'Assistant IA; les deux volets indépendants; largeur centrale maximale lorsque les deux sont fermés; parcours clavier, mobile et états restaurables; aucun menu sans page utile.

**Lot B — persistance métier :** base SQLite persistante dans Docker; schéma tenant/utilisateur/rôles, commandes, fournisseurs, communications, messages, contacts, tâches, événements, notifications, approbations et audit; migrations et sauvegardes testées.

**Lot C — communications :** connecteurs emails et contacts autorisés; synthèse avec preuves; priorité proposée justifiée; brouillon modifiable; approbation obligatoire liée à la version; aucun envoi si le document est modifié, la session expire ou l'approbateur n'est pas autorisé.

**Lot D — orchestrateur :** sélection d'agents par cases; interdiction d'appeler un agent décoché; journalisation des agents réellement appelés; gestion des indisponibilités et dépendances; permissions et confidentialité appliquées côté backend; chat explicite sur actions proposées et validées.

**Lot E — intégrations & automatisation :** Kanban et calendrier partageant les mêmes références; notificateur indépendant de la fermeture du navigateur; pas de notifications doublées après changement d'échéance; RAG local; connecteurs ERP/CRM à sélectionner par priorité.

**Tests de non-régression obligatoires :** une case décochée bloque l'agent, même si le LLM le suggère; le menu et le volet agent ne masquent pas le chat sur mobile; un envoi d'e-mail est impossible sans approbation; une modification du texte annule l'approbation antérieure; un changement de date annule les anciens rappels; aucune information inter-entreprises ne transite entre locataires; les valeurs « démo » ne sont pas présentées comme des données réelles.

**Conception validée ≠ développement réalisé :** ce document décrit la cible de Dept achat. Les interfaces, endpoints, tests et connexions réelles doivent encore être implémentés et vérifiés dans le dépôt de code.

## 27. Journal de consolidation v1.3 — 16 novembre 2026

| Décision ou ajout | Statut | Commentaire |
|---|---|---|
| Nom officiel **Dept achat** | Validé par l'utilisateur | Remplace le titre générique du SaaS, sans changer l'architecture |
| Deux volets **indépendants et rétractables** (menu gauche, agents droite) | Validé par l'utilisateur | Chat central maximisé, volet droit sur page orchestrateur |
| Une page de chat pour **orchestrateur + tous les agents** | Validé en conception | Évite les pages chat répétitives |
| Cases à cocher pour activer/désactiver l'éligibilité des agents | Validé en principe | Permissions et approbations continuent à s'appliquer |
| Menu de pages métier et cartographie agents/pages | Structuré dans cette v1.3, détails UX à valider en tests | Consolide les parcours; les pages proposées ne sont pas déclarées développées |
| Communications et annuaire de contacts intégrés | Validé en conception et consolidé au §25 | Toutes réponses, accusés et relances soumis à validation |
| SQLite dans Docker + planificateur de notifications | Validé en principe | Services API/worker, schéma et tests encore à construire |
| Style visuel V35 adapté, contenu opérationnel sans KPI décoratifs | Validé comme orientation | Référence esthétique, non copie du médical |

**Fin de la référence Dept achat v1.3.** Toute évolution doit mentionner date, périmètre, décision, incidences sur le modèle de données, droits et statut (proposé / validé / développé / testé / déployé).
