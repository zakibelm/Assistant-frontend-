// Règles de livraison appliquées par outils/ci.cjs, en fonctions pures (testées sans navigateur).
//
// - projets(racine) : toutes les interfaces à contrôler, découvertes par leur scénario OU par leur
//   sortie. Une sortie sans scénario n'échappe donc plus au contrôle.
// - manquants(racine, nom) : les pièces obligatoires absentes, avant tout contrôle. Chaque manque dit
//   quoi faire.
// - verdict(etapes, manques) : vrai seulement si rien ne manque et que chaque étape lancée a réussi.
const fs = require('fs');
const path = require('path');

const dossiers = (d) => {
  try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name); }
  catch { return []; }
};

const aScenario = (racine, nom) => fs.existsSync(path.join(racine, 'tests', nom, 'scenario.cjs'));
// Une livraison existe dès que le dossier sorties/<nom>/ existe, livrable présent ou non.
const aSortie = (racine, nom) => fs.existsSync(path.join(racine, 'sorties', nom));
const aLivrable = (racine, nom) => ['index.html', 'atelier.json'].some((f) => fs.existsSync(path.join(racine, 'sorties', nom, f)));

function projets(racine) {
  const parScenario = dossiers(path.join(racine, 'tests')).filter((n) => aScenario(racine, n));
  const parSortie = dossiers(path.join(racine, 'sorties'));
  return [...new Set([...parScenario, ...parSortie])].sort();
}

function manquants(racine, nom) {
  const m = [];
  const sortie = aSortie(racine, nom);
  if (!aScenario(racine, nom)) {
    m.push({
      piece: 'scenario',
      message: sortie ? `sorties/${nom}/ existe mais tests/${nom}/scenario.cjs manque : la livraison ne peut pas être vérifiée.` : `tests/${nom}/scenario.cjs manque.`,
      action: `Écrire tests/${nom}/scenario.cjs (bloc attentes, pages, états), puis relancer la CI.`,
    });
  }
  if (sortie && !aLivrable(racine, nom)) {
    m.push({
      piece: 'livrable',
      message: `sorties/${nom}/ ne contient ni index.html ni atelier.json.`,
      action: `Livrer la refonte dans sorties/${nom}/ (index.html, ou atelier.json pour une interface avec build).`,
    });
  }
  if (sortie && !fs.existsSync(path.join(racine, 'tests', nom, 'regressions.cjs'))) {
    m.push({
      piece: 'regressions',
      message: `tests/${nom}/regressions.cjs manque : rien ne prouve que les régressions de la livraison sont bloquées.`,
      action: `Écrire tests/${nom}/regressions.cjs (régressions volontaires que le scénario doit refuser), puis relancer la CI.`,
    });
  }
  return m;
}

const verdict = (etapes, manques) => manques.length === 0 && Object.values(etapes).every((v) => v === true);

module.exports = { projets, manquants, verdict, aScenario, aSortie, aLivrable };
