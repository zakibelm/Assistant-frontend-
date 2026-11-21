// Après `vite build --mode demo` : ne garde que ce que la page de démonstration utilise, pour qu'elle
// se publie comme page autonome (aucune ressource externe, aucun fichier de la présentation publique).
const fs = require('fs');
const path = require('path');
const dist = path.join(__dirname, '..', 'dist');
const garder = new Set(['index.html', 'landing.html', 'assets', 'favicon.ico', 'favicon-32x32.png']);
for (const n of fs.readdirSync(dist)) if (!garder.has(n)) fs.rmSync(path.join(dist, n), { recursive: true, force: true });
const index = path.join(dist, 'index.html');
let html = fs.readFileSync(index, 'utf8');
html = html
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
  .replace(/\s*<link rel="icon" type="image\/png" sizes="16x16"[^>]*>/, '')
  .replace(/href="\/(favicon[^"?]*)(\?[^"]*)?"/g, 'href="./$1"')
  .replace('<title>Z12 AI CFO Suite</title>', '<title>Z12 AI CFO Suite (démo)</title>');
fs.writeFileSync(index, html);
console.log('démo nettoyée :', fs.readdirSync(dist).join(', '));
