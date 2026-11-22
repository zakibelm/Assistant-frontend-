#!/usr/bin/env node
// Contrôle des règles du skill motion-site sur une variante ou une sortie.
// Usage : node outils/motion-lint.cjs <dossier> [--exiger-vie]   (ex. bac-a-sable/demo/a3, sorties/demo)
//   --exiger-vie (variantes du bac à sable) : une page sans moteur d'animation, sans animation au
//   défilement ou sans moment épinglé/scrubé ou geste animé (Flip/Draggable) est BLOQUÉE.
//
// Bloquant (code 2) :
//   - propriété de mise en page animée : transition ou @keyframes sur left/top/right/bottom/width/
//     height/margin/padding, `transition: all`, tween GSAP sur ces propriétés ;
//   - aucune prise en charge de prefers-reduced-motion alors que la page anime quelque chose ;
//   - Lenis créé sans condition de mouvement réduit (gsap.matchMedia ou matchMedia).
// Avertissement :
//   - page sans moteur d'animation ni ScrollTrigger : probablement statique ;
//   - nombre d'éléments animés au défilement et de moments épinglés/scrubés.
const fs = require('fs');
const path = require('path');
const { RACINE, lireArguments, arreter } = require('./commun.cjs');

const MISE_EN_PAGE = '(?:left|top|right|bottom|width|height|min-height|max-height|margin(?:-\\w+)?|padding(?:-\\w+)?)';
const { pos, opts } = lireArguments();
const [cible] = pos;
if (!cible) arreter('usage : node outils/motion-lint.cjs <dossier>');
const dossier = path.resolve(RACINE, cible);
if (!fs.existsSync(dossier)) arreter(`${cible} introuvable.`);

const fichiers = [];
(function parcourir(d) {
  for (const n of fs.readdirSync(d)) {
    if (['node_modules', 'dist', '.git'].includes(n)) continue;
    const c = path.join(d, n);
    if (fs.statSync(c).isDirectory()) parcourir(c);
    else if (/\.(html|css|js|jsx|tsx|ts|vue|svelte)$/.test(n) && !/\.min\./.test(n) && n !== 'signature.cjs') fichiers.push(c);
  }
})(dossier);

const bloquants = []; const avertissements = [];
let texteTotal = '';
for (const f of fichiers) {
  const t = fs.readFileSync(f, 'utf8');
  texteTotal += t + '\n';
  const rel = path.relative(RACINE, f);
  const ligne = (i) => t.slice(0, i).split('\n').length;
  for (const m of t.matchAll(new RegExp(`transition(?:-property)?\\s*:\\s*([^;}{"]*)`, 'g'))) {
    const v = m[1];
    if (/\ball\b/.test(v)) bloquants.push(`${rel}:${ligne(m.index)} : « transition: all » (anime aussi la mise en page)`);
    const props = v.split(',').map((p) => p.trim().split(/\s+/)[0]);
    props.filter((p) => new RegExp(`^${MISE_EN_PAGE}$`).test(p)).forEach((p) => bloquants.push(`${rel}:${ligne(m.index)} : transition sur « ${p} » (mise en page) : utiliser transform/opacity ou Flip`));
  }
  // @keyframes : corps délimité par comptage des accolades (les blocs sur une ligne sont fréquents).
  for (const m of t.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
    let i = m.index + m[0].length; let prof = 1;
    while (i < t.length && prof > 0) { if (t[i] === '{') prof++; else if (t[i] === '}') prof--; i++; }
    const corps = t.slice(m.index + m[0].length, i - 1);
    const prop = corps.match(new RegExp(`(?:^|[;{\\s])(${MISE_EN_PAGE})\\s*:`));
    if (prop) bloquants.push(`${rel}:${ligne(m.index)} : @keyframes ${m[1]} anime « ${prop[1]} » (mise en page)`);
  }
  // Contenu invisible avant le défilement : gsap.from(…, { opacity: 0, …, scrollTrigger }) laisse le bloc à 0
  // tant qu'on n'y est pas arrivé. Règle : partir d'un état visible (opacité >= 0,35) ou d'un simple décalage.
  for (const m of t.matchAll(/gsap\.from\(([^;]*?)\);/gs)) {
    if (/scrollTrigger/.test(m[1]) && /(?:opacity|autoAlpha)\s*:\s*0(?![.\d])/.test(m[1])) bloquants.push(`${rel}:${ligne(m.index)} : révélation au défilement depuis opacity 0 (contenu invisible avant d'y arriver) : partir d'une opacité ≥ 0,35`);
  }
  for (const m of t.matchAll(/gsap\.(?:to|from|fromTo|set)\([^)]*?\{([^}]*)\}/g)) {
    const prop = m[1].match(/\b(left|top|right|bottom|width|height|margin\w*|padding\w*)\s*:/);
    if (prop && !/\bset\(/.test(m[0])) bloquants.push(`${rel}:${ligne(m.index)} : tween GSAP sur « ${prop[1]} » (mise en page) : utiliser x/y/scale ou Flip`);
  }
}

const anime = /gsap\.|@keyframes|transition\s*:|\.animate\(|motion\./.test(texteTotal);
if (/gsap\./.test(texteTotal) && /transition\s*:[^;]*\btransform\b/.test(texteTotal)) avertissements.push('transition CSS sur « transform » alors que GSAP anime la page : si GSAP anime aussi ces éléments, conflit (élément bloqué à mi-course). Préférer la propriété « scale » pour :active');
const reduit = /prefers-reduced-motion/.test(texteTotal) || /gsap\.matchMedia/.test(texteTotal);
if (anime && !reduit) bloquants.push('aucune prise en charge de prefers-reduced-motion (media query CSS ou gsap.matchMedia)');
if (/new\s+Lenis\s*\(/.test(texteTotal)) {
  const autour = texteTotal.slice(Math.max(0, texteTotal.search(/new\s+Lenis\s*\(/) - 1500), texteTotal.search(/new\s+Lenis\s*\(/));
  if (!/reduced-motion|reduit|reduce|matchMedia/.test(autour)) bloquants.push('Lenis est créé sans condition de mouvement réduit');
}
// CSS natif d'abord (motion-site) : animations liées au défilement (animation-timeline, view/scroll
// timelines) et transitions de vue comptent comme du mouvement au même titre que GSAP.
// Seules les déclarations comptent (terminées par ; ou }), pas les conditions @supports (…).
const natif = (texteTotal.match(/(animation-timeline\s*:\s*((view|scroll)\([^)]*\)|--[\w-]+)|(view|scroll)-timeline(-name)?\s*:\s*[^;})]+)\s*(?=[;}])/g) || []).length;
const transitionsVue = /startViewTransition\s*\(|@view-transition/.test(texteTotal);
const moteur = /gsap\.|from\s+['"]motion|framer-motion|animejs|anime\(/.test(texteTotal) || natif > 0 || transitionsVue;
const scroll = (texteTotal.match(/scrollTrigger\s*:|ScrollTrigger\.create|ScrollTrigger\.batch/g) || []).length + natif;
if (natif > 0 && !/@supports[^{]*animation-timeline/.test(texteTotal)) avertissements.push('animation CSS liée au défilement sans @supports ((animation-timeline: view()) …) : Baseline depuis le 2026-10-27 seulement ; déclarer l\'effet derrière @supports, avec un repli (IntersectionObserver) s\'il porte du sens');
const epingles = (texteTotal.match(/\bpin\s*:\s*(true|['"#.])/g) || []).length;
const scrub = (texteTotal.match(/\bscrub\s*:/g) || []).length;
const split = /SplitText/.test(texteTotal); const lenis = /new\s+Lenis/.test(texteTotal); const flip = /Flip\.(from|fit|getState)/.test(texteTotal);
const geste = flip || /Draggable\.create/.test(texteTotal) || transitionsVue;
const vie = [[moteur, 'aucun mouvement (CSS lié au défilement, transitions de vue, GSAP, Motion, anime.js) : page probablement statique'],
  [scroll > 0, 'aucune animation déclenchée au défilement (animation-timeline CSS ou ScrollTrigger)'],
  [epingles + scrub + natif > 0 || geste, 'aucun moment épinglé ou lié au défilement, ni geste animé (animation-timeline, transition de vue, Flip, Draggable)']];
for (const [ok, msg] of vie) if (!ok) (opts['exiger-vie'] ? bloquants : avertissements).push(msg);

console.log(`Motion : ${path.relative(RACINE, dossier) || '.'} (${fichiers.length} fichier(s))`);
console.log(`  mouvement ${moteur ? '✓' : '✗'} · CSS natif ${natif} · transitions de vue ${transitionsVue ? '✓' : '–'} · défilement ${scroll} déclencheur(s) · épinglé ${epingles} · scrub ${scrub} · SplitText ${split ? '✓' : '–'} · Lenis ${lenis ? '✓' : '–'} · Flip ${flip ? '✓' : '–'} · mouvement réduit ${reduit ? '✓' : '✗'}`);
avertissements.forEach((a) => console.log(`  ⚠ ${a}`));
bloquants.forEach((b) => console.log(`  ✗ ${b}`));
if (!bloquants.length) console.log('✓ règles respectées : transform/opacity seulement, mouvement réduit pris en charge');
process.exit(bloquants.length ? 2 : 0);
