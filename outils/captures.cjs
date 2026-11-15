#!/usr/bin/env node
// Captures en mobile, tablette et bureau + contrôle console et débordement horizontal.
// Usage : node outils/captures.cjs <nom> <avant|apres> [--url http://localhost:5173] [--revue]
//   --revue : copie aussi les captures « apres » dans .impeccable/review/ pour impeccable-finish-reviewer.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierReferences, arreter, cible } = require('./commun.cjs');

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/captures.cjs <nom> <avant|apres> [--url URL] [--revue]');

  const refs = dossierReferences(nom);
  const { url, fermer } = await cible(nom, etat, opts);
  const navigateur = await chromium.launch();
  const rapport = { nom, etat, url: opts.url || `${etat === 'avant' ? 'entrees' : 'sorties'}/${nom}/index.html`, date: new Date().toISOString(), tailles: {} };

  for (const [taille, viewport] of Object.entries(TAILLES)) {
    const contexte = await navigateur.newContext({ viewport, deviceScaleFactor: 1 });
    const page = await contexte.newPage();
    const console_ = [];
    page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console_.push(`${m.type()} : ${m.text()}`); });
    page.on('pageerror', (e) => console_.push(`exception : ${e.message}`));
    page.on('requestfailed', (r) => console_.push(`requête échouée : ${r.url()}`));
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500); // laisse finir les animations d'entrée
    const mesure = await page.evaluate(() => ({
      largeurContenu: document.documentElement.scrollWidth,
      largeurEcran: document.documentElement.clientWidth,
    }));
    const fichier = path.join(refs, `${etat}-${taille}.png`);
    await page.screenshot({ path: fichier, fullPage: true });
    rapport.tailles[taille] = {
      capture: path.relative(RACINE, fichier),
      debordementHorizontal: mesure.largeurContenu > mesure.largeurEcran,
      ...mesure,
      console: console_,
    };
    await contexte.close();
  }
  await navigateur.close();
  await fermer();

  fs.writeFileSync(path.join(refs, `${etat}-controle.json`), JSON.stringify(rapport, null, 2));

  if (opts.revue) {
    const revue = path.join(RACINE, '.impeccable', 'review');
    fs.mkdirSync(revue, { recursive: true });
    fs.copyFileSync(path.join(refs, `${etat}-bureau.png`), path.join(revue, 'desktop.png'));
    fs.copyFileSync(path.join(refs, `${etat}-mobile.png`), path.join(revue, 'mobile.png'));
    fs.copyFileSync(path.join(refs, `${etat}-tablette.png`), path.join(revue, 'tablet.png'));
  }

  let probleme = false;
  for (const [taille, r] of Object.entries(rapport.tailles)) {
    const etatTaille = [];
    if (r.debordementHorizontal) { etatTaille.push(`DÉBORDEMENT ${r.largeurContenu}px > ${r.largeurEcran}px`); probleme = true; }
    if (r.console.length) { etatTaille.push(`${r.console.length} message(s) console`); probleme = true; }
    console.log(`${taille.padEnd(9)} ${r.capture}  ${etatTaille.length ? '✗ ' + etatTaille.join(', ') : '✓'}`);
    r.console.forEach((m) => console.log(`          ${m}`));
  }
  console.log(`Rapport : ${path.relative(RACINE, path.join(refs, `${etat}-controle.json`))}`);
  process.exit(probleme && etat === 'apres' ? 2 : 0);
})().catch((e) => arreter(e.message));
