// Tests des règles du diagnostic d'environnement (node --test, sans navigateur).
const test = require('node:test');
const assert = require('node:assert/strict');
const { controles, pret } = require('../diagnostic.cjs');

const bon = {
  node: 'v22.23.4', nvmrc: '22.23.4',
  attendues: { playwright: '1.63.0', lighthouse: '12.8.2' }, installees: { playwright: '1.63.0', lighthouse: '12.8.2' },
  chromium: { ok: true, version: '153' }, port: true, ecriture: true, git: '2.43.0',
};
const echecs = (obs) => controles(obs).filter((c) => !c.ok).map((c) => c.nom);

test('environnement complet : prêt', () => {
  assert.equal(pret(controles(bon)), true);
  assert.deepEqual(echecs(bon), []);
});

test('Node trop ancien : non prêt, avec l\'action', () => {
  const l = controles({ ...bon, node: 'v18.19.0' });
  assert.equal(pret(l), false);
  assert.match(l.find((c) => c.nom === 'Node').action, /nvm/);
});

test('une dépendance absente ou à une autre version que celle figée : non prêt', () => {
  assert.deepEqual(echecs({ ...bon, installees: { playwright: '1.63.0' } }), ['lighthouse']);
  assert.deepEqual(echecs({ ...bon, installees: { ...bon.installees, playwright: '1.62.0' } }), ['playwright']);
  assert.equal(pret(controles({ ...bon, installees: {} })), false);
});

test('Chromium qui ne démarre pas, port ou écriture impossibles : non prêt', () => {
  assert.equal(pret(controles({ ...bon, chromium: { ok: false, erreur: 'libnss3 manquante' } })), false);
  assert.match(controles({ ...bon, chromium: { ok: false, erreur: 'libnss3 manquante' } }).find((c) => c.nom === 'Chromium').detail, /libnss3/);
  assert.equal(pret(controles({ ...bon, port: false })), false);
  assert.equal(pret(controles({ ...bon, ecriture: false })), false);
});

test('git absent : simple avertissement, l\'environnement reste prêt', () => {
  const l = controles({ ...bon, git: null });
  assert.equal(pret(l), true);
  assert.deepEqual(echecs({ ...bon, git: null }), ['git']);
});
