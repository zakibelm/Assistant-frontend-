# Atelier de refonte frontend

## But

Cet atelier sert à refaire des interfaces existantes. On dépose une interface dans `entrees/`, un agent expert l'audite, propose une direction visuelle, attend la validation, puis livre une version refaite dans `sorties/`. La livraison est mesurée (Lighthouse, console, débordement), sa logique métier est vérifiée par un test, elle est relue par un agent indépendant et son système de design est documenté.

## Mode d'emploi

1. **Déposer** l'interface dans `entrees/<nom>/` et copier `modeles/BRIEF.md` dans `entrees/<nom>/BRIEF.md`, à remplir (même partiellement).
2. **Taper `/refonte <nom>`**. L'agent `expert-frontend` mesure l'existant (captures, Lighthouse, scénario de logique), fait l'audit (5 défauts majeurs, direction visuelle, questions) et s'arrête.
3. **Répondre** : `/refonte <nom> valide`, avec vos ajustements éventuels (« accent bleu », « ne touche pas aux textes »…).
4. Le circuit continue tout seul :
   1. refonte en 4 passes, un commit par passe, avec le test de logique après chaque passe ;
   2. contrôles en mobile, tablette et bureau, Lighthouse après ;
   3. relecture par `impeccable-finish-reviewer`, corrections (2 tours au plus) ;
   4. `DESIGN.md` écrit par `impeccable-documenter` ;
   5. `LIVRAISON.md` et la page de comparaison.
5. **Ouvrir `references/<nom>/comparaison.html`** dans le navigateur : curseur avant/après pour chaque taille, notes Lighthouse avant → après, contrôles.

## Arborescence

```
.
├── CLAUDE.md              ce fichier
├── LICENCES.md            licence et provenance de chaque skill
├── .mcp.json              serveur MCP chrome-devtools (contrôle visuel)
├── package.json           scripts npm des outils (npm run captures | lighthouse | logique | comparaison)
├── skills-lock.json       registre de l'outil `skills` (hallmark, motion-design)
├── entrees/<nom>/         interfaces déposées + BRIEF.md (jamais modifiées par l'agent)
├── sorties/<nom>/         versions refaites + LIVRAISON.md + DESIGN.md
├── references/<nom>/      captures avant/après, *-controle.json, lighthouse-*.json, comparaison.html
├── tests/<nom>/           scenario.cjs : test de non-régression de la logique métier
├── modeles/               BRIEF.md (à remplir au dépôt), LIVRAISON.md (rempli par l'agent)
├── outils/                captures.cjs, lighthouse.cjs, logique.cjs, comparaison.cjs, commun.cjs
└── .claude/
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
        └── unslop/              retirer l'aspect « généré par IA »
```

## Règles

- **Toute demande de refonte, d'audit ou de polissage d'interface passe par `/refonte`**, qui lance l'agent `expert-frontend` puis le relecteur et le documenteur. Ne pas refaire une interface directement dans la conversation principale.
- **L'orchestration se fait dans la conversation principale** : un sous-agent ne peut pas en lancer un autre. C'est `/refonte` qui enchaîne `expert-frontend` → `impeccable-finish-reviewer` → `expert-frontend` (corrections) → `impeccable-documenter` → `expert-frontend` (livraison).
- **Rien ne se modifie avant la validation de l'utilisateur.**
- **La logique métier ne change jamais** : `npm run logique <nom>` doit afficher « logique métier identique » avant chaque commit de refonte.

## Langue

Toutes les réponses, rapports, commentaires et messages de commit sont en français.

## Notes pratiques

- **Outils** : Node 18 ou plus récent et Playwright (`npm install` puis `npx playwright install chromium` sur un nouveau poste). Lighthouse est lancé par `npx` au premier usage. Pour une interface avec build, lancer son serveur de dev et passer `--url http://localhost:PORT` aux outils.
- **Chrome DevTools** : le serveur démarre avec `npx chrome-devtools-mcp@latest` et a besoin de Chrome ; Claude Code demande d'approuver les serveurs de `.mcp.json` au premier lancement. Dans un conteneur sans écran ou en root, il ne démarre pas : les scripts de `outils/` font alors les mêmes contrôles.
- **Hooks d'impeccable** (contrôle de design après chaque modification) : ils sont dans `.claude/settings.local.json`, fichier personnel non versionné. Sur un nouveau poste, relancer `npx impeccable install --providers=claude --scope=project`.
