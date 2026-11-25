#!/usr/bin/env node
// Exemples et médias du skill MotionSites (nouveau design), installés localement à une version figée.
//
//   node outils/motionsites.cjs installer   (npm run motionsites)   télécharge et installe
//   node outils/motionsites.cjs verifier                            code 0 si installés à la bonne version
//
// Pourquoi ce script : dans Motionsites-AI/claude-skill, les consignes, références et scripts sont sous
// licence MIT (versionnés dans .claude/skills/motionsites-web-builder/), mais les exemples (« examples ») et
// les médias (« media ») sont © MotionSites : utilisables pour construire des sites, y compris pour des
// clients, mais NI revendus NI redistribués. Les mettre dans ce dépôt serait les redistribuer. Ils sont donc
// téléchargés depuis la source officielle, au commit figé ci-dessous, dans des dossiers ignorés par git
// (.gitignore), comme le moteur d'impeccable.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const RACINE = path.resolve(__dirname, '..');
const COMMIT = 'faa30d512e3973e58675c72101a7ef42ed37ae83'; // 2026-10-26
const DEPOT = 'Motionsites-AI/claude-skill';
const SKILL = path.join(RACINE, '.claude', 'skills', 'motionsites-web-builder');
const DOSSIERS = ['examples', 'media'];
const TEMOIN = path.join(SKILL, '.motionsites-version');

function installe() {
  try { return fs.readFileSync(TEMOIN, 'utf8').trim() === COMMIT && DOSSIERS.every((d) => fs.existsSync(path.join(SKILL, d))); } catch { return false; }
}

async function installer() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'motionsites-'));
  try {
    const url = `https://codeload.github.com/${DEPOT}/tar.gz/${COMMIT}`;
    const rep = await fetch(url);
    if (!rep.ok) throw new Error(`téléchargement refusé (${rep.status}) : ${url}`);
    const archive = path.join(tmp, 'skill.tar.gz');
    fs.writeFileSync(archive, Buffer.from(await rep.arrayBuffer()));
    execFileSync('tar', ['-xzf', archive, '-C', tmp]);
    const racineArchive = fs.readdirSync(tmp).find((n) => n.startsWith('claude-skill-'));
    if (!racineArchive) throw new Error('archive inattendue : dossier claude-skill-* introuvable.');
    const source = path.join(tmp, racineArchive, 'plugins', 'motionsites-web-builder', 'skills', 'motionsites-web-builder');
    for (const d of DOSSIERS) {
      if (!fs.existsSync(path.join(source, d))) throw new Error(`dossier « ${d} » absent de la source.`);
      fs.rmSync(path.join(SKILL, d), { recursive: true, force: true });
      fs.cpSync(path.join(source, d), path.join(SKILL, d), { recursive: true });
    }
    fs.writeFileSync(TEMOIN, `${COMMIT}\n`);
    const compte = (d) => fs.readdirSync(path.join(SKILL, d)).length;
    console.log(`✓ MotionSites ${COMMIT} : ${compte('examples')} fichiers d'exemples, ${compte('media')} fichiers de médias, dans .claude/skills/motionsites-web-builder/ (ignorés par git).`);
    console.log('  Licence : © MotionSites, utilisables pour construire des sites (clients compris), ni revente ni redistribution.');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

if (require.main === module) {
  const action = process.argv[2] || 'installer';
  if (action === 'verifier') {
    const ok = installe();
    console.log(ok ? `✓ exemples et médias MotionSites installés (${COMMIT}).` : '✗ exemples et médias MotionSites absents ou d\'une autre version : npm run motionsites');
    process.exit(ok ? 0 : 1);
  } else if (action === 'installer') {
    installer().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
  } else { console.error('usage : node outils/motionsites.cjs <installer|verifier>'); process.exit(1); }
}

module.exports = { COMMIT, DOSSIERS, DEPOT };
