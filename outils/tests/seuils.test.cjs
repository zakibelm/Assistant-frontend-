// Tests de outils/seuils.cjs sur des rapports fabriqués (sans navigateur).
// Chaque cas écrit des rapports dans references/<nom jetable>/, lance seuils.cjs et vérifie son code de sortie.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { RACINE } = require('../commun.cjs');

const SEUILS = path.join(RACINE, 'outils', 'seuils.cjs');
const NOTES = { performance: 100, accessibilite: 100, bonnesPratiques: 100, seo: 100 };
const MESURES = { lcp: 1200, cls: 0, tbt: 0, poids: 200 * 1024 };
const PROPRE = { debordementHorizontal: false, largeurContenu: 390, largeurEcran: 390, console: [] };

function lighthouse(mesures = MESURES, notes = NOTES) {
  return { appareils: { mobile: { notes, mesures, echecs: [] }, bureau: { notes, mesures, echecs: [] } } };
}
function axe(violations = []) {
  const total = { critique: 0, grave: 0, modere: 0, mineur: 0 };
  violations.forEach((v) => { total[v.impact] = (total[v.impact] || 0) + 1; });
  return { pages: { '/': { mobile: { violations }, bureau: { violations: [] } } }, total };
}
const INTERACTIONS = { clavier: { arrets: 3, sansFocusVisible: [], piege: false }, zoom: { 'zoom-200': { debordement: false } }, mouvementReduit: { pages: { '/': { animationsEnBoucle: [], videosEnLecture: 0 } } }, etats: [] };

// Lance seuils.cjs sur un jeu de rapports ; renvoie { code, sortie }.
function seuils(rapports) {
  const nom = `zz-essai-seuils-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  const dossier = path.join(RACINE, 'references', nom);
  fs.mkdirSync(dossier, { recursive: true });
  try {
    const tous = { 'apres-controle.json': { tailles: { mobile: PROPRE, tablette: PROPRE, bureau: PROPRE } }, 'lighthouse-avant.json': lighthouse(), 'lighthouse-apres.json': lighthouse(), 'apres-accessibilite.json': axe(), 'apres-interactions.json': INTERACTIONS, ...rapports };
    for (const [f, contenu] of Object.entries(tous)) if (contenu) fs.writeFileSync(path.join(dossier, f), JSON.stringify(contenu));
    const r = spawnSync(process.execPath, [SEUILS, nom], { encoding: 'utf8' });
    return { code: r.status, sortie: r.stdout + r.stderr };
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}

const violation = (regle, impact) => ({ regle, impact, aide: regle, lien: '', cibles: ['main'], nombre: 1 });

test('une livraison propre passe', () => {
  const r = seuils({ 'avant-accessibilite.json': axe(), 'apres-accessibilite.json': axe() });
  assert.equal(r.code, 0, r.sortie);
});

test('une note Lighthouse en baisse bloque', () => {
  const r = seuils({ 'lighthouse-apres.json': lighthouse(MESURES, { ...NOTES, accessibilite: 96 }) });
  assert.equal(r.code, 2, r.sortie);
  assert.match(r.sortie, /accessibilite baisse/);
});

test('un LCP hors budget bloque', () => {
  const r = seuils({ 'lighthouse-apres.json': lighthouse({ ...MESURES, lcp: 3000 }) });
  assert.equal(r.code, 2, r.sortie);
  assert.match(r.sortie, /lcp 3000 ms dépasse/);
});

test('un budget déjà dépassé par l\'original est toléré s\'il ne s\'aggrave pas', () => {
  const r = seuils({ 'lighthouse-avant.json': lighthouse({ ...MESURES, lcp: 4000 }), 'lighthouse-apres.json': lighthouse({ ...MESURES, lcp: 3500 }) });
  assert.equal(r.code, 0, r.sortie);
  assert.match(r.sortie, /toléré/);
});

test('un budget déjà dépassé qui s\'aggrave bloque', () => {
  const r = seuils({ 'lighthouse-avant.json': lighthouse({ ...MESURES, lcp: 4000 }), 'lighthouse-apres.json': lighthouse({ ...MESURES, lcp: 4500 }) });
  assert.equal(r.code, 2, r.sortie);
});

test('une violation WCAG grave bloque, même déjà présente dans l\'original', () => {
  const v = [violation('color-contrast', 'grave')];
  const r = seuils({ 'avant-accessibilite.json': axe(v), 'apres-accessibilite.json': axe(v) });
  assert.equal(r.code, 2, r.sortie);
  assert.match(r.sortie, /color-contrast/);
});

test('une violation modérée nouvelle bloque, une modérée héritée passe', () => {
  const v = [violation('region', 'modere')];
  assert.equal(seuils({ 'avant-accessibilite.json': axe(), 'apres-accessibilite.json': axe(v) }).code, 2);
  assert.equal(seuils({ 'avant-accessibilite.json': axe(v), 'apres-accessibilite.json': axe(v) }).code, 0);
});

test('un débordement horizontal après refonte bloque', () => {
  const r = seuils({ 'apres-controle.json': { tailles: { mobile: { ...PROPRE, debordementHorizontal: true, largeurContenu: 480 }, tablette: PROPRE, bureau: PROPRE } } });
  assert.equal(r.code, 2, r.sortie);
  assert.match(r.sortie, /débordement/);
});

test('M0-03 : un rapport d\'accessibilité ou d\'interactions absent, ou un rapport incomplet, bloque', () => {
  assert.equal(seuils({ 'apres-accessibilite.json': null }).code, 2);
  assert.equal(seuils({ 'apres-interactions.json': null }).code, 2);
  const sansBureau = { appareils: { mobile: lighthouse().appareils.mobile } };
  const r = seuils({ 'lighthouse-apres.json': sansBureau });
  assert.equal(r.code, 2);
  assert.match(r.sortie, /bureau/);
  assert.equal(seuils({ 'lighthouse-apres.json': lighthouse({ ...MESURES, lcp: Number.NaN }) }).code, 2, 'NaN devient null en JSON : refusé');
  assert.equal(seuils({ 'lighthouse-apres.json': lighthouse(MESURES, { ...NOTES, seo: 140 }) }).code, 2, 'note hors de 0 à 100');
  assert.equal(seuils({ 'apres-controle.json': { tailles: { mobile: PROPRE } } }).code, 2, 'tailles manquantes');
});
