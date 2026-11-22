#!/usr/bin/env node
// Constat de modernité du code, avec Modern Web Guidance (Google Chrome, Apache 2.0), version figée
// dans package.json (devDependency exacte, installée par `npm ci`). Télémétrie toujours coupée.
//
// Usage : node outils/modernite.cjs <nom> [avant|apres]    (sans état : les deux qui existent)
//
// Lance `legacy-scan` sur entrees/<nom> (avant) et sorties/<nom> (après), écrit
// references/<nom>/modernite-<état>.json et affiche les constats, guide par guide.
// Après, il compare : un guide signalé dans la refonte mais pas dans l'original = code ancien AJOUTÉ par
// la refonte, à corriger en priorité.
//
// C'est un CONSTAT, pas une barrière : code 0 même avec des constats. Code 1 seulement si l'outil ne peut
// pas tourner (paquet absent : `npm ci`). Raison : legacy-scan ne couvre qu'environ 20 % des guides
// (règles déterministes) ; un résultat vide ne prouve pas que tout est moderne, et ses faux positifs
// n'ont pas encore été mesurés sur nos refontes.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RACINE = path.resolve(__dirname, '..');

// Résumé d'un rapport legacy-scan --json : total et constats par guide (fichier:ligne, message).
function resumer(rapport) {
  const guides = (rapport?.guides || []).map((g) => ({
    guide: g.guideId,
    nombre: g.count,
    constats: (g.rules || []).flatMap((r) => (r.findings || []).map((f) => ({ fichier: f.file, ligne: f.line, message: f.message }))),
  }));
  return { total: rapport?.totalFindings ?? guides.reduce((n, g) => n + g.nombre, 0), guides, couverture: rapport?.note || '' };
}

// Guides signalés après la refonte et absents de l'original : ancien code introduit par la refonte.
function ajouts(avant, apres) {
  const deja = new Set((avant?.guides || []).map((g) => g.guide));
  return (apres?.guides || []).filter((g) => !deja.has(g.guide)).map((g) => g.guide);
}

function scanner(dossier) {
  const outil = path.join(RACINE, 'node_modules', 'modern-web-guidance', 'skills', 'modern-web-guidance', 'modern-web.mjs');
  if (!fs.existsSync(outil)) return { erreur: 'modern-web-guidance absent : lancer `npm ci` (version figée dans package.json).' };
  const r = spawnSync(process.execPath, [outil, 'legacy-scan', dossier, '--json'], {
    cwd: RACINE, encoding: 'utf8', timeout: 180000, maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, DISABLE_TELEMETRY: '1' },
  });
  if (r.status !== 0) return { erreur: `legacy-scan a échoué (code ${r.status}) : ${(r.stderr || '').slice(-400)}` };
  try { return { rapport: JSON.parse(r.stdout) }; } catch { return { erreur: 'rapport de legacy-scan illisible.' }; }
}

if (require.main === module) {
  const [nom, seul] = process.argv.slice(2);
  if (!nom) { console.error('usage : node outils/modernite.cjs <nom> [avant|apres]'); process.exit(1); }
  const dossiers = { avant: path.join(RACINE, 'entrees', nom), apres: path.join(RACINE, 'sorties', nom) };
  const etats = (seul ? [seul] : ['avant', 'apres']).filter((e) => fs.existsSync(dossiers[e]));
  if (!etats.length) { console.error(`aucun dossier à analyser pour ${nom}.`); process.exit(1); }
  const refs = path.join(RACINE, 'references', nom);
  fs.mkdirSync(refs, { recursive: true });
  const version = (() => { try { return require(path.join(RACINE, 'node_modules', 'modern-web-guidance', 'package.json')).version; } catch { return null; } })();
  const resumes = {};
  for (const etat of etats) {
    const { rapport, erreur } = scanner(dossiers[etat]);
    if (erreur) { console.error(`✗ ${erreur}`); process.exit(1); }
    resumes[etat] = resumer(rapport);
    fs.writeFileSync(path.join(refs, `modernite-${etat}.json`), JSON.stringify({ nom, etat, outil: 'modern-web-guidance', version, date: new Date().toISOString(), ...resumes[etat] }, null, 2) + '\n');
    console.log(`${etat.padEnd(5)} : ${resumes[etat].total} constat(s) de code ancien${resumes[etat].guides.length ? ` (${resumes[etat].guides.map((g) => `${g.guide} ×${g.nombre}`).join(', ')})` : ''}`);
    for (const g of resumes[etat].guides) for (const c of g.constats.slice(0, 5)) console.log(`    ${g.guide} · ${c.fichier}:${c.ligne} — ${c.message}`);
  }
  if (resumes.avant && resumes.apres) {
    const nouveaux = ajouts(resumes.avant, resumes.apres);
    console.log(nouveaux.length
      ? `! La refonte AJOUTE du code ancien (${nouveaux.join(', ')}) : à corriger, voir \`npx modern-web-guidance retrieve <guide>\`.`
      : '✓ La refonte n\'ajoute aucun motif ancien détectable.');
  }
  console.log('  (constat, non bloquant : legacy-scan couvre environ 20 % des guides ; un résultat vide ne prouve pas que tout est moderne)');
}

module.exports = { resumer, ajouts };
