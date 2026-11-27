// Règles de la porte de qualité « rendu startup » (outils/qualite.cjs), en fonctions pures testées sans
// navigateur (outils/tests/qualite.test.cjs).
//
// Deux sources :
//   1. des MESURES sur le rendu réel (premier écran, bureau et mobile) : part de couleur, familles de
//      teintes, aplats vides, rapport titre / texte, police des titres, mouvement au chargement ;
//   2. une CRITIQUE notée par un relecteur indépendant (agent critique-qualite), sur 6 critères de 1 à 5.
// Les mesures attrapent le « gris + un accent + rien ne bouge » ; la critique juge ce qu'un nombre ne
// voit pas (hiérarchie, harmonie, moment mémorable). Les deux doivent passer.
const { policeGenerique } = require('./couleurs.cjs');

const SEUILS = {
  partCouleur: 0.06,        // ≥ 6 % des pixels du premier écran sont chromatiques (chroma OKLCH > 0,05)
  famillesTeintes: 2,       // ≥ 2 familles de teintes occupent chacune ≥ 0,8 % du premier écran
  partVide: 0.6,            // ≤ 60 % des bandes du premier écran sont des aplats unis
  rapportTitre: 2.5,        // taille du titre principal / taille du texte courant (bureau)
  rapportTitreMobile: 1.8,
  critiqueMoyenne: 4,       // moyenne des 6 critères
  critiqueMin: 3,           // aucun critère sous 3
};

const CRITERES = {
  hierarchie: 'On sait en 3 secondes ce qu\'est le produit, ce qui compte, et quoi faire.',
  couleur: 'Combinaison primaire / secondaire assumée, harmonieuse, proportionnée ; pas un gris + un accent.',
  typographie: 'Police de titre à caractère, échelle franche, rythme ; pas une police par défaut.',
  mouvement: 'La page vit : entrée chorégraphiée, défilement qui raconte, réponse au geste ; rien de gadget.',
  ergonomie: 'La tâche principale est à un geste ; pas d\'actions de même poids en concurrence ; densité juste, pas de vide mort.',
  memorable: 'Un élément signature qu\'on retient et qu\'on n\'a pas vu sur dix autres sites.',
};

function evaluerMesures(m) {
  const echecs = [];
  for (const [taille, v] of Object.entries(m.tailles || {})) {
    if (v.partCouleur < SEUILS.partCouleur) echecs.push(`${taille} : ${(v.partCouleur * 100).toFixed(1)} % de couleur au premier écran (min. ${SEUILS.partCouleur * 100} %) : page grise`);
    if (v.famillesTeintes.length < SEUILS.famillesTeintes) echecs.push(`${taille} : ${v.famillesTeintes.length} famille(s) de teintes visibles (${v.famillesTeintes.join(', ') || 'aucune'}) : il faut une combinaison primaire + secondaire`);
    if (v.partVide > SEUILS.partVide) echecs.push(`${taille} : ${Math.round(v.partVide * 100)} % du premier écran en aplat uni (max. ${SEUILS.partVide * 100} %) : vide mort`);
    const min = taille === 'mobile' ? SEUILS.rapportTitreMobile : SEUILS.rapportTitre;
    if (!v.titre) echecs.push(`${taille} : aucun titre principal (h1) visible au premier écran`);
    else if (v.titre.rapport < min) echecs.push(`${taille} : titre ${v.titre.taille}px pour un texte de ${v.titre.corps}px (rapport ${v.titre.rapport.toFixed(1)} < ${min}) : hiérarchie molle`);
    if (v.titre && policeGenerique(v.titre.police)) echecs.push(`${taille} : titre en « ${v.titre.police} », police par défaut des interfaces générées`);
  }
  if (m.mouvement && !m.mouvement.vivant) echecs.push('aucun mouvement au chargement (ni animation CSS / Web Animations, ni tween GSAP) : page statique');
  return echecs;
}

function evaluerCritique(c) {
  if (!c) return ['critique absente : lancer l\'agent critique-qualite et enregistrer sa note (voir /refonte)'];
  const echecs = [];
  const notes = c.notes || {};
  for (const k of Object.keys(CRITERES)) {
    const n = notes[k];
    if (typeof n !== 'number' || n < 1 || n > 5) { echecs.push(`critique : critère « ${k} » non noté (1 à 5)`); continue; }
    if (n < SEUILS.critiqueMin) echecs.push(`critique : « ${k} » noté ${n}/5 (min. ${SEUILS.critiqueMin}) : ${c.raisons?.[k] || CRITERES[k]}`);
  }
  const vals = Object.keys(CRITERES).map((k) => notes[k]).filter((n) => typeof n === 'number');
  const moyenne = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  if (vals.length === Object.keys(CRITERES).length && moyenne < SEUILS.critiqueMoyenne) echecs.push(`critique : moyenne ${moyenne.toFixed(1)}/5 (min. ${SEUILS.critiqueMoyenne})`);
  return echecs;
}

module.exports = { SEUILS, CRITERES, evaluerMesures, evaluerCritique };
