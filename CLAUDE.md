# Atelier de refonte frontend

## But

Cet atelier sert à refaire des interfaces existantes **et à en créer de nouvelles**. Trois parcours, mêmes validations et mêmes contrôles :

- **Refonte** (`/refonte`) : on dépose une interface dans `entrees/`, un agent expert l'audite, propose une direction visuelle, attend la validation, puis livre une version refaite dans `sorties/`.
- **Création** (`/creation`) : on dépose seulement un brief ; l'agent en tire un cahier des charges et un scénario, propose des directions puis des variantes, et construit l'interface neuve dans `sorties/`.
- **Inspiration** (`/inspiration`) : comme la création, avec des références (sites, vidéos, gifs) dont l'agent tire des principes et une spécification chiffrée du mouvement (mesurée avec Reanimate), jamais l'apparence.

Le parcours est déduit de `entrees/<nom>/` : une interface (`index.html` ou `atelier.json`) → refonte ; un brief et des inspirations (`inspirations/` ou `inspirations.json`) → inspiration ; un brief seul → création. La livraison est mesurée (Lighthouse, console, débordement), sa logique métier est vérifiée par un test, elle est relue par un agent indépendant et son système de design est documenté.

## Solution et travaux : deux choses séparées

- **La solution** (branche principale) : `outils/`, `.claude/`, `modeles/`, la documentation, et une seule interface d'exemple, `demo`, qui sert de banc d'essai à la chaîne complète. Rien d'autre.
- **Un travail** (la refonte d'une interface) vit sur sa propre branche **`travaux/<nom>`** : `entrees/<nom>`, `bac-a-sable/<nom>`, `sorties/<nom>`, `references/<nom>`, `tests/<nom>`, `approbations/<nom>*.json` et ses commits n'arrivent jamais sur la branche principale. `/refonte` crée la branche au début du travail.
- **Confidentialité** : séparer par branche organise, cela ne protège pas. Un travail client ne se pousse jamais sur un dépôt public : `node outils/depot.cjs verifier-prive` avant le premier envoi de `travaux/<nom>` (code 2 public, 3 invérifiable : on ne pousse pas, la branche reste locale).
- **Une amélioration de l'outil** trouvée pendant un travail se fait sur la branche principale (commit séparé), puis se récupère dans la branche du travail avec `git merge`.
- **Travaux passés** : figés sur `archives/travaux-2026-11` (non rejouée par la CI).

## Mode d'emploi

1. **Déposer** l'interface dans `entrees/<nom>/` et copier `modeles/BRIEF.md` dans `entrees/<nom>/BRIEF.md`, à remplir (même partiellement).
2. **Taper `/refonte <nom>`**. L'agent `expert-frontend` mesure l'existant (captures, Lighthouse, scénario de logique), fait la revue du code et l'audit, puis propose **2 ou 3 directions** (concept, palette avec contrastes calculés, typographie, ton, croquis de composition, idée d'animation), sans rien coder. Il s'arrête : c'est le **point de validation 1**. La page `references/<nom>/directions.html` est publiée pour être lue sur téléphone.
3. **Choisir la direction** : `/refonte <nom> direction` (la recommandée), `/refonte <nom> direction 2`, ou avec vos ajustements (« direction 1, mais un accent vert »). Le choix est enregistré dans `approbations/<nom>-direction.json`.
4. **Les deux variantes** sont alors construites dans cette direction : deux expériences distinctes (composition, hiérarchie, preuve, premier geste), vivantes (skill `motion-site`), publiées en pages interactives. L'agent s'arrête : **point de validation 2**. Répondre :
   - `/refonte <nom> valide` → la variante recommandée et toutes les recommandations ;
   - `/refonte <nom> valide B 1B` → une autre variante ou d'autres options ;
   - `/refonte <nom> valide` + remarques libres.
5. Le circuit continue tout seul :
   1. refonte en 4 passes, un commit par passe, avec le test de logique après chaque passe ;
   2. contrôles en mobile, tablette et bureau, Lighthouse après ;
   3. relecture par `impeccable-finish-reviewer`, corrections (2 tours au plus) ;
   4. `DESIGN.md` écrit par `impeccable-documenter` ;
   5. `LIVRAISON.md` et la page de comparaison.
6. **Ouvrir `references/<nom>/comparaison.html`** dans le navigateur : curseur avant/après pour chaque taille, notes Lighthouse avant → après, contrôles.

## Créer une interface neuve : deux façons

| | **Nouveau design** (`motionsites-web-builder`) | **`/creation` et `/inspiration`** |
| --- | --- | --- |
| Pour | une page vitrine ou une landing page cinématique, vite | une interface neuve qui doit marcher (formulaires, parcours) et être livrée comme une refonte |
| Où | `creations/<nom>/` | `entrees/<nom>/` (brief) → `sorties/<nom>/` |
| Validation | la spécification (`SPEC.md`) | la direction, puis la variante (les deux points de validation) |
| Contrôles | captures, défauts éliminatoires, `motion-lint`, 10 critères | tout `npm run ci` sans « avant » : attentes du brief, régressions, WCAG 2.2, Lighthouse, seuils absolus, relecture, décision |

### Nouveau design (une page qui n'existe pas encore)

Pour une page à créer de zéro (landing page, section d'accueil, site vitrine), le skill **`motionsites-web-builder`** remplace `/refonte` : brief, 2 ou 3 exemples proches, médias, spécification chiffrée, construction, captures et corrections jusqu'à la barre de `references/review.md` (moyenne ≥ 8, aucune note sous 7), livraison.

1. Créer la branche `travaux/<nom>` ; le travail vit dans `creations/<nom>/`.
2. Si besoin, `npm run motionsites` installe les exemples et les médias (© MotionSites, version figée, jamais versionnés).
3. Demander le design (« crée une landing page pour … »). L'agent écrit `creations/<nom>/SPEC.md` et s'arrête pour validation de la spécification avant de construire (l'identité visuelle ne se décide jamais seule).
4. Boucle « regarder et corriger » : `node outils/creation.cjs creations/<nom>` (captures et défauts éliminatoires), `node outils/motion-lint.cjs creations/<nom>`, puis notation des 10 critères.

Les règles de l'atelier s'appliquent : CSS natif d'abord, guides `modern-web-guidance`, réutilisation par licence.

### `/creation` et `/inspiration`

1. **Déposer** `modeles/BRIEF-CREATION.md` dans `entrees/<nom>/BRIEF.md` et le remplir (produit, public, objectif, contenu, parcours). Pour une **inspiration**, ajouter les références : vidéos, gifs et captures dans `entrees/<nom>/inspirations/`, liens dans `entrees/<nom>/inspirations.json` (modèle `modeles/inspirations.json`), avec ce qui plaît dans chacune.
2. **Taper `/creation <nom>`** (ou `/inspiration <nom>`). L'agent écrit le cahier des charges (`references/<nom>/cahier.md` : contenu, parcours, contrat d'ids et de champs) et le scénario avec ses attentes ; en inspiration, il étudie d'abord tes références et écrit une fiche par référence (`references/<nom>/inspirations/<n>-<source>.md` : principes, et spécification chiffrée du mouvement mesurée avec Reanimate, jamais l'apparence). Puis les directions : **point de validation 1**.
3. **Choisir la direction**, puis la **variante**, exactement comme pour une refonte : `/creation <nom> direction …`, `/creation <nom> valide …` (**point de validation 2**).
4. Le circuit continue tout seul : construction en 5 passes (passe 0 « structure, contenu et logique », puis les 4 passes habituelles), contrôles de la livraison seule (pas d'avant), relecture, `DESIGN.md`, `LIVRAISON.md` (modèle `modeles/LIVRAISON-CREATION.md`) et la page de livraison.

## Arborescence

```
.
├── CLAUDE.md              ce fichier (vue d'ensemble ; les règles détaillées par dossier sont dans .claude/rules/)
├── README.md              présentation du dépôt
├── VEILLE.md              dépôts GitHub repérés, mis de côté pour plus tard
├── FEUILLE-DE-ROUTE.md    décisions sur l'évolution de l'atelier (dont le futur service en ligne)
├── LICENCES.md            licence et provenance de chaque skill
├── .mcp.json              serveur MCP chrome-devtools (contrôle visuel)
├── .nvmrc                 version de Node (22), lue aussi par GitHub Actions
├── .impeccable/config.json  configuration partagée du détecteur de design (exceptions comprises)
├── package.json           scripts npm des outils (npm run captures | lighthouse | accessibilite | logique | perimetre | apercu | serveur | comparaison)
├── skills-lock.json       registre de l'outil `skills` (hallmark, motion-design, web-design-guidelines, reanimate)
├── entrees/<nom>/         interfaces déposées + BRIEF.md, ou brief seul (création), + inspirations/ (inspiration) ; jamais modifiées par l'agent ; sur la branche principale : demo seulement
├── bac-a-sable/<nom>/     variantes proposées pendant l'audit (a = recommandée, b…) + propositions.json
├── creations/<nom>/       nouveaux designs (skill motionsites-web-builder) : SPEC.md, index.html, shots/, SOURCES.md ; sur une branche travaux/<nom>
├── sorties/<nom>/         versions refaites + LIVRAISON.md + DESIGN.md
├── references/<nom>/      captures, *-controle.json, lighthouse-*.json, apercu.html (décision), comparaison.html (livraison)
├── tests/<nom>/           scenario.cjs (attentes, pages, états), regressions.cjs (régressions volontaires à bloquer), perimetre.json (fichiers protégés, obligatoire avec serveur.cjs), serveur.cjs (facultatif : faux services, servi à TOUS les outils), exemptions.json (facultatif : contrôle de qualité écarté, avec sa raison)
├── approbations/<nom>.json  validation liée à une variante précise (empreintes)
├── modeles/               BRIEF.md (refonte), BRIEF-CREATION.md et inspirations.json (création), LIVRAISON.md et LIVRAISON-CREATION.md (remplis par l'agent)
├── outils/                captures, lighthouse, accessibilite, logique, apercu, serveur, comparaison… (.cjs) + commun.cjs
│   ├── garde-fous.cjs     garde-fous : hook git, hooks Claude Code, contrôle de branche de la CI
│   ├── git-hooks/         pre-commit et pre-merge-commit (core.hooksPath, posé par npm ci)
│   └── tests/             tests unitaires des outils (npm test, sans navigateur)
├── .github/workflows/     atelier.yml : npm test puis npm run ci à chaque commit
└── .claude/
    ├── settings.json      réglages versionnés : garde-fous.cjs (avant Edit, Write et Bash, après Bash), hooks impeccable, hook de démarrage, permissions
    ├── hooks/demarrage.sh installe les dépendances (et donc les hooks git) au début d'une session dans le cloud
    ├── rules/             règles chargées seulement quand on touche aux fichiers visés
    │   ├── communes.md    toujours chargée : règles partagées avec Mon-Dev-Z12 (source unique, copiée là-bas)
    │   ├── outils.md      outils/, package.json, CI
    │   ├── traces.md      entrees/, approbations/, decision.json : jamais à la main
    │   ├── livrables.md   sorties/, bac-a-sable/, creations/ : logique intacte, périmètre, planchers de qualité
    │   └── scenarios.md   tests/ : attentes, régressions, périmètre, exemptions
    ├── agents/
    │   ├── expert-frontend.md               audite et refait (le seul qui modifie les sorties)
    │   ├── impeccable-finish-reviewer.md    relecteur indépendant, lecture seule
    │   ├── impeccable-documenter.md         écrit DESIGN.md d'après le livrable
    │   ├── impeccable-asset-producer.md     produit des images à partir d'une maquette (au besoin)
    │   └── impeccable-manual-edit-applier.md  mode « live » d'impeccable (au besoin)
    └── skills/
        ├── refonte/             /refonte : orchestre le circuit complet d'une refonte
        ├── creation/            /creation : le même circuit pour une interface neuve (brief seul ou avec inspirations)
        ├── inspiration/         /inspiration : raccourci de /creation en mode inspiration
        ├── frontend-design/     direction esthétique (Anthropic)
        ├── hallmark/            audit et refonte de pages
        ├── impeccable/          critique de design et détecteur
        ├── motion-design/       principes de mouvement (LottieFiles)
        ├── motion-site/         CSS natif d'abord, puis GSAP, ScrollTrigger, SplitText, Lenis, React Bits, 21st.dev + règles vérifiées
        ├── modern-web-guidance/ guides du web moderne de Google Chrome (version figée) : composants, performance, accessibilité
        ├── motionsites-web-builder/  nouveau design de pages cinématiques (MotionSites) : méthode, recettes, grille de revue
        ├── reanimate/           filmer et comparer le mouvement (Bun, hors CI) : fidélité variante → refonte, mesure d'une inspiration
        ├── web-design-guidelines/  revue du code selon les règles de Vercel
        └── unslop/              retirer l'aspect « généré par IA »
```

## Règles

- **Toute demande de refonte, d'audit ou de polissage d'interface passe par `/refonte`, toute demande de nouveau design par `/creation` (ou `/inspiration` s'il part de références)**. Ces skills lancent l'agent `expert-frontend` puis le relecteur et le documenteur. Ne pas refaire ni créer une interface directement dans la conversation principale.
- **L'orchestration se fait dans la conversation principale** : un sous-agent ne peut pas en lancer un autre. C'est `/refonte` qui enchaîne `expert-frontend` → `impeccable-finish-reviewer` → `expert-frontend` (corrections) → `impeccable-documenter` → `expert-frontend` (livraison).
- **Deux points de validation, toujours** : la direction (point 1, avant tout code de variante) puis la variante (point 2, avant la refonte). L'agent ne décide jamais seul de l'identité visuelle ; toute demande de validation donne sa recommandation pour chaque décision. `outils/apercu.cjs` refuse de présenter des variantes sans direction validée.
- **La logique métier ne change jamais** : `npm run logique <nom>` doit afficher « logique métier identique » avant chaque commit de refonte. En création et en inspiration, il n'y a pas d'original : les attentes du scénario, écrites d'après le brief, sont le seul juge et doivent toutes être respectées avant chaque commit. Chaque scénario de `tests/<nom>/` contient un bloc `attentes` qui écrit en clair les parcours critiques (formulaire incomplet refusé, liens d'inscription…) : ils sont vérifiés sur l'original ET sur la refonte.
- **Le périmètre est vérifié, pas seulement écrit** : `tests/<nom>/perimetre.json` liste les fichiers protégés (services, types, accès aux données) ; `npm run perimetre <nom>` et la CI refusent toute variante ou sortie où l'un d'eux diffère de l'entrée. Obligatoire pour une interface à serveur.
- **Statuts honnêtes** : chaque contrôle vaut RÉUSSI, ÉCHEC, SANS OBJET (exempté par écrit) ou INCONNU (pas lancé). Inconnu = pas de livraison ; un rapport n'omet jamais un contrôle qui n'a pas tourné.
- **Approbation et décision traçables** : `approbations/<nom>.json` fige la variante validée (empreintes) et les sources de l'entrée (en création : le brief et les inspirations) ; `sorties/<nom>/decision.json` fige le livrable relu, le verdict de relecture et les contrôles. Une variante, une entrée ou un livrable modifiés après coup bloquent la livraison.
- **Garde-fous automatiques** (`outils/garde-fous.cjs`) : les règles ci-dessus ne dépendent pas de la mémoire de l'agent. Trois couches :
  - **hook git** (`outils/git-hooks/`, activé par `npm ci`) : refuse tout commit qui modifie, supprime ou complète une entrée déjà déposée ; qui porte hors de `travaux/<nom>` le travail d'une interface autre que `demo` (ou, sur `travaux/<nom>`, celui d'une autre) ; qui modifie la solution sur `travaux/<nom>` ; qui touche `sorties/<nom>/` ou `tests/<nom>/` sans « logique métier identique » ;
  - **hooks Claude Code** (`.claude/settings.json`) : les mêmes règles avant chaque écriture ; le refus de tout ce qui sauterait les hooks git (option qui les saute, changement de `core.hooksPath`) ou couperait les hooks des réglages ; après chaque commande, la détection d'une entrée retouchée ou d'une approbation écrite à la main ; chaque message de l'utilisateur est journalisé dans `.git/atelier/journal.jsonl` ;
  - **CI** : la branche principale et ses pull requests échouent si un travail autre que `demo` y est présent, et toute branche si `.claude/settings.json` est désarmé.
  **Une validation se prouve** : `approbation.cjs` (direction, variante, exception de logique) exige `--texte`, la réponse de l'utilisateur mot pour mot, et refuse si elle ne figure dans aucun de ses messages journalisés depuis l'étape précédente. `approbations/` n'est écrit que par cet outil. À l'approbation, le scénario est copié dans `approbations/<nom>-scenario.cjs` et la CI le rejoue : il peut être renforcé ensuite, pas affaibli. Un refus explique quoi faire ; ne jamais le contourner. Pour une manipulation voulue, l'utilisateur lance Claude Code (ou git) avec la variable d'échappement décrite en tête de `outils/garde-fous.cjs`.
- **Contrôles reproductibles** : `npm test` vérifie les outils eux-mêmes ; `npm run ci` rejoue tout (logique, captures, interactions, accessibilité WCAG 2.2 par axe-core, Lighthouse avant/après avec budgets Core Web Vitals, seuils) ; la même commande tourne dans GitHub Actions à chaque commit. Une livraison n'est terminée que si `npm run ci` passe.

## Langue

Toutes les réponses, rapports, commentaires et messages de commit sont en français.

## Notes pratiques

- **Outils** : Node 22 ou plus récent (version figée dans `.nvmrc`, exigée par `package.json`) ; `npm ci` installe Playwright et Lighthouse aux versions figées par `package-lock.json`, puis `npx playwright install chromium`. Pour une interface avec build, lancer son serveur de dev et passer `--url http://localhost:PORT` aux outils.
- **Chrome DevTools** : le serveur démarre avec `npx chrome-devtools-mcp@1.12.0` et a besoin de Chrome ; Claude Code demande d'approuver les serveurs de `.mcp.json` au premier lancement. Dans un conteneur sans écran ou en root, il ne démarre pas : les scripts de `outils/` font alors les mêmes contrôles.
- **Mesurer le mouvement d'une référence, jamais reprendre son apparence** : sur une référence tierce, Reanimate ne sert qu'à une spécification chiffrée (déclencheur, ordre, décalages, durées, courbe), d'après laquelle l'agent écrit son propre mouvement ; textes, images, logo, polices, couleurs, shaders et modèles d'un autre site ne sont jamais repris. Les règles de `motion-site` l'emportent sur la spécification.
- **Reanimate** : `bash .claude/skills/reanimate/scripts/setup.sh` une fois par poste (demande Bun ≥ 1.1, macOS ou Linux ; installe dans le dossier du skill sa propre version de Playwright, un Chromium à côté de celui de l'atelier et ffmpeg, environ 250 Mo). Ses dossiers de travail `.reanimate/` ne sont pas versionnés. La CI n'en dépend pas.
- **Réglages partagés** : `.claude/settings.json` (versionné) déclare les hooks et les permissions : les outils de l'atelier (`npm run …`, `node outils/…`) se lancent sans confirmation ; lire `.env` et forcer un push sont refusés. Les préférences personnelles vont dans `.claude/settings.local.json` (non versionné).
- **Hooks d'impeccable** (contrôle de design après chaque modification, passe complète en fin de tour) : déclarés dans `.claude/settings.json`, donc actifs sur tout poste sans réinstallation. Le moteur (23 Mo) est téléchargé et vérifié par le lanceur au premier passage. Pour les couper dans ce projet : `.claude/skills/impeccable/scripts/impeccable hooks off`. Ne pas relancer `npx impeccable install` : il les réécrirait dans `settings.local.json` et ils tourneraient deux fois.
