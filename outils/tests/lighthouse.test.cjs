// Tests du choix du passage médian de outils/lighthouse.cjs (sans navigateur).
const test = require('node:test');
const assert = require('node:assert/strict');
const { median } = require('../lighthouse.cjs');

const essai = (performance, lcp) => ({ notes: { performance }, mesures: { lcp }, echecs: [] });

test('médiane de 3 passages : la note du milieu', () => {
  assert.equal(median([essai(90, 2000), essai(70, 3000), essai(80, 2500)]).notes.performance, 80);
});

test('à note égale, le passage médian est départagé par le LCP', () => {
  assert.equal(median([essai(90, 2100), essai(90, 2400), essai(90, 2200)]).mesures.lcp, 2200);
});

test('un seul passage est gardé tel quel', () => {
  assert.equal(median([essai(55, 4000)]).mesures.lcp, 4000);
});

test('nombre pair de passages : le plus prudent des deux du milieu', () => {
  assert.equal(median([essai(90, 2000), essai(80, 2600), essai(85, 2300), essai(95, 1900)]).notes.performance, 85);
});
