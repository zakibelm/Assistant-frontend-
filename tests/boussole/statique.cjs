// Version statique cliquable d'une variante de Boussole, pour l'essayer sur téléphone sans serveur
// (outils/publier.cjs) et pour les outils qui servent un dossier statique (apercu, silhouettes, mouvement).
// Usage : node tests/boussole/statique.cjs <dossier> [<sortie>]   ex. bac-a-sable/boussole/a
//   <sortie> : dossier où écrire l'export (par défaut : le dossier de la variante). Pour l'original,
//   jamais dans entrees/ : node tests/boussole/statique.cjs entrees/boussole references/boussole/original-statique
//
// 1. Lance le VRAI serveur sur la variante (tests/boussole/serveur.cjs : données de démonstration fixes).
// 2. Enregistre chaque écran rendu par les gabarits Jinja : liste (index.html), les trois projets,
//    les paramètres (avec le panneau de skill de chaque agent, rendu par le serveur et rangé dans un
//    <template>), la page d'erreur.
// 3. Réécrit les liens entre écrans en liens relatifs, copie ui/static dans static/ (sans HTMX), et
//    ajoute static/demo.js : formulaires démonstratifs, aucun appel réseau.
// Les fichiers écrits à la racine de la variante (index.html, projet-*.html, reglages.html, erreur.html,
// static/) ne font pas partie de l'application : le serveur Python ne les sert pas.
const fs = require('fs');
const path = require('path');
const { servir, IDS } = require('./serveur.cjs');

const RACINE = path.resolve(__dirname, '..', '..');
const PAGES = [
  ['/projects', 'index.html'],
  [`/projects/${IDS[0]}`, 'projet-portail.html'],
  [`/projects/${IDS[1]}`, 'projet-erp.html'],
  [`/projects/${IDS[2]}`, 'projet-mobile.html'],
  ['/settings', 'reglages.html'],
  ['/projects/b0550000-0000-4000-8000-000000000009', 'erreur.html'],
];

function reecrire(html) {
  for (const [route, fichier] of PAGES) html = html.split(`href="${route}"`).join(`href="${fichier}"`);
  return html
    .replace(/<script[^>]*\ssrc="\/static\/htmx[^>]*><\/script>\s*/g, '') // HTMX synchrone ou différé
    .replace(/(src|href)="\/static\//g, '$1="static/')
    .replace(/(<script defer src="static\/signature\.js"><\/script>|<\/head>)/, '<script defer src="static/demo.js"></script>\n  $1');
}

(async () => {
  const cible = process.argv[2];
  if (!cible) { console.error('usage : node tests/boussole/statique.cjs <dossier de la variante>'); process.exit(1); }
  const dossier = path.resolve(RACINE, cible);
  const sortie = path.resolve(RACINE, process.argv[3] || cible);
  if (path.relative(path.join(RACINE, 'entrees'), sortie).split(path.sep)[0] !== '..') { console.error('Refusé : rien ne s\'écrit dans entrees/.'); process.exit(1); }
  fs.mkdirSync(sortie, { recursive: true });
  const s = await servir(dossier);
  const base = s.url.replace(/\/projects$/, '');
  try {
    for (const [route, fichier] of PAGES) {
      const r = await fetch(base + route);
      let html = await r.text();
      if (route === '/settings') {
        const fragments = [...new Set([...html.matchAll(/hx-get="(\/settings\/agents\/[^"]+\/skill)"/g)].map((m) => m[1]))];
        const modeles = [];
        for (const f of fragments) modeles.push(`<template data-fragment="${f}">${await (await fetch(base + f)).text()}</template>`);
        html = html.replace('</body>', `${modeles.join('\n')}\n</body>`);
      }
      fs.writeFileSync(path.join(sortie, fichier), reecrire(html));
      console.log(`${fichier.padEnd(20)} ← ${route} (${r.status})`);
    }
    const src = path.join(dossier, 'src', 'boussole', 'ui', 'static');
    const dest = path.join(sortie, 'static');
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true, filter: (f) => !/htmx/.test(path.basename(f)) });
    const css = path.join(dest, 'boussole.css');
    if (fs.existsSync(css)) fs.writeFileSync(css, fs.readFileSync(css, 'utf8').split('url("/static/').join('url("'));
    fs.copyFileSync(path.join(__dirname, 'demo.js'), path.join(dest, 'demo.js'));
    console.log(`static/              ← ${path.relative(RACINE, src)} (+ demo.js, sans HTMX)`);
  } finally { await s.fermer(); }
})().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
