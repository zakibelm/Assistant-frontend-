// Tests du contrôle de périmètre (node --test, sans navigateur).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { motifVersRegex, comparer, refusee } = require('../perimetre.cjs');
const { lirePerimetre, statuts } = require('../verdict.cjs');

const ecrire = (f, c) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); };

test('motifs : * = un segment, ** = toute profondeur, dossier/ = tout son contenu', () => {
  assert.ok(motifVersRegex('services/**').test('services/a/b.ts'));
  assert.ok(motifVersRegex('services/').test('services/b.ts'));
  assert.ok(motifVersRegex('*.sql').test('schema.sql'));
  assert.ok(!motifVersRegex('*.sql').test('db/schema.sql'));
  assert.ok(motifVersRegex('**/*.sql').test('db/schema.sql'));
  assert.ok(motifVersRegex('types.ts').test('types.ts'));
  assert.ok(!motifVersRegex('types.ts').test('types.tsx'));
});

test('comparer : identique, lien vers l\'entrée accepté ; modifié, supprimé et ajouté refusés', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'perimetre-'));
  try {
    const e = path.join(d, 'entree'); const s = path.join(d, 'sortie');
    ecrire(path.join(e, 'services/api.ts'), 'api');
    ecrire(path.join(e, 'services/db.ts'), 'db');
    ecrire(path.join(e, 'types.ts'), 'types');
    ecrire(path.join(e, 'App.tsx'), 'ancien rendu');
    ecrire(path.join(s, 'services/api.ts'), 'api');
    fs.symlinkSync(path.join(e, 'services/db.ts'), path.join(s, 'services/db.ts'));
    ecrire(path.join(s, 'types.ts'), 'types');
    ecrire(path.join(s, 'App.tsx'), 'nouveau rendu');
    const motifs = ['services/**', 'types.ts'];
    let r = comparer(e, s, motifs);
    assert.deepEqual(r.identiques.sort(), ['services/api.ts', 'services/db.ts', 'types.ts']);
    assert.equal(refusee(r), false, 'le rendu (App.tsx) change librement');
    ecrire(path.join(s, 'services/api.ts'), 'api modifiée');
    fs.rmSync(path.join(s, 'types.ts'));
    ecrire(path.join(s, 'services/nouveau.ts'), 'ajout');
    r = comparer(e, s, motifs);
    assert.deepEqual(r.modifies, ['services/api.ts']);
    assert.deepEqual(r.supprimes, ['types.ts']);
    assert.deepEqual(r.ajoutes, ['services/nouveau.ts']);
    assert.equal(refusee(r), true);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('perimetre.json : liste vide ou raison absente refusées', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'perimetre-'));
  try {
    assert.equal(lirePerimetre(d, 'x').absent, true);
    ecrire(path.join(d, 'tests/x/perimetre.json'), JSON.stringify({ proteges: [], raison: 'logique métier intacte' }));
    assert.match(lirePerimetre(d, 'x').erreur, /liste non vide/);
    ecrire(path.join(d, 'tests/x/perimetre.json'), JSON.stringify({ proteges: ['services/**'] }));
    assert.match(lirePerimetre(d, 'x').erreur, /raison/);
    ecrire(path.join(d, 'tests/x/perimetre.json'), JSON.stringify({ proteges: ['services/**'], raison: 'logique métier intacte' }));
    assert.deepEqual(lirePerimetre(d, 'x').proteges, ['services/**']);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('statuts : réussi, échec, sans objet (exempté), inconnu (pas lancé)', () => {
  assert.deepEqual(statuts({ logique: true, captures: false, lighthouse: 'exempte' }, ['logique', 'captures', 'lighthouse', 'interactions']),
    { logique: 'RÉUSSI', captures: 'ÉCHEC', lighthouse: 'SANS OBJET', interactions: 'INCONNU' });
});
