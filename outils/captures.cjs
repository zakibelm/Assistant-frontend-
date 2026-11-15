#!/usr/bin/env node
// Captures en mobile, tablette et bureau + contrôle console et débordement horizontal.
// Usage : node outils/captures.cjs <nom> <avant|apres> [--url http://localhost:5173] [--revue]
//   --revue : copie aussi les captures « apres » dans .impeccable/review/ pour impeccable-finish-reviewer.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, lireArguments, dossierReferences, arreter, cible, capturerTailles, afficherBilan } = require('./commun.cjs');

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/captures.cjs <nom> <avant|apres> [--url URL] [--revue]');

  const refs = dossierReferences(nom);
  const { url, fermer } = await cible(nom, etat, opts);
  const navigateur = await chromium.launch();
  const rapport = {
    nom, etat, date: new Date().toISOString(),
    url: opts.url || `${etat === 'avant' ? 'entrees' : 'sorties'}/${nom}/index.html`,
    tailles: await capturerTailles(navigateur, url, refs, etat),
  };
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

  const probleme = afficherBilan(rapport.tailles);
  console.log(`Rapport : ${path.relative(RACINE, fichierRapport)}`);
  process.exit(probleme && etat === 'apres' ? 2 : 0);
})().catch((e) => arreter(e.message));
