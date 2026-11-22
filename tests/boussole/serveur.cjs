// Lance Boussole (FastAPI + Jinja2 + HTMX, Python 3.12) pour les outils de l'atelier.
// Contrat (outils/ci.cjs) : servir(dossierSource) → Promise<{ url, fermer }>.
//
// Voie choisie : le VRAI serveur, pas un faux.
//   1. Le dossier source est copié dans un dossier temporaire (sans .git, .venv, data) : entrees/ et
//      sorties/ ne reçoivent jamais de base, de journal ni d'environnement Python.
//   2. Python : un environnement par empreinte de uv.lock, dans .cache/boussole/venv-<empreinte>,
//      créé une fois par `uv sync --frozen --no-install-project` ; le code est pris dans la copie
//      temporaire (PYTHONPATH=src), jamais installé.
//   3. Base : SQLite en mode léger (tables créées au démarrage par Boussole), dans le dossier temporaire.
//   4. Aucune clé ni appel externe : trousseau vide (PYTHON_KEYRING_BACKEND null : sans lui, /settings
//      plante sur un serveur sans trousseau, constat noté dans l'audit), et tout le trafic HTTP(S)
//      sortant passe par un mandataire mort (127.0.0.1:9) : aucun appel de modèle ne peut partir.
//   5. Données de démonstration FIXES (mêmes noms, même ordre à chaque fois) : PROJETS ci-dessous,
//      créés par le vrai formulaire (POST /projects). La proposition d'approche échoue faute de clé,
//      comme chez un utilisateur sans clé : c'est un état réel de l'interface.
//   6. Identifiants fixes (IDS) posés sur les trois projets juste après leur création par le formulaire,
//      pour que /projects/<id> soit une route stable (captures, accessibilité, interactions).
//   7. Une PROPOSITION EN ATTENTE fixe sur « Migration ERP finance » (PROPOSITION ci-dessous), écrite
//      par le dépôt de Boussole même (ProjectRepository.add_decision, sans modèle ni réseau) : sans
//      elle, le formulaire de décision (verdict, approach, reason) n'apparaîtrait jamais sans clé.
//      Le texte est marqué comme une donnée de démonstration de l'atelier.
// Prérequis : uv (https://docs.astral.sh/uv/) et Python 3.12 (uv l'installe au besoin).
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');

const RACINE = path.resolve(__dirname, '..', '..');
const CACHE = path.join(RACINE, '.cache', 'boussole');
// Identifiants FIXES (posés après la création par le formulaire) : les outils capturent des routes stables.
const IDS = ['b0550000-0000-4000-8000-000000000001', 'b0550000-0000-4000-8000-000000000002', 'b0550000-0000-4000-8000-000000000003'];
const PROJETS = [
  { name: 'Refonte du portail client', description: 'Portail en ligne des clients : comptes, factures et demandes de soutien. Livraison visée en mars, budget serré.' },
  { name: 'Migration ERP finance', description: 'Remplacer l\'ERP comptable de 2012 ; données sensibles, Loi 25, trois équipes concernées.' },
  { name: 'Application mobile terrain', description: 'Application pour les techniciens sur la route : bons de travail, photos, signature du client.' },
];

const PROPOSITION = {
  projet: 'Migration ERP finance',
  titre: 'Approche hybride',
  justification: [
    "Données de démonstration de l'atelier (aucun modèle appelé).",
    '',
    "Le périmètre réglementaire (Loi 25) et la reprise des données comptables sont connus et doivent être planifiés : cette partie se prête à un cycle prédictif. Le paramétrage des écrans et des rapports pour les trois équipes gagne à avancer par itérations courtes, avec des démonstrations régulières.",
    '',
    'Approche recommandée : hybride',
    '',
    'Sources :',
    '[1] PMBOK 8e éd., 2.3 Approches de développement',
    '[2] PMBOK 8e éd., 4.2 Adapter la gouvernance',
    '',
    'Modèle : démonstration · coût : 0.00 $ CA',
  ].join('\n'),
};

const empreinte = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 12);
const portLibre = () => new Promise((ok, ko) => { const s = net.createServer(); s.once('error', ko); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });

function environnementPython(source) {
  const dossier = path.join(CACHE, `venv-${empreinte(path.join(source, 'uv.lock'))}`);
  if (!fs.existsSync(path.join(dossier, 'bin', 'python'))) {
    fs.mkdirSync(CACHE, { recursive: true });
    execFileSync('uv', ['sync', '--frozen', '--no-install-project', '--python', '3.12'], {
      cwd: source, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, UV_PROJECT_ENVIRONMENT: dossier },
    });
  }
  return path.join(dossier, 'bin', 'python');
}

async function attendre(url, limite = 60000) {
  const debut = Date.now();
  while (Date.now() - debut < limite) {
    try { const r = await fetch(url); if (r.ok) return; } catch { /* pas encore prêt */ }
    await new Promise((f) => setTimeout(f, 300));
  }
  throw new Error(`Boussole ne répond pas sur ${url} après ${limite / 1000} s`);
}

async function servir(dossierSource) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'boussole-'));
  const copie = path.join(tmp, 'app');
  fs.cpSync(dossierSource, copie, { recursive: true, filter: (s) => !['.git', '.venv', 'data', '__pycache__'].includes(path.basename(s)) });
  let api = null;
  const fermer = async () => {
    if (api && api.exitCode === null) { api.kill('SIGTERM'); await new Promise((f) => { api.once('exit', f); setTimeout(f, 3000); }); }
    fs.rmSync(tmp, { recursive: true, force: true });
  };
  try {
    const python = environnementPython(copie);
    const port = await portLibre();
    const journal = fs.openSync(path.join(tmp, 'boussole.log'), 'a');
    api = spawn(python, ['-m', 'uvicorn', '--factory', 'boussole.api.app:app_factory', '--host', '127.0.0.1', '--port', String(port)], {
      cwd: copie, stdio: ['ignore', journal, journal],
      env: {
        ...process.env, PYTHONPATH: path.join(copie, 'src'),
        BOUSSOLE_DATABASE_URL: `sqlite:///${path.join(tmp, 'boussole.db')}`,
        PYTHON_KEYRING_BACKEND: 'keyring.backends.null.Keyring',
        HTTP_PROXY: 'http://127.0.0.1:9', HTTPS_PROXY: 'http://127.0.0.1:9', http_proxy: 'http://127.0.0.1:9', https_proxy: 'http://127.0.0.1:9',
        NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost',
      },
    });
    const base = `http://127.0.0.1:${port}`;
    await attendre(`${base}/health`);
    for (const p of PROJETS) {
      await fetch(`${base}/projects`, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(p).toString() });
    }
    execFileSync(python, ['-c', `
import json, sys, uuid
from sqlalchemy import update
from boussole.core.models import Project
from boussole.config import load_config
from boussole.api.services import open_database
from boussole.projects.repository import ProjectRepository
p, projets, ids = json.loads(sys.argv[1]), json.loads(sys.argv[2]), json.loads(sys.argv[3])
sessions = open_database(load_config())
with sessions.begin() as s:
    for nom, ident in zip(projets, ids):
        s.execute(update(Project).where(Project.name == nom).values(id=uuid.UUID(ident)))
repo = ProjectRepository(sessions)
cible = next(x for x in repo.all() if x.name == p["projet"])
repo.add_decision(cible.id, p["titre"], p["justification"], "selector")
`, JSON.stringify(PROPOSITION), JSON.stringify(PROJETS.map((x) => x.name)), JSON.stringify(IDS)], { cwd: copie, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, PYTHONPATH: path.join(copie, 'src'), BOUSSOLE_DATABASE_URL: `sqlite:///${path.join(tmp, 'boussole.db')}`, PYTHON_KEYRING_BACKEND: 'keyring.backends.null.Keyring' } });
    return { url: `${base}/projects`, racine: `${base}/`, fermer, journal: path.join(tmp, 'boussole.log') };
  } catch (e) {
    await fermer();
    throw e;
  }
}

module.exports = { servir, PROJETS, PROPOSITION, IDS };

// Lancement direct pour regarder l'interface : node tests/boussole/serveur.cjs [entrees|sorties|<dossier>]
//   <dossier> : chemin d'une copie de l'interface, ex. bac-a-sable/boussole/a (variante du bac à sable).
if (require.main === module) {
  const choix = process.argv[2] || 'entrees';
  servir(choix.includes('/') ? path.resolve(RACINE, choix) : path.join(RACINE, choix, 'boussole')).then((s) => {
    console.log(`Boussole : ${s.url} (journal : ${s.journal}). Ctrl+C pour arrêter.`);
    const arret = async () => { await s.fermer(); process.exit(0); };
    process.on('SIGINT', arret); process.on('SIGTERM', arret);
  }).catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
}
