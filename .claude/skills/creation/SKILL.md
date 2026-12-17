---
name: creation
description: Lance le circuit complet de création d'une interface neuve à partir d'un brief (entrees/<nom>/BRIEF.md seul) ou d'un brief et d'inspirations (sites, vidéos, gifs dans entrees/<nom>/inspirations/ ou inspirations.json) - analyse, directions, variantes, puis construction, contrôles, relecture indépendante et documentation, avec les mêmes deux points de validation que /refonte. À utiliser quand l'utilisateur tape /creation ou /inspiration, ou demande un nouveau design sans interface existante.
argument-hint: "<nom> | <nom> direction [choix] | <nom> valide [ajustements]"
---

# /creation : créer une interface neuve (création ou inspiration)

Même chef d'orchestre que `/refonte` (lis `.claude/skills/refonte/SKILL.md` : tout ce qui n'est pas changé ici s'applique tel quel, garde-fous compris), pour un travail **sans interface d'origine**. Ce skill s'exécute dans la **conversation principale** et délègue tout le design à `expert-frontend`.

Arguments : `$ARGUMENTS` (mêmes formes que `/refonte` : `<nom>`, `<nom> direction …`, `<nom> valide …`, `<nom> variante …`).

## Le mode est déduit du dépôt

`node -e "console.log(require('./outils/commun.cjs').modeDe('<nom>'))"` :

| Ce que contient `entrees/<nom>/` | Mode | Circuit |
| --- | --- | --- |
| `index.html` ou `atelier.json` (une interface existe) | `refonte` | **`/refonte <nom>`** : dis-le en une ligne et bascule dessus. |
| `BRIEF.md` + `inspirations/` ou `inspirations.json` | `inspiration` | ce skill, avec l'étape « Inspirations » |
| `BRIEF.md` seul | `creation` | ce skill |

Le brief se copie depuis `modeles/BRIEF-CREATION.md`, les liens d'inspiration depuis `modeles/inspirations.json`. Sans brief, arrête-toi et demande-le : une création ne part pas de rien (au minimum : le produit, le public, l'objectif de la page).

**Une création = une branche `travaux/<nom>`**, exactement comme une refonte (voir `/refonte`), avec la même règle de confidentialité : `node outils/depot.cjs verifier-prive` avant le premier envoi, jamais de travail client sur un dépôt public.

## Ce qui change par rapport à `/refonte`

- **Pas d'« avant »** : ni captures, ni Lighthouse, ni axe-core, ni interactions de l'original. Les outils le savent : `logique.cjs` ne vérifie que les **attentes**, `ci.cjs` ne mesure que la sortie, `seuils.cjs` applique des seuils absolus, `comparaison.cjs` montre la livraison seule, `apercu.cjs` et `silhouettes.cjs` n'ont pas de colonne « Original ».
- **Le contrat remplace l'original** : `references/<nom>/cahier.md` (contenu, parcours, pages, états, ids et `name` stables) et `tests/<nom>/scenario.cjs` (attentes écrites d'après le brief) fixent ce que toute variante et la livraison doivent faire.
- **L'approbation fige aussi le brief et les inspirations** : un brief réécrit après la validation bloque la livraison (nouvelle validation).
- **Construction au lieu de copie** : `sorties/<nom>/` part de zéro, en 5 passes (passe 0 « structure, contenu et logique », puis les 4 passes habituelles).

## Phase 1 : analyse, inspirations et directions (point de validation 1)

1. Lance **`expert-frontend`** : « Phase ANALYSE, mode `<creation|inspiration>`, sur `entrees/<nom>/`. Applique la section « Modes création et inspiration » de ta méthode : cahier des charges, scénario avec attentes, inspirations (mode inspiration), puis les **directions** (`directions.json` + `node outils/directions.cjs <nom>`). Ne code aucune variante. Arrête-toi au point 1 et rends la section « Les directions / Ma recommandation / Décisions à prendre / Pour valider » (avec `/creation` à la place de `/refonte`). »
2. **Vérifie toi-même** :
   - `references/<nom>/cahier.md` existe et liste contenu, parcours, pages, états et les ids / `name` du contrat ;
   - `tests/<nom>/scenario.cjs` existe et a un bloc `attentes` non vide ;
   - mode inspiration : chaque référence de l'utilisateur a sa fiche `references/<nom>/inspirations/<n>-<source>.md` avec « repris / pas repris », et une spécification chiffrée pour chaque `reprendre: "mouvement"` (ou la raison pour laquelle elle n'a pas pu être capturée) ;
   - `node outils/directions.cjs <nom>` passe, et aucune variante n'a été créée.
3. Publie `directions.html` comme `/refonte` (étape 3) et **arrête-toi**.

## Phase 1 bis : variantes (point de validation 2)

Comme `/refonte`, avec `/creation <nom> direction …` pour enregistrer la direction. Dans le message à `expert-frontend`, précise « mode `<creation|inspiration>` : variantes construites de zéro d'après le cahier ; chaque variante passe `node outils/logique.cjs <nom> --url-apres <url de la variante>` ». Vérifications identiques à `/refonte`, plus :

- `node outils/logique.cjs <nom> --url-apres <url>` passe pour chaque variante (servir la variante : `node -e "require('./outils/commun.cjs').servir(require('path').resolve('bac-a-sable/<nom>/<id>')).then(s=>console.log(s.url))"`, ou `node outils/serveur.cjs <nom>`) ;
- mode inspiration : chaque mouvement tiré d'une référence est écrit d'après sa spécification (pas recopié), cité dans `propositions.json › references`, et la variante passe `motion-lint` et `mouvement.cjs`.

## Phase 2 : construction, contrôle, relecture, documentation

Comme `/refonte`, avec ces différences :

1. Message à `expert-frontend` : « Phase CONSTRUCTION, mode `<creation|inspiration>`, sur `<nom>`. Validation, mot pour mot : … Applique les étapes d') et e) de la section « Modes création et inspiration » jusqu'au contrôle inclus, sans écrire LIVRAISON.md. »
2. Relecteur : donne-lui le brief, `references/<nom>/cahier.md` et, en inspiration, les fiches `references/<nom>/inspirations/`. Ajoute : « Création sans original : ne compte pas l'absence d'avant/après comme défaut ; juge la fidélité au brief, au cahier et à la direction validée. En inspiration, signale toute reprise de l'apparence d'une référence (textes, images, logo, polices, couleurs) : seuls le mouvement et les principes peuvent être repris. »
3. Livraison : `sorties/<nom>/LIVRAISON.md` d'après `modeles/LIVRAISON-CREATION.md`, commit `creation(<nom>): livraison`. Les commits du travail s'écrivent `creation(<nom>): …`.
4. Rapport final : notes Lighthouse de la livraison (pas d'avant), attentes du brief respectées, disposition du relecteur, inspirations reprises (et ce qui ne l'a pas été), paquets ajoutés, points restants, chemin de `references/<nom>/comparaison.html`.

## Garde-fous propres à la création

- Jamais de lorem ipsum ni de faux chiffres présentés comme vrais : un texte manquant se rédige d'après le brief (et se signale comme proposition), une donnée inventée est marquée comme exemple.
- **Inspiration ≠ copie** : d'une référence, on tire des principes (composition, rythme, hiérarchie) et une spécification chiffrée du mouvement (Reanimate, usage 2 : voir la note en tête de son SKILL.md), d'après laquelle on écrit notre propre mouvement ; jamais ses textes, images, logo, polices, couleurs, shaders ni modèles.
- **Création ou « Nouveau design » ?** Pour une simple page vitrine cinématique, sans parcours à vérifier, le parcours « Nouveau design » (skill `motionsites-web-builder`, `creations/<nom>/`) est plus rapide : propose-le en une ligne si le brief ne décrit aucun parcours.
