---
name: refonte
description: Lance le circuit complet de refonte d'une interface déposée dans entrees/<nom> - audit par l'agent expert-frontend, puis, après validation, refonte, contrôles, relecture indépendante et documentation. À utiliser quand l'utilisateur tape /refonte, ou demande d'auditer, refaire ou polir une interface de entrees/.
argument-hint: "<nom> | <nom> valide [ajustements]"
---

# /refonte : chef d'orchestre de l'atelier

Ce skill s'exécute dans la **conversation principale**, parce qu'un sous-agent ne peut pas en lancer un autre. Il enchaîne les agents et les outils dans le bon ordre. Ne fais jamais toi-même le travail de design : tu délègues à `expert-frontend` et tu rapportes.

Arguments : `$ARGUMENTS`

- `/refonte <nom>` → **phase 1, audit**.
- `/refonte <nom> valide …` (ou l'utilisateur répond « validé », « go », ajuste la direction…) → **phase 2, refonte**. Tout ce qui suit `valide` est un ajustement à transmettre tel quel.
- Sans nom : liste les dossiers de `entrees/` et demande lequel traiter.

Avant tout : vérifie que `entrees/<nom>/` existe. S'il n'a pas de `BRIEF.md`, dis-le en une ligne (modèle : `modeles/BRIEF.md`) et continue : l'agent fera des hypothèses.

## Phase 1 : audit (rien n'est modifié)

1. Lance l'agent **`expert-frontend`** avec cette consigne : « Phase AUDIT sur `entrees/<nom>/`. Applique les étapes a) et b) de ta méthode, y compris les mesures d'avant (captures, Lighthouse, scénario de logique), puis arrête-toi à c) et rends le rapport. »
2. Montre son rapport à l'utilisateur **en entier**, avec les notes Lighthouse d'avant et les questions à trancher.
3. **Arrête-toi.** Demande la validation ou les ajustements. Ne lance pas la phase 2 sans réponse explicite.

## Phase 2 : refonte, contrôle, relecture, documentation

1. **Refonte** : lance `expert-frontend` avec : « Phase REFONTE sur `<nom>`. Direction validée par l'utilisateur : <réponses et ajustements, mot pour mot>. Applique les étapes d) et e) de ta méthode, jusqu'au contrôle inclus, sans écrire LIVRAISON.md. Prépare les captures pour la relecture (`node outils/captures.cjs <nom> apres --revue`). » Garde son identifiant d'agent pour lui renvoyer des corrections.
2. **Relecture indépendante** : lance **`impeccable-finish-reviewer`** (il ne peut rien modifier) avec :
   - la demande d'origine et la direction validée (palette, typo, ton, effet fort) ;
   - le chemin de l'artefact `sorties/<nom>/` et du brief `entrees/<nom>/BRIEF.md` (à la place de PRODUCT.md) ;
   - les captures `.impeccable/review/desktop.png`, `mobile.png` et `tablet.png` ;
   - le chemin `.claude/skills/impeccable/reference/craft-floor.md` ;
   - cette précision : « Ce n'est pas un build Impeccable : il n'y a ni comp, ni state.json, ni seed, ni direction contract au format THESIS/OWN-WORLD. Ne compte pas leur absence comme défaut. Juge la fidélité à la direction validée ci-dessus, le plafond de qualité et le plancher (craft-floor). »
3. **Corrections** : si la disposition est `fix`, `rebuild` ou `recapture`, renvoie la liste `material_fixes` à `expert-frontend` (SendMessage vers son identifiant). Il corrige, recontrôle, recapture avec `--revue` et fait un commit `refonte(<nom>): corrections de relecture`. Puis relance le relecteur en **passe de verdict** (mêmes chemins de captures). Au plus **2 tours** : au-delà, garde les points ouverts pour « Points restants ». Rapporte le mot de disposition tel quel, sans l'adoucir.
4. **Documentation** : lance **`impeccable-documenter`** avec la racine `sorties/<nom>/` comme frontière d'écriture, la direction validée, le brief à la place de PRODUCT.md et le chemin `.claude/skills/impeccable/reference/document.md`. Il écrit `sorties/<nom>/DESIGN.md`.
5. **Livraison** : renvoie à `expert-frontend` : « Finalise la livraison : `node outils/comparaison.cjs <nom>`, remplis `sorties/<nom>/LIVRAISON.md` d'après `modeles/LIVRAISON.md` (avec la disposition du relecteur et le lien vers DESIGN.md), puis fais le commit `refonte(<nom>): livraison`. »
6. **Rapport final à l'utilisateur** : les notes Lighthouse avant → après, la logique métier (identique ou non), la disposition du relecteur, les paquets ajoutés, les points restants, et le chemin de `references/<nom>/comparaison.html` à ouvrir dans le navigateur.

## Garde-fous

- Ne passe jamais à l'étape suivante si `npm run logique <nom>` signale un changement de logique : renvoie d'abord le problème à `expert-frontend`.
- Les fichiers de `entrees/` ne sont jamais modifiés.
- Tout se dit en français, les messages de commit aussi.
