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
  return { pages: { '/': { mobile: { violations }, bureau: { violations: [] } } }, total: {} };
}

// Lance seuils.cjs sur un jeu de rapports ; renvoie { code, sortie }.
function seuils(rapports) {
  const nom = `zz-essai-seuils-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
  const dossier = path.join(RACINE, 'references', nom);
  fs.mkdirSync(dossier, { recursive: true });
  try {
    const tous = { 'apres-controle.json': { tailles: { mobile: PROPRE, tablette: PROPRE, bureau: PROPRE } }, 'lighthouse-avant.json': lighthouse(), 'lighthouse-apres.json': lighthouse(), ...rapports };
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
  const r = seuils({ 'apres-controle.json': { tailles: { mobile: { ...PROPRE, debordementHorizontal: true, largeurContenu: 480 } } } });
  assert.equal(r.code, 2, r.sortie);
  assert.match(r.sortie, /débordement/);
});
