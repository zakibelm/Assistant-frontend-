# Atelier de refonte frontend

Un atelier pour refaire des interfaces existantes avec Claude Code. On dépose une page, un agent expert l'audite, propose deux variantes cliquables avec sa recommandation, attend votre choix, puis livre une version refaite. Chaque livraison est mesurée (Lighthouse, console, débordement), sa logique métier est vérifiée par un test, et elle est relue par un agent indépendant.

## Démarrer

Prérequis : Node 18 ou plus récent, et [Claude Code](https://code.claude.com).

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
| `npm run lighthouse <nom> avant\|apres` | Performance, accessibilité, bonnes pratiques, SEO, en mobile et bureau. |
| `npm run seuils <nom>` | Aucune note en baisse, accessibilité ≥ 95, ni débordement ni console après la refonte. |
| `npm run ci` | Tout ce qui précède, pour chaque interface de `tests/`. |

**Intégration continue** : `.github/workflows/atelier.yml` lance `npm run ci` à chaque commit et publie captures, rapports et pages de comparaison en artefact du commit.

## Ce que contient le dépôt

| Dossier | Contenu |
| --- | --- |
| `entrees/` | Interfaces déposées (jamais modifiées) |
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
| `demo` (TaskFlow, page de test) | Livrée : accessibilité mobile 83 → 100, débordement mobile 98 px → 0, logique identique, relecture « ship » |
| `cfo-landing` (Z12 AI CFO Suite) | Audit et variantes faits, en attente de validation |
