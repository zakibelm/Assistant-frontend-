---
name: refonte
description: Lance le circuit complet de refonte d'une interface déposée dans entrees/<nom> - audit par l'agent expert-frontend, puis, après validation, refonte, contrôles, relecture indépendante et documentation. À utiliser quand l'utilisateur tape /refonte, ou demande d'auditer, refaire ou polir une interface de entrees/.
argument-hint: "<nom> | <nom> valide [ajustements]"
---

# /refonte : chef d'orchestre de l'atelier

Ce skill s'exécute dans la **conversation principale**, parce qu'un sous-agent ne peut pas en lancer un autre. Il enchaîne les agents et les outils dans le bon ordre. Ne fais jamais toi-même le travail de design : tu délègues à `expert-frontend` et tu rapportes.

Arguments : `$ARGUMENTS`

- `/refonte <nom>` → **phase 1, audit et directions** : arrêt au **point de validation 1** (la direction), rien n'est codé.
- `/refonte <nom> direction …` → **phase 1 bis, variantes** dans la direction choisie : arrêt au **point de validation 2** (la variante).
  - `direction` seul = la direction recommandée et toutes les options recommandées ; `direction 2`, `direction 1 2B` ou des ajustements libres les remplacent.
  - Enregistre d'abord : `node outils/approbation.cjs direction <nom> --choix <n> --options "<…>" --remarques "<ajustements>" --texte "<réponse mot pour mot>"`.
- `/refonte <nom> valide …` → **phase 2, refonte** (refusée si `node outils/approbation.cjs verifier-direction <nom>` échoue : on ne valide pas une variante sans direction validée).
  - `valide` seul = la variante recommandée **et** toutes les options recommandées.
  - Une lettre de variante (`B`) ou des codes d'options (`1B 3A`) remplacent les recommandations correspondantes.
  - Le reste est une remarque libre, transmise mot pour mot.
  - Avant de lancer la phase 2, résume en 2 ou 3 lignes ce qui va être appliqué (variante, options, remarques), puis **enregistre l'approbation** :
    `node outils/approbation.cjs enregistrer <nom> --variante <x> --options "<…>" --remarques "<…>" --texte "<la réponse de l'utilisateur, mot pour mot>"`.
    Elle fige l'empreinte de la variante validée et des sources de l'entrée. Puis lance la phase 2 sans redemander.
  - Si l'utilisateur approuve un changement que le scénario de logique observe (ex. un texte réécrit), déclare-le :
    `node outils/approbation.cjs exception <nom> <observation> --raison "<ce qu'il a approuvé>" --texte "<son accord, mot pour mot>"`. N'en déclare jamais sans son accord explicite. La raison fait au moins 15 caractères. Une exception ajoutée après une décision l'invalide : nouvelle CI et nouvelle décision.
  - `--texte` est vérifié : il doit figurer mot pour mot dans un message de l'utilisateur (journal tenu par le hook UserPromptSubmit), postérieur à l'étape précédente. Sinon l'outil refuse : demande-lui sa réponse, n'invente rien.
- `/refonte <nom> variante …` (l'utilisateur veut voir autre chose avant de choisir) → renvoie la demande à `expert-frontend` pour modifier ou ajouter une variante du bac à sable, relance `apercu.cjs`, remontre.
- Sans nom : liste les dossiers de `entrees/` avec leur mode (refonte, création, inspiration) et demande lequel traiter.

**Une refonte = une branche `travaux/<nom>`.** La branche principale ne contient que la solution (outils, agents, skills, modèles) et l'interface d'exemple `demo`. Avant toute écriture pour `<nom>` (références, tests, bac à sable, approbation, sortie, commit), place-toi sur `travaux/<nom>` : `git switch travaux/<nom>` si elle existe, sinon `git switch -c travaux/<nom>` depuis la branche principale à jour. Si l'interface a été déposée sur la branche principale, emporte-la (elle n'est pas encore commitée : `git switch -c` la garde) et ne la commite que sur `travaux/<nom>`. **Confidentialité** : avant le premier `git push` de `travaux/<nom>`, lance `node outils/depot.cjs verifier-prive`. Code 2 (dépôt public) ou 3 (impossible à vérifier) : **ne pousse pas** ; garde la branche en local et dis-le à l'utilisateur (un dépôt privé ou son accord écrit sont nécessaires). Les branches d'un dépôt public sont publiques. Une amélioration de l'outil découverte en chemin (dans `outils/`, `.claude/`, `modeles/`) se fait sur la branche principale, dans un commit séparé, puis se récupère sur la branche du travail avec `git merge`.

Avant tout : vérifie que `entrees/<nom>/` existe et qu'il contient du **code source** (HTML, CSS, JS, gabarits ou projet avec build). Un site Wix, Shopify, Squarespace ou une simple adresse web n'a pas de code à refaire : dis-le tout de suite, en une phrase, et propose une autre voie (ses captures comme inspiration, ou un nouveau design avec `motionsites-web-builder`). S'il n'a pas de `BRIEF.md`, dis-le en une ligne (modèle : `modeles/BRIEF.md`) et continue : l'agent fera des hypothèses.

**Refonte, création ou inspiration ?** `/refonte` traite une interface existante. Si `entrees/<nom>/` ne contient ni `index.html` ni `atelier.json` (`node -e "console.log(require('./outils/commun.cjs').modeDe('<nom>'))"` renvoie `creation` ou `inspiration`), c'est une interface **neuve** : dis-le en une ligne et suis `.claude/skills/creation/SKILL.md`. Des inspirations déposées à côté d'une interface existante restent une refonte : elles passent par l'étape « Inspirations » de l'agent.

## Phase 1 : audit et directions (point de validation 1, rien n'est codé)

1. Lance **`expert-frontend`** : « Phase AUDIT sur `entrees/<nom>/`. Étapes a) et b) 1 à 4 de ta méthode : mesures d'avant (captures, Lighthouse, scénario avec attentes), revue du code selon les Web Interface Guidelines avec constats rejoués, audit, puis les **directions** (`directions.json` + `node outils/directions.cjs <nom>`). Ne code aucune variante. Arrête-toi au point 1 et rends la section « Les directions / Ma recommandation / Décisions à prendre / Pour valider ». »
2. **Vérifie toi-même** : `node outils/directions.cjs <nom>` passe (contrastes AA, champs complets, une direction recommandée, chaque question a son option recommandée), et **aucune variante n'a été créée** dans `bac-a-sable/<nom>/` pour ce tour.
3. **Publie la page des directions** : `node outils/publier.cjs <nom> directions`, titre distinct (ex. « TaskFlow Directions »), publication avec l'outil Artifact ; donne le lien en tête de ton message.
4. Montre le rapport, la section de validation telle quelle, et **arrête-toi**.

## Phase 1 bis : variantes dans la direction validée (point de validation 2)

1. Enregistre la direction (voir plus haut), puis résume en 2 lignes ce qui va être construit.
2. Lance **`expert-frontend`** : « Phase VARIANTES sur `<nom>`. Direction validée : <choix, options, ajustements, mot pour mot>. Étape b) 5 (5.1 à 5.5) : deux expériences distinctes dans cette identité visuelle, skill `motion-site`, revue sur le rendu réel, `apercu.cjs`. Arrête-toi au point 2. »
3. **Vérifie toi-même, sans croire le rapport sur parole** :
   - `node outils/approbation.cjs verifier-direction <nom>` passe, et les variantes respectent la palette et la typographie validées ;
   - `node outils/silhouettes.cjs <nom>` : aucune paire « trop proche » ;
   - `node outils/motion-lint.cjs bac-a-sable/<nom>/<id> --exiger-vie` pour chaque variante : une page statique est refusée ;
   - `node outils/mouvement.cjs <nom> <id>` pour chaque variante : réponse, stabilité, mouvement réduit et absence d'erreur au vert ;
   - si `tests/<nom>/perimetre.json` existe (obligatoire pour une interface à serveur) : `node outils/perimetre.cjs <nom>` passe pour chaque variante (fichiers protégés identiques à l'entrée) ;
   - `references/<nom>/apercu.html` existe, et chaque variante de `propositions.json` a `concept`, `premierEcran`, `axes`, `references`, `signature` et `geste` ;
   - chaque question du rapport a une option recommandée.
   Si un point échoue, renvoie-le à l'agent (SendMessage) et revérifie.
4. **Publie chaque variante en page interactive** : l'utilisateur juge en manipulant, pas sur une image, et souvent depuis son téléphone, où le serveur local du conteneur n'est pas joignable. Pour chaque variante : `node outils/publier.cjs <nom> <id>`, donne un `<title>` distinct à la copie, publie-la avec l'outil Artifact (`file_path` = son index.html, `files` = ses autres fichiers), et vérifie la copie publiée en rejouant sa signature. Donne les liens en tête de ton message. Signale que `alert()` ne s'affiche pas sur la plateforme si la logique métier en utilise.
5. Montre le rapport en entier ; la section « Les deux concepts / Ma recommandation / Décisions à prendre / Pour valider » apparaît telle quelle, à la fin.
6. **Arrête-toi.** Ne lance pas la phase 2 sans réponse explicite.

## Phase 2 : refonte, contrôle, relecture, documentation

1. **Refonte** : lance `expert-frontend` avec : « Phase REFONTE sur `<nom>`. Validation de l'utilisateur, mot pour mot : <sa réponse>. Ce qui en découle : variante <X> du bac à sable, options <…>, remarques <…>. Applique les étapes d) et e) de ta méthode, jusqu'au contrôle inclus, sans écrire LIVRAISON.md. Prépare les captures pour la relecture (`node outils/captures.cjs <nom> apres --revue`). » Garde son identifiant d'agent pour lui renvoyer des corrections.
2. **Relecture indépendante** : lance **`impeccable-finish-reviewer`** (il ne peut rien modifier) avec :
   - la demande d'origine et la direction validée (palette, typo, ton, effet fort) ;
   - le chemin de l'artefact `sorties/<nom>/` et du brief `entrees/<nom>/BRIEF.md` (à la place de PRODUCT.md) ;
   - les captures `.impeccable/review/desktop.png`, `mobile.png` et `tablet.png` ;
   - le chemin `.claude/skills/impeccable/reference/craft-floor.md` ;
   - la grille `.claude/skills/motionsites-web-builder/references/review.md` : 10 critères notés sur 10, barre « moyenne ≥ 8 et aucune note sous 7 » ; un livrable techniquement conforme mais sous la barre reçoit la disposition `fix`, avec les trois critères les plus faibles et les changements chiffrés ;
   - s'ils existent, les rapports `references/<nom>/mouvement-fidelite/` (reanimate : mouvement de la variante approuvée comparé à celui de la refonte) ;
   - le dossier `references/<nom>/inspirations/` et la section « Code réutilisé et inspirations » de `LIVRAISON.md` : il vérifie qu'aucune source n'est reconnaissable dans le livrable et que tout code repris a sa licence ;
   - cette précision : « Ce n'est pas un build Impeccable : il n'y a ni comp, ni state.json, ni seed, ni direction contract au format THESIS/OWN-WORLD. Ne compte pas leur absence comme défaut. Juge la fidélité à la direction validée ci-dessus, le plafond de qualité et le plancher (craft-floor). »
3. **Corrections** : si la disposition est `fix`, `rebuild` ou `recapture`, renvoie la liste `material_fixes` à `expert-frontend` (SendMessage vers son identifiant). Il corrige, recontrôle, recapture avec `--revue` et fait un commit `refonte(<nom>): corrections de relecture`. Puis relance le relecteur en **passe de verdict** (mêmes chemins de captures). Au plus **2 tours** : au-delà, garde les points ouverts pour « Points restants ». Rapporte le mot de disposition tel quel, sans l'adoucir.
4. **Documentation** : lance **`impeccable-documenter`** avec la racine `sorties/<nom>/` comme frontière d'écriture, la direction validée, le brief à la place de PRODUCT.md et le chemin `.claude/skills/impeccable/reference/document.md`. Il écrit `sorties/<nom>/DESIGN.md`.
5. **Contrôles et décision** :
   - lance toi-même `node outils/ci.cjs <nom>`. Il vérifie : logique et attentes, approbation liée à la variante, preuve que les régressions de `tests/<nom>/regressions.cjs` sont bloquées (l'agent doit en écrire au moins 4), captures, interactions, accessibilité WCAG 2.2 (axe-core), Lighthouse avec budgets Core Web Vitals, seuils, et la page de comparaison. Il contrôle aussi le **périmètre** (`tests/<nom>/perimetre.json` : fichiers de logique identiques à l'entrée, octet pour octet). Il refuse une livraison sans scénario, sans `regressions.cjs`, sans livrable, ou, pour une interface à serveur, sans `perimetre.json`. Chaque contrôle attendu reçoit un statut dans `references/<nom>/ci.json` : RÉUSSI, ÉCHEC, SANS OBJET (exempté par écrit) ou INCONNU (pas lancé) ; **inconnu = pas de livraison** (`decision.cjs` refuse) ;
   - s'il échoue sur autre chose que la décision, renvoie le problème à `expert-frontend` ;
   - quand seule la décision manque, enregistre-la avec le mot exact du relecteur :
     `node outils/decision.cjs enregistrer <nom> --relecture <ship|fix|…> --tours <n>`. Elle n'accepte qu'une CI et une preuve de régressions qui portent sur l'instantané actuel (livrable, approbation, tests, entrée) ;
   - puis relance `node outils/ci.cjs <nom>` : cette CI finale doit tout passer, décision comprise. C'est elle qui autorise la livraison ; elle ne régénère aucune preuve engagée par la décision.
   - La décision fige le manifeste. Toute retouche ultérieure de `sorties/<nom>/`, de l'approbation (exceptions comprises), des tests ou de l'entrée demande une nouvelle CI, une nouvelle relecture si le livrable a changé, et une nouvelle décision.
6. **Livraison** : renvoie à `expert-frontend` : « Finalise la livraison : `node outils/comparaison.cjs <nom>`, remplis `sorties/<nom>/LIVRAISON.md` d'après `modeles/LIVRAISON.md` (avec la disposition du relecteur et le lien vers DESIGN.md), puis fais le commit `refonte(<nom>): livraison`. »
7. **Rapport final à l'utilisateur** : les notes Lighthouse avant → après, la logique métier (identique ou non), la disposition du relecteur, les paquets ajoutés, les points restants, et le chemin de `references/<nom>/comparaison.html` à ouvrir dans le navigateur.

## Garde-fous

- Ne passe jamais à l'étape suivante si `npm run logique <nom>` signale un changement de logique : renvoie d'abord le problème à `expert-frontend`.
- Pas de livraison sans approbation valide (`node outils/approbation.cjs verifier <nom>`) ni décision « ship » (`node outils/decision.cjs verifier <nom>`).
- Les fichiers de `entrees/` ne sont jamais modifiés.
- Les fichiers protégés de `tests/<nom>/perimetre.json` ne sont jamais modifiés dans une variante ni dans la sortie : un lien symbolique vers l'entrée est la façon la plus sûre de les garder.
- Dans un rapport, un contrôle qui n'a pas tourné s'écrit INCONNU, jamais « réussi » ni passé sous silence.
- Tout se dit en français, les messages de commit aussi.
