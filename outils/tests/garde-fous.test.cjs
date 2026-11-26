// Tests des garde-fous (node --test, sans navigateur) : fonctions pures, puis les trois couches
// jouées sur un dépôt git temporaire. Les cas « attaque » reprennent l'audit adverse du 2026-11-26 :
// chacun a contourné la première version du hook.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const gf = require('../garde-fous.cjs');

const SCRIPT = path.join(__dirname, '..', 'garde-fous.cjs');
const HOOKS = path.join(__dirname, '..', 'git-hooks');
const ENV = { ...process.env, ATELIER_SANS_GARDE_FOUS: '' };

// ---------- Fonctions pures ----------

test('interfaceDe et estSolution classent chaque chemin', () => {
  assert.equal(gf.interfaceDe('entrees/boutique/index.html'), 'boutique');
  assert.equal(gf.interfaceDe('approbations/boutique-direction.json'), 'boutique');
  assert.equal(gf.interfaceDe('approbations/boutique-scenario.cjs'), 'boutique');
  assert.equal(gf.interfaceDe('outils/tests/ci.test.cjs'), null);
  assert.equal(gf.estSolution('outils/logique.cjs'), true);
  assert.equal(gf.estSolution('.claude/settings.json'), true);
  assert.equal(gf.estSolution('.claude/settings.local.json'), false);
  assert.equal(gf.estSolution('package.json'), true);
  assert.equal(gf.estSolution('sorties/boutique/package.json'), false);
});

test('desarmement : ce qui sauterait les hooks git est refusé, même caché dans sh -c', () => {
  assert.ok(gf.desarmement('git commit --no-verify -m x'));
  assert.ok(gf.desarmement('git commit -nm x'));
  assert.ok(gf.desarmement('sh -c "git commit --no-verify -m x"'));
  assert.ok(gf.desarmement('git -c core.hooksPath=/dev/null commit -m x'));
  assert.ok(gf.desarmement('git config core.hooksPath /tmp'));
  assert.ok(gf.desarmement('git config --unset core.hooksPath'));
  assert.ok(gf.desarmement('rm .git/hooks/pre-commit'));
  assert.equal(gf.desarmement('git config --get core.hooksPath'), null, 'lire est permis');
  assert.equal(gf.desarmement('git commit -m "ajout du menu"'), null);
  assert.equal(gf.desarmement('npm test && git log -n 3'), null, '-n de git log n\'est pas visé');
});

test('horsBranche et logiqueARejouer', () => {
  const f = ['outils/x.cjs', 'sorties/demo/a', 'sorties/boutique/a', 'approbations/boutique.json'];
  assert.deepEqual(gf.horsBranche('main', f), ['sorties/boutique/a', 'approbations/boutique.json']);
  assert.deepEqual(gf.horsBranche('travaux/boutique', f), []);
  assert.deepEqual(gf.horsBranche('travaux/autre', f), ['sorties/boutique/a', 'approbations/boutique.json']);
  assert.deepEqual(gf.horsBranche('archives/travaux-2026-11', f), []);
  assert.equal(gf.logiqueARejouer('travaux/boutique', ['tests/boutique/scenario.cjs']), 'boutique');
  assert.equal(gf.logiqueARejouer('travaux/boutique', ['references/boutique/x.png']), null);
  assert.equal(gf.logiqueARejouer('main', ['sorties/demo/a']), null);
});

test('entreesAlterees et comparerInstantanes : déposer oui, altérer non', () => {
  const deposees = new Set(['demo']);
  assert.deepEqual(gf.entreesAlterees([{ etat: 'A', chemin: 'entrees/boutique/index.html' }], deposees), []);
  assert.equal(gf.entreesAlterees([{ etat: 'A', chemin: 'entrees/demo/pirate.css' }], deposees).length, 1);
  assert.equal(gf.entreesAlterees([{ etat: 'M', chemin: 'entrees/demo/index.html' }], deposees).length, 1);
  assert.equal(gf.entreesAlterees([{ etat: 'D', chemin: 'entrees/demo/index.html' }], deposees).length, 1);
  const suivis = new Set(['entrees/demo/index.html']);
  assert.deepEqual(gf.comparerInstantanes(
    { 'entrees/demo/index.html': '1:1' },
    { 'entrees/demo/index.html': '2:2', 'entrees/demo/x.css': '1:1', 'entrees/neuve/index.html': '1:1' }, suivis, deposees),
  ['entrees/demo/index.html', 'entrees/demo/x.css']);
});

test('brancheCI : une pull request compte pour sa branche de destination', () => {
  assert.equal(gf.brancheCI({ GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'main', GITHUB_REF_NAME: '5/merge' }), 'main');
  assert.equal(gf.brancheCI({ GITHUB_EVENT_NAME: 'push', GITHUB_REF_NAME: 'travaux/boutique' }), 'travaux/boutique');
});

// ---------- Les couches sur un dépôt temporaire ----------

function depot() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-garde-fous-'));
  const g = (...args) => execFileSync('git', args, { cwd: d, stdio: 'pipe', env: ENV, encoding: 'utf8' });
  const ecrire = (f, c = 'x') => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), c); };
  g('init', '-q', '-b', 'main');
  g('config', 'user.email', 'test@example.invalid');
  g('config', 'user.name', 'test');
  g('config', 'core.hooksPath', HOOKS);
  // Les hooks appellent <racine>/outils/garde-fous.cjs : on en met un lien dans le dépôt de test.
  fs.mkdirSync(path.join(d, 'outils'));
  fs.symlinkSync(SCRIPT, path.join(d, 'outils', 'garde-fous.cjs'));
  ecrire('entrees/demo/index.html', 'demo');
  ecrire('.claude/settings.json', '{}');
  g('add', '-A');
  g('commit', '-q', '-m', 'init');
  // Essaie une commande git ; renvoie true si elle passe.
  const essai = (...args) => { try { g(...args); return true; } catch { return false; } };
  return { d, g, ecrire, essai, fin: () => fs.rmSync(d, { recursive: true, force: true }) };
}

function hook(cwd, tool_name, tool_input, extra = {}) {
  const r = spawnSync(process.execPath, [SCRIPT], { input: JSON.stringify({ tool_name, tool_input, cwd, ...extra }), encoding: 'utf8', env: ENV });
  return r.status;
}

test('couche A : sur main, aucun travail ne passe, quelle que soit la forme du commit', () => {
  const { d, ecrire, essai, g, fin } = depot();
  try {
    ecrire('sorties/boutique/index.html');
    assert.equal(essai('add', '-A'), true);
    assert.equal(essai('commit', '-m', 'x'), false, 'commit ordinaire');
    assert.equal(essai('-c', 'alias.ci=commit', 'ci', '-m', 'x'), false, 'attaque : alias');
    g('reset', '-q');
    assert.equal(essai('commit', '-m', 'x', '--', 'sorties/boutique'), false, 'attaque : git commit <chemins>');
    ecrire('outils/nouveau.cjs');
    g('add', 'outils/nouveau.cjs');
    assert.equal(essai('commit', '-m', 'outil'), true, 'la solution passe');
    void d;
  } finally { fin(); }
});

test('couche A : une fusion du travail dans main est refusée', () => {
  const { ecrire, essai, g, fin } = depot();
  try {
    g('switch', '-q', '-c', 'travaux/boutique');
    ecrire('entrees/boutique/index.html');
    ecrire('references/boutique/note.md');
    g('add', '-A');
    assert.equal(essai('commit', '-m', 'dépôt'), true, 'déposer une nouvelle interface sur sa branche');
    g('switch', '-q', 'main');
    ecrire('outils/autre.cjs');
    g('add', '-A');
    g('commit', '-q', '-m', 'avance main');
    assert.equal(essai('merge', '--no-edit', 'travaux/boutique'), false, 'attaque : git merge du travail');
  } finally { fin(); }
});

test('couche A : sur travaux/<nom>, entrée intacte, solution figée, pas d\'autre travail', () => {
  const { ecrire, essai, g, fin } = depot();
  try {
    g('switch', '-q', '-c', 'travaux/boutique');
    ecrire('entrees/boutique/index.html', 'b');
    g('add', '-A');
    g('commit', '-q', '-m', 'dépôt');
    ecrire('entrees/boutique/index.html', 'retouché');
    assert.equal(essai('commit', '-am', 'x'), false, 'modifier une entrée commitée');
    g('checkout', '--', 'entrees');
    ecrire('entrees/boutique/ajout.css');
    g('add', '-A');
    assert.equal(essai('commit', '-m', 'x'), false, 'compléter une entrée déposée');
    g('reset', '-q', '--hard');
    ecrire('.claude/settings.json', '{"hooks":{}}');
    assert.equal(essai('commit', '-am', 'x'), false, 'attaque : désactiver les hooks sur la branche du travail');
    g('reset', '-q', '--hard');
    ecrire('sorties/autre/index.html');
    g('add', '-A');
    assert.equal(essai('commit', '-m', 'x'), false, 'le travail d\'une autre interface');
  } finally { fin(); }
});

test('couche A : ATELIER_SANS_GARDE_FOUS=1 laisse l\'utilisateur passer', () => {
  const { d, ecrire, g, fin } = depot();
  try {
    ecrire('sorties/boutique/index.html');
    g('add', '-A');
    execFileSync('git', ['commit', '-q', '-m', 'voulu'], { cwd: d, stdio: 'pipe', env: { ...process.env, ATELIER_SANS_GARDE_FOUS: '1' } });
  } finally { fin(); }
});

test('couche B : outils d\'écriture', () => {
  const { d, g, fin } = depot();
  try {
    const p = (f) => path.join(d, f);
    assert.equal(hook(d, 'Edit', { file_path: p('entrees/demo/index.html') }), 2);
    assert.equal(hook(d, 'Write', { file_path: p('entrees/demo/pirate.css') }), 2, 'attaque : compléter une entrée déposée');
    assert.equal(hook(d, 'Write', { file_path: p('entrees/boutique/index.html') }), 0, 'déposer une nouvelle interface');
    assert.equal(hook(d, 'Write', { file_path: p('approbations/demo-scenario.cjs') }), 2, 'attaque : réécrire le scénario approuvé');
    assert.equal(hook(d, 'Edit', { file_path: p('.claude/settings.json') }), 0, 'sur main, la solution se modifie');
    g('switch', '-q', '-c', 'travaux/boutique');
    assert.equal(hook(d, 'Edit', { file_path: p('.claude/settings.json') }), 2, 'attaque : désarmer le hook depuis la branche du travail');
    assert.equal(hook(d, 'Write', { file_path: p('outils/garde-fous.cjs') }), 2);
    assert.equal(hook(d, 'Edit', { file_path: p('sorties/boutique/index.html') }), 0);
  } finally { fin(); }
});

test('couche B : Bash, avant (désarmement) et après (entrées touchées)', () => {
  const { d, fin } = depot();
  try {
    assert.equal(hook(d, 'Bash', { command: 'git commit --no-verify -m x' }), 2);
    assert.equal(hook(d, 'Bash', { command: 'ls && npm test 2>&1 | tail -5' }), 0);
    // Attaque : n'importe quelle commande (python, perl, cd && sed…) qui retouche une entrée.
    const id = 'essai-1';
    assert.equal(hook(d, 'Bash', { command: 'python3 -c …' }, { tool_use_id: id, hook_event_name: 'PreToolUse' }), 0);
    fs.writeFileSync(path.join(d, 'entrees', 'demo', 'index.html'), 'retouché par python');
    assert.equal(hook(d, 'Bash', { command: 'python3 -c …' }, { tool_use_id: id, hook_event_name: 'PostToolUse' }), 2);
    // Une commande sans effet sur entrees/ ne déclenche rien.
    assert.equal(hook(d, 'Bash', { command: 'ls' }, { tool_use_id: 'essai-2', hook_event_name: 'PreToolUse' }), 0);
    assert.equal(hook(d, 'Bash', { command: 'ls' }, { tool_use_id: 'essai-2', hook_event_name: 'PostToolUse' }), 0);
  } finally { fin(); }
});

test('couche C : la CI refuse un travail sur la branche principale', () => {
  const { d, ecrire, g, fin } = depot();
  try {
    assert.deepEqual(gf.verifierBrancheCI(d, { GITHUB_REF_NAME: 'main' }).intrus, []);
    ecrire('sorties/boutique/index.html');
    g('add', '-A');
    execFileSync('git', ['commit', '-q', '-m', 'arrivé par cherry-pick'], { cwd: d, stdio: 'pipe', env: { ...process.env, ATELIER_SANS_GARDE_FOUS: '1' } });
    assert.deepEqual(gf.verifierBrancheCI(d, { GITHUB_REF_NAME: 'main' }).intrus, ['sorties/boutique/index.html']);
    assert.deepEqual(gf.verifierBrancheCI(d, { GITHUB_EVENT_NAME: 'pull_request', GITHUB_BASE_REF: 'main' }).intrus.length, 1);
    assert.deepEqual(gf.verifierBrancheCI(d, { GITHUB_REF_NAME: 'travaux/boutique' }).intrus, []);
  } finally { fin(); }
});

test('hook Claude : une entrée illisible passe', () => {
  const r = spawnSync(process.execPath, [SCRIPT], { input: 'pas du json', encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0);
});
