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

Le fichier de licence de chaque dépôt est copié dans le dossier du skill (`LICENSE` ou `LICENSE.txt`).

## Obligations à respecter

- **Unslop (CC BY 4.0)** : usage, modification et partage libres, y compris commercial, à condition de créditer Damir Sokolovsky ([@heydamir](https://x.com/heydamir)) avec un lien vers https://github.com/heydamir/unslop.
- **Impeccable et frontend-design (Apache 2.0)** : garder les fichiers de licence et `NOTICE.md`, et signaler les modifications apportées aux fichiers.
- **Hallmark, Motion design et Web Interface Guidelines (MIT)** : garder la mention de copyright et la licence.
- **Photos de Hallmark** : `hallmark/scripts/photos.json` pointe vers des photos de Wikimedia Commons, chacune avec sa propre licence (CC0, domaine public, CC BY, CC BY-SA). Toute photo utilisée doit être créditée sur la page.

## Notes d'installation

- **Unslop** : le README recommande une installation en plugin (`claude plugin install unslop@heydamir --scope project`), ce qui ne place rien dans `.claude/skills/`. Comme l'atelier demande des skills dans le projet, le dossier `skills/unslop` a été copié. Si le plugin est installé un jour, supprimer cette copie : sinon `/unslop` lance la copie au lieu du plugin.
- **Impeccable** : l'installateur a aussi ajouté 4 sous-agents (`.claude/agents/impeccable-*.md`) et des hooks de contrôle de design dans `.claude/settings.local.json` (fichier personnel, non versionné). Son moteur binaire (`scripts/bin/`, 23 Mo) est ignoré par git ; le lanceur `scripts/impeccable` le retélécharge et vérifie sa somme de contrôle. Pour le remettre à jour : `npx impeccable update`.
- **Hallmark et Motion design** : l'outil `skills` tient un registre dans `skills-lock.json` (source et empreinte de chaque skill), versionné pour pouvoir réinstaller les mêmes versions.

## Idées reprises sans copier de skill

Ces règles ont été réécrites à notre manière, sans reprendre le texte d'origine. Elles sont notées ici par honnêteté.

- **Questions d'admission du brief** (provenance des visiteurs, hésitations, preuves, garanties), **espaces réservés au lieu de preuves inventées** et **rayons imbriqués** : inspirés de `landing-page-design` de [elayadesign/ai-design-skills](https://github.com/elayadesign/ai-design-skills) (MIT), lui-même adapté en partie de [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) (MIT). Réécrits dans `modeles/BRIEF.md` et `.claude/agents/expert-frontend.md`.
