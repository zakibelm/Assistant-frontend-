// MODE DÉMONSTRATION DU BAC À SABLE — réunit le build de démonstration en un seul index.html autonome
// (scripts et styles en ligne), lisible depuis le disque comme sur la plateforme de publication.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] || 'dist');
const fichier = path.join(dist, 'index.html');
let html = fs.readFileSync(fichier, 'utf8');
const lire = (src) => fs.readFileSync(path.join(dist, src.replace(/^\.\//, '')), 'utf8');
const scripts = [];
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>\s*/g, (_, src) => { scripts.push(lire(src)); return ''; });
html = html.replace(/<link rel="modulepreload"[^>]*>\s*/g, '');
html = html.replace(/<link rel="stylesheet" crossorigin href="(\.\/assets\/[^"]+)">/g, (_, href) => `<style>${lire(href)}</style>`);
// Le script en fin de body : le DOM (#root) existe quand il s'exécute.
const enLigne = scripts.map((s) => `<script type="module">${s.replace(/<\/script/gi, '<\\/script')}</script>`).join('\n');
html = html.replace('</body>', () => `${enLigne}\n</body>`);
fs.writeFileSync(fichier, html);
fs.rmSync(path.join(dist, 'assets'), { recursive: true, force: true });
console.log(`demo : ${path.relative(process.cwd(), fichier)} autonome (${Math.round(fs.statSync(fichier).size / 1024)} Kio)`);
