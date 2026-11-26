// Tests des garde-fous (node --test, sans navigateur) : fonctions pures, puis le hook lui-même
// joué sur un dépôt git temporaire (code 2 = refusé, code 0 = autorisé).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { interfaceDe, segments, analyserCommit, entreesTouchees, horsBranche, logiqueARejouer } = require('../garde-fous.cjs');

const SCRIPT = path.join(__dirname, '..', 'garde-fous.cjs');

test('interfaceDe reconnaît les dossiers de travail et les approbations', () => {
  assert.equal(interfaceDe('entrees/boutique/index.html'), 'boutique');
  assert.equal(interfaceDe('references/boutique/avant-mobile.png'), 'boutique');
  assert.equal(interfaceDe('tests/demo/scenario.cjs'), 'demo');
  assert.equal(interfaceDe('approbations/boutique.json'), 'boutique');
  assert.equal(interfaceDe('approbations/boutique-direction.json'), 'boutique');
  assert.equal(interfaceDe('outils/tests/ci.test.cjs'), null);
  assert.equal(interfaceDe('CLAUDE.md'), null);
  assert.equal(interfaceDe('.claude/skills/refonte/SKILL.md'), null);
});

test('segments découpe sur les opérateurs et respecte les guillemets', () => {
  assert.deepEqual(segments('git add -A && git commit -m "a && b > c"'), [['git', 'add', '-A'], ['git', 'commit', '-m', 'a && b > c']]);
  assert.deepEqual(segments('npm test 2>&1 | tail -3'), [['npm', 'test', '2'], ['tail', '-3']]);
  assert.deepEqual(segments('echo x >> f.txt; ls'), [['echo', 'x', '>', 'f.txt'], ['ls']]);
});

test('analyserCommit repère le commit et ce qui sera ajouté', () => {
  assert.equal(analyserCommit('git status').commit, false);
  assert.equal(analyserCommit('git log --grep commit').commit, false);
  assert.deepEqual(analyserCommit('git add -A && git commit -m x'), { commit: true, ajoutTout: true, ajoutSuivis: false, chemins: [] });
  assert.equal(analyserCommit('git commit -am "x"').ajoutSuivis, true);
  assert.equal(analyserCommit('git commit --amend --no-edit').ajoutSuivis, false);
  assert.deepEqual(analyserCommit('git -C . add outils/x.cjs sorties/a && git commit -m y').chemins, ['outils/x.cjs', 'sorties/a']);
  assert.equal(analyserCommit('cd sous && git -c user.name=x commit -m z').commit, true);
});

test('entreesTouchees : modifier ou supprimer une entrée existante, pas en créer une', () => {
  const existants = new Set(['entrees/demo/index.html']);
  const existe = (r) => existants.has(r);
  const versRacine = (p) => path.normalize(p).split(path.sep).join('/');
  assert.deepEqual(entreesTouchees('sed -i "s/a/b/" entrees/demo/index.html', versRacine, existe), ['entrees/demo/index.html']);
  assert.deepEqual(entreesTouchees('echo x > entrees/demo/index.html', versRacine, existe), ['entrees/demo/index.html']);
  assert.deepEqual(entreesTouchees('rm -rf entrees/demo/index.html', versRacine, existe), ['entrees/demo/index.html']);
  assert.deepEqual(entreesTouchees('git mv entrees/demo/index.html x.html', versRacine, existe), ['entrees/demo/index.html']);
  assert.deepEqual(entreesTouchees('cat > entrees/nouveau/index.html', versRacine, existe), [], 'déposer un nouveau fichier reste permis');
  assert.deepEqual(entreesTouchees('cat entrees/demo/index.html > sorties/demo/index.html', versRacine, existe), []);
  assert.deepEqual(entreesTouchees('sed -n 1,5p entrees/demo/index.html', versRacine, existe), [], 'lire n\'est pas modifier');
});

test('horsBranche : le travail reste sur travaux/<nom>, demo partout', () => {
  const fichiers = ['outils/x.cjs', 'sorties/demo/index.html', 'sorties/boutique/index.html', 'approbations/boutique.json'];
  assert.deepEqual(horsBranche('main', fichiers), ['sorties/boutique/index.html', 'approbations/boutique.json']);
  assert.deepEqual(horsBranche('travaux/boutique', fichiers), []);
  assert.deepEqual(horsBranche('travaux/autre', fichiers), ['sorties/boutique/index.html', 'approbations/boutique.json']);
  assert.deepEqual(horsBranche('archives/travaux-2026-11', fichiers), []);
});

test('logiqueARejouer : seulement sur travaux/<nom> quand sorties ou tests changent', () => {
  assert.equal(logiqueARejouer('travaux/boutique', ['sorties/boutique/style.css']), 'boutique');
  assert.equal(logiqueARejouer('travaux/boutique', ['tests/boutique/scenario.cjs']), 'boutique');
  assert.equal(logiqueARejouer('travaux/boutique', ['references/boutique/x.png']), null);
  assert.equal(logiqueARejouer('main', ['sorties/demo/index.html']), null);
});

// ---------- Le hook de bout en bout, sur un dépôt temporaire ----------

function depot() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-garde-fous-'));
  const g = (...args) => execFileSync('git', args, { cwd: d, stdio: 'ignore' });
  g('init', '-q', '-b', 'main');
  g('config', 'user.email', 'test@example.invalid');
  g('config', 'user.name', 'test');
  fs.mkdirSync(path.join(d, 'entrees', 'demo'), { recursive: true });
  fs.writeFileSync(path.join(d, 'entrees', 'demo', 'index.html'), '<p>demo</p>');
  g('add', '-A');
  g('commit', '-q', '-m', 'init');
  return { d, g };
}

function hook(cwd, tool_name, tool_input) {
  const r = spawnSync(process.execPath, [SCRIPT], {
    input: JSON.stringify({ tool_name, tool_input, cwd }),
    encoding: 'utf8',
    env: { ...process.env, ATELIER_SANS_GARDE_FOUS: '' },
  });
  return { code: r.status, message: r.stderr };
}

test('hook : Edit d\'une entrée refusé, Write d\'une nouvelle entrée permis', () => {
  const { d } = depot();
  try {
    const r = hook(d, 'Edit', { file_path: path.join(d, 'entrees', 'demo', 'index.html') });
    assert.equal(r.code, 2);
    assert.match(r.message, /jamais modifiée/);
    assert.equal(hook(d, 'Write', { file_path: path.join(d, 'entrees', 'boutique', 'index.html') }).code, 0);
    assert.equal(hook(d, 'Write', { file_path: path.join(d, 'entrees', 'demo', 'index.html') }).code, 2);
    assert.equal(hook(d, 'Edit', { file_path: path.join(d, 'sorties', 'demo', 'index.html') }).code, 0);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('hook : sur main, un commit qui embarque un travail est refusé, avant même le git add', () => {
  const { d, g } = depot();
  try {
    fs.mkdirSync(path.join(d, 'sorties', 'boutique'), { recursive: true });
    fs.writeFileSync(path.join(d, 'sorties', 'boutique', 'index.html'), '<p>refait</p>');
    fs.mkdirSync(path.join(d, 'outils'));
    fs.writeFileSync(path.join(d, 'outils', 'x.cjs'), '// outil');
    const refus = hook(d, 'Bash', { command: 'git add -A && git commit -m "outil"' });
    assert.equal(refus.code, 2);
    assert.match(refus.message, /travaux\/boutique/);
    assert.equal(hook(d, 'Bash', { command: 'git add outils && git commit -m "outil"' }).code, 0, 'ajouter seulement l\'outil est permis');
    g('add', 'sorties');
    assert.equal(hook(d, 'Bash', { command: 'git commit -m "outil"' }).code, 2, 'fichier déjà indexé');
    g('switch', '-q', '-c', 'travaux/boutique');
    assert.equal(hook(d, 'Bash', { command: 'git status' }).code, 0);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('hook : une entrée illisible ou une commande ordinaire passent', () => {
  const r = spawnSync(process.execPath, [SCRIPT], { input: 'pas du json', encoding: 'utf8' });
  assert.equal(r.status, 0);
  const { d } = depot();
  try {
    assert.equal(hook(d, 'Bash', { command: 'ls -la && npm test 2>&1 | tail -5' }).code, 0);
    assert.equal(hook(d, 'Read', { file_path: path.join(d, 'entrees', 'demo', 'index.html') }).code, 0);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
