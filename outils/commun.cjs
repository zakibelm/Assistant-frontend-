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
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(fichier).pipe(res);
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

module.exports = { RACINE, TAILLES, lireArguments, dossierDe, dossierReferences, arreter, servir, cible };
