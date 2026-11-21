#!/usr/bin/env node
// Audit d'accessibilité WCAG 2.2 A et AA par axe-core, sur chaque page du scénario, en mobile et bureau.
// Usage : node outils/accessibilite.cjs <nom> <avant|apres> [--url URL] [--etiquette a3]
//   --etiquette : nom du fichier produit à la place de <avant|apres> (variante du bac à sable).
//
// Pourquoi en plus de Lighthouse : Lighthouse n'exécute qu'une partie des règles d'axe et les résume
// en une note. Ici, toutes les règles WCAG 2.0/2.1/2.2 niveaux A et AA tournent, et chaque violation
// est gardée avec son impact (mineur, modéré, grave, critique), ses éléments et le lien vers la règle.
// axe-core est celui de package.json (version figée, `npm ci`), injecté dans la page par Playwright.
//
// Écrit references/<nom>/<etiquette>-accessibilite.json :
//   { pages: { '/': { mobile: { violations: [{ regle, impact, aide, lien, cibles, nombre }] }, bureau: … } },
//     total: { critique, grave, modere, mineur } }
// Avant l'audit, la page est parcourue jusqu'en bas (reveler) : les sections animées au défilement
// sont jugées une fois révélées.
// Interface protégée : scenario.connexion est joué d'abord (voir commun.cjs).
// Code de sortie : 2 si « apres » a une violation grave ou critique (le seuil complet est dans seuils.cjs).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierReferences, arreter, cible, attendrePret, reveler, connecter } = require('./commun.cjs');

const SOURCE_AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const VERSION_AXE = require('axe-core/package.json').version;
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const IMPACTS = { critical: 'critique', serious: 'grave', moderate: 'modere', minor: 'mineur' };

async function auditer(navigateur, url, taille) {
  const page = await navigateur.newPage({ viewport: TAILLES[taille] });
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await attendrePret(page);
    // Les sections révélées au défilement sont auditées dans leur état final, pas à mi-animation.
    await reveler(page);
    await page.addScriptTag({ content: SOURCE_AXE });
    const r = await page.evaluate(async (tags) => {
      const res = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] });
      return res.violations.map((v) => ({
        regle: v.id, impact: v.impact, aide: v.help, lien: v.helpUrl, nombre: v.nodes.length,
        cibles: v.nodes.slice(0, 5).map((n) => n.target.join(' ')),
      }));
    }, TAGS);
    return { violations: r.map((v) => ({ ...v, impact: IMPACTS[v.impact] || v.impact })) };
  } finally {
    await page.close();
  }
}

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/accessibilite.cjs <nom> <avant|apres> [--url URL] [--etiquette ID]');
  const etiquette = opts.etiquette && opts.etiquette !== true ? String(opts.etiquette) : etat;
  let pages = ['/'];
  try { pages = require(path.join(RACINE, 'tests', nom, 'scenario.cjs')).pages || pages; } catch { /* pas de scénario */ }

  const { url, fermer } = await cible(nom, etat, opts);
  const navigateur = await chromium.launch();
  const rapport = { nom, etat, etiquette, date: new Date().toISOString(), axe: VERSION_AXE, regles: TAGS, pages: {}, total: { critique: 0, grave: 0, modere: 0, mineur: 0 } };
  try {
    await connecter(navigateur, nom, url);
    for (const route of pages) {
      rapport.pages[route] = {};
      for (const taille of ['mobile', 'bureau']) {
        rapport.pages[route][taille] = await auditer(navigateur, new URL(route.replace(/^\//, ''), url).href, taille);
      }
    }
  } finally {
    await navigateur.close();
    await fermer();
  }
  // Total : une règle violée compte une fois par page, même si elle apparaît en mobile et en bureau.
  for (const tailles of Object.values(rapport.pages)) {
    const vues = new Map();
    for (const { violations } of Object.values(tailles)) for (const v of violations) vues.set(v.regle, v.impact);
    for (const impact of vues.values()) if (impact in rapport.total) rapport.total[impact]++;
  }
  const fichier = path.join(dossierReferences(nom), `${etiquette}-accessibilite.json`);
  fs.writeFileSync(fichier, JSON.stringify(rapport, null, 2));

  const t = rapport.total;
  const bloquant = t.critique + t.grave > 0;
  console.log(`${bloquant ? '✗' : '✓'} axe-core ${VERSION_AXE} (WCAG 2.2 A/AA) : ${t.critique} critique(s), ${t.grave} grave(s), ${t.modere} modérée(s), ${t.mineur} mineure(s)`);
  for (const [route, tailles] of Object.entries(rapport.pages)) {
    const vues = new Map();
    for (const [taille, { violations }] of Object.entries(tailles)) {
      for (const v of violations) {
        const deja = vues.get(v.regle);
        vues.set(v.regle, deja ? { ...deja, tailles: [...deja.tailles, taille] } : { ...v, tailles: [taille] });
      }
    }
    for (const v of vues.values()) console.log(`    ${pages.length > 1 ? `${route} · ` : ''}${v.impact} · ${v.regle} (${v.tailles.join(', ')}) : ${v.aide} — ${v.cibles[0] || ''}`);
  }
  console.log(`Rapport : ${path.relative(RACINE, fichier)}`);
  process.exit(bloquant && etat === 'apres' ? 2 : 0);
})().catch((e) => arreter(e.message));
