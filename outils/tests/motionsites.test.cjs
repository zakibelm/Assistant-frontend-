// Tests MotionSites : protection de licence (parties © jamais versionnées) et défauts éliminatoires.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');
const { bloquants } = require('../creation.cjs');
const { COMMIT, DOSSIERS } = require('../motionsites.cjs');

const RACINE = path.join(__dirname, '..', '..');
const ignore = (f) => spawnSync('git', ['check-ignore', '-q', f], { cwd: RACINE }).status === 0;

test('licence : exemples et médias © MotionSites ne sont jamais versionnés', () => {
  for (const d of DOSSIERS) assert.ok(ignore(`.claude/skills/motionsites-web-builder/${d}/fichier.md`), `${d}/ doit être ignoré par git`);
  assert.ok(ignore('.claude/skills/motionsites-web-builder/.motionsites-version'));
});

test('licence : les parties MIT (consignes, références, scripts, LICENSE) restent versionnées', () => {
  for (const f of ['SKILL.md', 'LICENSE', 'references/review.md', 'scripts/shoot.py']) {
    assert.ok(!ignore(`.claude/skills/motionsites-web-builder/${f}`), `${f} doit rester versionné`);
  }
});

test('version figée : un commit complet, pas une branche', () => {
  assert.match(COMMIT, /^[0-9a-f]{40}$/);
});

const propre = { erreurs: [], echecs: [], debordement: false, largeur: 1440, images: [], videos: [] };

test('défauts éliminatoires : une page propre n\'en a aucun', () => {
  assert.deepEqual(bloquants({ desktop: propre, mobile: { ...propre, largeur: 390 } }), []);
});

test('défauts éliminatoires : console, requête, débordement, image et vidéo sont signalés', () => {
  const l = bloquants({
    desktop: { ...propre, erreurs: ['Uncaught TypeError: x'], echecs: ['404 https://exemple.test/hero.mp4'] },
    mobile: { ...propre, debordement: true, largeur: 488, images: ['a.jpg'], videos: ['b.mp4'] },
  });
  assert.equal(l.length, 5);
  assert.match(l.join('\n'), /erreur\(s\) de console/);
  assert.match(l.join('\n'), /débordement horizontal \(488px pour 390px\)/);
});
