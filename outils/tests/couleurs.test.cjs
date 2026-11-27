// Tests du système de couleurs (outils/couleurs.cjs) et des règles de la porte de qualité
// (outils/qualite-regles.cjs), sans navigateur.
const test = require('node:test');
const assert = require('node:assert/strict');
const { contraste, oklch, ecartTeinte, verifierPalette, policeGenerique } = require('../couleurs.cjs');
const { evaluerMesures, evaluerCritique } = require('../qualite-regles.cjs');
const exemple = require('../../modeles/directions-exemple.json');

test('contraste WCAG : noir sur blanc = 21', () => {
  assert.equal(contraste('#000000', '#ffffff'), 21);
});

test('OKLCH : un gris n\'a pas de chroma, un indigo en a', () => {
  assert.ok(oklch('#808080').C < 0.001);
  assert.ok(oklch('#3b2bd9').C > 0.15);
  assert.equal(ecartTeinte(350, 10), 20);
});

test('les palettes du modèle d\'exemple passent', () => {
  for (const d of exemple.directions) assert.deepEqual(verifierPalette(d.palette).problemes, [], d.titre);
});

test('une palette v1 à un seul accent est refusée', () => {
  const r = verifierPalette({ fond: '#edf0f4', surface: '#fff', texte: '#11151f', texteSecondaire: '#4a5263', accent: '#2236d8', surAccent: '#fff' });
  assert.match(r.problemes.join(), /palette v1/);
});

test('un camaïeu (primaire et secondaire de même teinte) est refusé', () => {
  const p = { ...exemple.directions[0].palette, secondaire: '#5a4cf0', surSecondaire: '#ffffff' };
  delete p.degrade;
  assert.match(verifierPalette(p).problemes.join(), /même teinte/);
});

test('une secondaire grise est refusée', () => {
  const p = { ...exemple.directions[0].palette, secondaire: '#6b6b6b', surSecondaire: '#ffffff' };
  assert.match(verifierPalette(p).problemes.join(), /secondaire trop terne/);
});

test('le dégradé violet → bleu est refusé', () => {
  const p = { ...exemple.directions[0].palette, degrade: { de: '#7c3aed', vers: '#4f46e5', role: 'fond' } };
  assert.match(verifierPalette(p).problemes.join(), /violet → bleu/);
});

test('polices de titre par défaut détectées', () => {
  assert.ok(policeGenerique('Inter'));
  assert.ok(policeGenerique('"Manrope"'));
  assert.ok(!policeGenerique('Bricolage Grotesque'));
});

const BONNE = { partCouleur: 0.1, famillesTeintes: ['orange', 'bleu'], partVide: 0.1, titre: { taille: 80, corps: 17, rapport: 4.7, police: 'Bricolage Grotesque' } };

test('mesures d\'un rendu coloré et vivant : passe', () => {
  assert.deepEqual(evaluerMesures({ tailles: { bureau: BONNE, mobile: { ...BONNE, titre: { ...BONNE.titre, rapport: 2.4 } } }, mouvement: { vivant: true } }), []);
});

test('page grise à un accent, statique, titre en Inter : refusée pour chaque raison', () => {
  const grise = { partCouleur: 0.01, famillesTeintes: ['orange'], partVide: 0.7, titre: { taille: 32, corps: 16, rapport: 2, police: 'Inter' } };
  const e = evaluerMesures({ tailles: { bureau: grise }, mouvement: { vivant: false } }).join('\n');
  for (const motif of [/page grise/, /combinaison/, /vide mort/, /hiérarchie molle/, /police par défaut/, /statique/]) assert.match(e, motif);
});

test('critique : absente, incomplète ou faible = refusée ; bonne = passe', () => {
  assert.equal(evaluerCritique(null).length, 1);
  assert.match(evaluerCritique({ notes: { hierarchie: 5 } }).join(), /non noté/);
  const notes = { hierarchie: 5, couleur: 4, typographie: 4, mouvement: 4, ergonomie: 4, memorable: 4 };
  assert.deepEqual(evaluerCritique({ notes }), []);
  assert.match(evaluerCritique({ notes: { ...notes, memorable: 2 } }).join(), /memorable/);
  assert.match(evaluerCritique({ notes: { hierarchie: 4, couleur: 4, typographie: 4, mouvement: 3, ergonomie: 4, memorable: 3 } }).join(), /moyenne/);
});
