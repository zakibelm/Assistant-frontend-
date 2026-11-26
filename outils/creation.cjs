#!/usr/bin/env node
// Captures et contrôle qualité d'un NOUVEAU design (skill motionsites-web-builder, étape « Look and fix »).
// Équivalent Node de scripts/shoot.py du skill, avec le Playwright figé de l'atelier (pas de Python).
//
// Usage : node outils/creation.cjs <dossier|fichier.html|http://…> [dossier-captures] [--attente 2.5]
//         (npm run creation -- creations/<nom>)
//
// Écrit desktop.png (1440×900), mobile.png (390×844) et desktop-early.png (premier affichage, 0,35 s)
// dans <dossier>/shots/ (ou le dossier donné), plus qa.json : erreurs de console, requêtes en échec,
// débordement horizontal, polices chargées, images et vidéos non chargées.
// Code 2 si un défaut éliminatoire de references/review.md est détecté (erreur de console, requête en
// échec, débordement mobile, image ou vidéo cassée), 0 sinon. Le jugement esthétique (10 critères) reste
// à faire en regardant les captures.
const fs = require('fs');
const path = require('path');

const TAILLES = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

// Défauts éliminatoires mesurables (references/review.md, « Fix immediately »).
function bloquants(qa) {
  const liste = [];
  for (const [taille, r] of Object.entries(qa)) {
    if (r.erreurs.length) liste.push(`${taille} : ${r.erreurs.length} erreur(s) de console (${r.erreurs[0].slice(0, 120)})`);
    if (r.echecs.length) liste.push(`${taille} : ${r.echecs.length} requête(s) en échec (${r.echecs[0].slice(0, 120)})`);
    if (r.debordement) liste.push(`${taille} : débordement horizontal (${r.largeur}px pour ${TAILLES[taille]?.width || '?'}px)`);
    if (r.images.length) liste.push(`${taille} : ${r.images.length} image(s) non chargée(s)`);
    if (r.videos.length) liste.push(`${taille} : ${r.videos.length} vidéo(s) non chargée(s)`);
  }
  return liste;
}

async function principal() {
  const args = process.argv.slice(2);
  const iAttente = args.indexOf('--attente');
  const attente = iAttente >= 0 ? Number(args.splice(iAttente, 2)[1]) * 1000 : 2500;
  const [cible, sortieArg] = args;
  if (!cible) { console.error('usage : node outils/creation.cjs <dossier|fichier.html|URL> [dossier-captures] [--attente 2.5]'); process.exit(1); }
  const { chromium } = require('playwright');
  const { servir } = require('./commun.cjs');
  let url = cible, serveur = null, base = process.cwd();
  if (!/^https?:\/\//.test(cible)) {
    const absolu = path.resolve(cible);
    const dossier = fs.statSync(absolu).isDirectory() ? absolu : path.dirname(absolu);
    serveur = await servir(dossier);
    url = serveur.url + (fs.statSync(absolu).isDirectory() ? '' : path.basename(absolu));
    base = dossier;
  }
  const sortie = path.resolve(sortieArg || path.join(base, 'shots'));
  fs.mkdirSync(sortie, { recursive: true });
  const navigateur = await chromium.launch();
  const qa = {};
  try {
    for (const [taille, viewport] of Object.entries(TAILLES)) {
      const contexte = await navigateur.newContext({ viewport, deviceScaleFactor: 1 });
      const page = await contexte.newPage();
      const r = { erreurs: [], echecs: [] };
      page.on('console', (m) => { if (m.type() === 'error') r.erreurs.push(m.text()); });
      page.on('pageerror', (e) => r.erreurs.push(e.message));
      page.on('requestfailed', (q) => r.echecs.push(`${q.failure()?.errorText || 'échec'} ${q.url()}`));
      page.on('response', (rep) => { if (rep.status() >= 400) r.echecs.push(`${rep.status()} ${rep.url()}`); });
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
      if (taille === 'desktop') { await page.waitForTimeout(350); await page.screenshot({ path: path.join(sortie, 'desktop-early.png') }); }
      await page.waitForTimeout(attente);
      await page.screenshot({ path: path.join(sortie, `${taille}.png`) });
      Object.assign(r, await page.evaluate(() => ({
        largeur: document.documentElement.scrollWidth,
        debordement: document.documentElement.scrollWidth > window.innerWidth + 1,
        polices: [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')))],
        images: [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.currentSrc || i.src),
        videos: [...document.querySelectorAll('video')].filter((v) => v.readyState < 2 || v.error).map((v) => v.currentSrc || v.src),
      })));
      qa[taille] = r;
      await contexte.close();
    }
  } finally {
    await navigateur.close();
    if (serveur) await serveur.fermer();
  }
  const liste = bloquants(qa);
  fs.writeFileSync(path.join(sortie, 'qa.json'), JSON.stringify({ url: cible, date: new Date().toISOString(), qa, bloquants: liste }, null, 2) + '\n');
  console.log(`Captures : ${path.relative(process.cwd(), sortie)}/ (desktop.png, mobile.png, desktop-early.png, qa.json)`);
  for (const [taille, r] of Object.entries(qa)) console.log(`  ${taille.padEnd(7)} polices chargées : ${r.polices.join(', ') || 'aucune'}`);
  if (liste.length) { console.log('✗ À corriger avant toute note (review.md, « Fix immediately ») :'); liste.forEach((b) => console.log(`  - ${b}`)); }
  else console.log('✓ Aucun défaut éliminatoire mesurable. Regarde maintenant les captures et note les 10 critères de references/review.md.');
  process.exit(liste.length ? 2 : 0);
}

if (require.main === module) principal().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });

module.exports = { bloquants, TAILLES };
