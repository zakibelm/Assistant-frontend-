# Atelier de refonte frontend

Un atelier pour refaire des interfaces existantes avec Claude Code. On dépose une page, un agent expert l'audite, propose deux variantes cliquables avec sa recommandation, attend votre choix, puis livre une version refaite. Chaque livraison est mesurée (Lighthouse, console, débordement), sa logique métier est vérifiée par un test, et elle est relue par un agent indépendant.

## Démarrer

Prérequis : Node 22 (version exacte dans `.nvmrc`), et [Claude Code](https://code.claude.com).

```bash
git clone <ce dépôt> && cd Assistant-frontend-
npm ci                                  # versions figées par package-lock.json
npx playwright install chromium         # navigateur des contrôles
npm run ci                              # rejoue tous les contrôles : doit afficher « Tout passe. »
```

Puis, dans Claude Code, à la racine du dépôt :

1. Déposez l'interface dans `entrees/<nom>/` et copiez `modeles/BRIEF.md` dans `entrees/<nom>/BRIEF.md`.
2. Tapez `/refonte <nom>`. L'agent mesure la page, l'audite et construit deux variantes dans `bac-a-sable/<nom>/`.
3. Regardez les variantes : `npm run serveur <nom>`, puis http://localhost:4173.
4. Validez : `/refonte <nom> valide` (toutes les recommandations), `/refonte <nom> valide B 2A`, ou avec vos remarques.
5. À la fin : `npm run serveur <nom>`, puis ouvrez `/references/<nom>/comparaison.html` (curseur avant/après, notes Lighthouse).

Le mode d'emploi détaillé et les règles sont dans [`CLAUDE.md`](CLAUDE.md).

## Les contrôles

| Commande | Ce qu'elle vérifie |
| --- | --- |
| `npm run logique <nom>` | Les **attentes** du scénario `tests/<nom>/scenario.cjs` (ex. « un formulaire incomplet est refusé ») sur l'original et la refonte, puis l'égalité des observations avant/après. |
| `npm run captures <nom> avant\|apres` | Captures mobile, tablette, bureau ; débordement horizontal ; messages de la console. |
| `npm run lighthouse <nom> avant\|apres` | Performance, accessibilité, bonnes pratiques, SEO, en mobile et bureau, plus les mesures LCP, CLS, TBT, FCP, Speed Index et poids transféré. |
| `npm run accessibilite <nom> avant\|apres` | Toutes les règles WCAG 2.2 A et AA d'axe-core (Lighthouse n'en lance qu'une partie), sur chaque page en mobile et bureau : chaque violation avec son impact, ses éléments et le lien vers la règle. |
| `npm run seuils <nom>` | Aucune note en baisse, accessibilité ≥ 95, budgets Core Web Vitals (LCP ≤ 2,5 s, CLS ≤ 0,1, TBT ≤ 200 ms, poids ≤ 1,6 Mo), aucune violation WCAG 2.2 grave ou critique ni nouvelle, ni débordement ni console après la refonte. |
| `npm run interactions <nom> avant\|apres` | Clavier et focus visible, zoom 200 % et 400 %, mouvement réduit, états interactifs du scénario (formulaire refusé, chargement…). |
| `npm run preuve <nom>` | Injecte les régressions de `tests/<nom>/regressions.cjs` dans des copies jetables : chacune doit être bloquée. |
| `npm run approbation verifier <nom>` | La variante validée et les sources de l'entrée n'ont pas changé depuis la validation. |
| `npm run decision verifier <nom>` | Une décision « ship » existe et porte sur ce livrable exact et cette approbation. |
| `npm run silhouettes <nom>` | Compare les premiers écrans des variantes en niveaux de gris sur 4 axes (composition, hiérarchie, preuve, premier geste) : au moins 3 distincts, dont la composition. |
| `npm run mouvement <nom> <id>` | Rejoue l'animation signature d'une variante (mobile tactile, bureau, mouvement réduit) : images avant/pendant/après, réponse au geste, décalages, information conservée. |
| `npm run ci` | Tout ce qui précède (hors bac à sable), pour chaque interface de `tests/`. |

**Intégration continue** : `.github/workflows/atelier.yml` lance `npm run ci` à chaque commit (un nouveau commit annule les contrôles en cours du précédent ; Chromium et les dépendances des interfaces sont mis en cache) et publie captures, rapports et pages de comparaison en artefact du commit. Dependabot (`.github/dependabot.yml`) propose chaque semaine une PR groupée pour les outils et une pour les actions : elle passe par les mêmes contrôles.

## Ce que contient le dépôt

| Dossier | Contenu |
| --- | --- |
| `entrees/` | Interfaces déposées (jamais modifiées) ; un projet avec build ajoute un `atelier.json` (modèle dans `modeles/`) |
| `approbations/` | Validations liées à une variante précise |
| `bac-a-sable/` | Variantes proposées pendant l'audit |
| `sorties/` | Versions refaites, avec `LIVRAISON.md` et `DESIGN.md` |
| `references/` | Captures, rapports Lighthouse, pages d'aperçu et de comparaison |
| `tests/` | Scénarios de non-régression de la logique métier |
| `outils/` | Scripts des contrôles |
| `modeles/` | Modèles de brief et de livraison |
| `.claude/` | Agent `expert-frontend`, skill `/refonte`, skills de design ([licences](LICENCES.md)) |

## Interfaces traitées

| Interface | État |
| --- | --- |
| `demo` (TaskFlow, HTML statique) | Livrée, cycle complet en CI : approbation liée à la variante A, 5 régressions volontaires bloquées, accessibilité mobile 83 → 100, débordement mobile 98 px → 0, WCAG 2.2 (axe) 2 violations graves → 0, relecture « ship » |
| `assistant-projet-demo` (Assistant Projet, HTML statique) | Livrée (variante A, relecture « ship ») : WCAG 2.2 (axe) 2 violations graves → 0, LCP mobile 2,0 s → 1,6 s |
| `dept-achat` (Express + SQLite + React, connexion) | Livrée (variante D « Le studio indigo », relecture « ship ») ; WCAG 2.2 (axe) 3 règles graves → 1 : reste `scrollable-region-focusable` sur une `.carte` défilante en mobile, à corriger par `/refonte dept-achat` |
| `react-app` (Frais+, React + Vite, 5 routes) | Déposée : build automatique (`atelier.json`), 19 attentes ; audit à faire |
| `cfo-landing` (Z12 AI CFO Suite) | Audit et variantes faits, en attente de validation |
