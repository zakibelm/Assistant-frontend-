---
name: motion-site
description: Donner de la vie à un site sans le rendre cheap ni lourd - CSS natif d'abord (animations liées au défilement, transitions de vue, @starting-style), puis GSAP (gratuit, plugins inclus), ScrollTrigger, SplitText, Lenis, React Bits, 21st.dev quand le natif ne suffit pas, avec deux règles vérifiables (n'animer que transform et opacity ; respecter prefers-reduced-motion via gsap.matchMedia). À utiliser pour toute variante du bac à sable et pour la passe « mouvement » d'une refonte, et chaque fois qu'un rendu paraît statique ou « fait par une IA ».
---

# Motion site

Un site construit par une IA paraît cheap surtout parce qu'il ne bouge pas, ou qu'il bouge mal : tout apparaît d'un bloc, le défilement est sec, les titres sont posés, rien ne répond au doigt. Ce skill donne la boîte à outils et les règles pour qu'une page **vive** : elle répond, elle se dévoile, elle guide le regard.

Source de départ : la liste « 8 éléments » du reel de Distrimanager (14 novembre 2026) : GSAP, ScrollTrigger, SplitText, Lenis, React Bits, 21st.dev, performance, prefers-reduced-motion. Ce skill la complète par des recettes prêtes à l'emploi et par l'outil de contrôle `outils/motion-lint.cjs`.

## Ce qu'une page vivante doit avoir (au minimum)

1. **Une entrée chorégraphiée du premier écran** : le titre se révèle (SplitText), puis le sous-titre, puis les actions, puis la preuve, en décalé, en moins de 1,2 s au total.
2. **Un défilement qui raconte** : chaque section se dévoile à son arrivée (CSS `animation-timeline: view()`, ou ScrollTrigger), et au moins un moment est **lié au défilement** (`animation-timeline: scroll()`, ou un scrub épinglé) ou **déclenché par un geste** (transition de vue, Flip).
3. **Le défilement natif du navigateur, par défaut.** Lenis seulement si la direction validée demande explicitement un défilement « amorti », sur ordinateur, jamais avec le mouvement réduit : il remplace le défilement natif (inertie, ancres, accessibilité).
4. **Une animation signature** propre au produit (voir `expert-frontend`, étape 4.2).
5. **Des micro-interactions partout où l'on touche** : appui (`:active` en moins de 100 ms), survol (souris seulement), focus, changement d'état (ce qui vient de changer attire le regard).
6. **De la vie ambiante discrète** quand le concept s'y prête : éléments qui respirent, ruban qui défile à la vitesse du défilement, compteur qui roule. Jamais au détriment de la lecture.
7. **Les deux règles ci-dessous, vérifiées par `node outils/motion-lint.cjs <dossier>`.**

Ce qui reste interdit : les gadgets qui se disputent l'attention ou cachent le contenu (curseur personnalisé, écran de chargement, halos partout, texte illisible pendant qu'il bouge), et tout contenu laissé à `opacity: 0` sans JavaScript.

## 0. CSS natif d'abord, GSAP quand il le faut

Règle de l'atelier (2026-11-22), alignée sur Modern Web Guidance (skill `modern-web-guidance`) : la plateforme web sait désormais faire seule la plupart des effets. Le natif est plus léger (aucune bibliothèque), tourne hors du fil principal et ménage Lighthouse.

| Besoin | D'abord, en natif | GSAP seulement si |
| --- | --- | --- |
| Section qui se dévoile en arrivant | `animation-timeline: view()` + `animation-range` (guide `scroll-entry-exit-effects`) | l'effet doit être identique dans les navigateurs qui ne le supportent pas encore |
| Effet lié à la position de défilement (parallaxe, barre de progression, fond qui change) | `animation-timeline: scroll()` / `view-timeline` (guides `parallax-scroll-effects`, `scrollytelling`) | séquence épinglée longue, plusieurs éléments synchronisés sur une même timeline |
| Changement d'état ou de page animé | transitions de vue (`document.startViewTransition`, `@view-transition`) | liste réordonnée complexe : Flip |
| Apparition d'un élément (dialogue, menu, message) | `@starting-style` + `transition` (guide `animate-element-entry-exit`) | — |
| Titre qui se compose lettre à lettre | — | SplitText (pas d'équivalent natif) |
| Chorégraphie d'entrée en plusieurs temps | `animation-delay` en CSS si elle reste simple | timeline à plus de 3 étapes ou dépendante d'un événement |

**Avant d'écrire un effet**, cherche son guide : `DISABLE_TELEMETRY=1 npx modern-web-guidance search "<effet>"` puis `retrieve "<id>"`. Applique sa solution de repli.

**Compatibilité** : les animations liées au défilement ne sont Baseline que depuis le 2026-10-27. Déclare-les toujours derrière `@supports ((animation-timeline: view()) and (animation-range: entry))`, dans `@media (prefers-reduced-motion: no-preference)`. Si l'effet est décoratif : pas de repli (le contenu reste visible, simplement immobile). S'il porte du sens (progression, étape d'un récit) : repli par `IntersectionObserver`, jamais le polyfill `scroll-timeline` (incomplet). `motion-lint` avertit quand `@supports` manque.

**Ne mélange pas** sur un même élément une animation CSS et un tween GSAP : choisis l'un ou l'autre par élément.

## 1. GSAP — le moteur quand le natif ne suffit pas (gratuit à 100 %, plugins inclus)

Depuis la version 3.13, GSAP et **tous** ses plugins (ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, MorphSVG, CustomEase…) sont gratuits, y compris pour un usage commercial (licence « GSAP Standard »). Plus de raison de s'en priver.

- **npm** (projet avec build) : `npm install gsap@3.13.0`, puis `import { gsap } from "gsap"; import { ScrollTrigger } from "gsap/ScrollTrigger"; gsap.registerPlugin(ScrollTrigger);`
- **Page statique ou page publiée** (seul CDN de scripts autorisé par la plateforme : cdnjs, jsdelivr, unpkg) :
  ```html
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/gsap.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/ScrollTrigger.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/SplitText.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/Flip.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/Draggable.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/InertiaPlugin.min.js"></script>
  ```
- Si le projet a déjà un moteur (GSAP, Motion…), on le garde.
- Pour React : `@gsap/react` et le hook `useGSAP()` (nettoyage automatique).

Plugins qui font la différence : **Flip** (réorganiser une liste ou une grille de façon fluide), **Draggable + InertiaPlugin** (glisser, lancer, ressort : la démo produit qu'on manipule), **CustomEase** (une courbe propre à la marque).

## 2. ScrollTrigger — animer à l'arrivée, raconter au défilement

```js
// Chaque section se dévoile quand on arrive dessus (depuis un état VISIBLE : décalage léger).
gsap.utils.toArray('[data-revele]').forEach((el) => {
  gsap.from(el, { y: 32, opacity: 0.001, duration: 0.8, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
});

// Un moment épinglé, lié au défilement (scrub) : la preuve se construit pendant qu'on lit.
const tl = gsap.timeline({ scrollTrigger: { trigger: '#chapitre', start: 'top top', end: '+=150%', pin: true, scrub: 0.6 } });
tl.to('.fiche', { yPercent: -20, stagger: 0.1 }).to('.colonne', { opacity: 1, stagger: 0.15 }, '<0.2');
```

`gsap.from` pose l'état de départ au démarrage : sans JavaScript, le contenu reste visible. Ne pas épingler sur mobile si la section est plus haute que l'écran ; utiliser `gsap.matchMedia()` pour une chorégraphie mobile plus courte.

## 3. SplitText — le titre qui se compose

```js
const split = SplitText.create('h1', { type: 'chars, words', mask: 'words' });
gsap.from(split.chars, { yPercent: 110, opacity: 0, stagger: 0.025, duration: 0.7, ease: 'power4.out' });
```

- `type: "chars"` pour un titre court ; `"lines"` + `mask: "lines"` pour un paragraphe ou un titre long (plus lisible, plus éditorial).
- SplitText (3.13+) gère l'accessibilité par défaut (`aria-label` sur le parent, morceaux masqués aux lecteurs d'écran) ; ne pas désactiver `aria`.
- `autoSplit: true` + `onSplit()` : redécoupe proprement quand la police se charge ou que la largeur change.

## 4. Lenis — le défilement fluide, branché sur GSAP

```html
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js"></script>
```
```js
const lenis = new Lenis({ lerp: 0.1 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```

npm : `npm install lenis`, `import Lenis from 'lenis'` (+ `import 'lenis/dist/lenis.css'`). **Uniquement sur ordinateur et sans mouvement réduit** : sur téléphone, le défilement natif est déjà fluide et l'utilisateur s'attend à son inertie. Les ancres internes passent par `lenis.scrollTo('#id')`.

## 5. React Bits — composants React animés (projets React seulement)

reactbits.dev : textes animés (SplitText, BlurText, CountUp…), arrière-plans (Aurora, Particles…), composants interactifs.

- Installation (lire d'abord la page du composant) : `npx shadcn@latest add @react-bits/<Composant>-TS-TW` ou `npx jsrepo@latest add https://reactbits.dev/r/<Composant>-TS-TW` (suffixe : `JS`/`TS`, puis `CSS`/`TW`).
- **Licence : MIT + Commons Clause.** Utilisable dans une application ou un site, même commercial ; **interdit de vendre, sous-licencier ou redistribuer les composants eux-mêmes**. Mentionner le composant et sa licence dans `LIVRAISON.md`.
- Un arrière-plan React Bits n'est pas une composition : il soutient le concept, il ne le remplace pas.

## 6. 21st.dev — des designs prêts, avec leur prompt

21st.dev publie des composants (souvent React + Tailwind, format shadcn) avec **le prompt qui les a produits**. Usage dans l'atelier :
- comme **référence** : lire le prompt et le rendu, reprendre un principe (pas une copie), et le noter dans `propositions.json` (`references` : source, principe, où, apport) ;
- comme **composant**, dans un projet React compatible : installer avec la commande indiquée sur la page du composant (CLI shadcn), après avoir lu son code et sa licence (propre à chaque auteur), et l'adapter au système de design du projet.

## 7. Performance — n'animer que `transform` et `opacity`

`transform` (x, y, scale, rotate) et `opacity` sont composités par la carte graphique. `left`, `top`, `width`, `height`, `margin`, `padding` forcent le navigateur à recalculer la mise en page à chaque image : saccades et décalages (CLS).

- Avec GSAP : `x`, `y`, `xPercent`, `yPercent`, `scale`, `rotation`, `opacity`, `autoAlpha` ; pour un changement de taille ou de place : **Flip**.
- En CSS : `transition: transform 200ms, opacity 200ms` ; jamais `transition: all`.
- `will-change: transform` seulement sur ce qui bouge vraiment, et pas en permanence.
- Une hauteur qui s'ouvre (accordéon) : `grid-template-rows: 0fr → 1fr` ou Flip, pas `height` animée.

## 8. Prefers-reduced-motion — le confort d'abord

```js
const mm = gsap.matchMedia();
mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)',
         ordi: '(min-width: 900px)' }, (ctx) => {
  const { normal, reduit, ordi } = ctx.conditions;
  if (reduit) { /* état final direct : tout est visible, toutes les actions marchent */ return; }
  // … animations ; Lenis seulement si normal && ordi
});
```
Et en CSS : `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; } }`.

En mouvement réduit : pas de défilement fluide, pas de scrub, pas de parallaxe, vidéos en pause sur leur poster, animations signature remplacées par leur état final (ou un fondu court). **L'information et les actions restent identiques** (contrôlé par `outils/mouvement.cjs`).

## 9. Mesurer le mouvement : Reanimate

Le skill **`reanimate`** (`.claude/skills/reanimate/`, MIT) filme une animation image par image et la compare à une autre (déclencheur, ordre, décalages, durées à ±80 ms, famille de courbe). Dans l'atelier, **deux usages seulement** (note en tête de son SKILL.md) :

1. **Fidélité du mouvement de nos pages** : la variante approuvée est la référence, la refonte ou la création livrée est le « clone » ; les écarts vont dans `LIVRAISON.md` et au relecteur.
2. **Mesurer le mouvement d'une inspiration** (un lien, une vidéo, un gif donnés dans le brief, ou `reprendre: "mouvement"` dans `inspirations.json`) : **spécification chiffrée seulement**, versée dans la fiche `references/<nom>/inspirations/<n>-<source>.md`. On écrit ensuite notre propre mouvement d'après ces chiffres, avec les outils de ce skill ; jamais de reconstruction à l'identique ni de niveau pixel, jamais de texte, image, police, couleur, shader ou modèle repris.

- **Installation, une fois par poste** : `bash .claude/skills/reanimate/scripts/setup.sh` (demande [Bun](https://bun.sh) ≥ 1.1 ; installe dans `scripts/node_modules` sa propre version de Playwright, un Chromium à côté de celui de l'atelier et ffmpeg, environ 250 Mo). Hors CI.
- **Les règles de ce skill l'emportent sur la spécification** : un mouvement de référence qui anime `top`, `width` ou `filter` se traduit en `transform`/`opacity` ; le mouvement réduit est toujours ajouté ; `motion-lint` et `mouvement.cjs` doivent passer.
- **Traces** : le dossier de travail `.reanimate/` n'est pas versionné.
- **Réseau** : filmer un lien demande l'accès à ce site ; une page protégée, YouTube ou Loom ne s'enregistrent pas : demander un enregistrement d'écran.

## Contrôle

`node outils/motion-lint.cjs <dossier>` vérifie, dans le HTML, le CSS et le JS d'une variante ou d'une sortie :
- aucune propriété de mise en page animée (`transition` ou `@keyframes` sur left/top/width/height/margin/padding, `transition: all`, tweens GSAP sur ces propriétés) ;
- présence d'une prise en charge de `prefers-reduced-motion` (media query CSS ou `gsap.matchMedia`) ;
- Lenis jamais actif sans condition de mouvement réduit ;
- signale une page **sans moteur d'animation ni ScrollTrigger** (« page probablement statique ») et le nombre d'éléments animés au défilement.

## Pièges connus

- **Transition CSS sur `transform` + GSAP sur le même élément = conflit** : la transition CSS ralentit chaque image posée par GSAP, et l'élément peut rester bloqué à mi-course (vu sur A3 : un bouton figé 20 px trop bas après l'entrée). Pour la réponse au toucher, utiliser la propriété indépendante `scale` (`.btn:active { scale: .96 }`, `transition: scale 160ms`), qui se compose avec le `transform` de GSAP sans le toucher. `motion-lint` le signale.
- **`gsap.from` + capture pleine page** : un contenu révélé au défilement n'est jamais révélé si l'outil ne défile pas. Les outils de l'atelier font défiler la page avant la capture ; partir d'un état visible (opacité ≥ 0,35) reste obligatoire.
