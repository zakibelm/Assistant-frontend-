# Licences des skills installés

Skills installés dans `.claude/skills/`, récupérés le 2026-11-15.

| Skill | Dossier | Source (commit) | Licence | Méthode d'installation |
| --- | --- | --- | --- | --- |
| Hallmark | `.claude/skills/hallmark` | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) (`04977e1`) | MIT | méthode du README : `npx skills add nutlope/hallmark --agent claude-code` (sans `-g`, donc dans le projet) |
| Unslop | `.claude/skills/unslop` | [heydamir/unslop](https://github.com/heydamir/unslop) (`620163e`) | CC BY 4.0 | copie du dossier `skills/unslop` (voir la note ci-dessous) |
| Impeccable | `.claude/skills/impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (`1b2aa57`) | Apache 2.0 (avec `NOTICE.md` : extraits MIT de ehmo/platform-design-skills) | méthode du README : `npx impeccable install --providers=claude --scope=project` |
| frontend-design | `.claude/skills/frontend-design` | [anthropics/skills](https://github.com/anthropics/skills) (`1780c5e`), `skills/frontend-design` seulement | Apache 2.0 (`LICENSE.txt`) | copie du dossier (le dépôt ne fournit pas d'installateur pour un seul skill) |
| Web Interface Guidelines | `.claude/skills/web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) (`1a2c79d`) ; règles figées de [vercel-labs/web-interface-guidelines](https://github.com/vercel-labs/web-interface-guidelines) (`434b7f9`) | MIT (les deux dépôts ; `LICENSE-guidelines`) | méthode du README : `npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines --agent claude-code` ; copie figée des règles dans `regles-figees.md` |
| Motion design | `.claude/skills/motion-design` | [LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill) (`f9a8a04`) | MIT | méthode du README : `npx skills add LottieFiles/motion-design-skill --agent claude-code` |
| Modern Web Guidance | `.claude/skills/modern-web-guidance` (SKILL.md seul ; guides et outil dans `node_modules/modern-web-guidance`) | [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), paquet npm `modern-web-guidance` **1.0.1** (devDependency exacte, `package-lock.json`) | Apache 2.0 (`LICENSE`, `THIRD_PARTY_NOTICES`) | `npm ci` ; SKILL.md copié et **modifié** (commandes sans `@latest`, télémétrie coupée par `DISABLE_TELEMETRY=1`), modification signalée en tête du fichier |
| MotionSites Web Builder | `.claude/skills/motionsites-web-builder` (SKILL.md, references/, scripts/) | [Motionsites-AI/claude-skill](https://github.com/Motionsites-AI/claude-skill) (`faa30d5`) | **double** : MIT pour les consignes, références et scripts (`LICENSE`) ; © MotionSites pour `examples/` et `media/` | parties MIT copiées (note de l'atelier ajoutée en tête de SKILL.md) ; `examples/` et `media/` téléchargés au même commit par `npm run motionsites`, **ignorés par git** |
| reanimate | `.claude/skills/reanimate` (SKILL.md, references/, scripts/) | [NiazMorshed2007/reanimate](https://github.com/NiazMorshed2007/reanimate) (`3f7a55a`) | MIT (`LICENSE`) | dossier `skills/reanimate` copié, note de l'atelier ajoutée en tête de SKILL.md ; dépendances (Playwright 1.64.1, ffmpeg-static, pixelmatch, pngjs) installées par `scripts/setup.sh` avec Bun, figées par `bun.lock`, **ignorées par git** |

Le fichier de licence de chaque dépôt est copié dans le dossier du skill (`LICENSE` ou `LICENSE.txt`).

## Obligations à respecter

- **Unslop (CC BY 4.0)** : usage, modification et partage libres, y compris commercial, à condition de créditer Damir Sokolovsky ([@heydamir](https://x.com/heydamir)) avec un lien vers https://github.com/heydamir/unslop.
- **MotionSites** : partie MIT, garder la mention de copyright et `LICENSE`. Partie © MotionSites (exemples et médias) : utilisable pour construire des sites, y compris pour des clients, **ni revente ni redistribution** ; c'est pourquoi elle n'est jamais versionnée ici (`.gitignore`, test `outils/tests/motionsites.test.cjs`).
- **Modern Web Guidance (Apache 2.0)** : garder `LICENSE` et `THIRD_PARTY_NOTICES`, signaler les modifications (fait en tête de `SKILL.md`). Télémétrie vers Google coupée partout dans l'atelier (`DISABLE_TELEMETRY=1`).
- **Impeccable et frontend-design (Apache 2.0)** : garder les fichiers de licence et `NOTICE.md`, et signaler les modifications apportées aux fichiers.
- **Hallmark, Motion design, Web Interface Guidelines et Reanimate (MIT)** : garder la mention de copyright et la licence.
- **Photos de Hallmark** : `hallmark/scripts/photos.json` pointe vers des photos de Wikimedia Commons, chacune avec sa propre licence (CC0, domaine public, CC BY, CC BY-SA). Toute photo utilisée doit être créditée sur la page.

## Notes d'installation

- **Unslop** : le README recommande une installation en plugin (`claude plugin install unslop@heydamir --scope project`), ce qui ne place rien dans `.claude/skills/`. Comme l'atelier demande des skills dans le projet, le dossier `skills/unslop` a été copié. Si le plugin est installé un jour, supprimer cette copie : sinon `/unslop` lance la copie au lieu du plugin.
- **Impeccable** : l'installateur a aussi ajouté 4 sous-agents (`.claude/agents/impeccable-*.md`) et des hooks de contrôle de design, déplacés depuis dans `.claude/settings.json` (versionné, partagé) ; la configuration du détecteur est dans `.impeccable/config.json`. Son moteur binaire (`scripts/bin/`, 23 Mo) est ignoré par git ; le lanceur `scripts/impeccable` le retélécharge et vérifie sa somme de contrôle. Pour le remettre à jour : `npx impeccable update`.
- **Hallmark et Motion design** : l'outil `skills` tient un registre dans `skills-lock.json` (source et empreinte de chaque skill), versionné pour pouvoir réinstaller les mêmes versions.

## Références lues, non installées

Sources consultées par l'agent sans être installées comme skill ni ajoutées en dépendance.

| Source | Usage dans l'atelier | Licence | Obligation |
| --- | --- | --- | --- |
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (`fcc7028`, 84 entrées) | `DESIGN.md` de référence nommé dans un brief : copié dans `references/<nom>/design-md-reference.md`, lu avant les directions | MIT | garder en tête de la copie la source, le commit et « Licence MIT, © VoltAgent ». Les fichiers décrivent des marques tierces : on en reprend des principes, jamais les couleurs, polices propriétaires, logos ou textes. |
