// Lance ADT (React 19 + Vite 6 + TypeScript) pour les outils de l'atelier, SANS aucune requête vers
// la vraie base Supabase ni vers une API d'IA.
// Contrat (outils/ci.cjs) : servir(dossierSource) → Promise<{ url, fermer }>.
//
// Voie choisie :
//   1. Le dossier source est copié dans un dossier temporaire (sans node_modules, dist, .git, BRIEF.md) :
//      entrees/ et sorties/ ne reçoivent jamais de build ni de node_modules.
//   2. node_modules : un par empreinte de package-lock.json, dans .cache/adt-extracteur/nm-<empreinte>,
//      installé une fois par `npm ci`, puis relié à la copie par un lien symbolique.
//   3. Deux builds Vite de la MÊME source, avec le même greffon de transformation (appliqué de façon
//      identique à l'original et à la refonte, sources jamais modifiées) :
//        - « sans clé » (servi à la racine /) : aucune clé d'IA. L'extraction échoue comme chez un
//          utilisateur dont l'application n'a pas de clé : c'est l'état réel capturé par les outils.
//        - « IA locale » (servi sous /ia-locale/) : une clé FACTICE et l'hôte de l'API Gemini redirigé
//          vers une fausse IA locale qui renvoie des lignes de démonstration FIXES. Sans elle, le
//          tableau de résultats (colonnes, édition, export CSV, sauvegarde) serait inatteignable.
//      Le greffon :
//        - remplace l'adresse Supabase écrite en dur (services/supabaseService.ts) par
//          location.origin + '/faux-supabase' ;
//        - remplace l'hôte par défaut du SDK @google/genai et l'adresse d'OpenRouter par la fausse IA ;
//        - ajoute à index.html une politique de sécurité `connect-src 'self'` : même si une adresse
//          externe restait dans le code, le navigateur refuserait la requête.
//      Après chaque build, le serveur refuse de démarrer si l'adresse de la vraie base apparaît encore.
//   4. Faux Supabase local (même origine, pas de CORS) : authentification (compte de test, session,
//      utilisateur, déconnexion, inscription) et tables extractions_tct / extractions_olymel en mémoire,
//      avec un historique de démonstration FIXE. Chaque insertion est inscrite au journal
//      (GET /__atelier/journal) : le scénario y vérifie ce qui a été sauvegardé.
//   5. Les builds sont mis en cache par empreinte du contenu source (+ ce fichier) : les outils qui
//      relancent le serveur plusieurs fois ne reconstruisent pas.
// Compte de test : dôme 405, ID employé ADT-2041 (courriel interne 405@adt.system, construit par Auth.tsx).
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');

const RACINE = path.resolve(__dirname, '..', '..');
const CACHE = path.join(RACINE, '.cache', 'adt-extracteur');
const ADRESSE_REELLE = 'https://pbxgnwbdzgmgtikdblie.supabase.co';
const IGNORES = new Set(['node_modules', 'dist', '.git', '.vite', 'BRIEF.md', '.impeccable']);

// ---------- Données de démonstration FIXES (Taxi Coop Terrebonne) ----------
const COMPTE = {
  dome: '405', motDePasse: 'ADT-2041',
  utilisateur: {
    id: 'ad7e0000-0000-4000-8000-000000000405', aud: 'authenticated', role: 'authenticated', email: '405@adt.system',
    user_metadata: { full_name: 'Marie-Ève Gauthier', real_email: 'm.gauthier@exemple.qc.ca', phone: '450-555-0142', dome: '405', employee_id: 'ADT-2041' },
    app_metadata: { provider: 'email', providers: ['email'] },
    created_at: '2026-09-02T13:00:00.000Z', confirmed_at: '2026-09-02T13:00:00.000Z',
  },
};

// Ce que la fausse IA « lit » dans un document TCT ou OLYMEL (mêmes lignes à chaque appel).
const LIGNES_IA = {
  TCT: [
    { tournee: 'T-114', nom: 'Olymel St-Esprit (matin)', debTour: '05:40', finTour: '09:15', clVeh: 'MINI', employe: '2187', nomEmploye: 'Lavoie, Patrick', employeConfirm: '2187', vehicule: '312', changement: '', changementPar: '', clVehAff: 'MINI', autoris: 'Oui', approuve: 'Oui', retour: 'Non', adresseDebut: '1255, boul. des Seigneurs, Terrebonne', adresseFin: '125, rue Saint-Isidore, Saint-Esprit' },
    { tournee: 'T-115', nom: 'Hôpital Pierre-Le Gardeur', debTour: '06:30', finTour: '11:05', clVeh: 'BERL', employe: '1946', nomEmploye: 'Bélanger, Sophie', employeConfirm: '1946', vehicule: '208', changement: 'Oui', changementPar: 'Dôme 405', clVehAff: 'ADAP', autoris: 'Oui', approuve: 'Non', retour: 'Oui', adresseDebut: '911, montée des Pionniers, Terrebonne', adresseFin: '911, montée des Pionniers, Terrebonne' },
    { tournee: 'T-122', nom: 'Gare Mascouche', debTour: '07:10', finTour: '08:40', clVeh: 'BERL', employe: '2302', nomEmploye: 'Nguyen, Thierry', employeConfirm: '', vehicule: '145', changement: '', changementPar: '', clVehAff: 'BERL', autoris: 'Oui', approuve: 'Oui', retour: 'Non', adresseDebut: '3200, chemin Gascon, Terrebonne', adresseFin: '2885, av. de la Gare, Mascouche' },
    { tournee: 'T-131', nom: 'Transport adapté Lachenaie', debTour: '13:00', finTour: '17:45', clVeh: 'ADAP', employe: '1711', nomEmploye: 'Côté, Nadia', employeConfirm: '1711', vehicule: '401', changement: '', changementPar: '', clVehAff: 'ADAP', autoris: 'Non', approuve: '', retour: 'Oui', adresseDebut: '3060, ch. Saint-Charles, Terrebonne', adresseFin: '1000, montée Masson, Terrebonne' },
  ],
  OLYMEL: [
    { semaine: '47', jour: 'Lundi', date: '2026-11-16', debut: '05:30', fin: '14:00', duree: '8 h 30', chauffeur: 'Lavoie, Patrick', vehicule: '312', notes: 'Quai 3' },
    { semaine: '47', jour: 'Lundi', date: '2026-11-16', debut: '14:00', fin: '22:30', duree: '8 h 30', chauffeur: 'Roy, Mathieu', vehicule: '318', notes: '' },
    { semaine: '47', jour: 'Mardi', date: '2026-11-17', debut: '05:30', fin: '14:00', duree: '8 h 30', chauffeur: 'Bélanger, Sophie', vehicule: '208', notes: 'Remplace P. Lavoie' },
    { semaine: '47', jour: 'Mercredi', date: '2026-11-18', debut: '22:30', fin: '07:00', duree: '8 h 30', chauffeur: 'Nguyen, Thierry', vehicule: '145', notes: 'Quart de nuit' },
    { semaine: '47', jour: 'Jeudi', date: '2026-11-19', debut: '05:30', fin: '11:30', duree: '6 h 00', chauffeur: 'Côté, Nadia', vehicule: '401', notes: '' },
  ],
};

// Historique déjà en base (l'interface actuelle ne le lit pas ; il rend la fausse base réaliste).
const HISTORIQUE = {
  extractions_tct: [
    { id: 1, user_id: COMPTE.utilisateur.id, created_at: '2026-11-13T15:02:11.000Z', source_file: 'tct-2026-11-13.jpg', tournee: 'T-108', nom: 'Olymel St-Esprit (soir)', debtour: '14:20', fintour: '18:05', clveh: 'MINI', employe: '2187', nomemploye: 'Lavoie, Patrick', employeconfirm: '2187', vehicule: '312', changement: '', changementpar: '', clvehaff: 'MINI', autoris: 'Oui', approuve: 'Oui', retour: 'Non', adressedebut: '125, rue Saint-Isidore, Saint-Esprit', adressefin: '1255, boul. des Seigneurs, Terrebonne' },
  ],
  extractions_olymel: [
    { id: 1, user_id: COMPTE.utilisateur.id, created_at: '2026-11-09T12:40:00.000Z', source_file: 'olymel-semaine-46.png', semaine: '46', jour: 'Vendredi', date: '2026-11-13', debut: '05:30', fin: '14:00', duree: '8 h 30', chauffeur: 'Roy, Mathieu', vehicule: '318', notes: '' },
  ],
};

// ---------- Outils ----------
const hacher = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 12);
function empreinteSource(dossier) {
  const h = crypto.createHash('sha256');
  (function parcourir(d) {
    for (const n of fs.readdirSync(d).sort()) {
      if (IGNORES.has(n)) continue;
      const c = path.join(d, n);
      if (fs.statSync(c).isDirectory()) parcourir(c);
      else h.update(path.relative(dossier, c)).update(fs.readFileSync(c));
    }
  })(dossier);
  h.update(fs.readFileSync(__filename));
  return h.digest('hex').slice(0, 12);
}
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jeton = (u) => `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: u.id, email: u.email, role: 'authenticated', aud: 'authenticated', exp: 4102444800 })}.signature-atelier`;
const envSansCle = () => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/GEMINI|API_KEY|OPENROUTER/i.test(k)) delete e[k]; return e; };

function modulesNode(source) {
  const dossier = path.join(CACHE, `nm-${hacher(fs.readFileSync(path.join(source, 'package-lock.json')))}`);
  if (!fs.existsSync(path.join(dossier, 'node_modules', 'vite'))) {
    fs.mkdirSync(dossier, { recursive: true });
    for (const f of ['package.json', 'package-lock.json']) fs.copyFileSync(path.join(source, f), path.join(dossier, f));
    execFileSync('npm', ['ci', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: dossier, stdio: ['ignore', 'ignore', 'pipe'], env: envSansCle() });
  }
  return path.join(dossier, 'node_modules');
}

// Script de build (ESM, lancé dans un processus à part) : vite.config.ts du projet + greffon de l'atelier.
const SCRIPT_BUILD = `
import { build } from ${JSON.stringify('VITE')};
const [racine, base, sortie] = process.argv.slice(2);
const REELLE = ${JSON.stringify(ADRESSE_REELLE)};
const greffon = {
  name: 'atelier-faux-services', enforce: 'pre',
  transform(code) {
    let c = code;
    c = c.split("'" + REELLE + "'").join("(location.origin + '/faux-supabase')").split('"' + REELLE + '"').join("(location.origin + '/faux-supabase')");
    c = c.split('\`https://generativelanguage.googleapis.com/\`').join('\`\${location.origin}/fausse-ia/\`');
    c = c.split('"https://openrouter.ai/api/v1/chat/completions"').join("(location.origin + '/fausse-ia/openrouter')");
    return c === code ? null : { code: c, map: null };
  },
  transformIndexHtml(html) {
    return html.replace('<head>', '<head>\\n    <meta http-equiv="Content-Security-Policy" content="connect-src \\'self\\'" />');
  },
};
await build({ root: racine, configFile: racine + '/vite.config.ts', base, logLevel: 'error', build: { outDir: sortie, emptyOutDir: true }, plugins: [greffon] });
`;

function construire(copie, nm, sortie, base, cle) {
  const script = path.join(copie, '..', 'construire-atelier.mjs');
  fs.writeFileSync(script, SCRIPT_BUILD.replace('"VITE"', JSON.stringify(path.join(nm, 'vite', 'dist', 'node', 'index.js'))));
  const env = envSansCle();
  if (cle) env.GEMINI_API_KEY = cle;
  execFileSync(process.execPath, [script, copie, base, sortie], { cwd: copie, stdio: ['ignore', 'ignore', 'pipe'], env });
  const js = fs.readdirSync(path.join(sortie, 'assets')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(sortie, 'assets', f), 'utf8')).join('');
  if (js.includes('pbxgnwbdzgmgtikdblie')) throw new Error("l'adresse de la vraie base Supabase est encore dans le build : redirection impossible, arrêt par sécurité.");
  if (!js.includes('/faux-supabase')) throw new Error("la redirection vers le faux Supabase n'a pas été appliquée.");
}

function preparerBuilds(dossierSource) {
  const cle = empreinteSource(dossierSource);
  const builds = path.join(CACHE, `builds-${cle}`);
  if (fs.existsSync(path.join(builds, 'pret'))) return builds;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adt-'));
  const copie = path.join(tmp, 'app');
  try {
    fs.cpSync(dossierSource, copie, { recursive: true, filter: (s) => !IGNORES.has(path.basename(s)) });
    const nm = modulesNode(copie);
    fs.symlinkSync(nm, path.join(copie, 'node_modules'), 'dir');
    fs.rmSync(builds, { recursive: true, force: true });
    construire(copie, nm, path.join(builds, 'sans-cle'), '/', null);
    construire(copie, nm, path.join(builds, 'ia-locale'), '/ia-locale/', 'cle-factice-atelier-aucun-appel-reel');
    fs.writeFileSync(path.join(builds, 'pret'), new Date().toISOString());
    return builds;
  } catch (e) {
    throw new Error(`build impossible : ${(e.stderr || e.message || '').toString().slice(-800)}`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// ---------- Faux services ----------
function lireCorps(req) {
  return new Promise((ok) => { let d = ''; req.on('data', (c) => { d += c; }); req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch { ok({}); } }); });
}
const json = (res, statut, corps) => { res.writeHead(statut, { 'Content-Type': 'application/json' }); res.end(corps === undefined ? '' : JSON.stringify(corps)); };

function fauxServices() {
  const tables = JSON.parse(JSON.stringify(HISTORIQUE));
  const inscrits = new Map([[COMPTE.utilisateur.email, { motDePasse: COMPTE.motDePasse, utilisateur: COMPTE.utilisateur }]]);
  const journal = [];
  const session = (u) => ({ access_token: jeton(u), token_type: 'bearer', expires_in: 31536000, expires_at: 4102444800, refresh_token: `rafraichir-${u.id}`, user: u });
  const parJeton = (req) => {
    const a = (req.headers.authorization || '').replace(/^Bearer /, '');
    try { const sub = JSON.parse(Buffer.from(a.split('.')[1], 'base64url').toString()).sub; return [...inscrits.values()].find((x) => x.utilisateur.id === sub); } catch { return null; }
  };

  return async function traiter(req, res, chemin, requete) {
    // Journal de l'atelier (lecture seule pour le scénario).
    if (chemin === '/__atelier/journal') return json(res, 200, journal);

    if (chemin.startsWith('/faux-supabase/auth/v1/')) {
      const action = chemin.slice('/faux-supabase/auth/v1/'.length);
      const corps = req.method === 'POST' ? await lireCorps(req) : {};
      if (action === 'token') {
        const type = requete.get('grant_type');
        if (type === 'password') {
          const compte = inscrits.get(String(corps.email || '').toLowerCase());
          journal.push({ type: 'connexion', email: corps.email, acceptee: !!compte && compte.motDePasse === corps.password });
          if (!compte || compte.motDePasse !== corps.password) return json(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
          return json(res, 200, session(compte.utilisateur));
        }
        if (type === 'refresh_token') {
          const compte = [...inscrits.values()].find((x) => `rafraichir-${x.utilisateur.id}` === corps.refresh_token);
          return compte ? json(res, 200, session(compte.utilisateur)) : json(res, 400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
        }
      }
      if (action === 'user') { const c = parJeton(req); return c ? json(res, 200, c.utilisateur) : json(res, 401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' }); }
      if (action === 'logout') { journal.push({ type: 'deconnexion' }); res.writeHead(204); return res.end(); }
      if (action === 'signup') {
        const email = String(corps.email || '').toLowerCase();
        if (inscrits.has(email)) return json(res, 422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
        const u = { ...COMPTE.utilisateur, id: `ad7e0000-0000-4000-8000-${String(inscrits.size + 1).padStart(12, '0')}`, email, user_metadata: corps.data || {}, confirmed_at: null, identities: [{ id: email, provider: 'email' }] };
        inscrits.set(email, { motDePasse: corps.password, utilisateur: u });
        journal.push({ type: 'inscription', email, metadonnees: Object.keys(corps.data || {}).sort() });
        return json(res, 200, u); // confirmation par courriel : aucun jeton, session nulle (comme la vraie base)
      }
      return json(res, 404, { code: 404, msg: `faux Supabase : route auth inconnue (${action})` });
    }

    if (chemin.startsWith('/faux-supabase/rest/v1/')) {
      const table = chemin.slice('/faux-supabase/rest/v1/'.length);
      if (!tables[table]) return json(res, 404, { code: '42P01', message: `relation "public.${table}" does not exist` });
      if (req.method === 'GET') return json(res, 200, tables[table]);
      if (req.method === 'POST') {
        if (!parJeton(req)) return json(res, 401, { code: '42501', message: 'new row violates row-level security policy' });
        const lignes = [].concat(await lireCorps(req));
        const inserees = lignes.map((l, i) => ({ id: tables[table].length + i + 1, ...l }));
        tables[table].push(...inserees);
        journal.push({ type: 'insertion', table, lignes: inserees.map(({ id, created_at, ...reste }) => reste) });
        return json(res, 201, inserees);
      }
      return json(res, 405, { message: 'méthode non prise en charge par le faux Supabase' });
    }

    // Fausse IA : uniquement atteinte par le build « IA locale » (clé factice). Réponse au format Gemini.
    if (chemin.startsWith('/fausse-ia/')) {
      const corps = await lireCorps(req);
      const texte = JSON.stringify(corps);
      const type = /OLYMEL/.test(texte) ? 'OLYMEL' : 'TCT';
      journal.push({ type: 'ia-locale', document: type });
      await new Promise((f) => setTimeout(f, 900)); // un traitement prend du temps : l'état « en cours » reste observable
      return json(res, 200, { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify({ rows: LIGNES_IA[type] }) }] }, finishReason: 'STOP', index: 0 }], modelVersion: 'fausse-ia-atelier' });
    }
    return false;
  };
}

async function servir(dossierSource) {
  const builds = preparerBuilds(dossierSource);
  const { envoyerFichier } = require(path.join(RACINE, 'outils', 'commun.cjs'));
  const services = fauxServices();
  const serveur = http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url, 'http://x');
      const chemin = decodeURIComponent(u.pathname);
      if ((await services(req, res, chemin, u.searchParams)) !== false) return;
      const [racine, relatif] = chemin.startsWith('/ia-locale/') || chemin === '/ia-locale'
        ? [path.join(builds, 'ia-locale'), chemin.slice('/ia-locale'.length) || '/'] : [path.join(builds, 'sans-cle'), chemin];
      let fichier = path.join(racine, path.normalize(relatif.endsWith('/') ? `${relatif}index.html` : relatif));
      if (!fichier.startsWith(racine) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) {
        if (path.extname(relatif)) { res.writeHead(404); res.end('Introuvable'); return; }
        fichier = path.join(racine, 'index.html'); // application d'une seule page
      }
      envoyerFichier(req, res, fichier, { 'Cache-Control': 'no-store' });
    } catch (e) { res.writeHead(500); res.end(String(e.message)); }
  });
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${serveur.address().port}`;
  return {
    url: `${base}/`, iaLocale: `${base}/ia-locale/`, journal: `${base}/__atelier/journal`,
    fermer: () => new Promise((f) => { serveur.closeAllConnections?.(); serveur.close(() => f()); }),
  };
}

module.exports = { servir, COMPTE, LIGNES_IA, HISTORIQUE };

// Lancement direct : node tests/adt-extracteur/serveur.cjs [entrees|sorties|<dossier>]
if (require.main === module) {
  const choix = process.argv[2] || 'entrees';
  servir(choix.includes('/') ? path.resolve(RACINE, choix) : path.join(RACINE, choix, 'adt-extracteur')).then((s) => {
    console.log(`ADT (sans clé) : ${s.url}\nADT (IA locale) : ${s.iaLocale}\nCompte de test : dôme ${COMPTE.dome}, ID employé ${COMPTE.motDePasse}. Ctrl+C pour arrêter.`);
    const arret = async () => { await s.fermer(); process.exit(0); };
    process.on('SIGINT', arret); process.on('SIGTERM', arret);
  }).catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
}
