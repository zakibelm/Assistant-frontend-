// Tests de contournement des barrières de livraison (node --test, sans navigateur).
//
// Chaque test fraude volontairement une garantie (source modifiée, approbation périmée, livrable
// retouché, rapport manquant ou incomplet, relecture non « ship ») et vérifie que les VRAIS
// outils/approbation.cjs et outils/decision.cjs la refusent, avec le bon message.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const OUTILS = path.join(__dirname, '..');
const NOM = 'projet';

function atelier() {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-contournement-'));
  fs.mkdirSync(path.join(racine, 'outils'));
  for (const f of ['approbation.cjs', 'decision.cjs', 'commun.cjs', 'verdict.cjs', 'preuves.cjs', 'garde-fous.cjs']) fs.copyFileSync(path.join(OUTILS, f), path.join(racine, 'outils', f));
  // Une approbation exige un vrai message de l'utilisateur (journal tenu par le hook UserPromptSubmit,
  // dans .git/atelier/) : l'atelier de test est un dépôt git où « valide » a été écrit.
  spawnSync('git', ['init', '-q'], { cwd: racine });
  require('../garde-fous.cjs').journaliser(racine, { prompt: `/refonte ${NOM} valide` });
  ecrire(racine, `entrees/${NOM}/index.html`, '<p>original</p>');
  ecrire(racine, `entrees/${NOM}/BRIEF.md`, 'brief');
  ecrire(racine, `bac-a-sable/${NOM}/a/index.html`, '<p>variante a</p>');
  ecrire(racine, `bac-a-sable/${NOM}/b/index.html`, '<p>variante b</p>');
  ecrire(racine, `sorties/${NOM}/index.html`, '<p>refonte</p>');
  ecrire(racine, `tests/${NOM}/scenario.cjs`, 'module.exports = {};');
  ecrireCi(racine, { passe: true, manques: [], etapes: { logique: true, approbation: true, regressions: true, captures: true, interactions: true, accessibilite: true, lighthouse: true, seuils: true, decision: false, comparaison: true } });
  return racine;
}
function ecrire(racine, f, contenu) { fs.mkdirSync(path.dirname(path.join(racine, f)), { recursive: true }); fs.writeFileSync(path.join(racine, f), contenu); }
// Statuts déduits des étapes quand le test ne les donne pas (comme ci.cjs les écrit).
const statutDe = (v) => (v === true ? 'RÉUSSI' : v === 'exempte' ? 'SANS OBJET' : 'ÉCHEC');
function ecrireCi(racine, ci) {
  const statuts = ci.statuts ?? Object.fromEntries(Object.entries(ci.etapes || {}).map(([k, v]) => [k, statutDe(v)]));
  ecrire(racine, `references/${NOM}/ci.json`, JSON.stringify({ nom: NOM, commit: null, date: new Date().toISOString(), statuts, ...ci }));
}
// Une CI « fraîche » : son manifeste et la preuve des régressions portent sur l'instantané actuel
// (comme si ci.cjs venait de tourner). Les étapes et statuts écrits par le test sont conservés.
function rafraichirCi(racine) {
  const { manifeste } = require(path.join(racine, 'outils', 'preuves.cjs'));
  const f = path.join(racine, 'references', NOM, 'ci.json');
  if (!fs.existsSync(f)) return;
  const m = manifeste(racine, NOM);
  const ci = JSON.parse(fs.readFileSync(f, 'utf8'));
  fs.writeFileSync(f, JSON.stringify({ execution: 'essai', ...ci, manifeste: m }));
  ecrire(racine, `references/${NOM}/preuve-regressions.json`, JSON.stringify({ nom: NOM, manifeste: m, controle: { statut: 'PASS' }, regressions: [1, 2, 3, 4].map((i) => ({ description: `r${i}`, bloquee: true })) }));
}
function outil(racine, script, ...args) {
  const r = spawnSync(process.execPath, [path.join(racine, 'outils', script), ...args], { cwd: racine, encoding: 'utf8' });
  return { code: r.status, sortie: r.stdout + r.stderr };
}
const approuver = (racine, variante = 'a') => outil(racine, 'approbation.cjs', 'enregistrer', NOM, '--variante', variante, '--texte', 'valide');
const decider = (racine, relecture = 'ship') => { rafraichirCi(racine); return outil(racine, 'decision.cjs', 'enregistrer', NOM, '--relecture', relecture); };
const nettoyer = (racine) => fs.rmSync(racine, { recursive: true, force: true });

// ── Approbation ─────────────────────────────────────────────────────────────

test('approbation : sans approbation, la livraison est bloquée', () => {
  const r = atelier();
  try {
    const v = outil(r, 'approbation.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /aucune approbation/);
  } finally { nettoyer(r); }
});

test('approbation : une source de l\'entrée modifiée après validation est détectée', () => {
  const r = atelier();
  try {
    assert.equal(approuver(r).code, 0);
    assert.equal(outil(r, 'approbation.cjs', 'verifier', NOM).code, 0, 'témoin : intacte, elle passe');
    ecrire(r, `entrees/${NOM}/index.html`, '<p>original retouché</p>');
    const v = outil(r, 'approbation.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /les sources de entrees\/projet\/ ont changé/);
    assert.match(v.sortie, /modifié : index\.html/);
  } finally { nettoyer(r); }
});

test('approbation : un fichier ajouté à l\'entrée est détecté ; le BRIEF ne compte pas', () => {
  const r = atelier();
  try {
    approuver(r);
    ecrire(r, `entrees/${NOM}/BRIEF.md`, 'brief complété');
    assert.equal(outil(r, 'approbation.cjs', 'verifier', NOM).code, 0, 'compléter le brief est permis');
    ecrire(r, `entrees/${NOM}/ajout.js`, 'x');
    const v = outil(r, 'approbation.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /ajouté : ajout\.js/);
  } finally { nettoyer(r); }
});

test('approbation périmée : la variante approuvée modifiée après validation est refusée', () => {
  const r = atelier();
  try {
    approuver(r);
    ecrire(r, `bac-a-sable/${NOM}/a/index.html`, '<p>variante a modifiée en douce</p>');
    const v = outil(r, 'approbation.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /la variante a a changé après la validation/);
  } finally { nettoyer(r); }
});

// ── Décision de livraison ───────────────────────────────────────────────────

test('décision : cas valide (approbation intacte, ci complet, relecture ship)', () => {
  const r = atelier();
  try {
    approuver(r);
    const d = decider(r);
    assert.equal(d.code, 0, d.sortie);
    assert.equal(outil(r, 'decision.cjs', 'verifier', NOM).code, 0);
  } finally { nettoyer(r); }
});

test('décision : un livrable retouché après la relecture est refusé', () => {
  const r = atelier();
  try {
    approuver(r); decider(r);
    ecrire(r, `sorties/${NOM}/index.html`, '<p>refonte retouchée après relecture</p>');
    const v = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /a changé après la relecture/);
  } finally { nettoyer(r); }
});

test('décision : LIVRAISON.md peut être écrit après la décision sans la casser', () => {
  const r = atelier();
  try {
    approuver(r); decider(r);
    ecrire(r, `sorties/${NOM}/LIVRAISON.md`, 'rapport');
    assert.equal(outil(r, 'decision.cjs', 'verifier', NOM).code, 0);
  } finally { nettoyer(r); }
});

test('décision : une nouvelle approbation après la décision l\'invalide', () => {
  const r = atelier();
  try {
    approuver(r, 'a'); decider(r);
    approuver(r, 'b');
    const v = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /l'approbation a changé depuis la décision/);
  } finally { nettoyer(r); }
});

test('décision : une relecture autre que « ship » bloque la livraison', () => {
  const r = atelier();
  try {
    approuver(r);
    assert.equal(decider(r, 'fix').code, 0);
    const v = outil(r, 'decision.cjs', 'verifier', NOM);
    assert.equal(v.code, 2);
    assert.match(v.sortie, /seule « ship » permet la livraison/);
  } finally { nettoyer(r); }
});

test('décision : sans rapport de CI, aucune décision possible', () => {
  const r = atelier();
  try {
    approuver(r);
    fs.rmSync(path.join(r, 'references', NOM, 'ci.json'));
    const d = decider(r);
    assert.equal(d.code, 1);
    assert.match(d.sortie, /aucun passage de outils\/ci\.cjs/);
    assert.ok(!fs.existsSync(path.join(r, 'sorties', NOM, 'decision.json')));
  } finally { nettoyer(r); }
});

test('décision : un rapport de CI avec une pièce manquante est refusé', () => {
  const r = atelier();
  try {
    approuver(r);
    ecrireCi(r, { passe: false, manques: [{ piece: 'regressions' }], etapes: { logique: true, regressions: false } });
    const d = decider(r);
    assert.equal(d.code, 1);
    assert.match(d.sortie, /pièces manquantes \(regressions\)/);
  } finally { nettoyer(r); }
});

test('décision : un rapport de CI sans aucune étape (logique non vérifiée) est refusé', () => {
  const r = atelier();
  try {
    approuver(r);
    ecrireCi(r, { passe: false, manques: [], etapes: {} });
    const d = decider(r);
    assert.equal(d.code, 1);
    assert.match(d.sortie, /n'a pas vérifié la logique/);
  } finally { nettoyer(r); }
});

test('décision : un contrôle en échec dans le rapport de CI est refusé ; un contrôle exempté passe', () => {
  const r = atelier();
  try {
    approuver(r);
    ecrireCi(r, { passe: false, manques: [], etapes: { logique: true, approbation: true, regressions: true, accessibilite: false, comparaison: true } });
    const d = decider(r);
    assert.equal(d.code, 1);
    assert.match(d.sortie, /a échoué \(accessibilite\)/);
    const raison = 'Outil interne sans clavier ni lecteur d\'écran, accepté par écrit le 2026-11-21.';
    ecrireCi(r, { passe: true, manques: [], exemptions: { accessibilite: raison }, etapes: { logique: true, approbation: true, regressions: true, captures: true, interactions: true, accessibilite: 'exempte', lighthouse: true, seuils: true, comparaison: true } });
    assert.equal(decider(r).code, 0);
    const enregistree = JSON.parse(fs.readFileSync(path.join(r, 'sorties', NOM, 'decision.json'), 'utf8'));
    assert.equal(enregistree.controles.etapes.accessibilite, 'exempte');
    assert.equal(enregistree.controles.exemptions.accessibilite, raison, 'la raison de l\'exemption est gardée dans la décision');
  } finally { nettoyer(r); }
});

test('décision : un contrôle attendu sans résultat (INCONNU) bloque la livraison, comme un rapport sans statuts', () => {
  const r = atelier();
  try {
    approuver(r);
    const etapes = { logique: true, approbation: true, regressions: true, captures: true, accessibilite: true, comparaison: true };
    ecrireCi(r, { passe: true, manques: [], etapes, statuts: { ...Object.fromEntries(Object.keys(etapes).map((k) => [k, 'RÉUSSI'])), interactions: 'INCONNU' } });
    const d = decider(r);
    assert.equal(d.code, 1);
    assert.match(d.sortie, /INCONNU : interactions/);
    ecrireCi(r, { passe: true, manques: [], etapes, statuts: null });
    assert.match(decider(r).sortie, /antérieur aux statuts/);
  } finally { nettoyer(r); }
});
