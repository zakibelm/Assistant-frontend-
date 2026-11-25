# Dept achat — Références d'interfaces et charte visuelle

**Consolidation :** 17 novembre 2026  
**Statut :** références de design précédemment présentées. La maquette Dashboard Achats V35 a été acceptée comme **base de départ à affiner**, et non comme version finale pixel-perfect ni comme preuve d'implémentation. Le tableau de bord financier est une **source d'inspiration sélective**; son intégration intégrale dans Dept achat n'a pas été validée.

## 1. Images originales

1. `01_DASHBOARD_ACHATS_V35_REFERENCE_VALIDEE.png` : maquette du tableau de bord des achats, référence esthétique principale, créée le 16 novembre 2026.
2. `02_DASHBOARD_FINANCIER_PREMIUM_INSPIRATION.png` : maquette financière premium plus récente, source d'inspiration pour les graphiques, cartes, effets et filtres. **Ne pas importer ses chiffres de revenus ou comptes financiers dans le cockpit métier achats**.

Les chiffres, noms de personnes et fournisseurs, dates, montants, statuts affichés dans ces images sont illustratifs et fictifs. Les exemples en euros ne sont pas la devise obligatoire du produit.

## 2. Charte globale acceptée comme direction esthétique

| Zone | Direction |
|---|---|
| Fond | Blanc à lavande très pâle; halo lavande discret, lisible |
| Sidebar gauche | Bleu nuit et violet foncé, flottante, coins arrondis, icônes Lucide et états sélectionnés visibles |
| Interface centrale | Cartes claires semi-translucides, glassmorphism modéré, bordures subtiles et ombres douces |
| Accent | Violet / indigo, dégradés mesurés; accents cyan/vert des graphiques financiers uniquement pour des informations sémantiquement utiles |
| Texte | Bleu nuit presque noir, typographie structurée, gros chiffres KPI lisibles |
| Panneau critique | Fond bleu nuit pour « Surveillance des approvisionnements », risques de rupture, retards, réceptions et alertes |
| Priorités métier | Haute = rouge, moyenne = jaune, faible = vert, avec libellés en plus de la couleur |
| Animation | Motion : entrée en cascade, hover léger, jauges et transitions courtes; respect de `prefers-reduced-motion` |
| Responsive | Desktop dense et lisible; tablette et mobile avec panneaux superposés sans écraser le contenu central |

**Repères d'implémentation reportés dans le Lot A** (à ajuster au code actuel, non déclarés comme palette figée historiquement) : `#F8F7FC` fond lavande clair; sidebar allant de `#12122B` à `#24194C`.

## 3. Architecture de l'interface commune

Barre supérieure : contexte/fil d'Ariane, recherche, notifications, profil, période lorsque pertinent.  
**Menu gauche rétractable** : Tableau de bord; Assistant IA / Orchestrateur; Demandes & Communications; Achats & Commandes; Fournisseurs & Sourcing; Stocks & Approvisionnements; Kanban; Calendrier; Analyses & Rapports; Paramètres.  
**Assistant IA** : unique conversation centrale, extensible; volet droit des **neuf agents** uniquement dans cette page, rétractable indépendamment de la sidebar gauche. Case cochée = agent éligible, pas en exécution.  
Neuf agents : Reach, RAG/Documents, Normalisation, Comparateur, Analyse, Planification, Recommandations, Commandes, Communication. Centre de contrôle IA technique sous Paramètres → Administration, pas sur le tableau de bord métier.

## 4. Composition du Dashboard Achats V35

- KPI métier fiables (commandes, stocks à risque, fournisseurs, économies estimées **distinctes des économies confirmées**); période/source/fraîcheur.
- Graphiques achats et qualité fournisseurs, avec prévu/réel lorsque données disponibles.
- Panneau foncé de surveillance des approvisionnements et alertes avec accès aux dossiers métier.
- Kanban avec cartes individuelles et états À venir, À faire, En suivi, En attente, À corriger/refaire, Fait, Validé; « En retard » est une vue transversale, pas un statut qui écrase l'ancien.
- Calendrier semaine/mois, grille lundi à dimanche, heures et titres des événements dans les cellules, rappels associés.
- Espace équipe et communications uniquement s'il apporte des actions utiles, sans doublons.
- Aucune donnée artificielle présentée comme réelle : afficher « non connecté », « aucune donnée », « démo » et date d'actualisation selon l'état.

## 5. Ce qu'on reprend du visuel financier premium

**À intégrer sélectivement** : finesse des KPI, visualisations interactives, filtres temporels, courbes/aires, histogrammes, graphiques de répartition des dépenses, comparatif budget/engagé/réalisé, glassmorphism premium.

**À ne pas copier** : revenus commerciaux, bénéfices nets, soldes bancaires, encaissements clients, transactions génériques, jargon financier sans pertinence pour les achats. Les montants dans la version opérationnelle utilisent la devise et le fuseau de l'organisation (exemple Québec : CAD, America/Toronto).

## 6. Statut réel des interfaces

- **Maquette Dashboard Achats V35** : visuel d'origine disponible; approuvé comme base de design à affiner.
- **Maquette Dashboard Financier** : visuel d'origine disponible; inspiration partielle choisie, pas nouvelle charte globale.
- **Orchestrateur, navigation, autres pages métier** : composition et comportements validés dans la référence v1.3; frontend annoncé construit via Google AI Studio, mais **aucune capture authentifiée de ce frontend n'est incluse dans ce kit**. Ne pas présenter les deux maquettes comme des captures du code déployé.

## 7. Consignes de réutilisation dans Gemini / Google AI Studio

1. Conserver ce dossier comme référence visuelle de base. Ne pas le confondre avec du code source ou un test de conformité.
2. Respecter la navigation et le chat validés; ne remplacer que les éléments utiles du Dashboard Achats.
3. Pas de SDK/API Gemini dans le code produit. La présence de Gemini comme exécuteur AI Studio n'autorise pas sa dépendance runtime.
4. Tester lisibilité, contrastes, responsive, clavier, préférences d'animation, données vides, préchargement et erreurs avant tout GO.
5. Ne présenter aucune maquette, valeur décorative ou simulation comme donnée réelle.
