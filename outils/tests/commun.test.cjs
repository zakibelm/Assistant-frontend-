// Tests unitaires des fonctions partagées (node --test, sans navigateur).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { lireArguments, slugRoute, empreintes } = require('../commun.cjs');

test('lireArguments sépare positionnels, options à valeur et drapeaux', () => {
  const { pos, opts } = lireArguments(['demo', 'apres', '--url', 'http://localhost:5173', '--revue']);
  assert.deepEqual(pos, ['demo', 'apres']);
  assert.deepEqual(opts, { url: 'http://localhost:5173', revue: true });
});

test('lireArguments : un drapeau suivi d\'une autre option reste un drapeau', () => {
  assert.deepEqual(lireArguments(['--revue', '--url', 'x']).opts, { revue: true, url: 'x' });
});

test('slugRoute donne un nom de fichier stable', () => {
  assert.equal(slugRoute('/'), 'accueil');
  assert.equal(slugRoute('/depenses/nouvelle/'), 'depenses-nouvelle');
  assert.equal(slugRoute('/Tableau de bord?x=1'), 'tableau-de-bord-x-1');
});

test('empreintes : stable, sensible au contenu, ignore node_modules et les fichiers hors source', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-empreintes-'));
  try {
    fs.writeFileSync(path.join(d, 'index.html'), '<p>a</p>');
    fs.writeFileSync(path.join(d, 'BRIEF.md'), 'brief');
    fs.mkdirSync(path.join(d, 'node_modules'));
    fs.writeFileSync(path.join(d, 'node_modules', 'x.js'), '1');
    const a = empreintes(d);
    assert.deepEqual(Object.keys(a.fichiers), ['index.html']);
    assert.equal(empreintes(d).empreinte, a.empreinte);
    fs.writeFileSync(path.join(d, 'BRIEF.md'), 'autre brief');
    assert.equal(empreintes(d).empreinte, a.empreinte, 'BRIEF.md ne compte pas');
    fs.writeFileSync(path.join(d, 'index.html'), '<p>b</p>');
    assert.notEqual(empreintes(d).empreinte, a.empreinte, 'un contenu modifié change l\'empreinte');
  } finally {
    fs.rmSync(d, { recursive: true, force: true });
  }
});

test('nomDuTravail retrouve le travail d\'un dossier servi (pour déléguer à tests/<nom>/serveur.cjs)', () => {
  const { nomDuTravail } = require('../commun.cjs');
  const racine = path.resolve(__dirname, '..', '..');
  assert.equal(nomDuTravail(path.join(racine, 'entrees', 'adt')), 'adt');
  assert.equal(nomDuTravail(path.join(racine, 'sorties', 'adt')), 'adt');
  assert.equal(nomDuTravail(path.join(racine, 'bac-a-sable', 'adt', 'a')), 'adt');
  assert.equal(nomDuTravail(path.join(racine, 'creations', 'adt')), null);
  assert.equal(nomDuTravail(path.join(os.tmpdir(), 'entrees', 'adt')), null);
  assert.equal(nomDuTravail(path.join(racine, 'entrees')), null);
});
