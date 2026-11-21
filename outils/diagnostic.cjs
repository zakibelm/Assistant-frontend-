#!/usr/bin/env node
// Diagnostic de l'environnement, AVANT tout contrôle : si l'atelier ne peut pas tourner ici, on le dit
// tout de suite, avec la cause et l'action, au lieu de laisser chaque interface échouer pour une raison
// qui n'a rien à voir avec elle.
//
// Usage : node outils/diagnostic.cjs        (code 0 si l'environnement est prêt, 1 sinon)
// Lancé automatiquement par outils/ci.cjs ; un échec y est classé « environnement ».
//
// Vérifie : Node (au moins la version majeure de .nvmrc), chaque dépendance de package.json installée
// à sa version figée, le navigateur Chromium de Playwright (présent et démarrable), un port local libre,
// et l'écriture dans references/. git absent n'est qu'un avertissement (les rapports n'auront pas de commit).
const fs = require('fs');
const path = require('path');
const net = require('net');
const { execSync } = require('child_process');

const RACINE = path.resolve(__dirname, '..');

// Règles pures : reçoivent ce qui a été observé, rendent la liste des contrôles.
function controles(obs) {
  const liste = [];
  const majeur = (v) => Number(String(v || '').replace(/^v/, '').split('.')[0]);
  const attendu = majeur(obs.nvmrc);
  liste.push({
    nom: 'Node', ok: !attendu || majeur(obs.node) >= attendu, critique: true,
    detail: `Node ${obs.node}${attendu ? ` (au moins ${attendu} demandé par .nvmrc)` : ''}`,
    action: `Installer Node ${obs.nvmrc || 'récent'} (par ex. avec nvm : nvm install).`,
  });
  for (const [paquet, version] of Object.entries(obs.attendues || {})) {
    const installee = obs.installees?.[paquet];
    liste.push({
      nom: paquet, ok: installee === version, critique: true,
      detail: installee ? `${paquet} ${installee}${installee === version ? '' : ` (figé à ${version})`}` : `${paquet} absent (figé à ${version})`,
      action: 'npm ci (installe les versions figées par package-lock.json).',
    });
  }
  liste.push({
    nom: 'Chromium', ok: !!obs.chromium?.ok, critique: true,
    detail: obs.chromium?.ok ? `Chromium de Playwright démarre (${obs.chromium.version || 'version inconnue'})` : `Chromium indisponible : ${obs.chromium?.erreur || 'raison inconnue'}`,
    action: 'npx playwright install --with-deps chromium',
  });
  liste.push({ nom: 'Port local', ok: !!obs.port, critique: true, detail: obs.port ? 'un port local est disponible' : 'impossible d\'ouvrir un port sur 127.0.0.1', action: 'Vérifier le pare-feu ou le bac à sable qui bloque les connexions locales.' });
  liste.push({ nom: 'Écriture', ok: !!obs.ecriture, critique: true, detail: obs.ecriture ? 'references/ est accessible en écriture' : 'écriture impossible dans references/', action: 'Libérer de l\'espace disque ou corriger les droits du dossier.' });
  liste.push({ nom: 'git', ok: !!obs.git, critique: false, detail: obs.git ? `git ${obs.git}` : 'git absent : les rapports ne porteront pas de commit', action: 'Installer git pour rattacher chaque rapport à un commit.' });
  return liste;
}
const pret = (liste) => liste.every((c) => c.ok || !c.critique);

async function observer() {
  const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8').trim(); } catch { return null; } };
  const pkg = JSON.parse(lire('package.json') || '{}');
  const attendues = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const installees = {};
  for (const p of Object.keys(attendues)) {
    try { installees[p] = JSON.parse(fs.readFileSync(require.resolve(`${p}/package.json`, { paths: [RACINE] }), 'utf8')).version; } catch { /* absent */ }
  }
  let chromium = { ok: false, erreur: 'playwright absent' };
  try {
    const { chromium: c } = require(require.resolve('playwright', { paths: [RACINE] }));
    const navigateur = await Promise.race([c.launch(), new Promise((_, ko) => setTimeout(() => ko(new Error('démarrage > 30 s')), 30000))]);
    chromium = { ok: true, version: navigateur.version() };
    await navigateur.close();
  } catch (e) { chromium = { ok: false, erreur: e.message.split('\n')[0] }; }
  const port = await new Promise((ok) => {
    const s = net.createServer();
    s.once('error', () => ok(false));
    s.listen(0, '127.0.0.1', () => s.close(() => ok(true)));
  });
  let ecriture = false;
  try {
    const d = path.join(RACINE, 'references');
    fs.mkdirSync(d, { recursive: true });
    const f = path.join(d, `.diagnostic-${process.pid}`);
    fs.writeFileSync(f, 'ok'); fs.rmSync(f);
    ecriture = true;
  } catch { /* écriture impossible */ }
  let git = null;
  try { git = execSync('git --version', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().replace(/^git version /, ''); } catch { /* absent */ }
  return { node: process.version, nvmrc: lire('.nvmrc'), attendues, installees, chromium, port, ecriture, git };
}

if (require.main === module) {
  observer().then((obs) => {
    const liste = controles(obs);
    console.log('Diagnostic de l\'environnement');
    for (const c of liste) console.log(`${c.ok ? '✓' : c.critique ? '✗' : '!'} ${c.detail}${c.ok ? '' : `\n    → ${c.action}`}`);
    const ok = pret(liste);
    console.log(ok ? 'Environnement prêt.' : 'Environnement non prêt : corriger les points ✗ avant de lancer les contrôles.');
    process.exit(ok ? 0 : 1);
  }).catch((e) => { console.error(`Erreur du diagnostic : ${e.message}`); process.exit(1); });
}

module.exports = { controles, pret };
