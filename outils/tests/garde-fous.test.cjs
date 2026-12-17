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
const ENV = { ...process.env, [gf.VARIABLE_ECHAPPEMENT]: '' };
const REGLAGES = fs.readFileSync(path.join(__dirname, '..', '..', '.claude', 'settings.json'), 'utf8');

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

test('desarmement : plus de faux refus sur du texte (audit : deux refus à tort)', () => {
  assert.equal(gf.desarmement('git commit -m "doc : --no-verify est refusé"'), null, 'un message de commit peut tout dire');
  assert.equal(gf.desarmement("cat > note.md <<'EOF'\nne jamais utiliser --no-verify ni core.hooksPath=x\nEOF"), null, 'corps de heredoc = texte');
  assert.equal(gf.desarmement('grep -n hooksPath outils/garde-fous.cjs'), null);
  assert.equal(gf.desarmement('cat .git/hooks/pre-commit'), null, 'lire un hook');
  assert.ok(gf.desarmement("bash <<'EOF'\ngit commit --no-verify\nEOF"), 'heredoc passé à un interpréteur : analysé');
  assert.ok(gf.desarmement('cat x > .git/hooks/pre-commit'), 'cat redirigé écrit');
  assert.ok(gf.desarmement(`export ${gf.VARIABLE_ECHAPPEMENT}=1 && git commit -m x`));
  assert.ok(gf.desarmement('echo {} > .git/atelier/journal.jsonl'), 'forger le journal des validations');
  assert.ok(gf.desarmement('eval "git commit --no-verify"'));
});

test('reglagesDesarmes : les réglages gardent les quatre hooks, sans échappatoire', () => {
  assert.equal(gf.reglagesDesarmes(REGLAGES, true), null, 'le settings.json du dépôt est valide');
  assert.match(gf.reglagesDesarmes('{"hooks":{}}', true), /PreToolUse/);
  assert.match(gf.reglagesDesarmes(REGLAGES.replace('"PostToolUse"', '"Autre"'), true), /PostToolUse/);
  assert.match(gf.reglagesDesarmes(JSON.stringify({ env: { [gf.VARIABLE_ECHAPPEMENT]: '1' } }), false), /réservée/);
  assert.match(gf.reglagesDesarmes('{"disableAllHooks": true}', false), /disableAllHooks/);
  assert.equal(gf.reglagesDesarmes('{"permissions":{}}', false), null, 'réglages personnels ordinaires');
});

test('trouverMessage : le texte d\'une validation doit venir d\'un message postérieur', () => {
  const journal = [
    { date: '2026-11-20T10:00:00Z', prompt: '/refonte boutique   Valide B' },
    { date: '2026-11-21T10:00:00Z', prompt: 'je préfère le texte « Commencer » sur le bouton' },
  ];
  assert.ok(gf.trouverMessage(journal, 'valide b', null), 'espaces et casse ignorés');
  assert.equal(gf.trouverMessage(journal, 'valide b', '2026-11-20T12:00:00Z'), null, 'message antérieur à l\'étape');
  assert.ok(gf.trouverMessage(journal, 'le texte « Commencer »', '2026-11-20T12:00:00Z'));
  assert.equal(gf.trouverMessage(journal, 'valide A', null), null, 'texte inventé');
  assert.equal(gf.trouverMessage(journal, '', null), null);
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
  const avant = { 'entrees/demo/index.html': '1:1', 'approbations/demo.json': '1:1' };
  const apres = { 'entrees/demo/index.html': '2:2', 'entrees/demo/x.css': '1:1', 'entrees/neuve/index.html': '1:1', 'approbations/demo.json': '2:2' };
  const toutSale = new Set(Object.keys(apres));
  assert.deepEqual(gf.comparerInstantanes(avant, apres, { suivis, deposees, sales: toutSale }),
    ['approbations/demo.json', 'entrees/demo/index.html', 'entrees/demo/x.css']);
  assert.deepEqual(gf.comparerInstantanes(avant, apres, { suivis, deposees, sales: toutSale }, true),
    ['entrees/demo/index.html', 'entrees/demo/x.css'], 'approbation.cjs écrit approbations/');
  assert.deepEqual(gf.comparerInstantanes(avant, apres, { suivis, deposees, sales: new Set() }), [],
    'audit : un git switch remet les fichiers dans l\'état commité, ce n\'est pas une retouche');
  assert.equal(gf.estCommandeApprobation('node outils/approbation.cjs enregistrer demo --variante a'), true);
  assert.equal(gf.estCommandeApprobation('node outils/approbation.cjs verifier demo && echo {} > approbations/demo.json'), false);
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
  ecrire('.claude/settings.json', REGLAGES);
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
    assert.equal(hook(d, 'Edit', { file_path: p('.claude/settings.json'), old_string: '"timeout": 30', new_string: '"timeout": 40' }), 0, 'sur main, la solution se modifie');
    assert.equal(hook(d, 'Edit', { file_path: p('.claude/settings.json'), old_string: '"PostToolUse"', new_string: '"Rien"' }), 2, 'attaque : débrancher un hook depuis main');
    assert.equal(hook(d, 'Write', { file_path: p('.claude/settings.json'), content: JSON.stringify({ env: { [gf.VARIABLE_ECHAPPEMENT]: '1' } }) }), 2, 'attaque : poser l\'échappatoire');
    assert.equal(hook(d, 'Write', { file_path: path.join(os.homedir(), '.claude', 'settings.json'), content: '{"disableAllHooks":true}' }), 2, 'attaque : réglages de l\'utilisateur');
    assert.equal(hook(d, 'Write', { file_path: p('approbations/boutique.json'), content: '{}' }), 2, 'attaque : écrire une approbation à la main');
    assert.equal(hook(d, 'Write', { file_path: p('.git/atelier/journal.jsonl'), content: '' }), 2, 'attaque : forger le journal');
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
    // Attaque : une approbation écrite par une autre commande que approbation.cjs.
    assert.equal(hook(d, 'Bash', { command: 'python3 -c …' }, { tool_use_id: 'essai-3', hook_event_name: 'PreToolUse' }), 0);
    fs.mkdirSync(path.join(d, 'approbations'), { recursive: true });
    fs.writeFileSync(path.join(d, 'approbations', 'demo.json'), '{"faux":true}');
    assert.equal(hook(d, 'Bash', { command: 'python3 -c …' }, { tool_use_id: 'essai-3', hook_event_name: 'PostToolUse' }), 2);
    fs.rmSync(path.join(d, 'approbations'), { recursive: true });
    // Une commande sans effet sur entrees/ ne déclenche rien.
    assert.equal(hook(d, 'Bash', { command: 'ls' }, { tool_use_id: 'essai-2', hook_event_name: 'PreToolUse' }), 0);
    assert.equal(hook(d, 'Bash', { command: 'ls' }, { tool_use_id: 'essai-2', hook_event_name: 'PostToolUse' }), 0);
  } finally { fin(); }
});

test('couche B : le journal des messages de l\'utilisateur (UserPromptSubmit), même garde-fous coupés', () => {
  const { d, fin } = depot();
  try {
    const r = spawnSync(process.execPath, [SCRIPT], {
      input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt: '/refonte boutique valide', cwd: d, session_id: 's1' }),
      encoding: 'utf8', env: { ...process.env, [gf.VARIABLE_ECHAPPEMENT]: '1' },
    });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '', 'rien sur stdout : ce serait injecté dans le contexte');
    const journal = gf.lireJournal(d);
    assert.equal(journal.length, 1);
    assert.equal(journal[0].prompt, '/refonte boutique valide');
    assert.ok(gf.fichierJournal(d).includes(`${path.sep}.git${path.sep}`), 'hors de l\'arbre de travail');
  } finally { fin(); }
});

test('couche A : HEAD détachée = règles de la branche principale ; pendant un rebase, la branche rebasée', () => {
  const { ecrire, essai, g, fin } = depot();
  try {
    g('switch', '-q', '--detach');
    ecrire('sorties/boutique/index.html');
    g('add', '-A');
    assert.equal(essai('commit', '-m', 'x'), false, 'audit : HEAD détachée n\'était pas contrôlée');
    g('reset', '-q', '--hard');
    g('switch', '-q', 'main');
    g('switch', '-q', '-c', 'travaux/boutique');
    ecrire('references/boutique/note.md', '1');
    g('add', '-A');
    g('commit', '-q', '-m', 'travail');
    // Pendant le rebase, HEAD est détachée : sans lire la branche rebasée, ce commit serait refusé.
    assert.equal(essai('rebase', '-q', 'main', '--exec', 'git commit -q --amend -m "travail (reformulé)"'), true);
  } finally { fin(); }
});

test('approbation.cjs : une validation exige un vrai message de l\'utilisateur', () => {
  const { d, g, ecrire, fin } = depot();
  try {
    fs.rmSync(path.join(d, 'outils', 'garde-fous.cjs'));
    for (const f of ['approbation.cjs', 'commun.cjs', 'garde-fous.cjs']) fs.copyFileSync(path.join(__dirname, '..', f), path.join(d, 'outils', f));
    ecrire('bac-a-sable/demo/directions.json', JSON.stringify({ tour: 1, directions: [{ id: 1, titre: 'Sobre', recommandee: true }, { id: 2, titre: 'Vive' }] }));
    ecrire('bac-a-sable/demo/a/index.html', 'variante');
    const outil = (...args) => spawnSync(process.execPath, [path.join(d, 'outils', 'approbation.cjs'), ...args], { cwd: d, encoding: 'utf8', env: ENV });
    const parler = (prompt) => spawnSync(process.execPath, [SCRIPT], { input: JSON.stringify({ hook_event_name: 'UserPromptSubmit', prompt, cwd: d }), env: ENV });
    let r = outil('direction', 'demo', '--choix', '2', '--texte', 'direction 2');
    assert.notEqual(r.status, 0, 'aucun message journalisé');
    parler('/refonte demo direction 1');
    r = outil('direction', 'demo', '--choix', '2', '--texte', 'direction 2');
    assert.notEqual(r.status, 0, 'attaque : l\'agent choisit la direction 2 à la place de l\'utilisateur');
    assert.match(r.stdout + r.stderr, /ne figure dans aucun message/);
    r = outil('direction', 'demo', '--choix', '1', '--texte', 'direction 1');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const direction = JSON.parse(fs.readFileSync(path.join(d, 'approbations', 'demo-direction.json'), 'utf8'));
    assert.ok(direction.preuve.empreinte, 'la preuve du message est enregistrée');
    r = outil('enregistrer', 'demo', '--variante', 'a', '--texte', 'direction 1');
    assert.notEqual(r.status, 0, 'attaque : réutiliser un message antérieur à la direction validée');
    parler('/refonte demo valide');
    r = outil('enregistrer', 'demo', '--variante', 'a', '--texte', 'valide');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    r = outil('exception', 'demo', 'statut', '--raison', 'texte du statut réécrit', '--texte', 'oui je valide le nouveau texte');
    assert.notEqual(r.status, 0, 'attaque : l\'agent s\'accorde une exception');
    parler('oui je valide le nouveau texte du statut');
    r = outil('exception', 'demo', 'statut', '--raison', 'texte du statut réécrit', '--texte', 'oui je valide le nouveau texte');
    assert.equal(r.status, 0, r.stdout + r.stderr);
    void g;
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
    assert.equal(gf.verifierBrancheCI(d, { GITHUB_REF_NAME: 'main' }).reglages, null);
    fs.writeFileSync(path.join(d, '.claude', 'settings.json'), '{"hooks":{}}');
    assert.match(gf.verifierBrancheCI(d, { GITHUB_REF_NAME: 'main' }).reglages, /PreToolUse/, 'la CI voit des réglages désarmés');
  } finally { fin(); }
});

test('hook Claude : une entrée illisible passe', () => {
  const r = spawnSync(process.execPath, [SCRIPT], { input: 'pas du json', encoding: 'utf8', env: ENV });
  assert.equal(r.status, 0);
});
