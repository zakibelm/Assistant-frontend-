// Fonctions partagées par les outils de l'atelier (CommonJS, Node 18+).
const fs = require('fs');
const path = require('path');
const http = require('http');

const RACINE = path.resolve(__dirname, '..');

const TAILLES = {
  mobile: { width: 390, height: 844 },
  tablette: { width: 820, height: 1180 },
  bureau: { width: 1440, height: 900 },
};

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
};

// Lit les arguments : positionnels + options --cle valeur / --drapeau.
function lireArguments(argv = process.argv.slice(2)) {
  const pos = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const cle = a.slice(2);
      const suivant = argv[i + 1];
      if (suivant !== undefined && !suivant.startsWith('--')) { opts[cle] = suivant; i++; }
      else opts[cle] = true;
    } else pos.push(a);
  }
  return { pos, opts };
}

// Trois façons de travailler, déduites du contenu de entrees/<nom>/ :
//   - « refonte »     : une interface existe (index.html ou atelier.json) ; on la refait ;
//   - « inspiration » : pas d'interface, mais des références à étudier (dossier inspirations/, ou
//                       fichier inspirations.json) ; on crée une interface neuve qui s'en inspire ;
//   - « creation »    : seulement le brief ; on crée une interface neuve.
// En création et en inspiration, il n'y a pas d'« avant » : pas de mesures de l'original, pas de
// comparaison de logique, seulement les attentes du scénario et les seuils absolus.
function modeDe(nom, racine = RACINE) {
  const d = path.join(racine, 'entrees', nom);
  if (['index.html', 'atelier.json'].some((f) => fs.existsSync(path.join(d, f)))) return 'refonte';
  if (['inspirations', 'inspirations.json'].some((f) => fs.existsSync(path.join(d, f)))) return 'inspiration';
  return 'creation';
}
const sansOriginal = (nom, racine = RACINE) => modeDe(nom, racine) !== 'refonte';

// « avant » = entrees/<nom>, « apres » = sorties/<nom>.
function dossierDe(nom, etat) {
  if (!['avant', 'apres'].includes(etat)) arreter(`État inconnu « ${etat} » : utilisez avant ou apres.`);
  if (etat === 'avant' && sansOriginal(nom)) arreter(`${nom} est une ${modeDe(nom)} : il n'y a pas d'interface d'origine, donc pas de mesure « avant ». Mesurez « apres », ou une variante avec --url.`);
  return path.join(RACINE, etat === 'avant' ? 'entrees' : 'sorties', nom);
}

function dossierReferences(nom) {
  const d = path.join(RACINE, 'references', nom);
  fs.mkdirSync(d, { recursive: true });
  return d;
}

function arreter(message) {
  console.error(`Erreur : ${message}`);
  process.exit(1);
}

// Envoie un fichier, en gérant l'en-tête Range (indispensable pour les vidéos :
// sans lui, Chrome abandonne la requête et la relance, ce qui ressemble à une erreur).
function envoyerFichier(req, res, fichier, entetes = {}) {
  const taille = fs.statSync(fichier).size;
  const type = TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream';
  const base = { 'Content-Type': type, 'Accept-Ranges': 'bytes', ...entetes };
  const plage = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (plage && (plage[1] || plage[2])) {
    let debut = plage[1] ? Number(plage[1]) : taille - Number(plage[2]);
    let fin = plage[1] && plage[2] ? Number(plage[2]) : taille - 1;
    debut = Math.max(0, debut); fin = Math.min(fin, taille - 1);
    if (debut > fin) { res.writeHead(416, { 'Content-Range': `bytes */${taille}` }); res.end(); return; }
    res.writeHead(206, { ...base, 'Content-Range': `bytes ${debut}-${fin}/${taille}`, 'Content-Length': fin - debut + 1 });
    fs.createReadStream(fichier, { start: debut, end: fin }).pipe(res);
    return;
  }
  res.writeHead(200, { ...base, 'Content-Length': taille });
  fs.createReadStream(fichier).pipe(res);
}

// Construit un projet avec build s'il contient atelier.json, et renvoie le dossier à servir.
//   atelier.json : { "installation": "npm ci", "build": "npm run build", "dist": "dist", "spa": true }
// L'installation n'est lancée que si node_modules manque ; le build, que si dist manque ou est plus
// ancien qu'un fichier source (hors node_modules et dist). Renvoie { racine, spa }.
// reconstruire : supprime le dossier produit et relance le build, quel que soit son âge. La CI et la
// publication l'utilisent : l'artefact livré est toujours reconstruit depuis les sources engagées par
// l'approbation et la décision, jamais repris tel quel (un dist/ modifié à la main serait sinon servi).
function preparer(dossier, { reconstruire = false } = {}) {
  const fichierConfig = path.join(dossier, 'atelier.json');
  if (!fs.existsSync(fichierConfig)) return { racine: dossier, spa: false };
  const config = JSON.parse(fs.readFileSync(fichierConfig, 'utf8'));
  const dist = path.join(dossier, config.dist || 'dist');
  const executer = (commande, quoi) => {
    console.log(`  ${quoi} : ${commande} (${path.relative(RACINE, dossier)})`);
    try { require('child_process').execSync(commande, { cwd: dossier, stdio: ['ignore', 'ignore', 'pipe'] }); }
    catch (e) { arreter(`${quoi} en échec dans ${path.relative(RACINE, dossier)} : ${(e.stderr || '').toString().slice(-600)}`); }
  };
  if (config.installation && !fs.existsSync(path.join(dossier, 'node_modules'))) executer(config.installation, 'installation');
  const plusRecent = (d) => {
    let max = 0;
    for (const n of fs.readdirSync(d)) {
      if (['node_modules', '.git', path.basename(dist)].includes(n)) continue;
      const c = path.join(d, n); const st = fs.statSync(c);
      max = Math.max(max, st.isDirectory() ? plusRecent(c) : st.mtimeMs);
    }
    return max;
  };
  const distAJour = fs.existsSync(path.join(dist, 'index.html')) && fs.statSync(path.join(dist, 'index.html')).mtimeMs >= plusRecent(dossier);
  if (config.build && reconstruire) fs.rmSync(dist, { recursive: true, force: true });
  if (config.build && (reconstruire || !distAJour)) executer(config.build, 'build');
  return { racine: dist, spa: !!config.spa };
}

// Le travail auquel appartient un dossier : entrees/<nom>, sorties/<nom> ou bac-a-sable/<nom>/<id>.
function nomDuTravail(dossierSource) {
  const rel = path.relative(RACINE, path.resolve(dossierSource)).split(path.sep);
  return ['entrees', 'sorties', 'bac-a-sable'].includes(rel[0]) && rel[1] ? rel[1] : null;
}

// Sert un dossier et renvoie { url, fermer }.
// Si le travail a son propre serveur (tests/<nom>/serveur.cjs : application avec API, base, build ou
// données de test), c'est lui qui sert le dossier, pour TOUS les outils (captures, Lighthouse, aperçu,
// silhouettes, mouvement…), exactement comme dans ci.cjs : jamais de build direct d'une application
// qui viserait ses vrais services (base de données, API d'IA).
// Sinon : petit serveur statique ; pour un projet avec build (atelier.json), construit puis sert le
// dossier produit, avec repli SPA : une route sans extension renvoie index.html.
function servir(dossierSource) {
  const nom = nomDuTravail(dossierSource);
  const serveurDuTravail = nom && path.join(RACINE, 'tests', nom, 'serveur.cjs');
  if (serveurDuTravail && fs.existsSync(serveurDuTravail)) {
    console.log(`  (servi par tests/${nom}/serveur.cjs)`);
    return require(serveurDuTravail).servir(path.resolve(dossierSource));
  }
  if (!fs.existsSync(path.join(dossierSource, 'index.html')) && !fs.existsSync(path.join(dossierSource, 'atelier.json'))) {
    arreter(`${path.relative(RACINE, dossierSource)}/index.html introuvable. Pour un projet avec build, ajoutez un atelier.json (voir modeles/atelier.json), ou lancez son serveur et passez --url http://localhost:PORT.`);
  }
  const { racine: dossier, spa } = preparer(dossierSource);
  // Frontière stricte (outils/preuves.cjs › dansDossier) : le fichier servi, liens symboliques résolus,
  // doit être DANS le dossier servi, ou dans l'entrée du même travail (une sortie peut lier un fichier
  // protégé de son entrée, voir outils/perimetre.cjs). Jamais ailleurs : ni dossier voisin, ni « .. »
  // encodé, ni lien qui sort. Une URL mal encodée est refusée (400) au lieu de faire tomber le serveur.
  const { dansDossier } = require('./preuves.cjs');
  const autorises = [dossier, ...(nom ? [path.join(RACINE, 'entrees', nom)] : [])];
  const permis = (f) => autorises.some((r) => dansDossier(r, f));
  const serveur = http.createServer((req, res) => {
    let chemin;
    try { chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); res.end('Requête invalide'); return; }
    if (chemin.includes('\0')) { res.writeHead(400); res.end('Requête invalide'); return; }
    if (chemin.endsWith('/')) chemin += 'index.html';
    const fichier = path.join(dossier, path.normalize(chemin));
    const existe = fs.existsSync(fichier);
    if (existe && !permis(fichier)) { res.writeHead(403); res.end('Interdit'); return; }
    if (!existe || !(fichier === dossier || fichier.startsWith(dossier + path.sep)) || fs.statSync(fichier).isDirectory()) {
      if (spa && !path.extname(chemin)) { envoyerFichier(req, res, path.join(dossier, 'index.html')); return; }
      res.writeHead(404); res.end('Introuvable'); return;
    }
    envoyerFichier(req, res, fichier);
  });
  return new Promise((ok) => {
    serveur.listen(0, '127.0.0.1', () => {
      ok({ url: `http://127.0.0.1:${serveur.address().port}/`, fermer: () => new Promise((f) => serveur.close(f)) });
    });
  });
}

// Renvoie l'URL à tester : --url si fournie, sinon un serveur statique sur le dossier.
async function cible(nom, etat, opts) {
  if (opts.url) return { url: opts.url, fermer: async () => {} };
  return servir(dossierDe(nom, etat));
}

// Attend que la page soit réellement prête, au lieu d'un délai fixe :
//   1. polices chargées (document.fonts.ready) et images décodées ;
//   2. promesse window.atelierPret si la page en déclare une (signal explicite, optionnel) ;
//   3. plus aucun indicateur de chargement : [aria-busy="true"] ou [data-etat="chargement"] ;
//   4. plus aucune animation finie en cours : animations et transitions CSS (Web Animations API)
//      et tweens GSAP (les animations en boucle infinie sont ignorées : elles ne finissent jamais).
// Deux relevés calmes consécutifs = prête. Plafond de sécurité : `limite` ms (noté dans le rapport).
// Fait défiler la page jusqu'en bas puis remonte, et attend la fin des animations : déclenche les
// révélations au défilement (ScrollTrigger once), sans quoi une capture ou un audit voit des sections
// jamais révélées ou figées à mi-chemin (opacité partielle, d'où de faux défauts de contraste).
async function reveler(page) {
  await page.evaluate(async () => {
    const pas = Math.max(200, innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += pas) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  }).catch(() => {});
  return attendrePret(page);
}

async function attendrePret(page, limite = 10000) {
  const debut = Date.now();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; })));
    if (window.atelierPret && typeof window.atelierPret.then === 'function') await window.atelierPret;
  }).catch(() => {});
  let calmes = 0; let enCours = 0;
  while (Date.now() - debut < limite) {
    enCours = await page.evaluate(() => {
      const css = document.getAnimations().filter((a) => {
        if (a.playState !== 'running') return false;
        const fin = a.effect && a.effect.getComputedTiming().endTime;
        return Number.isFinite(fin);
      }).length;
      let gsap = 0;
      if (window.gsap && window.gsap.globalTimeline) {
        gsap = window.gsap.globalTimeline.getChildren(true, true, false)
          .filter((t) => t.isActive() && t.repeat() !== -1).length;
      }
      const chargement = document.querySelectorAll('[aria-busy="true"], [data-etat="chargement"]').length;
      return css + gsap + chargement;
    }).catch(() => 0);
    calmes = enCours === 0 ? calmes + 1 : 0;
    if (calmes >= 2) break;
    await page.waitForTimeout(150);
  }
  return { ms: Date.now() - debut, limiteAtteinte: calmes < 2, animationsEnCours: enCours };
}

// Capture une URL aux trois tailles et contrôle console + débordement horizontal.
// Écrit <dossier>/<prefixe>-<taille>.png et renvoie le détail par taille.
async function capturerTailles(navigateur, url, dossier, prefixe) {
  const tailles = {};
  for (const [taille, viewport] of Object.entries(TAILLES)) {
    const contexte = await navigateur.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await contexte.newPage();
    const console_ = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console_.push(`${m.type()} : ${m.text()}`); });
    page.on('pageerror', (e) => console_.push(`exception : ${e.message}`));
    // Une requête annulée par le navigateur (ERR_ABORTED : vidéo en cours, onglet fermé) n'est pas une erreur de la page.
    page.on('requestfailed', (r) => {
      const motif = r.failure()?.errorText || '';
      if (!motif.includes('ERR_ABORTED')) console_.push(`requête échouée : ${r.url()} (${motif})`);
    });
    await page.goto(url, { waitUntil: 'networkidle' });
    let pret = await attendrePret(page);
    // Fait défiler la page jusqu'en bas puis remonte : déclenche les révélations au défilement
    // (ScrollTrigger once), sans quoi une capture pleine page montre des sections jamais révélées.
    pret = await reveler(page);
    const mesure = await page.evaluate(() => ({
      largeurContenu: document.documentElement.scrollWidth,
      largeurEcran: document.documentElement.clientWidth,
    }));
    const fichier = path.join(dossier, `${prefixe}-${taille}.png`);
    await page.screenshot({ path: fichier, fullPage: true });
    tailles[taille] = {
      capture: path.relative(RACINE, fichier),
      debordementHorizontal: mesure.largeurContenu > mesure.largeurEcran,
      ...mesure,
      pret,
      console: console_,
    };
    await contexte.close();
  }
  return tailles;
}

// Affiche une ligne de bilan par taille ; renvoie true s'il y a un problème.
// Messages de console tolérés, approuvés par l'utilisateur : exceptions « console:<texte> » de
// approbations/<nom>.json. Un message n'est toléré que s'il contient ce texte ET s'il figure déjà,
// à la même route et à la même taille, dans la mesure « avant » (l'original le produisait aussi).
function motifsConsole(nom) {
  try {
    const a = JSON.parse(fs.readFileSync(path.join(RACINE, 'approbations', `${nom}.json`), 'utf8'));
    return (a.exceptions || []).filter((e) => String(e.observation).startsWith('console:')).map((e) => String(e.observation).slice(8));
  } catch { return []; }
}
function consoleTolere(nom, route, taille, message) {
  const motifs = motifsConsole(nom).filter((m) => message.includes(m));
  if (!motifs.length) return false;
  try {
    const avant = JSON.parse(fs.readFileSync(path.join(RACINE, 'references', nom, 'avant-controle.json'), 'utf8'));
    const r = (avant.pages || { '/': avant.tailles })[route]?.[taille];
    return !!r && r.console.some((m) => motifs.some((x) => m.includes(x)));
  } catch { return false; }
}
// Sépare les messages de console bloquants de ceux qui sont tolérés.
function trierConsole(nom, route, taille, messages) {
  const bloquants = [], toleres = [];
  for (const m of messages) (nom && consoleTolere(nom, route, taille, m) ? toleres : bloquants).push(m);
  return { bloquants, toleres };
}

function afficherBilan(tailles, nom, route = '/') {
  let probleme = false;
  for (const [taille, r] of Object.entries(tailles)) {
    const pb = [];
    if (r.debordementHorizontal) { pb.push(`DÉBORDEMENT ${r.largeurContenu}px > ${r.largeurEcran}px`); probleme = true; }
    const { bloquants, toleres } = trierConsole(nom, route, taille, r.console);
    if (bloquants.length) { pb.push(`${bloquants.length} message(s) console`); probleme = true; }
    console.log(`${taille.padEnd(9)} ${r.capture}  ${pb.length ? '✗ ' + pb.join(', ') : '✓'}`);
    bloquants.forEach((m) => console.log(`          ${m}`));
    toleres.forEach((m) => console.log(`          (toléré, approuvé et déjà présent avant) ${m}`));
  }
  return probleme;
}

// Nom de fichier pour une route : '/depenses/nouvelle' → 'depenses-nouvelle', '/' → 'accueil'.
function slugRoute(route) {
  return route.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase() || 'accueil';
}

// Connexion pour les interfaces protégées. Si tests/<nom>/scenario.cjs exporte
//   connexion: async (page) => { … }   // page déjà chargée sur l'URL de base, non connectée
// la connexion est jouée une fois dans un contexte jetable, puis l'état (cookies, stockage) est
// réinjecté dans chaque newContext / newPage du navigateur. Sans `connexion`, rien ne change.
// Renvoie { etat, cookies } (null si l'interface n'a pas de connexion).
async function connecter(navigateur, nom, url) {
  let scenario = {};
  try { scenario = require(path.join(RACINE, 'tests', nom, 'scenario.cjs')); } catch { /* pas de scénario */ }
  if (typeof scenario.connexion !== 'function') return null;
  const contexte = await navigateur.newContext({ viewport: TAILLES.bureau });
  const page = await contexte.newPage();
  page.setDefaultTimeout(8000);
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await scenario.connexion(page);
  const etat = await contexte.storageState();
  await contexte.close();
  const newContext = navigateur.newContext.bind(navigateur);
  navigateur.newContext = (options = {}) => newContext({ storageState: etat, ...options });
  navigateur.newPage = async (options = {}) => {
    const c = await navigateur.newContext(options);
    const p = await c.newPage();
    p.on('close', () => { c.close().catch(() => {}); });
    return p;
  };
  return { etat, cookies: etat.cookies };
}

const crypto = require('crypto');
const IGNORES = new Set(['node_modules', 'dist', '.git', '.vite', '.cache', '.impeccable']);


// Empreinte de chaque fichier d'un dossier (les liens symboliques sont suivis : on lie le contenu réel).
function empreintes(dossier, horsSource = ['BRIEF.md']) {
  const HORS_SOURCE = new Set(horsSource);
  const fichiers = {};
  (function parcourir(d) {
    for (const nom of fs.readdirSync(d).sort()) {
      if (IGNORES.has(nom)) continue;
      const chemin = path.join(d, nom);
      const stat = fs.statSync(chemin);
      if (stat.isDirectory()) parcourir(chemin);
      else {
        const relatif = path.relative(dossier, chemin).split(path.sep).join('/');
        if (!HORS_SOURCE.has(relatif)) fichiers[relatif] = crypto.createHash('sha256').update(fs.readFileSync(chemin)).digest('hex');
      }
    }
  })(dossier);
  const global = crypto.createHash('sha256').update(JSON.stringify(fichiers)).digest('hex');
  return { empreinte: global, fichiers };
}


module.exports = { modeDe, sansOriginal, nomDuTravail, preparer, connecter, empreintes, slugRoute, attendrePret, reveler, RACINE, TAILLES, lireArguments, dossierDe, dossierReferences, arreter, servir, cible, capturerTailles, afficherBilan, trierConsole, envoyerFichier };
