#!/usr/bin/env node
// Notes Lighthouse (performance, accessibilité, bonnes pratiques, SEO) en mobile et bureau.
// Usage : node outils/lighthouse.cjs <nom> <avant|apres> [--url http://localhost:5173]
// Écrit references/<nom>/lighthouse-<etat>.json (notes + audits en échec).
// Lighthouse est celui de package.json (version figée, `npm ci`), lancé avec le Chromium de Playwright.
// À défaut d'installation locale, npx télécharge la même version exacte.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
// Asynchrone obligatoirement : un appel synchrone bloquerait le serveur statique de ce même processus.
const executer = promisify(execFile);
const { chromium } = require('playwright');
const { RACINE, lireArguments, dossierReferences, arreter, cible } = require('./commun.cjs');

const VERSION_LIGHTHOUSE = require('../package.json').devDependencies.lighthouse;
const LOCAL = path.join(__dirname, '..', 'node_modules', '.bin', 'lighthouse');

const CATEGORIES = { performance: 'performance', accessibility: 'accessibilite', 'best-practices': 'bonnesPratiques', seo: 'seo' };

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/lighthouse.cjs <nom> <avant|apres> [--url URL]');

  const { url, fermer } = await cible(nom, etat, opts);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-'));
  const env = { ...process.env, CHROME_PATH: process.env.CHROME_PATH || chromium.executablePath() };
  const resultat = { nom, etat, date: new Date().toISOString(), appareils: {} };

  try {
    for (const appareil of ['mobile', 'bureau']) {
      const sortie = path.join(tmp, `${appareil}.json`);
      const args = [url, '--quiet', '--output=json', `--output-path=${sortie}`,
        `--only-categories=${Object.keys(CATEGORIES).join(',')}`, '--chrome-flags=--headless=new --no-sandbox'];
      if (appareil === 'bureau') args.push('--preset=desktop');
      process.stdout.write(`Lighthouse ${appareil}… `);
      const [cmd, avantArgs] = fs.existsSync(LOCAL) ? [LOCAL, []] : ['npx', ['-y', `lighthouse@${VERSION_LIGHTHOUSE}`]];
      await executer(cmd, [...avantArgs, ...args], { env, maxBuffer: 64 * 1024 * 1024, timeout: 240000 });
      const r = JSON.parse(fs.readFileSync(sortie, 'utf8'));
      const notes = {};
      for (const [cle, fr] of Object.entries(CATEGORIES)) notes[fr] = Math.round((r.categories[cle]?.score ?? 0) * 100);
      const echecs = Object.values(r.audits)
        .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode === 'binary')
        .map((a) => a.title);
      resultat.appareils[appareil] = { notes, echecs };
      console.log(Object.entries(notes).map(([k, v]) => `${k} ${v}`).join(' · '));
    }
  } finally {
    await fermer();
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  const fichier = path.join(dossierReferences(nom), `lighthouse-${etat}.json`);
  fs.writeFileSync(fichier, JSON.stringify(resultat, null, 2));
  console.log(`Rapport : ${path.relative(RACINE, fichier)}`);
})().catch((e) => arreter(e.stderr ? e.stderr.toString().slice(-800) : e.message));
