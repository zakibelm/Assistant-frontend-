// Tests du verdict de livraison (node --test, sans navigateur).
//
// Les tests d'intégration lancent le vrai outils/ci.cjs dans un atelier temporaire dont les étapes
// (logique, captures, Lighthouse…) sont remplacées par des scripts qui réussissent, ou échouent
// quand leur nom figure dans la variable ECHEC. Ils prouvent que la CI REFUSE une mauvaise
// livraison pour la bonne raison, et qu'elle accepte toujours une livraison complète.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { projets, manquants, verdict } = require('../verdict.cjs');

const OUTILS = path.join(__dirname, '..');
const ETAPES = ['logique', 'approbation', 'preuve-regressions', 'captures', 'interactions', 'accessibilite', 'lighthouse', 'seuils', 'qualite', 'decision', 'comparaison'];

function atelier() {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-ci-'));
  fs.mkdirSync(path.join(racine, 'outils'));
  for (const f of ['ci.cjs', 'commun.cjs', 'verdict.cjs']) fs.copyFileSync(path.join(OUTILS, f), path.join(racine, 'outils', f));
  for (const e of ETAPES) {
    fs.writeFileSync(path.join(racine, 'outils', `${e}.cjs`),
      `process.exit((process.env.ECHEC || '').split(',').includes('${e}') ? 1 : 0);\n`);
  }
  for (const d of ['tests', 'sorties', 'entrees', 'references']) fs.mkdirSync(path.join(racine, d));
  return racine;
}
const ecrire = (racine, f, contenu = '') => { fs.mkdirSync(path.dirname(path.join(racine, f)), { recursive: true }); fs.writeFileSync(path.join(racine, f), contenu); };
function livraisonComplete(racine, nom) {
  ecrire(racine, `entrees/${nom}/index.html`, '<p>avant</p>');
  ecrire(racine, `tests/${nom}/scenario.cjs`, 'module.exports = {};');
  ecrire(racine, `tests/${nom}/regressions.cjs`, 'module.exports = [];');
  ecrire(racine, `sorties/${nom}/index.html`, '<p>après</p>');
}
function lancerCi(racine, args = [], echec = '') {
  const r = spawnSync(process.execPath, [path.join(racine, 'outils', 'ci.cjs'), ...args], {
    cwd: racine, encoding: 'utf8', env: { ...process.env, ECHEC: echec, GITHUB_STEP_SUMMARY: '' },
  });
  const lireCi = (nom) => JSON.parse(fs.readFileSync(path.join(racine, 'references', nom, 'ci.json'), 'utf8'));
  return { code: r.status, sortie: r.stdout + r.stderr, lireCi };
}
const nettoyer = (racine) => fs.rmSync(racine, { recursive: true, force: true });

// ── Fonctions pures ─────────────────────────────────────────────────────────

test('projets : une sortie sans scénario est découverte', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'sorties/orpheline/index.html', '<p>x</p>');
    ecrire(racine, 'tests/sans-sortie/scenario.cjs', 'module.exports = {};');
    assert.deepEqual(projets(racine), ['complet', 'orpheline', 'sans-sortie']);
  } finally { nettoyer(racine); }
});

test('manquants : livraison complète → aucun manque ; entrée sans sortie → seul le scénario compte', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'tests/audit/scenario.cjs', 'module.exports = {};');
    assert.deepEqual(manquants(racine, 'complet'), []);
    assert.deepEqual(manquants(racine, 'audit'), [], 'une interface encore en audit n\'a pas besoin de regressions.cjs');
  } finally { nettoyer(racine); }
});

test('verdict : une étape non réussie ou un manque suffit à refuser', () => {
  assert.equal(verdict({ logique: true, comparaison: true }, []), true);
  assert.equal(verdict({ logique: true, comparaison: false }, []), false);
  assert.equal(verdict({ logique: true }, [{ piece: 'regressions' }]), false);
  assert.equal(verdict({}, [{ piece: 'scenario' }]), false);
});

// ── Intégration : le vrai ci.cjs ────────────────────────────────────────────

test('ci : une livraison complète passe (cas valide)', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    const r = lancerCi(racine, ['complet']);
    assert.equal(r.code, 0, r.sortie);
    const ci = r.lireCi('complet');
    assert.equal(ci.passe, true);
    assert.deepEqual(ci.manques, []);
    assert.equal(ci.etapes.comparaison, true);
    assert.equal(ci.etapes.regressions, true);
  } finally { nettoyer(racine); }
});

test('ci : une sortie sans scénario est refusée, même sans être nommée', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'sorties/orpheline/index.html', '<p>x</p>');
    const r = lancerCi(racine); // découverte automatique, comme dans GitHub Actions
    assert.equal(r.code, 1, 'la CI doit échouer');
    assert.match(r.sortie, /sorties\/orpheline\/ existe mais tests\/orpheline\/scenario\.cjs manque/);
    const ci = r.lireCi('orpheline');
    assert.equal(ci.passe, false);
    assert.equal(ci.manques[0].piece, 'scenario');
    assert.deepEqual(ci.etapes, {}, 'aucune étape n\'est lancée sans scénario');
    assert.equal(r.lireCi('complet').passe, true, 'la livraison complète voisine passe toujours');
  } finally { nettoyer(racine); }
});

test('ci : une livraison sans regressions.cjs est refusée', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'sans-preuve');
    fs.rmSync(path.join(racine, 'tests', 'sans-preuve', 'regressions.cjs'));
    const r = lancerCi(racine, ['sans-preuve']);
    assert.equal(r.code, 1, 'la CI doit échouer');
    assert.match(r.sortie, /tests\/sans-preuve\/regressions\.cjs manque/);
    const ci = r.lireCi('sans-preuve');
    assert.equal(ci.passe, false);
    assert.deepEqual(ci.manques.map((m) => m.piece), ['regressions']);
    assert.equal(ci.etapes.regressions, false, 'la preuve absente compte comme un échec, pas comme une étape sautée');
    assert.equal(ci.etapes.logique, true, 'les autres contrôles ont bien tourné : seul le manque explique l\'échec');
  } finally { nettoyer(racine); }
});

test('ci : un échec de la page de comparaison fait échouer la livraison', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    const r = lancerCi(racine, ['complet'], 'comparaison');
    assert.equal(r.code, 1, 'la CI doit échouer');
    assert.match(r.sortie, /La page de comparaison n'a pas pu être produite/);
    const ci = r.lireCi('complet');
    assert.equal(ci.passe, false);
    assert.deepEqual(ci.manques, []);
    assert.equal(ci.etapes.comparaison, false);
    const autres = Object.entries(ci.etapes).filter(([k]) => k !== 'comparaison');
    assert.ok(autres.every(([, v]) => v === true), 'seule la comparaison explique l\'échec');
  } finally { nettoyer(racine); }
});

test('ci : une nouvelle livraison sous la barre de qualité de rendu est refusée', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'grise');
    const r = lancerCi(racine, ['grise'], 'qualite');
    assert.equal(r.code, 1, 'la CI doit échouer');
    const ci = r.lireCi('grise');
    assert.equal(ci.passe, false);
    assert.equal(ci.etapes.qualite, false);
    const autres = Object.entries(ci.etapes).filter(([k]) => k !== 'qualite');
    assert.ok(autres.every(([, v]) => v === true), 'seule la qualité de rendu explique l\'échec');
  } finally { nettoyer(racine); }
});

test('ci : un livrable décidé avant la doctrine est mesuré sans être bloqué ; après, il est bloqué', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'ancien');
    ecrire(racine, 'sorties/ancien/decision.json', JSON.stringify({ nom: 'ancien' }));
    const r = lancerCi(racine, ['ancien'], 'qualite');
    assert.equal(r.code, 0, r.sortie);
    assert.match(r.sortie, /antérieur à la doctrine rendu-startup/);
    assert.equal(r.lireCi('ancien').etapes.qualite, undefined);
    ecrire(racine, 'sorties/ancien/decision.json', JSON.stringify({ nom: 'ancien', doctrine: 'rendu-startup' }));
    assert.equal(lancerCi(racine, ['ancien'], 'qualite').code, 1, 'une décision prise sous la doctrine rend la porte bloquante');
  } finally { nettoyer(racine); }
});

test('ci : un dossier de sortie sans livrable est refusé', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'vide');
    fs.rmSync(path.join(racine, 'sorties', 'vide', 'index.html'));
    ecrire(racine, 'sorties/vide/LIVRAISON.md', 'notes');
    const r = lancerCi(racine, ['vide']);
    assert.equal(r.code, 1);
    assert.deepEqual(r.lireCi('vide').manques.map((m) => m.piece), ['livrable']);
  } finally { nettoyer(racine); }
});

test('ci : une interface encore en audit (scénario, pas de sortie) passe avec la logique seule', () => {
  const racine = atelier();
  try {
    ecrire(racine, 'entrees/audit/index.html', '<p>avant</p>');
    ecrire(racine, 'tests/audit/scenario.cjs', 'module.exports = {};');
    const r = lancerCi(racine, ['audit']);
    assert.equal(r.code, 0, r.sortie);
    assert.deepEqual(r.lireCi('audit').etapes, { logique: true });
  } finally { nettoyer(racine); }
});
