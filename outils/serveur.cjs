#!/usr/bin/env node
// Sert tout le projet en local pour voir les pages d'aperçu et de comparaison en direct.
// Usage : node outils/serveur.cjs [nom] [--port 4173]
// Ctrl+C pour arrêter.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { RACINE, lireArguments, envoyerFichier } = require('./commun.cjs');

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
  envoyerFichier(req, res, fichier, { 'Cache-Control': 'no-store' });
}).listen(port, '127.0.0.1', () => {
  const base = `http://localhost:${port}`;
  console.log(`Atelier servi sur ${base}`);
  if (nom) {
    console.log(`  Aperçu (bac à sable) : ${base}/references/${nom}/apercu.html`);
    console.log(`  Comparaison finale   : ${base}/references/${nom}/comparaison.html`);
  }
  console.log('Ctrl+C pour arrêter.');
});
