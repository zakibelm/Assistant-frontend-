# Atelier de refonte frontend

## But

Cet atelier sert à refaire des interfaces existantes. On dépose une interface dans `entrees/`, un agent expert l'audite, propose une direction visuelle, attend la validation, puis livre une version refaite dans `sorties/`, vérifiée en mobile, tablette et bureau.

## Arborescence

```
.
├── CLAUDE.md              ce fichier
├── LICENCES.md            licence et provenance de chaque skill
├── .mcp.json              serveur MCP chrome-devtools (contrôle visuel)
├── skills-lock.json       registre de l'outil `skills` (hallmark, motion-design)
├── entrees/               interfaces déposées, une par dossier (jamais modifiées)
├── sorties/               versions refaites, même nom de dossier que dans entrees/
├── references/            captures (avant / après) et inspirations
└── .claude/
    ├── agents/
    │   ├── expert-frontend.md   l'agent de refonte
    │   └── impeccable-*.md      sous-agents installés par impeccable
    └── skills/
        ├── frontend-design/     direction esthétique (Anthropic)
        ├── hallmark/            audit et refonte de pages
        ├── impeccable/          critique de design et détecteur
        ├── motion-design/       principes de mouvement (LottieFiles)
        └── unslop/              retirer l'aspect « généré par IA »
```

## Règle

**Toute demande de refonte, d'audit ou de polissage d'interface passe par l'agent `expert-frontend`** (`.claude/agents/expert-frontend.md`). Ne pas refaire une interface directement dans la conversation principale : lancer l'agent sur le dossier concerné de `entrees/`.

L'agent suit sa méthode : stack détectée et conservée, audit sans modification (5 défauts majeurs et une direction visuelle), **validation de l'utilisateur**, refonte par passes (un commit par passe), vérification avec Chrome DevTools, livraison dans `sorties/`.

## Langue

Toutes les réponses, rapports, commentaires et messages de commit sont en français.

## Notes pratiques

- Le serveur chrome-devtools démarre avec `npx chrome-devtools-mcp@latest` ; il faut Chrome (ou Chromium) sur la machine. Claude Code demande d'approuver les serveurs de `.mcp.json` au premier lancement.
- Les hooks d'impeccable (contrôle de design après chaque modification) sont dans `.claude/settings.local.json`, fichier personnel non versionné. Sur un nouveau poste, relancer `npx impeccable install --providers=claude --scope=project` pour les réinstaller.
