# Livraison : z12-ai-cfo

Z12 AI CFO Suite : l'application derrière la connexion et la page d'accueil publique (`landing.html`), refaites
dans la même pile (React 18 + Vite + TypeScript, backend FastAPI inchangé).

**Comparaison interactive** : [`references/z12-ai-cfo/comparaison.html`](../../references/z12-ai-cfo/comparaison.html)
**Système de design** : [`DESIGN.md`](DESIGN.md) (rédigé par `impeccable-documenter`)
**Décision de livraison** : [`decision.json`](decision.json) (livrable figé, relecture « ship », contrôles de la CI)

## Décisions de l'utilisateur

Validation, mot pour mot : « Je compte sur ton expertise pour prendre la meilleure décision selon les bonnes
pratiques ». La décision a été déléguée à l'expert et enregistrée dans `approbations/z12-ai-cfo.json`.

- **Direction** : hybride de « Le cabinet de nuit » (sombre, #0c0f0e / émeraude #3fd49a) et de « Le grand livre »
  (clair, #f4f1ea / vert sapin #0f6e4c), avec une bascule de thème visible ; Newsreader, Hanken Grotesk et
  IBM Plex Mono auto-hébergées.
- **Variante A** : « Le dispatch » pour l'application, « La façade s'éclaire » pour l'accueil.
- **Options** : toutes les recommandations (1A à 8A, 10A à 13A), sauf **9B** : « 99,8 % Conformité Loi 25 » et
  « SOC 2 ready » sont retirés, parce que ce sont des affirmations de conformité non démontrables. Les autres
  chiffres sont gardés et listés à confirmer plus bas.
- **5A** : les portraits restent ; la confirmation des droits est dans les points restants.
- **13A** : `gzip on` et les types utiles sont ajoutés dans `nginx.conf`.

## Avant / après

| Taille | Avant | Après |
| --- | --- | --- |
| Mobile 390 × 844 | `references/z12-ai-cfo/avant-mobile.png` | `references/z12-ai-cfo/apres-mobile.png` |
| Tablette 820 × 1180 | `references/z12-ai-cfo/avant-tablette.png` | `references/z12-ai-cfo/apres-tablette.png` |
| Bureau 1440 × 900 | `references/z12-ai-cfo/avant-bureau.png` | `references/z12-ai-cfo/apres-bureau.png` |
| Accueil (3 tailles) | `references/z12-ai-cfo/avant-sans-connexion-landing-html-*.png` | `references/z12-ai-cfo/apres-sans-connexion-landing-html-*.png` |

Autres captures :
- façade allumée et dispatch de l'accueil : `references/z12-ai-cfo/accueil/apres-facade-*.png` ;
- dispatch du Studio : `references/z12-ai-cfo/apres-studio-dispatch*.png` ;
- film du montage de la coquille (clair, sombre, et `z12-dark` contraire au système) : `references/z12-ai-cfo/coquille/` ;
- états des écrans : `references/z12-ai-cfo/interactions/`.

## Notes Lighthouse (médiane de 3 passages, vrai serveur)

| Note | Application avant | Application après | Accueil avant | Accueil après |
| --- | --- | --- | --- | --- |
| Mobile · Performance | 68 | **94** | 67 | **99** |
| Mobile · Accessibilité | 87 | **100** | 93 | **100** |
| Mobile · Bonnes pratiques | 100 | 100 | 100 | 100 |
| Mobile · SEO | 92 | 92 | 83 | **92** |
| Bureau · Performance | 85 | **100** | 81 | **100** |
| Bureau · Accessibilité | 87 | **100** | 88 | **100** |

L'application est mesurée connectée (« / », le Studio). Les mesures « avant » de l'accueil sont un passage unique,
pris avant l'arrivée de la médiane de 3 passages.

## Mesures (Lighthouse, mobile)

| Mesure | Budget | Application avant | Application après | Accueil avant | Accueil après |
| --- | --- | --- | --- | --- | --- |
| LCP | ≤ 2 500 ms | 16 054 ms | **2 928 ms** (toléré) | 15 606 ms | **2 027 ms** |
| CLS | ≤ 0,1 | 0,01 | **0** | 0 | 0,015 |
| TBT | ≤ 200 ms | 0 ms | 48 ms | 100 ms | **0 ms** |
| Poids transféré | ≤ 1,6 Mo | 2,8 Mo | **395 Ko** | 16,4 Mo | **635 Ko** |

Chiffres de l'application tirés de la dernière CI (commit d5e08c0 + décision) : LCP mobile des 3 passages 2 199, 2 928 et 3 079 ms, médiane 2 928 ms. La série précédente donnait 2 201, 2 213 et 2 201 ms (médiane 2 201 ms, note 98). Le budget de 2 500 ms est donc tenu ou dépassé selon le passage ; `seuils.cjs` passe en le tolérant, l'original étant à 16 054 ms.

En bureau, le LCP de l'application passe de 2 725 à 524 ms, celui de l'accueil de 2 762 à 502 ms.

## Contrôles

`node outils/ci.cjs z12-ai-cfo` passe : toutes les colonnes sont vertes, et `decision.cjs verifier` valide.

- **Console** : aucune erreur ni aucun avertissement aux trois tailles, ni pour l'application ni pour l'accueil.
  L'accueil d'origine produisait 2 avertissements GSAP.
- **Débordement horizontal** : aucun, aux trois tailles ni en zoom 200 % et 400 %.
- **Accessibilité WCAG 2.2** (axe-core 4.14) :
  - application : 0 violation (avant : 1 critique, 3 graves) ;
  - accueil : 0 violation (avant : 2 graves) ;
  - les 9 écrans de l'application, dans les deux thèmes, sur bureau et téléphone : 0 violation, contre 122
    dans l'original (contrôle complémentaire par script).
- **Clavier** : application 29 arrêts au Tab, accueil 45 ; aucun focus invisible.
- **Mouvement réduit** : aucune animation en boucle, aucun tween GSAP actif, vidéo en pause sur son poster.
- **Logique métier** (`node outils/logique.cjs z12-ai-cfo`, vrai backend FastAPI + PostgreSQL jetable) :
  identique, 28 attentes respectées (accueil compris).
- **Régressions volontaires** (`tests/z12-ai-cfo/regressions.cjs`) : les 5 sont bloquées, dont une injectée des
  deux côtés.
- **Tests du projet** (`npm test`, vitest) : 125 sur 125, dont le test de concordance de la coquille.
- **Relecture indépendante** (`impeccable-finish-reviewer`) : disposition **ship**, en 2 tours de corrections
  puis deux vérifications ciblées.
  - **Tour 1** : vide en tablette, façade en vraie trame de bâtiment, surtitres retirés, procédés du grand
    livre (registre, folios, filets, double filet de total), étalonnage des portraits violets, état vide du
    Studio, LCP de l'application.
  - **Tour 2** : coquille statique de premier affichage, derniers libellés, folio mobile, bulle de question
    pendant le dispatch.
  - **Première vérification ciblée** : le report du montage de React a été retiré, parce que c'était un
    artifice. Il est remplacé par un montage direct qui adopte la coquille (`hydrateRoot`) et par un script de
    thème initial.
  - **Seconde vérification ciblée** : les défauts relevés par la documentation (contrastes `--ink-4`, surtitres,
    couleurs en dur, pulsation continue), puis les finitions du tableau de bord.

## Changements par passe

0. **Point de départ** (commit `ca394de`) : copie fidèle de l'entrée.
1. **Hiérarchie et typographie** (commit `8e79f62`) : polices auto-hébergées, vrais titres par écran, menu en
   boutons, tiroir mobile, portraits réels dans un cadre commun, Studio recomposé (banc, scène de
   l'orchestrateur, cartes de réponse), Équipe, connexion, et page d'accueil reconstruite en page Vite.
2. **Espacement** (commit `bc2d5f9`) : grille de 4 px, rayons, points de rupture.
3. **Couleurs** (commit `a33aa84`) : jetons des deux thèmes, bascule de thème réellement branchée (clé
   `z12-dark`), états survol, focus, actif et désactivé.
4. **Mouvement** (commit `3b95fbc`) :
   - signatures : « Le dispatch » (Flip) dans l'application, façade épinglée et vidéo sur l'accueil ;
   - entrées et transitions entre écrans ;
   - micro-interactions, et mouvement réduit respecté.
5. **Corrections** :
   - compression gzip (décision 13A) : `8df6dd4` ;
   - banc accessible au clavier : `07f32ad` ;
   - relecture, tour 1 : `fb5e66c` ;
   - relecture, tour 2 : `786b059` ;
   - montage direct et thème initial : `c080813` ;
   - test de concordance de la coquille : `2a303b5` ;
   - contrastes, surtitres et jetons : `d41e347` ;
   - finitions : `0b7a373`.

## Écarts à la variante approuvée

- **Menu en boutons** dans un `<nav>`, sans liste `ul/li`, et barre du haut mobile placée dans la colonne
  principale : nécessaire pour que les tests du projet passent (sélecteurs des tests existants).
- **Texte d'accueil d'origine du Studio** : la scène affiche le message produit par le script (« Bonjour !
  Décrivez votre demande : je l'analyse et j'assigne les spécialistes appropriés. »), et non le nouveau texte de
  la variante.
- **Tests du projet** : `matchMedia` simulé dans jsdom (`src/test-setup.ts`), `document.fonts` rendu facultatif,
  types de Vite déclarés (`src/vite-env.d.ts`). La variante cassait 12 des 124 tests, que la CI du dépôt exige
  pour déployer.
- **Coquille et `hydrateRoot`** :
  - `index.html` contient une coquille statique (marque et titre), identique au premier rendu d'App, que React
    adopte au montage ;
  - `public/theme-initial.js` (script classique, même origine) applique le thème mémorisé avant les styles,
    sur l'application et sur l'accueil.
- **Outillage de démonstration retiré** : faux `/api` dans le navigateur, bandeau de démonstration,
  `build:demo`. `nav.ts` et l'initialisation de Sentry sont revenus à l'original.
- **Performance** :
  - GSAP chargé après le premier affichage, fonctions de Motion par `LazyMotion` ;
  - écrans hors Studio en `React.lazy` ;
  - styles extraits du script (`historique.css`) ;
  - polices partagées avec l'accueil (84 Ko).

## Paquets ajoutés

| Paquet | Version | Licence | Usage |
| --- | --- | --- | --- |
| gsap | 3.13.0 | GSAP Standard (gratuite, plugins inclus) | moteur d'animation : ScrollTrigger, SplitText, Flip |
| lenis | 1.3.11 | MIT | défilement fluide sur ordinateur, sans mouvement réduit |
| motion | 12.23.24 | MIT | transitions entre écrans et cartes de réponse (LazyMotion) |
| @fontsource-variable/newsreader | 5.2.8 | OFL 1.1 (police), MIT (paquet) | source des sous-ensembles de titres |
| @fontsource-variable/hanken-grotesk | 5.2.6 | OFL 1.1 (police), MIT (paquet) | source des sous-ensembles de texte |
| @fontsource/ibm-plex-mono | 5.2.6 | OFL 1.1 (police), MIT (paquet) | source des sous-ensembles de chiffres |

Les polices servies sont des sous-ensembles produits avec fontTools (`src/atelier/polices/`). Les paquets
@fontsource n'en sont plus que la source.

## Système de design

Voir [`DESIGN.md`](DESIGN.md).

## Points restants

- **Droits des portraits (5A)** : les photos de `public/team-member-*.jpg`, recadrées et étalonnées, sont à
  confirmer avant la mise en ligne.
- **Chiffres marketing à confirmer** : 38 s, 27 modèles, 412 docs, « Le plus choisi », « EV 5,5 – 7,2 M$ ·
  3 risques », « Conçu avec et pour des cabinets CPA québécois ».
- **Sophie Mercier en monogramme (1A)** : aucun portrait libre ne lui convient. `team-member-5` est un homme,
  quasi-double de Marc. Aucun portrait n'a été inventé.
- **Vidéo d'ouverture** : elle montre des personnes en réunion au bureau, et non la tour de nuit du concept.
  C'est le seul fichier fourni (`public/hero-video.mp4`).
- **Boutons sans action dans l'application (6A)** : Exporter, Nouvelle analyse, Diagramme d'équipe, Modifier le
  prompt, etc. Ils n'avaient déjà pas d'action dans l'original ; laissés tels quels.
- **Bandeau de consentement Loi 25** : il est rendu dans `TweaksPanel`, donc seulement une fois connecté.
  Laissé tel quel (logique et texte juridique).
- **DSN Sentry codé en dur dans l'original** (`App.tsx`) : à passer en variable d'environnement.
- **`nginx -t` non vérifié** : nginx n'est pas disponible dans le conteneur ; la configuration gzip est à
  valider au déploiement.
- **LCP mobile de l'application à la limite du budget** : selon le passage, 2,2 s ou 2,9 à 3,1 s pour un budget de
  2,5 s (médiane de la dernière CI : 2 928 ms, toléré car l'original était à 16 s). Pour le tenir de façon stable :
  réduire le CSS bloquant du premier affichage (FCP vers 1,8 s) et découper App.tsx. Tout ajout sur le chemin du
  premier affichage est à mesurer.
- **App.tsx monolithique** (environ 3 000 lignes) : à découper (porte d'entrée et suite séparées) pour réduire le
  script principal.
- **Titre de la coquille** : il doit rester identique dans `index.html` et dans l'écran de chargement d'App
  (adopté par `hydrateRoot`). La concordance est verrouillée par `src/coquille.test.tsx`.
- **motion-lint** : un avertissement non bloquant subsiste (transitions CSS sur `transform` du chevron du menu
  et du tiroir mobile, éléments que GSAP n'anime pas).
