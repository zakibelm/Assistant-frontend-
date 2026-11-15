# Livraison : assistant-projet-demo

**Comparaison interactive** : [`references/assistant-projet-demo/comparaison.html`](../../references/assistant-projet-demo/comparaison.html)

Livrable : `sorties/assistant-projet-demo/index.html`, **un seul fichier autonome** (178 441 octets) destiné à remplacer `demo/index.html` du dépôt produit. CSS et JavaScript en ligne, images en data URI. Seules ressources externes : Google Fonts, GSAP 3.13.0 (gsap, Flip, ScrollTrigger) depuis cdnjs et Lenis 1.1.20 depuis jsdelivr.

Validation : direction 1 « Le poste du matin », variante **A « Le poste »**, options **1A** (textes de la visite guidée raccourcis : `title` et `text` de `TOUR` seulement) et **2A** ; remarque : intégrer le logo et le favicon fournis.

## Avant / après

| Taille | Avant | Après |
| --- | --- | --- |
| Mobile 390 × 844 | `references/assistant-projet-demo/avant-mobile.png` | `references/assistant-projet-demo/apres-mobile.png` |
| Tablette 820 × 1180 | `references/assistant-projet-demo/avant-tablette.png` | `references/assistant-projet-demo/apres-tablette.png` |
| Bureau 1440 × 900 | `references/assistant-projet-demo/avant-bureau.png` | `references/assistant-projet-demo/apres-bureau.png` |
| Thème sombre | — | `references/assistant-projet-demo/apres-mobile-sombre.png`, `apres-bureau-sombre.png` |

## Notes Lighthouse

| Note | Avant | Après |
| --- | --- | --- |
| Mobile · Performance | 96 | 99 |
| Mobile · Accessibilité | 89 | 100 |
| Mobile · Bonnes pratiques | 86 | 100 |
| Mobile · SEO | 90 | 100 |
| Bureau · Performance | 100 | 100 |
| Bureau · Accessibilité | 89 | 100 |
| Bureau · Bonnes pratiques | 89 | 100 |
| Bureau · SEO | 90 | 100 |

Source : `references/assistant-projet-demo/lighthouse-avant.json` et `lighthouse-apres.json`.

## Contrôles

- **Console** : aucune erreur ni avertissement aux trois tailles, en clair comme en sombre.
- **Débordement horizontal** : aucun (mobile, tablette, bureau ; zoom 200 % et 400 %).
- **Logique métier** (`node outils/logique.cjs assistant-projet-demo`) : logique métier identique, **65 attentes respectées**, vérifiée après chaque passe et chaque tour de corrections.
- **Régressions volontaires** (`tests/assistant-projet-demo/regressions.cjs`) : **5 sur 5 bloquées** — `data-act` renommé, validation de note ouverte à un non-chef de projet (injectée des deux côtés), clé « sk-or- » plus vérifiée, « Annuler » qui ne rétablit plus, « Plus tard » qui ne masque plus.
- **Interactions** : 32 arrêts clavier, focus toujours visible, aucun piège ; mouvement réduit sans boucle ni animation GSAP active.
- **Mouvement** (`motion-lint`) : transform et opacity seulement, `prefers-reduced-motion` pris en charge, Lenis seulement sur ordinateur sans mouvement réduit.
- **Seuils** (`node outils/seuils.cjs`) : respectés (aucune note en baisse, accessibilité ≥ 95).
- **Recouvrement mobile** : aucun élément flottant (visite guidée ouverte, dépliée ou fermée, toast) ne recouvre un lien ou une action en bas de page.
- **Relecture indépendante** (`impeccable-finish-reviewer`) : disposition **`ship`** en **2 tours**.
  - Tour 1 (`07988df`) : bandes latérales de 4 px retirées, mono réservée aux chiffres et dates, surtitres supprimés, glyphes des gabarits remplacés par des SVG, `::selection` / `caret-color` / chiffres tabulaires, guillemets insécables, anneau de la visite à 8 px, thème sombre vérifié (bouton et focus de la visite corrigés).
  - Tour 2 (`6a6fa6b`) : « Visite » en Plex Sans, panneau de l'assistant à sa hauteur naturelle (« Démarrer un projet » visible à 1440 × 900), date sur sa propre ligne, « · » du gabarit retiré, contour des champs ≥ 3:1 (`--field-line`), compteur sans rebond.
- **Décision** : `sorties/assistant-projet-demo/decision.json` (relecture « ship », 2 tours, contrôles rejoués).

## Changements par passe

0. **Copie de l'entrée** (commit `c41ad19`) : `entrees/assistant-projet-demo/index.html` copié tel quel, point de départ des passes.
1. **Hiérarchie et typographie** (commit `92f60cf`) : document complet (doctype, `lang`, description) ; titres en Archivo, texte en IBM Plex Sans, chiffres en IBM Plex Mono, échelle 28 / 20 / 16 / 14 / 12 ; composition « Le poste » (rail des projets, décisions au centre, assistant à droite sur ordinateur ; décisions, rythme puis assistant sur téléphone) ; bandeau de démo compact ; visite guidée en barre d'une ligne qui se déplie ; textes de `TOUR` raccourcis (1A) ; **logo et favicon** intégrés.
2. **Espacement** (commit `b2a44b8`) : marges, retraits et écarts sur la grille de 4 px ; cibles tactiles de 44 px sur téléphone.
3. **Couleurs** (commit `74e6681`) : palette validée (fond `#EEF1F4`, surface `#FFFFFF`, encre `#121A24`, texte secondaire `#4E5B6B`, accent vert canard `#0B6E6C`) ; statuts en AA ; états survol / appui / focus / désactivé ; thème sombre complet.
4. **Mouvement** (commit `85da946`) : GSAP 3.13 + Flip + ScrollTrigger, Lenis ; signature « la carte réglée se replie sur place, la coche apparaît, le compteur roule » (et « Annuler » la rouvre) ; entrée chorégraphiée, rythme dévoilé au défilement, micro-interactions à l'appui ; mouvement réduit : état final ou fondu court.
5. **Corrections responsive** (commit `8eee9a0`) : toast transparent aux appuis ; GSAP et Lenis en `defer`, Google Fonts non bloquante (performance mobile ramenée de 82 à 99) ; régressions volontaires.
6. **Corrections de relecture** (commits `07988df`, tour 1, et `6a6fa6b`, tour 2) : voir « Contrôles ».

### Logo et favicon

- **En-tête** : tuile du logo (icône sur carré arrondi encre `#121A24`, `tuile-64.png` en data URI) affichée en 28 px, `alt=""`, à côté du nom « Assistant Projet » en Archivo ; elle remplace la marque carrée. Sous 360 px, le nom est masqué visuellement mais reste lu par les lecteurs d'écran.
- **Favicon** : `tuile-32.png` (32 × 32) et `tuile-48.png` (48 × 48) en `<link rel="icon">`, `apple-touch-180.png` en `apple-touch-icon`, tous en data URI.
- **theme-color** : `#FFFFFF` en clair, `#161E27` en sombre (couleur du bandeau).
- `source-logotype.png` n'est pas utilisé (texte blanc à halo sur noir). Le turquoise du logo reste dans le logo ; l'accent de l'interface reste `#0B6E6C`.

## Paquets ajoutés

Aucun paquet npm : la démo reste un fichier autonome. Bibliothèques chargées par CDN :

| Bibliothèque | Version | Licence | Usage |
| --- | --- | --- | --- |
| GSAP (gsap, Flip, ScrollTrigger) | 3.13.0 | GSAP Standard License (gratuite, usage commercial inclus) | entrée, signature (Flip), dévoilement au défilement |
| Lenis | 1.1.20 | MIT | défilement fluide sur ordinateur seulement |

## Système de design

Voir `sorties/assistant-projet-demo/DESIGN.md` (rédigé par `impeccable-documenter`).

## Points restants

- **Surlignage en sombre** : le mélange `mix-blend-mode: screen` de « ce qui vient de changer » suit la préférence système (`prefers-color-scheme`) et non l'attribut `data-theme` ; avec un thème forcé contraire au système, le surlignage est moins visible. Écart mineur relevé par la documentation.
- **`--r-s`** : jeton de rayon défini mais inutilisé. Écart mineur relevé par la documentation.
- **Glyphes gardés** : « + Nouveau projet » (libellé de navigation comparé par le test de logique), les « ✓ » produits par la logique de l'assistant et le texte de la visite guidée ; étoiles ★ / ☆ et « — » considérés comme du contenu.
- **Cellules modifiables du plan** (`.cell`) et `select.owner` sur ordinateur : contour transparent au repos (visible au survol et au focus), comme dans la variante validée.
- **Polices** : chargées en `media="print" onload` (repli `<noscript>`) ; une CSP stricte sans `unsafe-inline` dans le dépôt produit bloquerait ce gestionnaire en ligne.
- **Mouvement après le contenu** : la page s'affiche avant GSAP, l'entrée se joue au `DOMContentLoaded` ; sur connexion lente, on voit brièvement la page fixe (CLS 0).
- **Grille de 4 px** : espacements légèrement différents de l'aperçu validé (6 / 10 / 14 px ramenés à 8 / 12 / 16).
- **Intégration au dépôt produit** : faite sur la branche `refonte-demo-le-poste` de zakibelm/mon-project-assistant-ai (commit `7f1e216`, à partir de 40bc038), sans toucher à la branche existante.
