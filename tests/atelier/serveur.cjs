// Serveur de test de l'interface atelier : sert le dossier (entrees/atelier ou sorties/atelier) en statique
// et répond aux appels /api/... avec les bouchons de tests/atelier/bouchons.cjs.
// L'état affiché est choisi par le paramètre ?etat=… de la page (lu dans l'en-tête Referer des fetch) :
//   http://127.0.0.1:PORT/?etat=clarification#/atelier
// États : vide, en-cours (défaut), clarification, revue, directions, termine.
// Utilisé par outils/ci.cjs (exporte servir) ; en ligne de commande :
//   node tests/atelier/serveur.cjs entrees/atelier [port]
const fs = require('fs');
const path = require('path');
const http = require('http');
const { repondre } = require('./bouchons.cjs');
const { envoyerFichier, RACINE } = require('../../outils/commun.cjs');

function etatDe(req) {
  for (const source of [req.url, req.headers.referer || '']) {
    try { const e = new URL(source, 'http://x').searchParams.get('etat'); if (e) return e; } catch { /* ignoré */ }
  }
  return 'en-cours';
}

function servir(dossierSource, port = 0) {
  const dossier = path.resolve(RACINE, dossierSource);
  const serveur = http.createServer((req, res) => {
    const chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (chemin.startsWith('/api/')) {
      let corps = '';
      req.on('data', (d) => { corps += d; });
      req.on('end', () => {
        const r = repondre(etatDe(req), req.method, req.url, corps) || { status: 404, body: { error: 'not_found' } };
        res.writeHead(r.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify(r.body));
      });
      return;
    }
    let c = chemin.endsWith('/') ? chemin + 'index.html' : chemin;
    const fichier = path.join(dossier, path.normalize(c));
    if (!fichier.startsWith(dossier) || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) { res.writeHead(404); res.end('Introuvable'); return; }
    // Signale aux variantes du bac à sable qu'une API (bouchonnée) répond : leur mode démo se désactive.
    envoyerFichier(req, res, fichier, fichier.endsWith('.html') ? { 'Set-Cookie': 'api=bouchons; Path=/; SameSite=Lax' } : {});
  });
  return new Promise((ok) => {
    serveur.listen(port, '127.0.0.1', () => {
      ok({ url: `http://127.0.0.1:${serveur.address().port}/`, fermer: () => new Promise((f) => serveur.close(f)) });
    });
  });
}

module.exports = { servir };

if (require.main === module) {
  const [dossier = 'entrees/atelier', port = '4180'] = process.argv.slice(2);
  servir(dossier, Number(port)).then(({ url }) => console.log(`Atelier (bouchons) : ${url}?etat=en-cours#/atelier`));
}
