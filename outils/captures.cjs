#!/usr/bin/env node
// Captures en mobile, tablette et bureau + contrôle console et débordement horizontal.
// Usage : node outils/captures.cjs <nom> <avant|apres> [--url http://localhost:5173] [--revue]
// Si tests/<nom>/scenario.cjs exporte `pages: ['/', '/depenses', …]`, chaque route est capturée :
//   <etat>-<taille>.png pour la première, <etat>-<route>-<taille>.png pour les suivantes.
//   --revue : copie aussi les captures « apres » dans .impeccable/review/ pour impeccable-finish-reviewer.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, lireArguments, dossierReferences, arreter, cible, capturerTailles, afficherBilan, slugRoute, connecter } = require('./commun.cjs');

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/captures.cjs <nom> <avant|apres> [--url URL] [--revue]');

  const refs = dossierReferences(nom);
  const { url, fermer } = await cible(nom, etat, opts);
  const navigateur = await chromium.launch();
  let pages = ['/'];
  let pagesSansConnexion = [];
  try {
    const sc = require(path.join(RACINE, 'tests', nom, 'scenario.cjs'));
    pages = sc.pages || pages;
    pagesSansConnexion = sc.pagesSansConnexion || [];
  } catch { /* pas de scénario */ }
  const rapport = { nom, etat, date: new Date().toISOString(), url: opts.url || `${etat === 'avant' ? 'entrees' : 'sorties'}/${nom}/`, pages: {} };
  // Interface protégée : les pages publiques (ex. connexion) sont capturées AVANT de se connecter,
  // sous <etat>-sans-connexion-<route>-<taille>.png ; scenario.connexion sert ensuite pour les autres.
  for (const route of pagesSansConnexion) {
    console.log(`Route ${route} (sans connexion)`);
    rapport.pages[`${route} (sans connexion)`] = await capturerTailles(navigateur, new URL(route.replace(/^\//, ''), url).href, refs, `${etat}-sans-connexion-${slugRoute(route)}`);
  }
  if (await connecter(navigateur, nom, url)) console.log('Connexion : ✓ (scenario.connexion)');
  for (const [i, route] of pages.entries()) {
    const prefixe = i === 0 ? etat : `${etat}-${slugRoute(route)}`;
    if (pages.length > 1) console.log(`Route ${route}`);
    rapport.pages[route] = await capturerTailles(navigateur, new URL(route.replace(/^\//, ''), url).href, refs, prefixe);
  }
  rapport.tailles = rapport.pages[pages[0]];
  if (pagesSansConnexion.length) rapport.pagesSansConnexion = pagesSansConnexion;
  await navigateur.close();
  await fermer();

  const fichierRapport = path.join(refs, `${etat}-controle.json`);
  fs.writeFileSync(fichierRapport, JSON.stringify(rapport, null, 2));

  if (opts.revue) {
    const revue = path.join(RACINE, '.impeccable', 'review');
    fs.mkdirSync(revue, { recursive: true });
    fs.copyFileSync(path.join(refs, `${etat}-bureau.png`), path.join(revue, 'desktop.png'));
    fs.copyFileSync(path.join(refs, `${etat}-mobile.png`), path.join(revue, 'mobile.png'));
    fs.copyFileSync(path.join(refs, `${etat}-tablette.png`), path.join(revue, 'tablet.png'));
  }

  let probleme = false;
  for (const [route, tailles] of Object.entries(rapport.pages)) {
    if (Object.keys(rapport.pages).length > 1) console.log(`— ${route}`);
    if (afficherBilan(tailles, etat === 'apres' ? nom : null, route)) probleme = true;
  }
  console.log(`Rapport : ${path.relative(RACINE, fichierRapport)}`);
  process.exit(probleme && etat === 'apres' ? 2 : 0);
})().catch((e) => arreter(e.message));
