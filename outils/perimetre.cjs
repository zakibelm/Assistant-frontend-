#!/usr/bin/env node
// Périmètre de la refonte : les fichiers protégés (logique métier, services, types, configuration de
// la base…) doivent rester IDENTIQUES, octet pour octet, à ceux de l'entrée.
//
// Usage : node outils/perimetre.cjs <nom> [apres|<id-de-variante>]     (npm run perimetre -- <nom>)
//         sans second argument : sorties/<nom> s'il existe, puis chaque variante de bac-a-sable/<nom>/.
//
// Le périmètre s'écrit dans tests/<nom>/perimetre.json :
//   { "proteges": ["services/**", "types.ts", "constants.tsx"], "raison": "logique métier : jamais modifiée" }
// Motifs : chemins relatifs à la racine de l'interface, `*` = un segment, `**` = n'importe quelle profondeur.
//
// Pourquoi : le test de logique prouve que le COMPORTEMENT est identique sur les parcours écrits ; ce
// contrôle prouve que le CODE protégé n'a pas bougé du tout, y compris sur les chemins qu'aucun parcours
// ne couvre. Un lien symbolique vers le fichier de l'entrée est accepté (son contenu est identique).
//
// Refus (code 2) si un fichier protégé est modifié, supprimé, ou si un fichier est AJOUTÉ dans une zone
// protégée. Code 1 si le périmètre est illisible. Obligatoire pour une livraison d'interface à serveur
// (tests/<nom>/serveur.cjs : application avec base ou API) ; facultatif sinon (voir verdict.cjs).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RACINE = path.resolve(__dirname, '..');
const IGNORES = new Set(['node_modules', '.git', 'dist', '.vite', '.publication']);

// `**` : zéro ou plusieurs segments ; `*` : un segment sans « / » ; le reste est littéral.
function motifVersRegex(motif) {
  const m = motif.replace(/^\.?\//, '').replace(/\/$/, '/**');
  let r = '';
  for (let i = 0; i < m.length; i++) {
    if (m.startsWith('**/', i)) { r += '(?:.*/)?'; i += 2; }
    else if (m.startsWith('**', i)) { r += '.*'; i += 1; }
    else if (m[i] === '*') r += '[^/]*';
    else if (m[i] === '?') r += '[^/]';
    else r += m[i].replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${r}$`);
}

// Fichiers (chemins relatifs, séparateur « / ») ; suit les liens symboliques vers des fichiers.
function lister(dossier, base = dossier) {
  if (!fs.existsSync(dossier)) return [];
  const liste = [];
  for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
    if (IGNORES.has(e.name)) continue;
    const absolu = path.join(dossier, e.name);
    let stat;
    try { stat = fs.statSync(absolu); } catch { continue; } // lien cassé : ignoré ici, signalé s'il est protégé
    if (stat.isDirectory()) liste.push(...lister(absolu, base));
    else liste.push(path.relative(base, absolu).split(path.sep).join('/'));
  }
  return liste;
}

const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

// Compare la zone protégée de l'entrée et de la cible : { identiques, modifies, supprimes, ajoutes }.
function comparer(entree, cible, motifs) {
  const regex = motifs.map(motifVersRegex);
  const protege = (f) => regex.some((r) => r.test(f));
  const avant = lister(entree).filter(protege);
  const apres = new Set(lister(cible).filter(protege));
  const r = { identiques: [], modifies: [], supprimes: [], ajoutes: [] };
  for (const f of avant) {
    if (!apres.has(f)) r.supprimes.push(f);
    else (hash(path.join(entree, f)) === hash(path.join(cible, f)) ? r.identiques : r.modifies).push(f);
    apres.delete(f);
  }
  r.ajoutes = [...apres];
  return r;
}

const refusee = (r) => r.modifies.length + r.supprimes.length + r.ajoutes.length > 0;

const { lirePerimetre } = require('./verdict.cjs');

if (require.main === module) {
  const [nom, quoi] = process.argv.slice(2);
  if (!nom) { console.error('usage : node outils/perimetre.cjs <nom> [apres|<id-de-variante>]'); process.exit(1); }
  const p = lirePerimetre(RACINE, nom);
  if (p.absent) { console.error(`✗ tests/${nom}/perimetre.json manque : rien ne dit quels fichiers la refonte ne doit pas toucher.`); process.exit(1); }
  if (p.erreur) { console.error(`✗ ${p.erreur}`); process.exit(1); }
  const entree = path.join(RACINE, 'entrees', nom);
  const bac = path.join(RACINE, 'bac-a-sable', nom);
  const cibles = quoi === 'apres' ? [['sorties', path.join(RACINE, 'sorties', nom)]]
    : quoi ? [[`variante ${quoi}`, path.join(bac, quoi)]]
    : [...(fs.existsSync(path.join(RACINE, 'sorties', nom)) ? [['sorties', path.join(RACINE, 'sorties', nom)]] : []),
      ...(fs.existsSync(bac) ? fs.readdirSync(bac, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => [`variante ${e.name}`, path.join(bac, e.name)]) : [])];
  if (!cibles.length) { console.error(`✗ rien à contrôler pour ${nom} (ni sortie ni variante).`); process.exit(1); }
  console.log(`Périmètre de ${nom} : ${p.proteges.join(', ')} — ${p.raison}`);
  let ok = true;
  for (const [titre, cible] of cibles) {
    if (!fs.existsSync(cible)) { console.log(`✗ ${titre} : dossier absent.`); ok = false; continue; }
    const r = comparer(entree, cible, p.proteges);
    if (!r.identiques.length && !refusee(r)) { console.log(`✗ ${titre} : aucun fichier de l'entrée ne correspond aux motifs (motifs à corriger).`); ok = false; continue; }
    if (refusee(r)) {
      ok = false;
      console.log(`✗ ${titre} : zone protégée touchée`);
      for (const f of r.modifies) console.log(`    modifié  ${f}`);
      for (const f of r.supprimes) console.log(`    supprimé ${f}`);
      for (const f of r.ajoutes) console.log(`    ajouté   ${f}`);
    } else console.log(`✓ ${titre} : ${r.identiques.length} fichier(s) protégé(s) identique(s) à l'entrée`);
  }
  process.exit(ok ? 0 : 2);
}

module.exports = { motifVersRegex, comparer, refusee, lirePerimetre, lister };
