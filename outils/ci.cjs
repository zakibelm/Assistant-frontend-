#!/usr/bin/env node
// Rejoue tous les contrôles de l'atelier, pour chaque interface qui a un scénario (tests/<nom>/).
// Usage : node outils/ci.cjs [nom…]    (sans nom : toutes les interfaces)
//
// Pour chaque interface :
//   - toujours : test de logique (attentes + comparaison si une sortie existe) ;
//   - si sorties/<nom>/ existe : captures et Lighthouse avant ET après, refaits dans le même
//     environnement pour que les notes soient comparables, puis seuils de qualité et page de comparaison.
// Écrit un résumé dans $GITHUB_STEP_SUMMARY quand il tourne dans GitHub Actions.
// Code de sortie : 0 si tout passe, 1 sinon.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { RACINE } = require('./commun.cjs');

const noms = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(path.join(RACINE, 'tests')).filter((n) => fs.existsSync(path.join(RACINE, 'tests', n, 'scenario.cjs'))).sort();

function etape(titre, script, args) {
  console.log(`\n▶ ${titre}`);
  const r = spawnSync(process.execPath, [path.join(RACINE, 'outils', script), ...args], { cwd: RACINE, stdio: 'inherit' });
  return r.status === 0;
}

const lignes = ['| Interface | Logique | Captures | Lighthouse | Seuils |', '| --- | --- | --- | --- | --- |'];
let toutPasse = true;
const ok = (b) => (b === null ? '—' : b ? '✓' : '✗');

for (const nom of noms) {
  console.log(`\n══════ ${nom} ══════`);
  const logique = etape('Logique métier', 'logique.cjs', [nom]);
  let captures = null; let lighthouse = null; let seuils = null;
  if (fs.existsSync(path.join(RACINE, 'sorties', nom, 'index.html'))) {
    captures = etape('Captures avant', 'captures.cjs', [nom, 'avant'])
      & etape('Captures après', 'captures.cjs', [nom, 'apres']);
    captures = !!captures;
    lighthouse = !!(etape('Lighthouse avant', 'lighthouse.cjs', [nom, 'avant'])
      & etape('Lighthouse après', 'lighthouse.cjs', [nom, 'apres']));
    seuils = lighthouse && etape('Seuils de qualité', 'seuils.cjs', [nom]);
    etape('Page de comparaison', 'comparaison.cjs', [nom]);
  }
  const passe = [logique, captures, lighthouse, seuils].every((b) => b !== false);
  if (!passe) toutPasse = false;
  lignes.push(`| ${nom} | ${ok(logique)} | ${ok(captures)} | ${ok(lighthouse)} | ${ok(seuils)} |`);
}

const resume = `## Contrôles de l'atelier\n\n${lignes.join('\n')}\n\n${toutPasse ? 'Tout passe.' : 'Au moins un contrôle échoue : voir le journal de l\'étape.'}\n`;
console.log(`\n${resume}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resume);
process.exit(toutPasse ? 0 : 1);
