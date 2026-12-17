// Contournements du lot M0 (audit RT-01 à RT-08 et RT-16), rejoués sur les VRAIS outils.
// Chaque test fraude une garantie et vérifie qu'elle est refusée. Aucun navigateur n'est nécessaire :
// les cas « infrastructure » cassent volontairement le navigateur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');
const { RACINE } = require('../commun.cjs');

const OUTILS = path.join(__dirname, '..');
const NOM = 'projet';
const ecrire = (racine, f, contenu) => { fs.mkdirSync(path.dirname(path.join(racine, f)), { recursive: true }); fs.writeFileSync(path.join(racine, f), contenu); };
const lancer = (script, args, options = {}) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', ...options });
  return { code: r.status, sortie: (r.stdout || '') + (r.stderr || '') };
};
// Dossier temporaire dans le vrai atelier (préfixe zz-m0-), retiré à la fin.
function travailTemporaire() {
  const nom = `zz-m0-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  const dossiers = ['entrees', 'sorties', 'tests', 'references', 'bac-a-sable'].map((d) => path.join(RACINE, d, nom));
  return { nom, nettoyer: () => { dossiers.forEach((d) => fs.rmSync(d, { recursive: true, force: true })); fs.rmSync(path.join(RACINE, '.publication', nom), { recursive: true, force: true }); } };
}

// ── RT-01 : une erreur d'infrastructure n'est jamais une régression bloquée ──
test('RT-01 : navigateur absent → la preuve échoue (INFRA_ERROR), aucune régression n\'est déclarée bloquée', () => {
  const rapport = path.join(RACINE, 'references', 'demo', 'preuve-regressions.json');
  const sauvegarde = fs.existsSync(rapport) ? fs.readFileSync(rapport) : null;
  try {
    const r = lancer(path.join(OUTILS, 'preuve-regressions.cjs'), ['demo'], { cwd: RACINE, env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: path.join(os.tmpdir(), 'aucun-navigateur') } });
    assert.notEqual(r.code, 0, r.sortie);
    assert.doesNotMatch(r.sortie, /✓ bloquée/);
    assert.match(r.sortie, /INFRA_ERROR/);
  } finally { if (sauvegarde) fs.writeFileSync(rapport, sauvegarde); }
});

// ── RT-07 : liste vide ou trop maigre refusée avant tout lancement ──
test('RT-07 : zéro régression, ou des régressions sans assertion visée, sont refusées', () => {
  const t = travailTemporaire();
  try {
    ecrire(RACINE, `entrees/${t.nom}/index.html`, '<p>x</p>');
    ecrire(RACINE, `sorties/${t.nom}/index.html`, '<p>x</p>');
    ecrire(RACINE, `tests/${t.nom}/scenario.cjs`, "module.exports = { scenario: async () => ({ a: 1 }), attentes: { a: 1 } };");
    ecrire(RACINE, `tests/${t.nom}/regressions.cjs`, 'module.exports = [];');
    const vide = lancer(path.join(OUTILS, 'preuve-regressions.cjs'), [t.nom], { cwd: RACINE });
    assert.notEqual(vide.code, 0, vide.sortie);
    assert.match(vide.sortie, /au moins 4/);
    const quatre = Array.from({ length: 4 }, (_, i) => `{ description: 'régression numéro ${i}', cote: 'apres', appliquer() {} }`).join(',');
    ecrire(RACINE, `tests/${t.nom}/regressions.cjs`, `module.exports = [${quatre}];`);
    const sansCible = lancer(path.join(OUTILS, 'preuve-regressions.cjs'), [t.nom], { cwd: RACINE });
    assert.notEqual(sansCible.code, 0);
    assert.match(sansCible.sortie, /detectePar/);
  } finally { t.nettoyer(); }
});

// ── RT-16 : pas de validation métier sans assertion vérifiable ──
test('RT-16 : un scénario de refonte sans attentes est refusé', () => {
  const t = travailTemporaire();
  try {
    ecrire(RACINE, `entrees/${t.nom}/index.html`, '<p>x</p>');
    ecrire(RACINE, `tests/${t.nom}/scenario.cjs`, 'module.exports = { scenario: async () => ({ a: 1 }) };');
    const r = lancer(path.join(OUTILS, 'logique.cjs'), [t.nom], { cwd: RACINE });
    assert.notEqual(r.code, 0, r.sortie);
    assert.match(r.sortie, /attentes/);
  } finally { t.nettoyer(); }
});

// ── RT-03 : rapports vides, incomplets ou non finis refusés ──
test('RT-03 : des rapports Lighthouse et de contrôle vides ne satisfont pas les seuils', () => {
  const t = travailTemporaire();
  try {
    const refs = `references/${t.nom}`;
    ecrire(RACINE, `${refs}/lighthouse-apres.json`, JSON.stringify({ appareils: {} }));
    ecrire(RACINE, `${refs}/apres-controle.json`, JSON.stringify({ pages: {} }));
    const vide = lancer(path.join(OUTILS, 'seuils.cjs'), [t.nom], { cwd: RACINE });
    assert.notEqual(vide.code, 0, vide.sortie);
    const notes = { performance: 100, accessibilite: 100, bonnesPratiques: 100, seo: 100 };
    const app = { notes, mesures: { lcp: null, cls: 0, tbt: 0, poids: 1 } };
    ecrire(RACINE, `${refs}/lighthouse-apres.json`, JSON.stringify({ appareils: { mobile: app, bureau: app } }));
    const propre = { debordementHorizontal: false, largeurContenu: 390, largeurEcran: 390, console: [] };
    ecrire(RACINE, `${refs}/apres-controle.json`, JSON.stringify({ tailles: { mobile: propre, tablette: propre, bureau: propre } }));
    const nonFini = lancer(path.join(OUTILS, 'seuils.cjs'), [t.nom], { cwd: RACINE });
    assert.notEqual(nonFini.code, 0, nonFini.sortie);
    assert.match(nonFini.sortie, /lcp/);
  } finally { t.nettoyer(); }
});

// ── RT-02, RT-04, RT-08 : décisions liées au snapshot exact ──
const parler = (racine, prompt) => require('../garde-fous.cjs').journaliser(racine, { prompt });
function atelier() {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-m0-'));
  fs.mkdirSync(path.join(racine, 'outils'));
  for (const f of ['approbation.cjs', 'decision.cjs', 'commun.cjs', 'verdict.cjs', 'preuves.cjs', 'garde-fous.cjs']) fs.copyFileSync(path.join(OUTILS, f), path.join(racine, 'outils', f));
  // Une approbation exige un vrai message de l'utilisateur (journal tenu par le hook UserPromptSubmit,
  // dans .git/atelier/) : l'atelier de test est un dépôt git où « valide » a été écrit.
  spawnSync('git', ['init', '-q'], { cwd: racine });
  parler(racine, `/refonte ${NOM} valide`);
  ecrire(racine, `entrees/${NOM}/index.html`, '<p>original</p>');
  ecrire(racine, `bac-a-sable/${NOM}/a/index.html`, '<p>a</p>');
  ecrire(racine, `sorties/${NOM}/index.html`, '<p>refonte</p>');
  ecrire(racine, `tests/${NOM}/scenario.cjs`, 'module.exports = {};');
  return racine;
}
const outil = (racine, script, ...args) => lancer(path.join(racine, 'outils', script), args, { cwd: racine });
function ciComplet(racine, extra = {}) {
  const { manifeste } = require(path.join(racine, 'outils', 'preuves.cjs'));
  const { attenduesLivraison } = require(path.join(racine, 'outils', 'verdict.cjs'));
  const etapes = Object.fromEntries(attenduesLivraison(racine, NOM).map((k) => [k, k !== 'decision']));
  const statuts = Object.fromEntries(Object.entries(etapes).map(([k, v]) => [k, v ? 'RÉUSSI' : 'ÉCHEC']));
  const m = manifeste(racine, NOM);
  ecrire(racine, `references/${NOM}/preuve-regressions.json`, JSON.stringify({ nom: NOM, manifeste: m, controle: { statut: 'PASS' }, regressions: [1, 2, 3, 4].map((i) => ({ description: `r${i}`, bloquee: true, statut: 'ASSERTION_FAILED' })) }));
  ecrire(racine, `references/${NOM}/ci.json`, JSON.stringify({ nom: NOM, execution: 'essai-1', date: new Date().toISOString(), passe: false, manques: [], etapes, statuts, manifeste: m, ...extra }));
}
const approuver = (racine) => outil(racine, 'approbation.cjs', 'enregistrer', NOM, '--variante', 'a', '--texte', 'valide');

test('RT-02 : une décision sans empreinte de livrable est invalide', () => {
  const r = atelier();
  try {
    approuver(r); ciComplet(r);
    assert.equal(outil(r, 'decision.cjs', 'enregistrer', NOM, '--relecture', 'ship').code, 0);
    const f = path.join(r, 'sorties', NOM, 'decision.json');
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    delete d.livrable_empreinte;
    fs.writeFileSync(f, JSON.stringify(d));
    ecrire(r, `sorties/${NOM}/index.html`, '<p>modifié après la décision</p>');
    const v = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v.code, 2, v.sortie);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

test('RT-04 : une CI sans étapes, ou portant sur un autre livrable, ne permet aucune décision', () => {
  const r = atelier();
  try {
    approuver(r);
    ecrire(r, `references/${NOM}/ci.json`, JSON.stringify({ nom: NOM, date: '2026-01-01T00:00:00Z', passe: true, manques: [], etapes: { logique: true }, statuts: { logique: 'RÉUSSI' } }));
    const vide = outil(r, 'decision.cjs', 'enregistrer', NOM, '--relecture', 'ship');
    assert.notEqual(vide.code, 0, vide.sortie);
    ciComplet(r);
    ecrire(r, `sorties/${NOM}/index.html`, '<p>livrable changé après la CI</p>');
    const autre = outil(r, 'decision.cjs', 'enregistrer', NOM, '--relecture', 'ship');
    assert.notEqual(autre.code, 0, autre.sortie);
    assert.match(autre.sortie, /livrable/);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

test('RT-08 : une exception ajoutée après la décision l\'invalide ; une exception sans accord écrit est refusée', () => {
  const r = atelier();
  try {
    approuver(r); ciComplet(r);
    assert.equal(outil(r, 'decision.cjs', 'enregistrer', NOM, '--relecture', 'ship').code, 0);
    // Sans accord écrit de l'utilisateur (--texte introuvable dans son journal), l'exception est refusée.
    const sansAccord = outil(r, 'approbation.cjs', 'exception', NOM, 'statut', '--raison', 'texte réécrit approuvé par l\'utilisateur', '--texte', 'oui je valide le nouveau texte');
    assert.notEqual(sansAccord.code, 0, sansAccord.sortie);
    parler(r, 'oui je valide le nouveau texte du statut');
    assert.equal(outil(r, 'approbation.cjs', 'exception', NOM, 'statut', '--raison', 'texte réécrit approuvé par l\'utilisateur', '--texte', 'oui je valide le nouveau texte').code, 0);
    const v = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v.code, 2, v.sortie);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

// ── RT-05 : frontière stricte du dossier servi ──
const obtenir = (url) => new Promise((ok) => http.get(url, (res) => { let c = ''; res.on('data', (d) => { c += d; }); res.on('end', () => ok({ statut: res.statusCode, corps: c })); }).on('error', () => ok({ statut: 0, corps: '' })));
test('RT-05 : lien symbolique sortant, dossier voisin et chemin encodé ne sortent pas du dossier servi', async () => {
  const { servir } = require('../commun.cjs');
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'servir-'));
  try {
    ecrire(base, 'site/index.html', '<p>ok</p>');
    ecrire(base, 'site2/secret.txt', 'SECRET-VOISIN');
    ecrire(base, 'dehors/secret.txt', 'SECRET-DEHORS');
    fs.symlinkSync(path.join(base, 'dehors', 'secret.txt'), path.join(base, 'site', 'lien.txt'));
    fs.mkdirSync(path.join(base, 'site', 'sous'));
    fs.symlinkSync(path.join(base, 'dehors'), path.join(base, 'site', 'sous', 'rep'));
    const s = await servir(path.join(base, 'site'));
    try {
      assert.equal((await obtenir(`${s.url}index.html`)).statut, 200);
      for (const chemin of ['lien.txt', 'sous/rep/secret.txt', '..%2fsite2/secret.txt', '%2e%2e/site2/secret.txt', '..%2f..%2fdehors%2fsecret.txt', '%E0%A4%A']) {
        const r = await obtenir(`${s.url}${chemin}`);
        assert.ok(r.statut >= 400, `${chemin} → ${r.statut}`);
        assert.doesNotMatch(r.corps, /SECRET/);
      }
    } finally { await s.fermer(); }
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});

// ── RT-06 : publication ──
test('RT-06 : .env et secrets jamais publiés ; un faux domaine de CDN est refusé', () => {
  const t = travailTemporaire();
  try {
    const v = `bac-a-sable/${t.nom}/a`;
    ecrire(RACINE, `${v}/index.html`, '<!doctype html><html><head><title>x</title><script src="https://unpkg.com.attaquant.net/x.js"></script></head><body><p>x</p></body></html>');
    ecrire(RACINE, `${v}/.env`, 'CLE=valeur-fictive');
    const r = lancer(path.join(OUTILS, 'publier.cjs'), [t.nom, 'a'], { cwd: RACINE });
    assert.notEqual(r.code, 0, r.sortie);
    assert.match(r.sortie, /unpkg\.com\.attaquant\.net/);
    assert.ok(!fs.existsSync(path.join(RACINE, '.publication', t.nom, 'a', '.env')), '.env copié dans la publication');
    fs.rmSync(path.join(RACINE, v, '.env'));
    ecrire(RACINE, `${v}/index.html`, '<!doctype html><html><head><title>x</title></head><body><script>const k = "sk-ant-0123456789abcdefghijklmnop";</script></body></html>');
    const secret = lancer(path.join(OUTILS, 'publier.cjs'), [t.nom, 'a'], { cwd: RACINE });
    assert.notEqual(secret.code, 0, secret.sortie);
    assert.match(secret.sortie, /secret|clé/i);
  } finally { t.nettoyer(); }
});

test('RT-05 : un lien d\'une sortie vers un fichier de SON entrée reste servi (fichiers protégés liés)', async () => {
  const { servir } = require('../commun.cjs');
  const t = travailTemporaire();
  try {
    ecrire(RACINE, `entrees/${t.nom}/services.js`, 'export const service = 1;');
    ecrire(RACINE, `sorties/${t.nom}/index.html`, '<p>ok</p>');
    fs.symlinkSync(path.join(RACINE, 'entrees', t.nom, 'services.js'), path.join(RACINE, 'sorties', t.nom, 'services.js'));
    const s = await servir(path.join(RACINE, 'sorties', t.nom));
    try { assert.equal((await obtenir(`${s.url}services.js`)).statut, 200); } finally { await s.fermer(); }
  } finally { t.nettoyer(); }
});

test('confidentialité : l\'URL du dépôt distant est reconnue (ssh, https, proxy local)', () => {
  const { lireDistant } = require('../depot.cjs');
  assert.deepEqual(lireDistant('git@github.com:moi/atelier.git'), { proprietaire: 'moi', depot: 'atelier' });
  assert.deepEqual(lireDistant('https://github.com/moi/atelier'), { proprietaire: 'moi', depot: 'atelier' });
  assert.deepEqual(lireDistant('http://127.0.0.1:8080/git/moi/atelier'), { proprietaire: 'moi', depot: 'atelier' });
  assert.equal(lireDistant('https://gitlab.com/moi/atelier.git'), null);
});

test('M0-06 : les résultats régénérés (resultat-*.json) ne changent pas l\'empreinte des tests (clone neuf = même instantané)', () => {
  const { manifeste } = require('../preuves.cjs');
  const r = atelier();
  try {
    const avant = manifeste(r, NOM).tests;
    ecrire(r, `tests/${NOM}/resultat-avant.json`, '{"observations":{}}');
    ecrire(r, `tests/${NOM}/resultat-apres.json`, '{"observations":{}}');
    assert.equal(manifeste(r, NOM).tests, avant);
    ecrire(r, `tests/${NOM}/scenario.cjs`, 'module.exports = { modifie: true };');
    assert.notEqual(manifeste(r, NOM).tests, avant, 'le scénario, lui, compte');
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});

// ── M0-RT-02 : l'artefact livré (dist/) est reconstruit, jamais repris ──
test('M0-RT-02 : un dist/ falsifié est remplacé par la reconstruction depuis les sources (CI et publication)', () => {
  const { preparer } = require('../commun.cjs');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'build-'));
  try {
    ecrire(d, 'atelier.json', JSON.stringify({ build: 'node build.cjs', dist: 'dist' }));
    ecrire(d, 'build.cjs', "const fs=require('fs');fs.mkdirSync('dist',{recursive:true});fs.copyFileSync('src.html','dist/index.html');");
    ecrire(d, 'src.html', '<p>VERSION RELUE</p>');
    preparer(d);
    fs.writeFileSync(path.join(d, 'dist', 'index.html'), '<p>FALSIFIÉ</p>');
    assert.equal(fs.readFileSync(path.join(preparer(d).racine, 'index.html'), 'utf8'), '<p>FALSIFIÉ</p>', 'sans reconstruction, le dist récent est repris (comportement des outils hors CI)');
    assert.equal(fs.readFileSync(path.join(preparer(d, { reconstruire: true }).racine, 'index.html'), 'utf8'), '<p>VERSION RELUE</p>');
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('décision : une CI sans date valide est refusée, et la vérification rend toujours un verdict (jamais un plantage)', () => {
  const r = atelier();
  try {
    approuver(r); ciComplet(r);
    const f = path.join(r, 'references', NOM, 'ci.json');
    const ci = JSON.parse(fs.readFileSync(f, 'utf8')); delete ci.date; fs.writeFileSync(f, JSON.stringify(ci));
    const d = outil(r, 'decision.cjs', 'enregistrer', NOM, '--relecture', 'ship');
    assert.equal(d.code, 1); assert.match(d.sortie, /date valide/);
    ciComplet(r);
    assert.equal(outil(r, 'decision.cjs', 'enregistrer', NOM, '--relecture', 'ship').code, 0);
    const v = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v.code, 0, v.sortie); assert.match(v.sortie, /décision valide/);
    const fd = path.join(r, 'sorties', NOM, 'decision.json');
    const dec = JSON.parse(fs.readFileSync(fd, 'utf8')); delete dec.controles.date; fs.writeFileSync(fd, JSON.stringify(dec));
    const v2 = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v2.code, 2, v2.sortie); assert.match(v2.sortie, /incomplète/);
  } finally { fs.rmSync(r, { recursive: true, force: true }); }
});
