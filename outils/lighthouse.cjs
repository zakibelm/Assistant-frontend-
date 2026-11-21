#!/usr/bin/env node
// Notes Lighthouse (performance, accessibilité, bonnes pratiques, SEO) en mobile et bureau.
// Usage : node outils/lighthouse.cjs <nom> <avant|apres> [--url http://localhost:5173] [--passages 3]
// Chaque appareil est mesuré --passages fois (3 par défaut) et le passage médian, au sens de la note
// de performance puis du LCP, est gardé : c'est la méthode recommandée par Lighthouse pour réduire la
// variance d'un passage unique. Les LCP de tous les passages sont gardés dans « passages ».
// Écrit references/<nom>/lighthouse-<etat>.json : notes, audits en échec et mesures (Core Web Vitals
// de laboratoire : LCP, CLS, TBT, plus FCP, Speed Index et poids total transféré).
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
const { RACINE, lireArguments, dossierReferences, arreter, cible, connecter } = require('./commun.cjs');

const VERSION_LIGHTHOUSE = require('../package.json').devDependencies.lighthouse;
const LOCAL = path.join(__dirname, '..', 'node_modules', '.bin', 'lighthouse');

// Mesures gardées (valeur numérique de l'audit) : millisecondes, sauf cls (sans unité) et poids (octets).
const MESURES = { lcp: 'largest-contentful-paint', cls: 'cumulative-layout-shift', tbt: 'total-blocking-time', fcp: 'first-contentful-paint', si: 'speed-index', poids: 'total-byte-weight' };
const CATEGORIES = { performance: 'performance', accessibility: 'accessibilite', 'best-practices': 'bonnesPratiques', seo: 'seo' };
let PASSAGES = 3;

// Notes, audits binaires en échec et mesures d'un rapport Lighthouse.
function lire(r) {
  const notes = {};
  for (const [cle, fr] of Object.entries(CATEGORIES)) notes[fr] = Math.round((r.categories[cle]?.score ?? 0) * 100);
  const echecs = Object.values(r.audits)
    .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode === 'binary')
    .map((a) => a.title);
  const mesures = {};
  for (const [cle, audit] of Object.entries(MESURES)) {
    const v = r.audits[audit]?.numericValue;
    if (Number.isFinite(v)) mesures[cle] = cle === 'cls' ? Math.round(v * 1000) / 1000 : Math.round(v);
  }
  return { notes, mesures, echecs };
}

// Passage médian : trié par note de performance, puis par LCP (le plus lent d'abord à note égale).
function median(essais) {
  const tries = [...essais].sort((a, b) => (a.notes.performance - b.notes.performance) || ((b.mesures.lcp || 0) - (a.mesures.lcp || 0)));
  return tries[Math.floor((tries.length - 1) / 2)];
}
module.exports = { median };

if (require.main === module) (async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/lighthouse.cjs <nom> <avant|apres> [--url URL] [--passages N]');
  if (opts.passages && opts.passages !== true) PASSAGES = Math.max(1, Math.round(Number(opts.passages)) || 1);

  const cibleUrl = await cible(nom, etat, opts);
  const { fermer } = cibleUrl;
  let url = cibleUrl.url;
  // Interface protégée (scenario.connexion) : on se connecte avec Playwright, puis Lighthouse envoie
  // le cookie de session en en-tête. La page mesurée est alors la première de scenario.pages.
  let entetes = null;
  try {
    const sc = require(path.join(RACINE, 'tests', nom, 'scenario.cjs'));
    if (typeof sc.connexion === 'function') {
      const nav = await chromium.launch();
      const r = await connecter(nav, nom, url);
      await nav.close();
      entetes = { Cookie: r.cookies.map((c) => `${c.name}=${c.value}`).join('; ') };
      if (sc.pages && sc.pages[0]) url = new URL(sc.pages[0].replace(/^\//, ''), url).href;
      console.log(`Connexion : ✓ (scenario.connexion), page mesurée ${url}`);
    }
  } catch (e) { if (!/Cannot find module/.test(e.message)) throw e; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-'));
  const env = { ...process.env, CHROME_PATH: process.env.CHROME_PATH || chromium.executablePath() };
  const resultat = { nom, etat, date: new Date().toISOString(), appareils: {} };
  resultat.page = url;

  try {
    for (const appareil of ['mobile', 'bureau']) {
      const essais = [];
      for (let n = 1; n <= PASSAGES; n++) {
        const sortie = path.join(tmp, `${appareil}-${n}.json`);
        const args = [url, '--quiet', '--output=json', `--output-path=${sortie}`,
          `--only-categories=${Object.keys(CATEGORIES).join(',')}`, '--chrome-flags=--headless=new --no-sandbox'];
        if (appareil === 'bureau') args.push('--preset=desktop');
        if (entetes) args.push(`--extra-headers=${JSON.stringify(entetes)}`);
        process.stdout.write(`Lighthouse ${appareil}${PASSAGES > 1 ? ` (${n}/${PASSAGES})` : ''}… `);
        const [cmd, avantArgs] = fs.existsSync(LOCAL) ? [LOCAL, []] : ['npx', ['-y', `lighthouse@${VERSION_LIGHTHOUSE}`]];
        await executer(cmd, [...avantArgs, ...args], { env, maxBuffer: 64 * 1024 * 1024, timeout: 240000 });
        const e = lire(JSON.parse(fs.readFileSync(sortie, 'utf8')));
        console.log(`performance ${e.notes.performance} · LCP ${e.mesures.lcp} ms`);
        essais.push(e);
      }
      const { notes, mesures, echecs } = median(essais);
      resultat.appareils[appareil] = { notes, mesures, echecs, passages: essais.map((e) => ({ performance: e.notes.performance, lcp: e.mesures.lcp, cls: e.mesures.cls })) };
      if (PASSAGES > 1) process.stdout.write(`  médiane : `);
      console.log(Object.entries(notes).map(([k, v]) => `${k} ${v}`).join(' · '));
      console.log(`  LCP ${mesures.lcp} ms · CLS ${mesures.cls} · TBT ${mesures.tbt} ms · poids ${Math.round((mesures.poids || 0) / 1024)} Ko`);
    }
  } finally {
    await fermer();
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  const fichier = path.join(dossierReferences(nom), `lighthouse-${etat}.json`);
  fs.writeFileSync(fichier, JSON.stringify(resultat, null, 2));
  console.log(`Rapport : ${path.relative(RACINE, fichier)}`);
})().catch((e) => arreter(e.stderr ? e.stderr.toString().slice(-800) : e.message));
