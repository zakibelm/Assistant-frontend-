# Atelier de refonte frontend

## But

Cet atelier sert à refaire des interfaces existantes. On dépose une interface dans `entrees/`, un agent expert l'audite, propose une direction visuelle, attend la validation, puis livre une version refaite dans `sorties/`. La livraison est mesurée (Lighthouse, console, débordement), sa logique métier est vérifiée par un test, elle est relue par un agent indépendant et son système de design est documenté.

## Solution et travaux : deux choses séparées

- **La solution** (branche principale) : `outils/`, `.claude/`, `modeles/`, la documentation, et une seule interface d'exemple, `demo`, qui sert de banc d'essai à la chaîne complète. Rien d'autre.
- **Un travail** (la refonte d'une interface) vit sur sa propre branche **`travaux/<nom>`** : `entrees/<nom>`, `bac-a-sable/<nom>`, `sorties/<nom>`, `references/<nom>`, `tests/<nom>`, `approbations/<nom>*.json` et ses commits n'arrivent jamais sur la branche principale. `/refonte` crée la branche au début du travail.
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

## Arborescence

```
.
├── CLAUDE.md              ce fichier
├── VEILLE.md              dépôts GitHub repérés, mis de côté pour plus tard
├── LICENCES.md            licence et provenance de chaque skill
├── .mcp.json              serveur MCP chrome-devtools (contrôle visuel)
├── package.json           scripts npm des outils (npm run captures | lighthouse | accessibilite | logique | apercu | serveur | comparaison)
├── skills-lock.json       registre de l'outil `skills` (hallmark, motion-design)
├── entrees/<nom>/         interfaces déposées + BRIEF.md (jamais modifiées par l'agent) ; sur la branche principale : demo seulement
├── bac-a-sable/<nom>/     variantes proposées pendant l'audit (a = recommandée, b…) + propositions.json
├── sorties/<nom>/         versions refaites + LIVRAISON.md + DESIGN.md
├── references/<nom>/      captures, *-controle.json, lighthouse-*.json, apercu.html (décision), comparaison.html (livraison)
├── tests/<nom>/           scenario.cjs (attentes, pages, états) et regressions.cjs (régressions volontaires à bloquer)
├── approbations/<nom>.json  validation liée à une variante précise (empreintes)
├── modeles/               BRIEF.md (à remplir au dépôt), LIVRAISON.md (rempli par l'agent)
├── outils/                captures, lighthouse, accessibilite, logique, apercu, serveur, comparaison… (.cjs) + commun.cjs
│   ├── garde-fous.cjs     garde-fous : hook git, hooks Claude Code, contrôle de branche de la CI
│   ├── git-hooks/         pre-commit et pre-merge-commit (core.hooksPath, posé par npm ci)
│   └── tests/             tests unitaires des outils (npm test, sans navigateur)
└── .claude/
    ├── settings.json      réglages versionnés : outils/garde-fous.cjs avant Edit, Write et Bash, et après Bash
    ├── agents/
    │   ├── expert-frontend.md               audite et refait (le seul qui modifie les sorties)
    │   ├── impeccable-finish-reviewer.md    relecteur indépendant, lecture seule
    │   ├── impeccable-documenter.md         écrit DESIGN.md d'après le livrable
    │   ├── impeccable-asset-producer.md     produit des images à partir d'une maquette (au besoin)
    │   └── impeccable-manual-edit-applier.md  mode « live » d'impeccable (au besoin)
    └── skills/
        ├── refonte/             /refonte : orchestre le circuit complet
        ├── frontend-design/     direction esthétique (Anthropic)
        ├── hallmark/            audit et refonte de pages
        ├── impeccable/          critique de design et détecteur
        ├── motion-design/       principes de mouvement (LottieFiles)
        ├── motion-site/         GSAP, ScrollTrigger, SplitText, Lenis, React Bits, 21st.dev + règles vérifiées
        ├── web-design-guidelines/  revue du code selon les règles de Vercel
        └── unslop/              retirer l'aspect « généré par IA »
```

## Règles

- **Toute demande de refonte, d'audit ou de polissage d'interface passe par `/refonte`**, qui lance l'agent `expert-frontend` puis le relecteur et le documenteur. Ne pas refaire une interface directement dans la conversation principale.
- **L'orchestration se fait dans la conversation principale** : un sous-agent ne peut pas en lancer un autre. C'est `/refonte` qui enchaîne `expert-frontend` → `impeccable-finish-reviewer` → `expert-frontend` (corrections) → `impeccable-documenter` → `expert-frontend` (livraison).
- **Deux points de validation, toujours** : la direction (point 1, avant tout code de variante) puis la variante (point 2, avant la refonte). L'agent ne décide jamais seul de l'identité visuelle ; toute demande de validation donne sa recommandation pour chaque décision. `outils/apercu.cjs` refuse de présenter des variantes sans direction validée.
- **La logique métier ne change jamais** : `npm run logique <nom>` doit afficher « logique métier identique » avant chaque commit de refonte. Chaque scénario de `tests/<nom>/` contient un bloc `attentes` qui écrit en clair les parcours critiques (formulaire incomplet refusé, liens d'inscription…) : ils sont vérifiés sur l'original ET sur la refonte.
- **Approbation et décision traçables** : `approbations/<nom>.json` fige la variante validée (empreintes) et les sources de l'entrée ; `sorties/<nom>/decision.json` fige le livrable relu, le verdict de relecture et les contrôles. Une variante, une entrée ou un livrable modifiés après coup bloquent la livraison.
- **Garde-fous automatiques** (`outils/garde-fous.cjs`) : les règles ci-dessus ne dépendent pas de la mémoire de l'agent. Trois couches :
  - **hook git** (`outils/git-hooks/`, activé par `npm ci`) : refuse tout commit qui modifie, supprime ou complète une entrée déjà déposée ; qui porte hors de `travaux/<nom>` le travail d'une interface autre que `demo` (ou, sur `travaux/<nom>`, celui d'une autre) ; qui modifie la solution sur `travaux/<nom>` ; qui touche `sorties/<nom>/` ou `tests/<nom>/` sans « logique métier identique » ;
  - **hooks Claude Code** (`.claude/settings.json`) : les mêmes règles avant chaque écriture ; le refus de tout ce qui sauterait les hooks git (option qui les saute, changement de `core.hooksPath`) ou couperait les hooks des réglages ; après chaque commande, la détection d'une entrée retouchée ou d'une approbation écrite à la main ; chaque message de l'utilisateur est journalisé dans `.git/atelier/journal.jsonl` ;
  - **CI** : la branche principale et ses pull requests échouent si un travail autre que `demo` y est présent, et toute branche si `.claude/settings.json` est désarmé.
  **Une validation se prouve** : `approbation.cjs` (direction, variante, exception de logique) exige `--texte`, la réponse de l'utilisateur mot pour mot, et refuse si elle ne figure dans aucun de ses messages journalisés depuis l'étape précédente. `approbations/` n'est écrit que par cet outil. À l'approbation, le scénario est copié dans `approbations/<nom>-scenario.cjs` et la CI le rejoue : il peut être renforcé ensuite, pas affaibli. Un refus explique quoi faire ; ne jamais le contourner. Pour une manipulation voulue, l'utilisateur lance Claude Code (ou git) avec la variable d'échappement décrite en tête de `outils/garde-fous.cjs`.
- **Contrôles reproductibles** : `npm test` vérifie les outils eux-mêmes ; `npm run ci` rejoue tout (logique, captures, interactions, accessibilité WCAG 2.2 par axe-core, Lighthouse avant/après avec budgets Core Web Vitals, seuils) ; la même commande tourne dans GitHub Actions à chaque commit. Une livraison n'est terminée que si `npm run ci` passe.

## Langue

Toutes les réponses, rapports, commentaires et messages de commit sont en français.

## Notes pratiques

- **Outils** : Node 18 ou plus récent ; `npm ci` installe Playwright et Lighthouse aux versions figées par `package-lock.json`, puis `npx playwright install chromium`. Pour une interface avec build, lancer son serveur de dev et passer `--url http://localhost:PORT` aux outils.
- **Chrome DevTools** : le serveur démarre avec `npx chrome-devtools-mcp@1.12.0` et a besoin de Chrome ; Claude Code demande d'approuver les serveurs de `.mcp.json` au premier lancement. Dans un conteneur sans écran ou en root, il ne démarre pas : les scripts de `outils/` font alors les mêmes contrôles.
- **Hooks d'impeccable** (contrôle de design après chaque modification) : ils sont dans `.claude/settings.local.json`, fichier personnel non versionné. Sur un nouveau poste, relancer `npx impeccable install --providers=claude --scope=project`.
