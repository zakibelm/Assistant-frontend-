# Livraison : boussole

**Comparaison interactive** : [`references/boussole/comparaison.html`](../../references/boussole/comparaison.html)

Interface refaite : Boussole, PMO piloté par agents (FastAPI + Jinja2 + HTMX 2.0.3, Python 3.12). La refonte porte sur les gabarits (`src/boussole/ui/templates/`) et leurs styles et scripts (`src/boussole/ui/static/`) ; la logique Python, les routes, les champs, les attributs `hx-*`, les ids et les messages du serveur sont inchangés. Une version statique cliquable (données de démonstration, aucun envoi) est à la racine de ce dossier (`index.html`, `projet-*.html`, `reglages.html`, `erreur.html`, `static/`) ; le serveur Python l'ignore.

## Demande et validations (mot pour mot)

- **Demande d'origine** : « refonte de design pour cette solution https://github.com/zakibelm/Boussole avec des animation morphism gsap motion un effet waow digne de grand startup UI ux »
- **Point de validation 1 (direction)** : « Applique direction 3 » → direction 3 « Salle de contrôle » (fond #0a0c0f, accent vert #3ddc97, Manrope pour les titres, JetBrains Mono pour le texte), options 1A à 6A.
- **Précision pendant les variantes** : « Donne moi l interface en entier avec menu et dashboards pour l essayer et voir mais n'oublie pas les animations gsap motion effet morphism et plus »
- **Point de validation 2 (variante)** : « Donne moi l interface refonte améliorée », puis, aux questions : « A Poste de pilotage (Recommandé) » ; « Thème sombre forcé (Recommandé) », « Fond animé vivant », « Tableau de bord animé », « Ameliore Et donne un design digne de grand studio ».
  Appliqué : variante A « Poste de pilotage », options **1A** (tableau de bord avec les données existantes), **2A** (titre « Portefeuille »), **3B** (thème sombre forcé), **4A** (démonstration publiable seule), et les trois demandes : fond animé vivant, tableau de bord animé, finition « grand studio ».
- **Finition finale** : « Corrige les erreurs et finalise ».

## Avant / après

| Taille | Avant | Après |
| --- | --- | --- |
| Mobile 390 × 844 | `references/boussole/avant-mobile.png` | `references/boussole/apres-mobile.png` |
| Tablette 820 × 1180 | `references/boussole/avant-tablette.png` | `references/boussole/apres-tablette.png` |
| Bureau 1440 × 900 | `references/boussole/avant-bureau.png` | `references/boussole/apres-bureau.png` |

Les autres écrans (projet avec proposition en attente, projet sans proposition, paramètres, page d'erreur) sont capturés sous `references/boussole/avant-projects-*`, `avant-settings-*`, `apres-projects-*`, `apres-settings-*`.

## Notes Lighthouse (page `/projects`, médiane de 3 passages, CI sur `2c08aaa`)

| Note | Avant | Après |
| --- | --- | --- |
| Mobile · Performance | 100 | 98 |
| Mobile · Accessibilité | 100 | 100 |
| Mobile · Bonnes pratiques | 96 | 100 |
| Mobile · SEO | 90 | 100 |
| Bureau · Performance | 100 | 100 |
| Bureau · Accessibilité | 100 | 100 |
| Bureau · Bonnes pratiques | 96 | 100 |
| Bureau · SEO | 90 | 100 |

## Mesures (Lighthouse, mobile)

| Mesure | Budget | Avant | Après |
| --- | --- | --- | --- |
| LCP | ≤ 2 500 ms | 1 085 ms | 2 260 ms (passages : 2 256 · 2 260 · 2 502 ms) |
| CLS | ≤ 0,1 | 0 | 0 |
| TBT | ≤ 200 ms | 16 ms | 36 ms |
| Poids transféré | ≤ 1,6 Mo | 63 Ko | 286 Ko |

Bureau : LCP 294 ms → 621 ms, CLS 0, TBT 0. La hausse du poids vient des deux polices (64 Ko) et de GSAP (chargé après l'affichage, hors du chemin critique).

## Contrôles

- **CI complète** (`node outils/ci.cjs boussole`, commit `2c08aaa`) : 11 contrôles, « Tout passe » (logique, approbation, régressions, captures, interactions, accessibilité, Lighthouse, seuils, décision, comparaison).
- **Console** : aucune erreur aux trois tailles, sauf la page d'erreur, servie en 404 comme dans l'original (« Failed to load resource … 404 ») : exception approuvée par l'utilisateur (`approbations/boussole.json`).
- **Débordement horizontal** : aucun, de 320 à 1440 px (avant : 333 px à 320 px, menu et champ de clé).
- **Accessibilité WCAG 2.2** (axe-core 4.14.0) : 1 violation grave → 0 violation (le compteur de budget est un `<meter>` natif).
- **Clavier et zoom** : 9 → 11 arrêts au Tab, tous avec un focus visible (avant : focus natif du navigateur seulement) ; zoom 400 % sans débordement (avant : 333 px).
- **Logique métier** : « logique métier identique », 25/25 attentes, sur l'original et la refonte, chaque comparaison sur un serveur original neuf (5 passages consécutifs après la dernière correction).
- **Régressions volontaires** (`tests/boussole/regressions.cjs`) : 6 sur 6 bloquées, dont une injectée des deux côtés (refus sans raison accepté côté Python).
- **Relecture indépendante** (`impeccable-finish-reviewer`) : `fix` 6,8 → `fix` 7,7 → `ship` 8,1 (2 tours), `ship` reconfirmé après `40d5ddf` (finition finale) et `c940d9d` (transitions de page). Décision enregistrée dans `sorties/boussole/decision.json`.

## Changements par passe

1. **Hiérarchie et typographie** (commit `4d8f693`) : copie de l'entrée sans `BRIEF.md` ; gabarits de la variante A ; état « proposition en attente » dans l'en-tête du projet ; instrument de cap SVG ; Manrope et JetBrains Mono hébergées localement ; icônes SVG à la place des émojis ; `<meter>`, étiquettes visibles, régions annoncées ; titres et libellés réécrits (option 3A), messages du serveur intacts.
2. **Espacement** (commit `05203f9`) : coque à barre latérale (menu replié en `popover` sur mobile) ; cockpit projet en trois zones (état et journal · sortie de l'agent · dock de décision) ; barre « Décider » sur téléphone ; réglages en cartes sous 720 px ; grille de 4 px.
3. **Couleurs** (commit `8d0fc6f`) : palette de la direction 3, thème sombre forcé ; états survol, focus, appui, désactivé ; verre dépoli réservé aux éléments flottants ; contrastes AA.
4. **Mouvement** (commit `6119ed5`) : fond vivant (grille liée au défilement, grille éclairée et lueur sous le pointeur) ; tableau de bord animé ; aiguilles de l'instrument ; signature « la ligne humaine » ; transitions de page natives.
5. **Corrections** :
   - `7b3fe6b` responsive et performance : GSAP hors du chemin critique, une seule feuille de style, HTMX en `defer`, LCP mobile ramené de 3,1 s à 2,3 s ; régressions volontaires ; version statique.
   - `7ad06e9` finition : cascades avec `sibling-index()` ; barre « Décider » effacée près du dock.
   - `27e26c7` relecture, tour 1 : rose des caps au premier écran ; teinte propre à « adaptative » ; surtitres et traits latéraux retirés ; mouvement recentré sur la signature (écriture réelle de la sortie de l'agent, ligne à ligne) ; finition du terminal.
   - `3f1ba90` relecture, tour 2 : « à décider » garés à la butée, secteurs plafonnés à ±10°, total affiché une fois, portefeuille en 5fr / 7fr.
   - `40d5ddf` finition finale : défauts relevés par le documenteur (bloc vide, ScrollTrigger inutilisé, styles en ligne de `_skill.html`, doublons, rayons, zones cliquables de 44 px) ; cascade de la rose ≤ 1,2 s ; tablette.
   - `c940d9d` transitions de page sans erreur : promesses des `ViewTransition` rattrapées sur `pageswap` et `pagereveal`, transition abandonnée après un envoi de formulaire.

## Paquets ajoutés

Aucun paquet npm ni dépendance Python ajoutés à l'application : les fichiers ci-dessous sont copiés tels quels et servis par Boussole (`/static/`), sans CDN.

| Paquet | Version | Licence | Usage |
| --- | --- | --- | --- |
| GSAP (`gsap.min.js`, `SplitText.min.js`, `Flip.min.js`) | 3.13.0 | GSAP Standard « no charge » license | écriture de la ligne humaine (SplitText) et vol du sceau vers le journal (Flip) ; chargé après l'événement « load », avec intégrité SRI, jamais en mouvement réduit |
| Manrope (variable, `manrope.woff2`) | @fontsource-variable 5.2.5 | SIL OFL 1.1 | titres et chiffres du tableau de bord |
| JetBrains Mono (variable, `jetbrains-mono.woff2`) | @fontsource-variable 5.2.5 | SIL OFL 1.1 | texte, données, terminal |

## Modernité du code (Modern Web Guidance)

- Constats de code ancien : original 0 → refonte 0 (`references/boussole/modernite-*.json`) ; motifs ajoutés par la refonte : aucun (des cascades en `:nth-child` signalées en cours de passe ont été remplacées par `sibling-index()`).
- `interactive-content-reveal` : grille éclairée par un masque radial dont la taille est une propriété enregistrée (`@property --lueur-taille`), pointeur en variables non transitionnées.
- `efficient-background-processing` : la boucle du fond vivant ne tourne que pendant un déplacement du pointeur et s'arrête onglet caché.
- `cross-document-transitions` : `@view-transition` sous `prefers-reduced-motion: no-preference` ; piège évité en fin de parcours : promesses de transition rattrapées (`pageswap`, `pagereveal`).
- `dynamic-sibling-animations` : cascades avec `sibling-index()` derrière `@supports` (littéral de temps), repli `--sibling-index`.

## Code réutilisé et inspirations

| Source (URL, commit) | Licence | Ce qui est repris | Où dans la livraison |
| --- | --- | --- | --- |
| aucun | | | |

Aucun code, visuel ni texte d'une source d'inspiration n'est repris ; seules les bibliothèques ci-dessus (licences libres) sont utilisées.

Inspirations retenues (`references/boussole/inspirations/`) :
- Linear : fond presque noir, un seul accent réservé à l'action et à l'état, titres serrés.
- Notion Projects : rayon constant, bouton secondaire qui ne rivalise pas avec l'action principale.
- Attio : ce qui vient de l'agent est cadré à part de ce que décide l'humain ; questions types en pastilles.
- Jira : texte lisible et commandes de 44 px dans un outil métier.
- Exemples MotionSites (ambiance seulement) : verre réservé à ce qui flotte, bordure de 1 px.

Test de reconnaissance : non. L'instrument de cap, la rose des caps et la ligne humaine sont propres à Boussole.

## Système de design

Voir [`sorties/boussole/DESIGN.md`](DESIGN.md) (rédigé par `impeccable-documenter`, mis à jour après la finition finale).

## Points restants

- **Exception 404 approuvée** : la page d'erreur est servie en 404, comme l'original ; le navigateur écrit « Failed to load resource … 404 » dans la console. Le seuil « console » ne passe que par l'exception enregistrée dans `approbations/boussole.json`.
- **Marge mince sous le budget LCP mobile** : 2,26 à 2,50 s pour un budget de 2,5 s, performance mobile de 96 à 99 selon les passages (98 en médiane sur la CI). Un passage défavorable peut faire échouer le seuil de performance ou de LCP ; l'original était à 1,1 s.
- **Secteurs très chargés de la rose des caps** : au-delà d'une dizaine de projets par approche, l'éventail de ±10° devient un aplat ; on ne distingue plus les projets un à un (le titre de chaque aiguille reste lisible au survol).
- **Drapeau `envoi`** (script de tête de `base.html`) : il est levé par tout envoi de formulaire, y compris les formulaires HTMX qui ne naviguent pas (question à un agent, clé, skill) ; il coupe alors la transition de la navigation suivante, jusqu'au prochain `pageshow`.
- **Commentaire périmé** dans `boussole.css` : la mention des « apparitions au défilement » ne correspond plus à rien depuis le retrait des dévoilements au défilement.
- **Fluidité non mesurée sur matériel réel** : le fond vivant (masque plein écran repeint à chaque image sous le pointeur) et l'écriture du terminal n'ont été mesurés qu'en navigateur sans écran, ni sur un vrai téléphone ni sur une machine lente.
- **Fidélité du mouvement non mesurée** (reanimate) : l'outil n'est pas encore dans cette branche.
- **Hors refonte, côté Python** :
  - les décisions en attente par projet sont absentes des données fournies au portefeuille (le tableau de bord montre les approches « à décider » à la place) ;
  - `/settings` renvoie une erreur 500 sur un serveur sans trousseau système (`keyring.errors.NoKeyringError` non gérée ; preuve : `references/boussole/constat-settings-500.txt`).
