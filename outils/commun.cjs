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

// « avant » = entrees/<nom>, « apres » = sorties/<nom>.
function dossierDe(nom, etat) {
  if (!['avant', 'apres'].includes(etat)) arreter(`État inconnu « ${etat} » : utilisez avant ou apres.`);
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

// Petit serveur statique pour une interface sans build. Renvoie { url, fermer }.
function servir(dossier) {
  if (!fs.existsSync(path.join(dossier, 'index.html'))) {
    arreter(`${path.relative(RACINE, dossier)}/index.html introuvable. Pour une interface avec build (Vite, Next…), lancez son serveur de dev et passez --url http://localhost:PORT.`);
  }
  const serveur = http.createServer((req, res) => {
    let chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (chemin.endsWith('/')) chemin += 'index.html';
    const fichier = path.join(dossier, path.normalize(chemin));
    if (!fichier.startsWith(dossier) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) {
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
    await page.waitForTimeout(3000); // laisse finir les animations d'entrée (une entrée dure rarement plus de 2,5 s)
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
      console: console_,
    };
    await contexte.close();
  }
  return tailles;
}

// Affiche une ligne de bilan par taille ; renvoie true s'il y a un problème.
function afficherBilan(tailles) {
  let probleme = false;
  for (const [taille, r] of Object.entries(tailles)) {
    const pb = [];
    if (r.debordementHorizontal) { pb.push(`DÉBORDEMENT ${r.largeurContenu}px > ${r.largeurEcran}px`); probleme = true; }
    if (r.console.length) { pb.push(`${r.console.length} message(s) console`); probleme = true; }
    console.log(`${taille.padEnd(9)} ${r.capture}  ${pb.length ? '✗ ' + pb.join(', ') : '✓'}`);
    r.console.forEach((m) => console.log(`          ${m}`));
  }
  return probleme;
}

module.exports = { RACINE, TAILLES, lireArguments, dossierDe, dossierReferences, arreter, servir, cible, capturerTailles, afficherBilan, envoyerFichier };
