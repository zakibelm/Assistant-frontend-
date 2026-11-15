#!/usr/bin/env node
// Sert tout le projet en local pour voir les pages d'aperçu et de comparaison en direct.
// Usage : node outils/serveur.cjs [nom] [--port 4173]
// Ctrl+C pour arrêter.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { RACINE, lireArguments } = require('./commun.cjs');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm',
};
const INTERDITS = ['.git', '.claude', 'node_modules', '.impeccable'];

const { pos, opts } = lireArguments();
const [nom] = pos;
const port = Number(opts.port) || 4173;

http.createServer((req, res) => {
  let chemin = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (chemin === '/' && nom) { res.writeHead(302, { Location: `/references/${nom}/apercu.html` }); res.end(); return; }
  if (chemin.endsWith('/')) chemin += 'index.html';
  const fichier = path.join(RACINE, path.normalize(chemin));
  const relatif = path.relative(RACINE, fichier);
  if (relatif.startsWith('..') || INTERDITS.includes(relatif.split(path.sep)[0])
      || !fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Introuvable'); return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(fichier).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(fichier).pipe(res);
}).listen(port, '127.0.0.1', () => {
  const base = `http://localhost:${port}`;
  console.log(`Atelier servi sur ${base}`);
  if (nom) {
    console.log(`  Aperçu (bac à sable) : ${base}/references/${nom}/apercu.html`);
    console.log(`  Comparaison finale   : ${base}/references/${nom}/comparaison.html`);
  }
  console.log('Ctrl+C pour arrêter.');
});
