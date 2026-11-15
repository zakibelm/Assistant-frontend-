#!/usr/bin/env node
// Vérifie qu'une livraison respecte les seuils de qualité de l'atelier.
// Usage : node outils/seuils.cjs <nom>
// Lit references/<nom>/lighthouse-avant.json, lighthouse-apres.json et apres-controle.json.
// Échoue (code 2) si :
//   - une note Lighthouse baisse entre avant et après (tolérance de 2 points pour la performance,
//     qui varie d'une exécution à l'autre) ;
//   - l'accessibilité après est sous 95, en mobile ou en bureau ;
//   - la page après déborde horizontalement ou écrit dans la console, à une des trois tailles.
const fs = require('fs');
const path = require('path');
const { RACINE, lireArguments, arreter } = require('./commun.cjs');

const ACCESSIBILITE_MIN = 95;
const TOLERANCE = { performance: 2 };

const { pos } = lireArguments();
const [nom] = pos;
if (!nom) arreter('usage : node outils/seuils.cjs <nom>');
const refs = path.join(RACINE, 'references', nom);
const lire = (f) => { try { return JSON.parse(fs.readFileSync(path.join(refs, f), 'utf8')); } catch { return null; } };

const avant = lire('lighthouse-avant.json');
const apres = lire('lighthouse-apres.json');
const controle = lire('apres-controle.json');
if (!apres || !controle) arreter(`mesures « après » manquantes dans references/${nom}/ (lighthouse-apres.json, apres-controle.json).`);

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
for (const [taille, r] of Object.entries(controle.tailles)) {
  if (r.debordementHorizontal) echecs.push(`${taille} : débordement horizontal (${r.largeurContenu} px pour ${r.largeurEcran})`);
  r.console.forEach((m) => echecs.push(`${taille} : console : ${m}`));
}

if (echecs.length) {
  console.log(`✗ ${nom} : ${echecs.length} seuil(s) non respecté(s)`);
  echecs.forEach((e) => console.log('  ' + e));
  process.exit(2);
}
console.log(`✓ ${nom} : seuils respectés (aucune note en baisse, accessibilité ≥ ${ACCESSIBILITE_MIN}, ni débordement ni console)`);
