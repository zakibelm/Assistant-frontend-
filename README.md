# Atelier de refonte frontend

Un atelier pour refaire des interfaces existantes, ou en créer de nouvelles, avec Claude Code. On dépose une page (ou seulement un brief, avec des inspirations si on veut), un agent expert l'étudie, propose des directions puis deux variantes cliquables avec sa recommandation, attend votre choix, puis livre l'interface. Chaque livraison est mesurée (Lighthouse, console, débordement), sa logique métier est vérifiée par un test, et elle est relue par un agent indépendant.

## Démarrer

Prérequis : Node 22 (version exacte dans `.nvmrc`), et [Claude Code](https://code.claude.com).

```bash
git clone <ce dépôt> && cd Assistant-frontend-
npm ci                                  # versions figées par package-lock.json
npx playwright install chromium         # navigateur des contrôles
npm test                                # tests unitaires des outils
npm run ci                              # rejoue tous les contrôles : doit afficher « Tout passe. »
```

Puis, dans Claude Code, à la racine du dépôt :

1. Déposez l'interface dans `entrees/<nom>/` et copiez `modeles/BRIEF.md` dans `entrees/<nom>/BRIEF.md`.
2. Tapez `/refonte <nom>`. L'agent mesure la page, l'audite et construit deux variantes dans `bac-a-sable/<nom>/`.
3. Regardez les variantes : `npm run serveur <nom>`, puis http://localhost:4173.
4. Validez : `/refonte <nom> valide` (toutes les recommandations), `/refonte <nom> valide B 2A`, ou avec vos remarques.
5. À la fin : `npm run serveur <nom>`, puis ouvrez `/references/<nom>/comparaison.html` (curseur avant/après, notes Lighthouse).

**Une interface neuve ?** Copiez `modeles/BRIEF-CREATION.md` dans `entrees/<nom>/BRIEF.md` (sans `index.html`) et tapez `/creation <nom>`. Pour partir de références (sites, vidéos, gifs), déposez-les dans `entrees/<nom>/inspirations/` ou listez-les dans `entrees/<nom>/inspirations.json`, puis tapez `/inspiration <nom>` : l'agent en tire des principes et mesure leur mouvement avec [Reanimate](https://github.com/NiazMorshed2007/reanimate) (`bash .claude/skills/reanimate/scripts/setup.sh` une fois, demande [Bun](https://bun.sh)) pour écrire le sien, jamais leur apparence. Pour une simple page vitrine cinématique, le parcours « Nouveau design » (skill `motionsites-web-builder`, dossier `creations/`) reste plus rapide. Mêmes validations, mêmes contrôles, sans « avant » : seuils absolus et attentes du brief.

Le mode d'emploi détaillé et les règles sont dans [`CLAUDE.md`](CLAUDE.md).

## Solution et travaux

Ce dépôt est **l'outil**. Sa branche principale ne contient que l'atelier (outils, agents, skills, modèles) et une interface d'exemple, `demo`, qui prouve en CI que toute la chaîne fonctionne.

Chaque refonte réalisée avec l'atelier est **un travail**, sur sa propre branche `travaux/<nom>` (créée par `/refonte`) : l'interface déposée, les variantes, la livraison et les mesures y restent et ne sont jamais fusionnées dans la solution. Les travaux antérieurs à cette séparation sont figés sur la branche `archives/travaux-2026-11`.

## Les contrôles

| Commande | Ce qu'elle vérifie |
| --- | --- |
| `npm run logique <nom>` | Les **attentes** du scénario `tests/<nom>/scenario.cjs` (ex. « un formulaire incomplet est refusé ») sur l'original et la refonte, puis l'égalité des observations avant/après. En création : les attentes seules, sur la livraison (ou une variante avec `--url-apres`). |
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
| `npm run creation -- creations/<nom>` | Nouveau design : captures bureau, mobile et premier affichage, avec défauts éliminatoires (console, requêtes, débordement, médias). Code 2 si l'un est trouvé. |
| `npm run motionsites` | Installe les exemples et médias MotionSites (© MotionSites, version figée, ignorés par git). |
| `npm run modernite <nom>` | Code web ancien dans l'original et la refonte (Modern Web Guidance, `legacy-scan`, version figée, télémétrie coupée). Constat non bloquant, noté dans `ci.json` : signale ce que la refonte ajoute d'ancien. |
| `npm run diagnostic` | Vérifie l'environnement avant tout contrôle : Node, dépendances aux versions figées, Chromium, port local, écriture. Lancé en tête de `npm run ci`. |
| `npm run ci` | Tout ce qui précède (hors bac à sable), pour chaque interface de `tests/` ou de `sorties/`. Refuse une sortie sans scénario, une livraison sans `regressions.cjs` ou sans livrable, et une page de comparaison qui n'a pas pu être produite. Chaque échec est classé (livraison, fonctionnel, qualité, environnement) avec l'action à faire ; une étape a 15 min au plus (`ATELIER_DELAI_ETAPE`). Un contrôle de qualité ne s'écarte que par `tests/<nom>/exemptions.json` (`{ "lighthouse": "raison" }`) ; logique, approbation, régressions, décision et comparaison ne s'exemptent jamais. |
| `npm test` | Tests unitaires des outils eux-mêmes (arguments, empreintes, règles des seuils), sans navigateur. |

**Intégration continue** : `.github/workflows/atelier.yml` lance `npm run ci` à chaque commit (un nouveau commit annule les contrôles en cours du précédent ; Chromium et les dépendances des interfaces sont mis en cache) et, si un contrôle échoue, publie captures, rapports et pages de comparaison en artefact du commit (conservés 7 jours). Dependabot (`.github/dependabot.yml`) propose chaque semaine une PR groupée pour les outils et une pour les actions : elle passe par les mêmes contrôles.

## Ce que contient le dépôt

| Dossier | Contenu |
| --- | --- |
| `entrees/` | Interfaces déposées (jamais modifiées) ; un projet avec build ajoute un `atelier.json` (modèle dans `modeles/`). Sur la branche principale : `demo` seulement |
| `approbations/` | Validations liées à une variante précise |
| `bac-a-sable/` | Variantes proposées pendant l'audit |
| `sorties/` | Versions refaites, avec `LIVRAISON.md` et `DESIGN.md` |
| `references/` | Captures, rapports Lighthouse, pages d'aperçu et de comparaison |
| `tests/` | Scénarios de non-régression de la logique métier |
| `outils/` | Scripts des contrôles, et leurs tests unitaires dans `outils/tests/` |
| `modeles/` | Modèles de brief et de livraison |
| `.claude/` | Agent `expert-frontend`, skill `/refonte`, skills de design ([licences](LICENCES.md)) |
