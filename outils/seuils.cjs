#!/usr/bin/env node
// Vérifie qu'une livraison respecte les seuils de qualité de l'atelier.
// Usage : node outils/seuils.cjs <nom>
// Lit references/<nom>/lighthouse-avant.json, lighthouse-apres.json et apres-controle.json.
// Rapports validés AVANT tout calcul (outils/preuves.cjs) : un rapport absent, vide, incomplet ou aux
// valeurs non finies ou hors domaine fait échouer les seuils (code 2) — on ne valide jamais sur du vide.
// Obligatoires : lighthouse-apres.json, apres-controle.json, apres-accessibilite.json et
// apres-interactions.json (ces deux derniers dispensés seulement par une exemption écrite de leur
// contrôle, tests/<nom>/exemptions.json) ; en refonte, les mêmes rapports « avant ».
// Échoue (code 2) si :
//   - une note Lighthouse baisse entre avant et après (tolérance de 2 points pour la performance,
//     qui varie d'une exécution à l'autre) ;
//   - l'accessibilité après est sous 95, en mobile ou en bureau ;
//   - une mesure Lighthouse après dépasse son budget (Core Web Vitals « bons » de Google : LCP ≤ 2,5 s,
//     CLS ≤ 0,1, TBT ≤ 200 ms en approximation de laboratoire de l'INP ; poids ≤ 1,6 Mo), sauf si
//     l'original dépassait déjà et que la refonte ne fait pas pire ;
//   - (si audité par outils/accessibilite.cjs) axe-core trouve après une violation WCAG 2.2 grave ou
//     critique, ou une règle violée qui ne l'était pas dans l'original ;
//   - la page après déborde horizontalement ou écrit dans la console, à une des trois tailles, sur une des pages ;
//   - (si interactions mesurées) focus invisible, piège à clavier, débordement au zoom, animation en boucle
//     ou vidéo en lecture sous mouvement réduit, état interactif impossible à capturer.
const fs = require('fs');
const path = require('path');
const { RACINE, lireArguments, arreter, trierConsole, sansOriginal } = require('./commun.cjs');
const { validerLighthouse, validerControle, validerAxe, validerInteractions } = require('./preuves.cjs');
const { exemptions } = require('./verdict.cjs');

const ACCESSIBILITE_MIN = 95;
const TOLERANCE = { performance: 2 };
const BUDGETS = { lcp: 2500, cls: 0.1, tbt: 200, poids: 1.6 * 1024 * 1024 };
const UNITES = { lcp: ' ms', cls: '', tbt: ' ms', poids: ' octets' };

const { pos } = lireArguments();
const [nom] = pos;
if (!nom) arreter('usage : node outils/seuils.cjs <nom>');
const refs = path.join(RACINE, 'references', nom);
const lire = (f) => { try { return JSON.parse(fs.readFileSync(path.join(refs, f), 'utf8')); } catch { return null; } };

const avant = lire('lighthouse-avant.json');
const apres = lire('lighthouse-apres.json');
const controle = lire('apres-controle.json');
if (!apres || !controle) arreter(`mesures « après » manquantes dans references/${nom}/ (lighthouse-apres.json, apres-controle.json).`);

// Schémas stricts : chaque rapport attendu doit exister et être complet.
{
  const original = !sansOriginal(nom);
  const exempte = exemptions(RACINE, nom).exemptions;
  const invalides = [];
  const exiger = (fichier, valider, obligatoire) => {
    const r = lire(fichier);
    if (!r) { if (obligatoire) invalides.push(`${fichier} : absent`); return; }
    invalides.push(...valider(r, fichier));
  };
  for (const etat of original ? ['avant', 'apres'] : ['apres']) {
    exiger(`lighthouse-${etat}.json`, validerLighthouse, true);
    exiger(`${etat}-controle.json`, validerControle, true);
    exiger(`${etat}-accessibilite.json`, validerAxe, !exempte.accessibilite);
    exiger(`${etat}-interactions.json`, validerInteractions, !exempte.interactions);
  }
  // Un rapport « avant » présent sans original (création) est validé aussi, s'il existe.
  if (!original) { exiger('lighthouse-avant.json', validerLighthouse, false); exiger('avant-controle.json', validerControle, false); }
  if (invalides.length) {
    console.log(`✗ ${nom} : ${invalides.length} rapport(s) absent(s) ou invalide(s) : les seuils ne peuvent pas être vérifiés.`);
    invalides.forEach((e) => console.log('  ' + e));
    process.exit(2);
  }
}

const echecs = [];
for (const [appareil, { notes }] of Object.entries(apres.appareils)) {
  if (notes.accessibilite < ACCESSIBILITE_MIN) echecs.push(`${appareil} : accessibilité ${notes.accessibilite} < ${ACCESSIBILITE_MIN}`);
  const ref = avant?.appareils?.[appareil]?.notes;
  if (!ref) continue;
  for (const [cle, valeur] of Object.entries(notes)) {
    const baisse = ref[cle] - valeur;
    if (baisse > (TOLERANCE[cle] || 0)) echecs.push(`${appareil} : ${cle} baisse de ${ref[cle]} à ${valeur}`);
  }
}
for (const [appareil, { mesures }] of Object.entries(apres.appareils)) {
  if (!mesures) continue; // rapport antérieur à l'ajout des mesures
  const ref = avant?.appareils?.[appareil]?.mesures || {};
  for (const [cle, budget] of Object.entries(BUDGETS)) {
    const v = mesures[cle];
    if (v === undefined || v <= budget) continue;
    if (ref[cle] !== undefined && ref[cle] > budget && v <= ref[cle]) {
      console.log(`  toléré (l'original dépassait déjà, sans aggravation) : ${appareil} : ${cle} ${v}${UNITES[cle]} > ${budget}${UNITES[cle]}`);
      continue;
    }
    echecs.push(`${appareil} : ${cle} ${v}${UNITES[cle]} dépasse le budget de ${budget}${UNITES[cle]}`);
  }
}
// Accessibilité WCAG 2.2 (outils/accessibilite.cjs), si elle a été auditée.
const axeApres = lire('apres-accessibilite.json');
const axeAvant = lire('avant-accessibilite.json');
if (axeApres) {
  const reglesAvant = new Set();
  for (const tailles of Object.values(axeAvant?.pages || {})) for (const { violations } of Object.values(tailles)) violations.forEach((v) => reglesAvant.add(v.regle));
  for (const [route, tailles] of Object.entries(axeApres.pages)) {
    const vues = new Set();
    for (const [taille, { violations }] of Object.entries(tailles)) {
      for (const v of violations) {
        if (vues.has(v.regle)) continue;
        vues.add(v.regle);
        if (v.impact === 'critique' || v.impact === 'grave') echecs.push(`axe · ${route} · ${taille} : ${v.impact} · ${v.regle} (${v.aide}) sur ${v.cibles[0] || '?'}`);
        else if (axeAvant && !reglesAvant.has(v.regle)) echecs.push(`axe · ${route} · ${taille} : nouvelle violation ${v.impact} · ${v.regle} (${v.aide})`);
      }
    }
  }
}
for (const [route, tailles] of Object.entries(controle.pages || { '/': controle.tailles })) {
  const ou = Object.keys(controle.pages || {}).length > 1 ? `${route} · ` : '';
  for (const [taille, r] of Object.entries(tailles)) {
    if (r.debordementHorizontal) echecs.push(`${ou}${taille} : débordement horizontal (${r.largeurContenu} px pour ${r.largeurEcran})`);
    const { bloquants, toleres } = trierConsole(nom, route, taille, r.console);
    bloquants.forEach((m) => echecs.push(`${ou}${taille} : console : ${m}`));
    toleres.forEach((m) => console.log(`  toléré (approuvé, déjà présent avant) : ${ou}${taille} : ${m}`));
  }
}
// Interactions (outils/interactions.cjs), si elles ont été mesurées.
const inter = lire('apres-interactions.json');
if (inter) {
  if (inter.clavier.piege) echecs.push('clavier : piège (le focus ne bouge plus)');
  if (!inter.clavier.arrets) echecs.push('clavier : aucun élément atteignable au Tab');
  inter.clavier.sansFocusVisible.forEach((e) => echecs.push(`clavier : focus invisible sur ${e}`));
  for (const [z, r] of Object.entries(inter.zoom)) if (r.debordement) echecs.push(`${z} : débordement (${r.largeurContenu} px pour ${r.largeur})`);
  for (const [route, m] of Object.entries(inter.mouvementReduit.pages || { '/': inter.mouvementReduit })) {
    m.animationsEnBoucle.forEach((a) => echecs.push(`mouvement réduit · ${route} : animation en boucle (${a})`));
    if (m.videosEnLecture) echecs.push(`mouvement réduit · ${route} : ${m.videosEnLecture} vidéo(s) en lecture`);
  }
  inter.etats.filter((e) => e.erreur).forEach((e) => echecs.push(`état « ${e.etat} » (${e.taille}) impossible à capturer : ${e.erreur}`));
}

if (echecs.length) {
  console.log(`✗ ${nom} : ${echecs.length} seuil(s) non respecté(s)`);
  echecs.forEach((e) => console.log('  ' + e));
  process.exit(2);
}
console.log(`✓ ${nom} : seuils respectés (${avant ? 'aucune note en baisse' : 'seuils absolus, sans original'}, accessibilité ≥ ${ACCESSIBILITE_MIN}, budgets LCP/CLS/TBT/poids, ni débordement ni console${axeApres ? ', WCAG 2.2 sans violation grave' : ''}${inter ? ', clavier, zoom et mouvement réduit conformes' : ''})`);
