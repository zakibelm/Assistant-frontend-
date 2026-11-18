// Régressions volontaires sur Dept achat : chacune doit être bloquée par outils/logique.cjs.
// Lancées par outils/preuve-regressions.cjs, sur des copies jetables (entrees/ et sorties/ intacts).
//
// L'application a besoin de son serveur (Express + SQLite) : `servir` ci-dessous construit chaque
// copie (vite build) et la lance avec une base jetable et le compte de test du scénario.
// node_modules est pris dans DEPT_ACHAT_NODE_MODULES (par défaut : sorties/dept-achat/node_modules,
// sinon entrees/dept-achat/node_modules) ; lancer `npm ci` dans l'un des deux au besoin.
const fs = require('fs');
const net = require('net');
const path = require('path');
const { execSync, spawn } = require('child_process');

const RACINE = path.resolve(__dirname, '..', '..');

function nodeModules() {
  const candidats = [
    process.env.DEPT_ACHAT_NODE_MODULES,
    path.join(RACINE, 'sorties', 'dept-achat', 'node_modules'),
    path.join(RACINE, 'entrees', 'dept-achat', 'node_modules'),
  ].filter(Boolean);
  const trouve = candidats.find((c) => fs.existsSync(path.join(c, 'vite')));
  if (!trouve) throw new Error('node_modules introuvable : définir DEPT_ACHAT_NODE_MODULES ou lancer npm ci dans sorties/dept-achat');
  return trouve;
}

function portLibre() {
  return new Promise((ok, ko) => {
    const s = net.createServer();
    s.once('error', ko);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

async function servir(dossier) {
  fs.symlinkSync(nodeModules(), path.join(dossier, 'node_modules'), 'dir');
  execSync('npx vite build', { cwd: dossier, stdio: ['ignore', 'ignore', 'pipe'] });
  fs.mkdirSync(path.join(dossier, 'data-test'), { recursive: true });
  const port = await portLibre();
  const env = {
    ...process.env,
    PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'production',
    SQLITE_DB_PATH: './data-test/dept-achat.sqlite',
    ADMIN_BOOTSTRAP_EMAIL: 'atelier@example.test', ADMIN_BOOTSTRAP_PASSWORD: 'Atelier-Test-2026!',
    SESSION_COOKIE_SECURE: 'false', LOGIN_RATE_LIMIT_MAX: '10000', LOCKOUT_THRESHOLD: '10000',
    ORCHESTRATOR_RATE_LIMIT_MAX: '10000', HEALTH_RATE_LIMIT_MAX: '10000',
  };
  const proc = spawn(process.execPath, ['server.ts'], { cwd: dossier, env, stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(url); if (r.ok) break; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  return { url, fermer: async () => { proc.kill(); await new Promise((r) => setTimeout(r, 300)); } };
}

const regressions = [
  {
    description: 'un message vide n\'est plus refusé (« Veuillez saisir une demande… » disparaît)',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/App.tsx', (t) => t.replace('setInputError(\'Veuillez saisir une demande avant d’envoyer un message.\');', 'setInputError(null);'));
    },
  },
  {
    description: 'Escape ne ferme plus le menu mobile',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/components/LeftSidebar.tsx', (t) => t.replace("if (event.key === 'Escape') {", "if (event.key === 'Esc-perdu') {"));
    },
  },
  {
    description: '« Tout autoriser » ne coche plus les agents',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/components/AgentsSidebar.tsx', (t) => t.replace('onClick={onSelectAll}', 'onClick={() => {}}'));
    },
  },
  {
    description: 'un mauvais mot de passe n\'affiche plus « Identifiants invalides. », dans l\'original ET la refonte',
    cote: 'les-deux',
    appliquer(d, { modifier }) {
      modifier('src/services/authClient.ts', (t) => t.replace("message: 'Identifiants invalides.'", "message: 'Erreur.'"));
    },
  },
  {
    description: 'Escape ne ferme plus le volet des agents mobile, dans l\'original ET la refonte',
    cote: 'les-deux',
    appliquer(d, { modifier }) {
      modifier('src/components/AgentsSidebar.tsx', (t) => t.replace("if (event.key === 'Escape') {", "if (event.key === 'Esc-perdu') {"));
    },
  },
];

module.exports = regressions;
module.exports.servir = servir;
