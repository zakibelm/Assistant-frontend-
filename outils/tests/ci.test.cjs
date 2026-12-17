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
const ETAPES = ['diagnostic', 'modernite', 'logique', 'perimetre', 'approbation', 'preuve-regressions', 'captures', 'interactions', 'accessibilite', 'lighthouse', 'seuils', 'decision', 'comparaison'];

function atelier() {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-ci-'));
  fs.mkdirSync(path.join(racine, 'outils'));
  for (const f of ['ci.cjs', 'commun.cjs', 'verdict.cjs', 'garde-fous.cjs', 'preuves.cjs']) fs.copyFileSync(path.join(OUTILS, f), path.join(racine, 'outils', f));
  for (const e of ETAPES) {
    fs.writeFileSync(path.join(racine, 'outils', `${e}.cjs`),
      `if ((process.env.BLOQUE || '').split(',').includes('${e}')) setTimeout(() => {}, 60000);\n`
      + `else process.exit((process.env.ECHEC || '').split(',').includes('${e}') ? 1 : 0);\n`);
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
function lancerCi(racine, args = [], echec = '', env = {}) {
  const r = spawnSync(process.execPath, [path.join(racine, 'outils', 'ci.cjs'), ...args], {
    cwd: racine, encoding: 'utf8', env: { ...process.env, ECHEC: echec, BLOQUE: '', GITHUB_STEP_SUMMARY: '', ...env },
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

// ── Catégories d'échec, exemptions, environnement ───────────────────────────

test('ci : chaque échec porte sa catégorie et son action corrective', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    const r = lancerCi(racine, ['complet'], 'accessibilite,logique');
    assert.equal(r.code, 1);
    const ci = r.lireCi('complet');
    const parEtape = Object.fromEntries(ci.echecs.map((e) => [e.etape, e]));
    assert.equal(parEtape.logique.categorie, 'fonctionnel');
    assert.equal(parEtape.accessibilite.categorie, 'qualite');
    assert.match(parEtape.accessibilite.action, /WCAG/);
    assert.match(r.sortie, /\[fonctionnel\] logique/);
    assert.match(r.sortie, /\[qualite\] accessibilite/);
  } finally { nettoyer(racine); }
});

test('ci : un manque est classé « livraison » avec son action', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'p');
    fs.rmSync(path.join(racine, 'tests', 'p', 'regressions.cjs'));
    const ci = lancerCi(racine, ['p']).lireCi('p');
    const m = ci.echecs.find((e) => e.etape === 'regressions' && e.categorie === 'livraison');
    assert.ok(m, JSON.stringify(ci.echecs));
    assert.match(m.action, /regressions\.cjs/);
  } finally { nettoyer(racine); }
});

test('ci : une exemption écrite et justifiée est appliquée, visible, et ne compte pas comme réussite', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'tests/complet/exemptions.json', JSON.stringify({ lighthouse: 'Application interne sans réseau public : Lighthouse non représentatif, accepté par Zakaria le 2026-11-21.' }));
    const r = lancerCi(racine, ['complet'], 'lighthouse');
    assert.equal(r.code, 0, r.sortie);
    const ci = r.lireCi('complet');
    assert.equal(ci.etapes.lighthouse, 'exempte');
    assert.equal(ci.etapes.seuils, 'exempte', 'les seuils dépendent de Lighthouse');
    assert.ok(ci.exemptions.lighthouse);
    assert.match(r.sortie, /lighthouse exempté/);
  } finally { nettoyer(racine); }
});

test('ci : une exemption sans raison est refusée', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'tests/complet/exemptions.json', JSON.stringify({ accessibilite: 'non' }));
    const r = lancerCi(racine, ['complet']);
    assert.equal(r.code, 1);
    assert.match(r.lireCi('complet').manques[0].message, /n'a pas de raison écrite/);
  } finally { nettoyer(racine); }
});

test('ci : une garantie de livraison ne peut pas être exemptée', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'tests/complet/exemptions.json', JSON.stringify({ comparaison: 'La page de comparaison nous gêne pour ce projet précis.', logique: 'Pas le temps de faire le scénario cette fois-ci.' }));
    const r = lancerCi(racine, ['complet']);
    assert.equal(r.code, 1);
    const ci = r.lireCi('complet');
    assert.equal(ci.manques.filter((m) => /ne peut pas être exempté/.test(m.message)).length, 2);
    assert.equal(ci.etapes.comparaison, true, 'le contrôle tourne quand même');
  } finally { nettoyer(racine); }
});

test('ci : une étape qui dépasse son délai est arrêtée et classée « environnement »', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    const debut = Date.now();
    const r = lancerCi(racine, ['complet'], '', { BLOQUE: 'captures', ATELIER_DELAI_ETAPE: '1' });
    assert.ok(Date.now() - debut < 30000, 'la CI ne reste pas bloquée');
    assert.equal(r.code, 1);
    const e = r.lireCi('complet').echecs.find((x) => x.etape === 'captures');
    assert.equal(e.categorie, 'environnement');
    assert.match(e.message, /délai dépassé/);
  } finally { nettoyer(racine); }
});

test('ci : un serveur d\'interface qui ne démarre pas est un échec d\'environnement, sans plantage', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    livraisonComplete(racine, 'voisin');
    ecrire(racine, 'tests/complet/serveur.cjs', "exports.servir = async () => { throw new Error('initdb introuvable'); };");
    ecrire(racine, 'tests/complet/perimetre.json', JSON.stringify({ proteges: ['services/**'], raison: 'logique métier, jamais modifiée' }));
    const r = lancerCi(racine);
    assert.equal(r.code, 1);
    const ci = r.lireCi('complet');
    assert.equal(ci.type, 'serveur');
    assert.equal(ci.echecs[0].categorie, 'environnement');
    assert.match(ci.echecs[0].message, /initdb introuvable/);
    assert.equal(r.lireCi('voisin').passe, true, 'les autres interfaces sont quand même contrôlées');
  } finally { nettoyer(racine); }
});

test('ci : un environnement non prêt arrête la CI avant toute interface, classé « environnement »', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    const r = lancerCi(racine, [], 'diagnostic');
    assert.equal(r.code, 1);
    assert.match(r.sortie, /environnement\*\* non prêt/);
    assert.ok(!fs.existsSync(path.join(racine, 'references', 'complet', 'ci.json')), 'aucune interface contrôlée');
  } finally { nettoyer(racine); }
});

test('ci : le constat de modernité ne bloque jamais la livraison', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    const r = lancerCi(racine, ['complet'], 'modernite');
    assert.equal(r.code, 0, r.sortie);
    const ci = r.lireCi('complet');
    assert.equal(ci.passe, true);
    assert.equal(ci.etapes.modernite, undefined, 'hors verdict');
    assert.deepEqual(ci.constats.modernite, { indisponible: true });
  } finally { nettoyer(racine); }
});

test('ci : une interface à serveur sans perimetre.json est refusée (pièce « perimetre »)', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'tests/complet/serveur.cjs', "exports.servir = async () => ({ url: 'http://127.0.0.1:1/', fermer: async () => {} });");
    const r = lancerCi(racine);
    assert.equal(r.code, 1);
    assert.ok(r.lireCi('complet').manques.some((m) => m.piece === 'perimetre'));
  } finally { nettoyer(racine); }
});

test('ci : un périmètre écrit est contrôlé ; s\'il est touché, la livraison est refusée et le statut vaut ÉCHEC', () => {
  const racine = atelier();
  try {
    livraisonComplete(racine, 'complet');
    ecrire(racine, 'tests/complet/perimetre.json', JSON.stringify({ proteges: ['services/**'], raison: 'logique métier, jamais modifiée' }));
    const ok = lancerCi(racine);
    assert.equal(ok.code, 0, ok.sortie);
    assert.equal(ok.lireCi('complet').statuts.perimetre, 'RÉUSSI');
    const r = lancerCi(racine, [], 'perimetre');
    assert.equal(r.code, 1);
    const ci = r.lireCi('complet');
    assert.equal(ci.statuts.perimetre, 'ÉCHEC');
    assert.equal(ci.echecs.find((e) => e.etape === 'perimetre').categorie, 'fonctionnel');
  } finally { nettoyer(racine); }
});

test('ci (M0-06) : un livrable modifié pendant la CI est refusé (instantané unique) ; ci.json porte manifeste et exécution', () => {
  const r = atelier();
  try {
    livraisonComplete(r, 'demo');
    const propre = lancerCi(r, ['demo']);
    const ci = propre.lireCi('demo');
    assert.match(ci.execution, /^[0-9a-f-]{36}$|^gh-/);
    assert.match(ci.manifeste.livrable, /^[0-9a-f]{64}$/);
    assert.ok(!ci.manques.some((m) => m.piece === 'instantane'), propre.sortie);
    // Une étape modifie le livrable en cours de route.
    fs.writeFileSync(path.join(r, 'outils', 'captures.cjs'), `require('fs').appendFileSync(${JSON.stringify(path.join(r, 'sorties', 'demo', 'index.html'))}, '<!-- modifié pendant la CI -->');`);
    const derive = lancerCi(r, ['demo']);
    assert.notEqual(derive.code, 0);
    assert.ok(derive.lireCi('demo').manques.some((m) => m.piece === 'instantane'), derive.sortie);
  } finally { nettoyer(r); }
});

test('ci (M0-RT-02) : le build est reconstruit au départ, son empreinte relevée, et un dist/ modifié pendant la CI est refusé', () => {
  const r = atelier();
  try {
    livraisonComplete(r, 'demo');
    fs.rmSync(path.join(r, 'sorties', 'demo', 'index.html'));
    ecrire(r, 'sorties/demo/atelier.json', JSON.stringify({ build: 'node build.cjs', dist: 'dist' }));
    ecrire(r, 'sorties/demo/build.cjs', "const fs=require('fs');fs.mkdirSync('dist',{recursive:true});fs.copyFileSync('src.html','dist/index.html');");
    ecrire(r, 'sorties/demo/src.html', '<p>relu</p>');
    ecrire(r, 'sorties/demo/dist/index.html', '<p>falsifié avant la CI</p>');
    const propre = lancerCi(r, ['demo']);
    assert.equal(fs.readFileSync(path.join(r, 'sorties', 'demo', 'dist', 'index.html'), 'utf8'), '<p>relu</p>', 'le dist préexistant est remplacé');
    assert.match(propre.lireCi('demo').manifeste.build, /^[0-9a-f]{64}$/);
    assert.ok(!propre.lireCi('demo').manques.some((m) => m.piece === 'instantane'), propre.sortie);
    fs.writeFileSync(path.join(r, 'outils', 'captures.cjs'), `require('fs').writeFileSync(${JSON.stringify(path.join(r, 'sorties', 'demo', 'dist', 'index.html'))}, '<p>falsifié pendant la CI</p>');`);
    const derive = lancerCi(r, ['demo']);
    assert.ok(derive.lireCi('demo').manques.some((m) => m.piece === 'instantane' && /build/.test(m.message)), derive.sortie);
  } finally { nettoyer(r); }
});
