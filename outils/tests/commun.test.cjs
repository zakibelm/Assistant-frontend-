// Tests unitaires des fonctions partagées (node --test, sans navigateur).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { lireArguments, slugRoute, empreintes, modeDe } = require('../commun.cjs');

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

test('modeDe : refonte, inspiration ou création selon le contenu de entrees/<nom>/', () => {
  const racine = fs.mkdtempSync(path.join(os.tmpdir(), 'mode-'));
  const entree = (nom, fichiers) => {
    const d = path.join(racine, 'entrees', nom);
    fs.mkdirSync(d, { recursive: true });
    for (const f of fichiers) {
      if (f.endsWith('/')) fs.mkdirSync(path.join(d, f), { recursive: true });
      else fs.writeFileSync(path.join(d, f), '');
    }
  };
  entree('site', ['index.html', 'BRIEF.md']);
  entree('appli', ['atelier.json', 'BRIEF.md']);
  entree('nouveau', ['BRIEF.md']);
  entree('inspire', ['BRIEF.md', 'inspirations/']);
  entree('inspire2', ['BRIEF.md', 'inspirations.json']);
  entree('refonte-avec-inspirations', ['index.html', 'inspirations/']);
  assert.equal(modeDe('site', racine), 'refonte');
  assert.equal(modeDe('appli', racine), 'refonte');
  assert.equal(modeDe('nouveau', racine), 'creation');
  assert.equal(modeDe('inspire', racine), 'inspiration');
  assert.equal(modeDe('inspire2', racine), 'inspiration');
  // Une interface existante reste une refonte, même accompagnée d'inspirations.
  assert.equal(modeDe('refonte-avec-inspirations', racine), 'refonte');
  fs.rmSync(racine, { recursive: true, force: true });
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
