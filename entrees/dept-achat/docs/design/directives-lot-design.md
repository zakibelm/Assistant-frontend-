> **OBSOLÈTE sur un point (2026-11-17)** : la section « Politique des animations » est abandonnée. Le propriétaire veut des animations (Motion + GSAP). La branche dédiée n'est plus exigée non plus (tout sur `main`).

# Dept achat — Directives d'intégration des références visuelles

**Statut :** consignes de réalisation pour le lot design. Ce document complète la charte originale et ne modifie pas rétroactivement les décisions historiques.

## Hiérarchie des références

1. **01_DASHBOARD_ACHATS_V35_REFERENCE.png** — référence graphique principale acceptée comme **base à affiner**. Ce n'est pas une capture d'une application fonctionnelle, et les données affichées sont fictives.
2. **02_DASHBOARD_FINANCIER_INSPIRATION.png** — inspiration **sélective** pour les KPI, les filtres, les graphiques et le raffinement glassmorphism; ne pas copier les revenus, bénéfices nets ou soldes bancaires.
3. **03_CHARTE_ORIGINALE_V35.md** — direction graphique et architecture validées en conception. Si un détail entre en conflit avec les présentes directives spécifiques au lot, le signaler explicitement plutôt que d'inventer une nouvelle validation.

## Politique des animations (pour ce lot)

**Aucune animation de décoration, de mouvement ou d'entrée n'est demandée dans le présent lot design.** Les interactions utilisent seulement des états statiques `hover`, `focus-visible`, `active`, `disabled` et des retours explicites. Pas de GSAP, animations Motion, parallax, compteurs animés, graphiques qui se dessinent, gradients mouvants ou transitions de position. Cette directive de lot est distincte de la charte initiale, qui évoquait Motion : toute décision de réactiver les animations devra être confirmée par le propriétaire du projet.

## Palette de travail centralisée (tokens CSS)

- `--color-sidebar-start: #12122B;`
- `--color-sidebar-end: #24194C;`
- `--color-bg: #F8F7FC;`
- `--color-lavender-soft: #DCD7FA;`
- `--color-accent: #7461ED;` **proposition d'implémentation, pas une couleur historiquement figée**.

Préserver les contrastes et la lisibilité. Le code CSS existant fait autorité s'il existe des tokens déjà retenus; documenter les écarts et proposer une migration, sans écrasement arbitraire.

## Application du design à tout le produit

- Le menu gauche conserve les dix pages métier prévues; il reste rétractable.
- La page Assistant IA conserve le chat central et le volet droit des neuf agents, indépendamment rétractable.
- Le Dashboard achats montre uniquement des données utiles à l'acheteur : budget, engagé, réalisé, économies réellement confirmées vs estimées, suivi commandes, fournisseurs, stocks et approvisionnements, écarts, Kanban, calendrier et alertes.
- Les autres pages réutilisent les mêmes espacements, cartes, bordures, typographie, états de chargement, tableaux et formulaires.
- Aucun montant de maquette n'est publié comme valeur réelle. `Aucune donnée`, `Non connecté`, `Démonstration` doivent être distincts.
- Format français canadien, devise de l'organisation (CAD par défaut uniquement si configuré), fuseau configurable (exemple `America/Toronto`).
- Respecter l'accessibilité et le responsive mobile/tablette.

## Gouvernance d'intégration Git

- **Ne pas travailler directement sur `main`** : créer une branche dédiée sur le dépôt effectivement accessible, en conservant et documentant le dépôt officiel `zakibelm/Dept-Achat`.
- Ne pas écraser les évolutions backend et sécurité en cours.
- Ne pas créer un troisième dépôt, ni renommer ou fusionner un dépôt sans accord explicite.
- Ne déclarer comme implémenté que ce qui a été construit et testé.
- Aucune dépendance runtime Gemini dans Dept achat.

## Réception

Présenter des captures réelles de l'application (et non les maquettes jointes), les fichiers modifiés, les tests de build/TypeScript, les parcours UI vérifiés, les éventuels défauts et une proposition de PR **sans fusion**.
