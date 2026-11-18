# Stratégie MVP — proposition à valider

**Date :** 16 novembre 2026
**Statut :** proposé. Ce document ne modifie pas la référence consolidée v1.3; il sera confirmé, ajusté ou écarté après les entretiens acheteurs.

## 1. Évaluation de départ

Évaluation faite à partir de la référence v1.3 seule, sans étude de marché à jour.

| Axe | Note | Constat principal |
|---|---|---|
| Idée | 7/10 | Besoin réel; marché occupé par des suites établies; différenciateur = confidentialité, calculs vérifiables, validation humaine |
| Projet | 5,5/10 | Périmètre d'équipe pour un fondateur seul; aucun pilote ni besoin validé sur le terrain |
| Structure | 7,5/10 | Bons garde-fous (déterminisme, source unique, approbation liée à la version); mécanique lourde pour une première version |
| Étapes | 6/10 | La valeur propre au produit arrive tard (phases 3 et 4) |
| **Global** | **6,5/10** | Conception sérieuse, périmètre initial trop large |

## 2. Principes retenus

1. Valider la demande auprès des acheteurs avant de coder.
2. Éviter les migrations ERP : Dept achat se pose par-dessus les outils existants.
3. Réduire le périmètre initial à des modules dont la valeur est démontrée.
4. Mesurer les résultats (précision d'extraction, zéro chiffre inventé, temps gagné).
5. Obtenir de vrais pilotes, idéalement payants.

## 3. Points non retenus tels quels

| Recommandation initiale | Position retenue |
|---|---|
| Réduire le système à trois agents | L'architecture multi-agents évolutive et l'orchestrateur sont conservés. Seuls quelques agents sont activés au départ. |
| Remplacer le Kanban et le calendrier | Leur valeur est à valider auprès des acheteurs. Une synchronisation Outlook/Google peut éviter de tout reconstruire. |
| Commencer en cloud plutôt qu'en local | Décision à prendre après évaluation de la confidentialité, des contraintes des clients et des coûts réels. |

L'interface validée est conservée : menu rétractable à gauche, chat central, sélection des agents dans un volet rétractable à droite, présentation V35 épurée.

## 4. Modules candidats pour la première version

À confirmer par les entretiens (voir le guide d'entretien acheteur) :

- comparaison de devis avec coût complet sourcé;
- traitement intelligent des communications, avec brouillons soumis à validation humaine.

Un autre problème cité spontanément par plusieurs acheteurs peut prendre la priorité.

## 5. Séquence proposée

1. Semaines 1 et 2 : entretiens et choix du premier cas d'usage.
2. Semaines 3 à 6 : premier module livré de bout en bout.
3. Semaines 7 à 10 : pilote réel et mesures.
4. Ensuite : deuxième module, puis le reste selon la demande démontrée.

## 6. Preuves à produire

- Banc d'essai de devis et de courriels réels anonymisés.
- Mesures : précision d'extraction, taux de chiffres inventés (cible : zéro), temps gagné par acheteur.
- Au moins deux engagements fermes de pilotes.
