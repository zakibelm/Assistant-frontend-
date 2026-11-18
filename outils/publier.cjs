#!/usr/bin/env node
// Prépare une variante (ou une sortie) pour la publier en page web interactive (Artifact claude.ai),
// afin de la manipuler sur téléphone sans serveur local.
// Usage : node outils/publier.cjs <nom> <id|sortie|directions>
//   directions : publie references/<nom>/directions.html (point de validation 1).
//   Variante avec build (atelier.json) : le build est lancé si besoin et c'est son dossier produit qui est
//   publié (ex. build statique de démonstration du bac à sable, un seul index.html autonome).
//
// Copie le dossier dans .publication/<nom>/<id>/ (ignoré par git) en :
//   - suivant les liens symboliques ;
//   - retirant le squelette du document (doctype, html, head, body) : la plateforme ajoute le sien ;
//     le <title> et les <link>/<style>/<script> restent en tête, dans le même ordre ;
//   - excluant les fichiers de l'atelier (signature.cjs, BRIEF.md, atelier.json…).
// Vérifie la politique de sécurité de la plateforme : scripts externes seulement depuis cdnjs, jsdelivr,
// unpkg, cdn.tailwindcss.com, code.jquery.com ; feuilles de style externes seulement Google Fonts ;
// aucune autre ressource externe (images, vidéos, fetch). Signale aussi alert()/confirm(), que la
// plateforme n'affiche pas.
const fs = require('fs');
const path = require('path');
const { RACINE, lireArguments, arreter, preparer } = require('./commun.cjs');

const EXCLUS = new Set(['signature.cjs', 'BRIEF.md', 'atelier.json', 'node_modules', '.git', 'LIVRAISON.md', 'DESIGN.md', 'decision.json', '.impeccable']);
const SCRIPTS_OK = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net\/npm\/|unpkg\.com|cdn\.tailwindcss\.com|code\.jquery\.com)/;
const STYLES_OK = /^https:\/\/fonts\.(googleapis|gstatic)\.com/;

const { pos } = lireArguments();
const [nom, id] = pos;
if (!nom || !id) arreter('usage : node outils/publier.cjs <nom> <id|sortie>');
let source = id === 'sortie' ? path.join(RACINE, 'sorties', nom) : path.join(RACINE, 'bac-a-sable', nom, id);
if (id === 'directions') {
  const page = path.join(RACINE, 'references', nom, 'directions.html');
  if (!fs.existsSync(page)) arreter(`references/${nom}/directions.html introuvable : lancez outils/directions.cjs.`);
  source = fs.mkdtempSync(path.join(require('os').tmpdir(), 'directions-'));
  fs.copyFileSync(page, path.join(source, 'index.html'));
}
if (fs.existsSync(path.join(source, 'atelier.json'))) source = preparer(source).racine;
if (!fs.existsSync(path.join(source, 'index.html'))) arreter(`${path.relative(RACINE, source)}/index.html introuvable (projet avec build : publier son dossier dist).`);
const dest = path.join(RACINE, '.publication', nom, id);
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(source, dest, { recursive: true, dereference: true, filter: (s) => !EXCLUS.has(path.basename(s)) });

const problemes = [];
const fichiers = [];
(function parcourir(d) {
  for (const n of fs.readdirSync(d)) {
    const c = path.join(d, n);
    if (fs.statSync(c).isDirectory()) { parcourir(c); continue; }
    fichiers.push(path.relative(dest, c).split(path.sep).join('/'));
    if (/\.(html|css|js)$/.test(n)) {
      const t = fs.readFileSync(c, 'utf8');
      for (const m of t.matchAll(/<script[^>]+src="(https?:[^"]+)"/g)) if (!SCRIPTS_OK.test(m[1])) problemes.push(`${n} : script externe non autorisé ${m[1]}`);
      for (const m of t.matchAll(/<link[^>]+href="(https?:[^"]+)"/g)) if (!STYLES_OK.test(m[1])) problemes.push(`${n} : ressource externe non autorisée ${m[1]}`);
      for (const m of t.matchAll(/(?:src|poster)="(https?:[^"]+)"|url\((["']?)(https?:[^)"']+)\2\)/g)) {
        const u = m[1] || m[3];
        if (!STYLES_OK.test(u) && !SCRIPTS_OK.test(u)) problemes.push(`${n} : média externe bloqué ${u}`);
      }
      if (/\b(alert|confirm|prompt)\(/.test(t)) problemes.push(`${n} : alert()/confirm()/prompt() ne s'affichent pas sur la plateforme (le reste fonctionne)`);
    }
  }
})(dest);

// Retire le squelette de la page principale.
const index = path.join(dest, 'index.html');
let html = fs.readFileSync(index, 'utf8');
html = html.replace(/<!doctype[^>]*>/i, '').replace(/<\/?html[^>]*>/gi, '').replace(/<\/?head[^>]*>/gi, '')
  .replace(/<body([^>]*)>/i, (m, attrs) => (attrs.trim() ? `<div${attrs}>` : '')).replace(/<\/body>/i, (m) => (/<body\s[^>]*\S[^>]*>/i.test(fs.readFileSync(path.join(source, 'index.html'), 'utf8')) ? '</div>' : ''))
  .replace(/<meta charset[^>]*>\s*/i, '').replace(/<meta name="viewport"[^>]*>\s*/i, '');
fs.writeFileSync(index, html.trim() + '\n');

console.log(`Prêt : .publication/${nom}/${id}/ (${fichiers.length} fichier(s) : ${fichiers.join(', ')})`);
problemes.forEach((p) => console.log(`  ⚠ ${p}`));
const bloquants = problemes.filter((p) => !p.includes('alert()'));
process.exit(bloquants.length ? 2 : 0);
