// Lance Dept achat (Express + SQLite) pour les outils de l'atelier, qui ne savent servir que du statique.
// Utilisé par outils/ci.cjs (avant et après) et par tests/dept-achat/regressions.cjs.
//
//   servir(dossier) → { url, fermer }
//
// Le dossier est d'abord copié dans un dossier temporaire (sans node_modules, dist ni data) :
// entrees/ et sorties/ ne reçoivent jamais de build, de lien ni de base. La copie est construite
// (vite build) puis lancée avec une base SQLite jetable et le compte de test du scénario.
// node_modules : propres à chaque version, installés une fois dans .cache/dept-achat/<empreinte>
// (voir nodeModules ci-dessous).
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { execSync, spawn } = require('child_process');

const RACINE = path.resolve(__dirname, '..', '..');

// node_modules propres à chaque version : l'original et la refonte n'ont pas forcément les mêmes
// dépendances (la refonte ajoute « compression »). Chaque jeu est installé une fois (npm ci) dans
// .cache/dept-achat/<empreinte du package-lock.json> (ignoré par git), puis réutilisé.
// DEPT_ACHAT_NODE_MODULES force un dossier unique (débogage).
function nodeModules(source) {
  if (process.env.DEPT_ACHAT_NODE_MODULES) return process.env.DEPT_ACHAT_NODE_MODULES;
  const lock = path.join(source, 'package-lock.json');
  if (!fs.existsSync(lock)) throw new Error(`aucun package-lock.json dans ${source}`);
  const cle = require('crypto').createHash('sha256').update(fs.readFileSync(lock)).digest('hex').slice(0, 12);
  const cache = path.join(RACINE, '.cache', 'dept-achat', cle);
  if (!fs.existsSync(path.join(cache, 'node_modules', 'vite'))) {
    fs.mkdirSync(cache, { recursive: true });
    for (const f of ['package.json', 'package-lock.json']) fs.copyFileSync(path.join(source, f), path.join(cache, f));
    execSync('npm ci --no-audit --no-fund', { cwd: cache, stdio: ['ignore', 'ignore', 'pipe'] });
  }
  return path.join(cache, 'node_modules');
}

function portLibre() {
  return new Promise((ok, ko) => {
    const s = net.createServer();
    s.once('error', ko);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

async function servir(source) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dept-achat-'));
  const dossier = path.join(tmp, 'app');
  fs.cpSync(source, dossier, {
    recursive: true,
    dereference: true,
    // Exclusions à la racine seulement (src/data/ fait partie du code).
    filter: (s) => !['node_modules', '.git', 'dist', 'data', 'data-test'].includes(path.relative(source, s).split(path.sep)[0]),
  });
  fs.symlinkSync(nodeModules(source), path.join(dossier, 'node_modules'), 'dir');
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
  let pret = false;
  for (let i = 0; i < 60 && !pret; i++) {
    try { pret = (await fetch(url)).ok; } catch { /* pas encore prêt */ }
    if (!pret) await new Promise((r) => setTimeout(r, 500));
  }
  const fermer = async () => {
    proc.kill();
    await new Promise((r) => setTimeout(r, 300));
    fs.rmSync(tmp, { recursive: true, force: true });
  };
  if (!pret) { await fermer(); throw new Error(`le serveur de ${path.relative(RACINE, source) || source} ne répond pas`); }
  return { url, fermer };
}

module.exports = { servir };
