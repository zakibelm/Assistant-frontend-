---
name: refonte
description: Lance le circuit complet de refonte d'une interface déposée dans entrees/<nom> - audit par l'agent expert-frontend, puis, après validation, refonte, contrôles, relecture indépendante et documentation. À utiliser quand l'utilisateur tape /refonte, ou demande d'auditer, refaire ou polir une interface de entrees/.
argument-hint: "<nom> | <nom> valide [ajustements]"
---

# /refonte : chef d'orchestre de l'atelier

Ce skill s'exécute dans la **conversation principale**, parce qu'un sous-agent ne peut pas en lancer un autre. Il enchaîne les agents et les outils dans le bon ordre. Ne fais jamais toi-même le travail de design : tu délègues à `expert-frontend` et tu rapportes.

Arguments : `$ARGUMENTS`

- `/refonte <nom>` → **phase 1, audit**.
- `/refonte <nom> valide …` (ou l'utilisateur répond « validé », « go », ajuste la direction…) → **phase 2, refonte**.
  - `valide` seul = la variante recommandée **et** toutes les options recommandées.
  - Une lettre de variante (`B`) ou des codes d'options (`1B 3A`) remplacent les recommandations correspondantes.
  - Le reste est une remarque libre, transmise mot pour mot.
  - Avant de lancer la phase 2, résume en 2 ou 3 lignes ce qui va être appliqué (variante, options, remarques), puis **enregistre l'approbation** :
    `node outils/approbation.cjs enregistrer <nom> --variante <x> --options "<…>" --remarques "<…>" --texte "<la réponse de l'utilisateur, mot pour mot>"`.
    Elle fige l'empreinte de la variante validée et des sources de l'entrée. Puis lance la phase 2 sans redemander.
  - Si l'utilisateur approuve un changement que le scénario de logique observe (ex. un texte réécrit), déclare-le :
    `node outils/approbation.cjs exception <nom> <observation> --raison "<ce qu'il a approuvé>"`. N'en déclare jamais sans son accord explicite.
- `/refonte <nom> variante …` (l'utilisateur veut voir autre chose avant de choisir) → renvoie la demande à `expert-frontend` pour modifier ou ajouter une variante du bac à sable, relance `apercu.cjs`, remontre.
- Sans nom : liste les dossiers de `entrees/` et demande lequel traiter.

Avant tout : vérifie que `entrees/<nom>/` existe. S'il n'a pas de `BRIEF.md`, dis-le en une ligne (modèle : `modeles/BRIEF.md`) et continue : l'agent fera des hypothèses.

## Phase 1 : audit (rien n'est modifié)

1. Lance l'agent **`expert-frontend`** avec cette consigne : « Phase AUDIT sur `entrees/<nom>/`. Applique les étapes a) et b) de ta méthode : mesures d'avant (captures, Lighthouse, scénario avec attentes), revue du code selon les Web Interface Guidelines avec constats `fichier:ligne` rejoués dans le navigateur, audit, puis le bac à sable (étapes 4.1 à 4.5 : deux expériences conçues avant d'être codées, distinctes sur au moins 3 axes dont la composition, une animation signature chacune, revue sur le rendu réel). Arrête-toi à c) et rends le rapport avec la section de validation au format exact. »
2. **Vérifie toi-même, sans croire le rapport sur parole** :
   - `node outils/silhouettes.cjs <nom>` : aucune paire « trop proche » ;
   - `node outils/motion-lint.cjs bac-a-sable/<nom>/<id> --exiger-vie` pour chaque variante : une page statique est refusée ;
   - `node outils/mouvement.cjs <nom> <id>` pour chaque variante : réponse, stabilité, mouvement réduit et absence d'erreur au vert ;
   - `references/<nom>/apercu.html` existe, et chaque variante de `propositions.json` a `concept`, `premierEcran`, `axes`, `references`, `signature` et `geste` ;
   - chaque question du rapport a une option recommandée.
   Si un point échoue, renvoie-le à l'agent (SendMessage) et revérifie.
3. **Publie chaque variante en page interactive** : l'utilisateur juge en manipulant, pas sur une image, et souvent depuis son téléphone, où le serveur local du conteneur n'est pas joignable. Pour chaque variante : `node outils/publier.cjs <nom> <id>` (copie sans squelette dans `.publication/`, contrôle des ressources autorisées), donne un `<title>` distinct à la copie (ex. « TaskFlow A2 Tri d'abord »), puis publie-la avec l'outil Artifact (`file_path` = son index.html, `files` = ses autres fichiers). Vérifie la copie publiée en rejouant sa signature (aucune erreur, l'état change). Donne les liens en tête de ton message. Signale que `alert()` ne s'affiche pas sur la plateforme si la logique métier en utilise.
4. **Montre aussi l'aperçu local** : lance `node outils/serveur.cjs <nom>` en arrière-plan et donne l'adresse (dans une session cloud, signale aussi le port 4173 avec l'outil d'aperçu de port s'il existe, pour l'aperçu intégré de l'application). Montre les captures mobile **et** bureau de chaque variante (`references/<nom>/apercu-<id>-mobile.png`, `-bureau.png`). Pour chaque variante, en une phrase chacun : le concept, l'animation signature, et le geste qui permet de l'essayer.
5. Montre son rapport à l'utilisateur **en entier**, avec les notes Lighthouse d'avant. La section « Ma recommandation / Décisions à prendre / Pour valider » doit apparaître telle quelle, à la fin.
6. **Arrête-toi.** Ne lance pas la phase 2 sans réponse explicite.

## Phase 2 : refonte, contrôle, relecture, documentation

1. **Refonte** : lance `expert-frontend` avec : « Phase REFONTE sur `<nom>`. Validation de l'utilisateur, mot pour mot : <sa réponse>. Ce qui en découle : variante <X> du bac à sable, options <…>, remarques <…>. Applique les étapes d) et e) de ta méthode, jusqu'au contrôle inclus, sans écrire LIVRAISON.md. Prépare les captures pour la relecture (`node outils/captures.cjs <nom> apres --revue`). » Garde son identifiant d'agent pour lui renvoyer des corrections.
2. **Relecture indépendante** : lance **`impeccable-finish-reviewer`** (il ne peut rien modifier) avec :
   - la demande d'origine et la direction validée (palette, typo, ton, effet fort) ;
   - le chemin de l'artefact `sorties/<nom>/` et du brief `entrees/<nom>/BRIEF.md` (à la place de PRODUCT.md) ;
   - les captures `.impeccable/review/desktop.png`, `mobile.png` et `tablet.png` ;
   - le chemin `.claude/skills/impeccable/reference/craft-floor.md` ;
   - cette précision : « Ce n'est pas un build Impeccable : il n'y a ni comp, ni state.json, ni seed, ni direction contract au format THESIS/OWN-WORLD. Ne compte pas leur absence comme défaut. Juge la fidélité à la direction validée ci-dessus, le plafond de qualité et le plancher (craft-floor). »
3. **Corrections** : si la disposition est `fix`, `rebuild` ou `recapture`, renvoie la liste `material_fixes` à `expert-frontend` (SendMessage vers son identifiant). Il corrige, recontrôle, recapture avec `--revue` et fait un commit `refonte(<nom>): corrections de relecture`. Puis relance le relecteur en **passe de verdict** (mêmes chemins de captures). Au plus **2 tours** : au-delà, garde les points ouverts pour « Points restants ». Rapporte le mot de disposition tel quel, sans l'adoucir.
4. **Documentation** : lance **`impeccable-documenter`** avec la racine `sorties/<nom>/` comme frontière d'écriture, la direction validée, le brief à la place de PRODUCT.md et le chemin `.claude/skills/impeccable/reference/document.md`. Il écrit `sorties/<nom>/DESIGN.md`.
5. **Contrôles et décision** :
   - lance toi-même `node outils/ci.cjs <nom>`. Il vérifie : logique et attentes, approbation liée à la variante, preuve que les régressions de `tests/<nom>/regressions.cjs` sont bloquées (l'agent doit en écrire au moins 4), captures, interactions, Lighthouse et seuils ;
   - s'il échoue, renvoie le problème à `expert-frontend` ;
   - s'il passe, enregistre la décision avec le mot exact du relecteur :
     `node outils/decision.cjs enregistrer <nom> --relecture <ship|fix|…> --tours <n>`.
   - La décision fige l'empreinte du livrable. Toute retouche ultérieure de `sorties/<nom>/` demande une nouvelle relecture et une nouvelle décision.
6. **Livraison** : renvoie à `expert-frontend` : « Finalise la livraison : `node outils/comparaison.cjs <nom>`, remplis `sorties/<nom>/LIVRAISON.md` d'après `modeles/LIVRAISON.md` (avec la disposition du relecteur et le lien vers DESIGN.md), puis fais le commit `refonte(<nom>): livraison`. »
7. **Rapport final à l'utilisateur** : les notes Lighthouse avant → après, la logique métier (identique ou non), la disposition du relecteur, les paquets ajoutés, les points restants, et le chemin de `references/<nom>/comparaison.html` à ouvrir dans le navigateur.

## Garde-fous

- Ne passe jamais à l'étape suivante si `npm run logique <nom>` signale un changement de logique : renvoie d'abord le problème à `expert-frontend`.
- Pas de livraison sans approbation valide (`node outils/approbation.cjs verifier <nom>`) ni décision « ship » (`node outils/decision.cjs verifier <nom>`).
- Les fichiers de `entrees/` ne sont jamais modifiés.
- Tout se dit en français, les messages de commit aussi.
