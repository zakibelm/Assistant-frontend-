// Lance Z12 AI CFO Suite (React + Vite, backend FastAPI + PostgreSQL) pour les outils de l'atelier.
// Contrat (outils/ci.cjs) : servir(dossierSource) → Promise<{ url, fermer }>.
//
// Voie choisie : le VRAI backend, pas un faux.
//   1. Le dossier source est copié dans un dossier temporaire (sans node_modules, dist, .git) :
//      entrees/ et sorties/ ne reçoivent jamais de build, de base ni de fichier téléversé.
//   2. Front : node_modules propres à chaque package-lock.json (npm ci une fois dans
//      .cache/z12-ai-cfo/node-<empreinte>), puis `vite build`.
//   3. Base : un cluster PostgreSQL 16 jetable (initdb dans le dossier temporaire, socket et port
//      locaux, extension pgvector), schéma créé par backend/init_db_rag.py et par le démarrage du backend.
//   4. Backend : uvicorn main:app avec le Python de .cache/z12-ai-cfo/venv-<empreinte de requirements.txt>.
//      Aucune clé réelle : OPENROUTER_API_KEY vide, et tout le trafic HTTP(S) sortant du backend
//      passe par un mandataire mort (127.0.0.1:9) : aucun appel LLM ni catalogue ne peut partir.
//   5. Compte de test inséré directement en base (bcrypt), administrateur (ADMIN_USER_IDS=1) ;
//      l'inscription reste en mode « invite », comme en production.
//   6. Un petit serveur Node sert dist/ (repli SPA sur index.html, comme nginx.conf) et relaie /api/*
//      vers uvicorn ; il compresse en gzip seulement si le nginx.conf de la version servie le fait.
//   L'URL rendue est /login : « / » sans session renvoie vers public/landing.html, dont les ressources
//   externes (polices, vidéo) n'atteignent jamais « networkidle » dans le conteneur ; /login est l'entrée de l'app.
// Prérequis : PostgreSQL 16 (/usr/lib/postgresql/16/bin) avec pgvector (paquet postgresql-16-pgvector),
// Python 3.11+. Identifiants du compte : COMPTE ci-dessous (repris par scenario.cjs).
const fs = require('fs');
const os = require('os');
const net = require('net');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const { execSync, spawn } = require('child_process');

const RACINE = path.resolve(__dirname, '..', '..');
const CACHE = path.join(RACINE, '.cache', 'z12-ai-cfo');
const PG_BIN = process.env.Z12_PG_BIN || '/usr/lib/postgresql/16/bin';
const COMPTE = { email: 'atelier@example.test', motDePasse: 'Atelier-Test-2026!', nom: 'Camille Atelier' };
const ESTROOT = typeof process.getuid === 'function' && process.getuid() === 0;

const empreinte = (fichier) => crypto.createHash('sha256').update(fs.readFileSync(fichier)).digest('hex').slice(0, 12);

function nodeModules(source) {
  const lock = path.join(source, 'package-lock.json');
  const dossier = path.join(CACHE, `node-${empreinte(lock)}`);
  if (!fs.existsSync(path.join(dossier, 'node_modules', 'vite'))) {
    fs.mkdirSync(dossier, { recursive: true });
    for (const f of ['package.json', 'package-lock.json']) fs.copyFileSync(path.join(source, f), path.join(dossier, f));
    execSync('npm ci --no-audit --no-fund --ignore-scripts', { cwd: dossier, stdio: ['ignore', 'ignore', 'pipe'] });
  }
  return path.join(dossier, 'node_modules');
}

function python(source) {
  const req = path.join(source, 'backend', 'requirements.txt');
  const venv = path.join(CACHE, `venv-${empreinte(req)}`);
  const bin = path.join(venv, 'bin', 'python');
  if (!fs.existsSync(path.join(venv, '.pret'))) {
    fs.rmSync(venv, { recursive: true, force: true });
    execSync(`python3 -m venv "${venv}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
    execSync(`"${bin}" -m pip install -q -r "${req}"`, { stdio: ['ignore', 'ignore', 'pipe'], timeout: 900000 });
    fs.writeFileSync(path.join(venv, '.pret'), new Date().toISOString());
  }
  return bin;
}

function portLibre() {
  return new Promise((ok, ko) => {
    const s = net.createServer();
    s.once('error', ko);
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
  });
}

// Commande PostgreSQL : PostgreSQL refuse de tourner en root, on passe par l'utilisateur postgres.
function pg(commande, options = {}) {
  const complete = ESTROOT ? `runuser -u postgres -- ${commande}` : commande;
  return execSync(complete, { stdio: ['ignore', 'pipe', 'pipe'], ...options }).toString();
}

async function attendre(test, essais = 80, pause = 250) {
  for (let i = 0; i < essais; i++) {
    try { if (await test()) return true; } catch { /* pas prêt */ }
    await new Promise((r) => setTimeout(r, pause));
  }
  return false;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp' };

// Compression : comme nginx.conf de la version servie. Si elle déclare « gzip on », les types texte
// partent compressés (gzip) quand le navigateur l'accepte ; sinon, rien n'est compressé (comme l'original).
const COMPRESSIBLES = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest', '.ico']);
function frontal(dist, portApi, gzip = false) {
  const zlib = require('zlib');
  const cache = new Map();
  return http.createServer((req, res) => {
    if (req.url.startsWith('/api/')) {
      const amont = http.request({ host: '127.0.0.1', port: portApi, path: req.url, method: req.method,
        headers: { ...req.headers, host: `127.0.0.1:${portApi}`, 'x-forwarded-for': '127.0.0.1' } }, (r) => {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
      });
      amont.on('error', () => { res.writeHead(502); res.end('backend indisponible'); });
      req.pipe(amont);
      return;
    }
    const chemin = decodeURIComponent(req.url.split('?')[0]);
    let fichier = path.join(dist, chemin);
    if (!fichier.startsWith(dist) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) fichier = path.join(dist, 'index.html');
    const entetes = { 'Content-Type': TYPES[path.extname(fichier)] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    if (gzip && COMPRESSIBLES.has(path.extname(fichier)) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
      if (!cache.has(fichier)) cache.set(fichier, zlib.gzipSync(fs.readFileSync(fichier), { level: 6 }));
      res.writeHead(200, { ...entetes, 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' });
      res.end(cache.get(fichier));
      return;
    }
    res.writeHead(200, entetes);
    fs.createReadStream(fichier).pipe(res);
  });
}

async function servir(source) {
  source = path.resolve(source);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'z12-ai-cfo-'));
  fs.chmodSync(tmp, 0o755);
  const app = path.join(tmp, 'app');
  fs.cpSync(source, app, {
    recursive: true,
    dereference: true,
    filter: (s) => !['node_modules', '.git', 'dist', '.venv', '__pycache__', 'uploads'].includes(path.basename(s)),
  });
  const processus = [];
  let serveurHttp = null;
  const fermer = async () => {
    if (serveurHttp) await new Promise((r) => serveurHttp.close(() => r()));
    for (const p of processus.reverse()) { try { p.kill('SIGTERM'); } catch { /* déjà arrêté */ } }
    try { pg(`${PG_BIN}/pg_ctl -D "${path.join(tmp, 'pg')}" -m immediate stop`); } catch { /* déjà arrêtée */ }
    await new Promise((r) => setTimeout(r, 300));
    fs.rmSync(tmp, { recursive: true, force: true });
  };
  try {
    // 1. Front
    fs.symlinkSync(nodeModules(source), path.join(app, 'node_modules'), 'dir');
    execSync('npx vite build', { cwd: app, stdio: ['ignore', 'ignore', 'pipe'] });

    // 2. Base PostgreSQL jetable
    const pgdata = path.join(tmp, 'pg');
    const socket = path.join(tmp, 'sock');
    fs.mkdirSync(pgdata); fs.mkdirSync(socket);
    if (ESTROOT) execSync(`chown postgres "${pgdata}" "${socket}"`);
    const portPg = await portLibre();
    pg(`${PG_BIN}/initdb -D "${pgdata}" -U postgres -A trust --encoding=UTF8 --locale=C.UTF-8`);
    pg(`${PG_BIN}/pg_ctl -D "${pgdata}" -l "${path.join(pgdata, 'journal.log')}" -o "-p ${portPg} -k ${socket} -c listen_addresses=127.0.0.1 -c fsync=off" -w start`);
    pg(`${PG_BIN}/psql -h 127.0.0.1 -p ${portPg} -U postgres -c "CREATE DATABASE ai_cfo_db"`);
    pg(`${PG_BIN}/psql -h 127.0.0.1 -p ${portPg} -U postgres -d ai_cfo_db -c "CREATE EXTENSION IF NOT EXISTS vector"`);
    const DATABASE_URL = `postgresql://postgres@127.0.0.1:${portPg}/ai_cfo_db`;

    // 3. Backend FastAPI
    const py = python(source);
    const backend = path.join(app, 'backend');
    fs.mkdirSync(path.join(tmp, 'uploads'));
    const portApi = await portLibre();
    const env = {
      PATH: process.env.PATH, HOME: tmp, LANG: 'C.UTF-8',
      DATABASE_URL,
      AUTH_MODE: 'strict',
      SESSION_JWT_SECRET: crypto.randomBytes(32).toString('hex'),
      OPENROUTER_API_KEY: '',
      FRONTEND_URL: 'http://127.0.0.1',
      ALLOWED_ORIGINS: 'http://127.0.0.1',
      REGISTRATION_MODE: 'invite',
      ADMIN_USER_IDS: '1',
      UPLOAD_DIR: path.join(tmp, 'uploads'),
      INGEST_BACKGROUND: '0',
      AUTH_RATE_PER_MINUTE: '10000', LLM_RATE_PER_MINUTE: '10000', UPLOAD_RATE_PER_MINUTE: '10000',
      // Aucun appel sortant : tout client HTTP qui respecte les variables de mandataire échoue aussitôt.
      HTTP_PROXY: 'http://127.0.0.1:9', HTTPS_PROXY: 'http://127.0.0.1:9', ALL_PROXY: 'http://127.0.0.1:9',
      http_proxy: 'http://127.0.0.1:9', https_proxy: 'http://127.0.0.1:9', all_proxy: 'http://127.0.0.1:9',
      NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost',
      PYTHONDONTWRITEBYTECODE: '1',
    };
    execSync(`"${py}" init_db_rag.py`, { cwd: backend, env, stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 });
    const journal = fs.openSync(path.join(tmp, 'backend.log'), 'a');
    const api = spawn(py, ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', String(portApi)],
      { cwd: backend, env, stdio: ['ignore', journal, journal] });
    processus.push(api);
    const pretApi = await attendre(async () => (await fetch(`http://127.0.0.1:${portApi}/health`)).ok, 240, 250);
    if (!pretApi) throw new Error(`le backend ne répond pas (journal : ${fs.readFileSync(path.join(tmp, 'backend.log'), 'utf8').slice(-800)})`);

    // 4. Compte de test (inscription sur invitation en production : insertion directe, mot de passe bcrypt)
    execSync(`"${py}" -c "import bcrypt,psycopg,sys;h=bcrypt.hashpw(sys.argv[2].encode(),bcrypt.gensalt()).decode();c=psycopg.connect(sys.argv[1]);c.execute('INSERT INTO local_users (email,password_hash,name) VALUES (%s,%s,%s) ON CONFLICT (email) DO NOTHING',(sys.argv[3],h,sys.argv[4]));c.commit()" "${DATABASE_URL}" "${COMPTE.motDePasse}" "${COMPTE.email}" "${COMPTE.nom}"`,
      { cwd: backend, env, stdio: ['ignore', 'ignore', 'pipe'] });

    // 5. Frontal
    const port = await portLibre();
    const gzip = /^\s*gzip\s+on\s*;/m.test(fs.existsSync(path.join(app, 'nginx.conf')) ? fs.readFileSync(path.join(app, 'nginx.conf'), 'utf8') : '');
    serveurHttp = frontal(path.join(app, 'dist'), portApi, gzip);
    await new Promise((r) => serveurHttp.listen(port, '127.0.0.1', r));
    return { url: `http://127.0.0.1:${port}/login`, racine: `http://127.0.0.1:${port}/`, fermer, journal: path.join(tmp, 'backend.log') };
  } catch (e) {
    await fermer();
    throw e;
  }
}

module.exports = { servir, COMPTE };

// Lancement direct : node tests/z12-ai-cfo/serveur.cjs [dossier] → sert jusqu'à Ctrl+C.
if (require.main === module) {
  const dossier = process.argv[2] || path.join(RACINE, 'entrees', 'z12-ai-cfo');
  servir(dossier).then((s) => {
    console.log(`Z12 AI CFO Suite : ${s.url}  (compte ${COMPTE.email} / ${COMPTE.motDePasse})`);
    const arret = async () => { await s.fermer(); process.exit(0); };
    process.on('SIGINT', arret); process.on('SIGTERM', arret);
  }).catch((e) => { console.error(e.message); process.exit(1); });
}
