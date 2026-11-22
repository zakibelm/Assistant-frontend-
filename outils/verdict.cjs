// Règles de livraison appliquées par outils/ci.cjs, en fonctions pures (testées sans navigateur).
//
// - projets(racine) : toutes les interfaces à contrôler, découvertes par leur scénario OU par leur
//   sortie. Une sortie sans scénario n'échappe donc plus au contrôle.
// - manquants(racine, nom) : les pièces obligatoires absentes, avant tout contrôle. Chaque manque dit
//   quoi faire.
// - verdict(etapes, manques) : vrai seulement si rien ne manque et que chaque étape lancée a réussi
//   (ou a été exemptée avec une raison écrite, voir exemptions()).
// - echecs(etapes, manques, environnement) : chaque échec avec sa catégorie (livraison, fonctionnel,
//   qualite, environnement) et l'action corrective.
// - exemptions(racine, nom) : lit tests/<nom>/exemptions.json, { "<étape>": "raison" }. Seuls les
//   contrôles de qualité s'exemptent ; une exemption sans raison, ou d'un contrôle non exemptable, est
//   un manque. Une étape exemptée vaut « exempte » dans ci.json : visible, jamais confondue avec une réussite.
// - statuts(etapes, attendues) : chaque contrôle attendu en RÉUSSI, ÉCHEC, SANS OBJET (exempté par écrit)
//   ou INCONNU (pas lancé, pas de résultat). Règle : INCONNU n'est jamais une réussite ; une décision de
//   livraison est refusée tant qu'un contrôle attendu est INCONNU (decision.cjs).
// - Périmètre (tests/<nom>/perimetre.json, outils/perimetre.cjs) : obligatoire pour une livraison
//   d'interface à serveur ; contrôlé dès qu'il existe pour les autres.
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
  if (sortie) {
    const per = lirePerimetre(racine, nom);
    if (per.erreur) m.push({ piece: 'perimetre', message: per.erreur, action: `Corriger tests/${nom}/perimetre.json : { "proteges": ["services/**", …], "raison": "…" }.` });
    else if (per.absent && typeProjet(racine, nom) === 'serveur') {
      m.push({
        piece: 'perimetre',
        message: `tests/${nom}/perimetre.json manque : interface à serveur (base, API) sans liste des fichiers que la refonte ne doit pas toucher.`,
        action: `Écrire tests/${nom}/perimetre.json avec les fichiers de logique (services, types, configuration), puis relancer la CI.`,
      });
    }
  }
  return m;
}

const verdict = (etapes, manques) => manques.length === 0 && Object.values(etapes).every((v) => v === true || v === 'exempte');

// Contrôles obligatoires d'une livraison, pour tous les types de projet (statique, build, serveur) :
// un contrôle ne s'écarte que par une exemption écrite.
const CONTROLES = {
  logique: { categorie: 'fonctionnel', exemptable: false, action: 'Comparer tests/<nom>/resultat-avant.json et resultat-apres.json ; corriger la refonte, jamais le scénario pour le faire passer.' },
  approbation: { categorie: 'livraison', exemptable: false, action: 'node outils/approbation.cjs verifier <nom> : si l\'entrée ou la variante a changé, redemander la validation.' },
  regressions: { categorie: 'fonctionnel', exemptable: false, action: 'Une régression volontaire passe : renforcer les attentes de tests/<nom>/scenario.cjs.' },
  captures: { categorie: 'qualite', exemptable: true, action: 'references/<nom>/*-controle.json : débordement ou erreurs de console à corriger.' },
  interactions: { categorie: 'qualite', exemptable: true, action: 'references/<nom>/*-interactions.json : clavier, zoom ou mouvement réduit à corriger.' },
  accessibilite: { categorie: 'qualite', exemptable: true, action: 'references/<nom>/*-accessibilite.json : violations WCAG 2.2 à corriger.' },
  lighthouse: { categorie: 'qualite', exemptable: true, action: 'references/<nom>/lighthouse-*.json : relancer ; sans note du tout, vérifier Chromium (environnement).' },
  seuils: { categorie: 'qualite', exemptable: true, action: 'node outils/seuils.cjs <nom> : note en baisse ou budget dépassé.' },
  perimetre: { categorie: 'fonctionnel', exemptable: false, action: 'node outils/perimetre.cjs <nom> apres : remettre les fichiers protégés à l\'identique de l\'entrée (un lien vers l\'entrée est accepté).' },
  decision: { categorie: 'livraison', exemptable: false, action: 'Nouvelle relecture, puis node outils/decision.cjs enregistrer <nom> --relecture <mot du relecteur>.' },
  comparaison: { categorie: 'livraison', exemptable: false, action: 'node outils/comparaison.cjs <nom> : lire son erreur et la corriger.' },
};

function exemptions(racine, nom) {
  const fichier = path.join(racine, 'tests', nom, 'exemptions.json');
  if (!fs.existsSync(fichier)) return { exemptions: {}, manques: [] };
  const manques = [];
  let brut;
  try { brut = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch (e) { brut = null; }
  if (!brut || typeof brut !== 'object' || Array.isArray(brut)) {
    return { exemptions: {}, manques: [{ piece: 'exemptions', message: `tests/${nom}/exemptions.json est illisible (objet JSON attendu : { "étape": "raison" }).`, action: 'Corriger le fichier ou le supprimer.' }] };
  }
  const valides = {};
  for (const [etape, raison] of Object.entries(brut)) {
    if (!CONTROLES[etape]) manques.push({ piece: 'exemptions', message: `exemption d'une étape inconnue : « ${etape} ».`, action: `Étapes exemptables : ${Object.keys(CONTROLES).filter((k) => CONTROLES[k].exemptable).join(', ')}.` });
    else if (!CONTROLES[etape].exemptable) manques.push({ piece: 'exemptions', message: `« ${etape} » ne peut pas être exempté : c'est une garantie de livraison.`, action: `Retirer « ${etape} » de tests/${nom}/exemptions.json et faire passer le contrôle.` });
    else if (typeof raison !== 'string' || raison.trim().length < 15) manques.push({ piece: 'exemptions', message: `l'exemption de « ${etape} » n'a pas de raison écrite (15 caractères au moins).`, action: 'Écrire pourquoi ce contrôle ne s\'applique pas à ce projet, et qui l\'a accepté.' });
    else valides[etape] = raison.trim();
  }
  return { exemptions: valides, manques };
}

function echecs(etapes, manques, environnement = {}) {
  const liste = manques.map((m) => ({ etape: m.piece, categorie: 'livraison', message: m.message, action: m.action }));
  for (const [etape, v] of Object.entries(etapes)) {
    if (v === true || v === 'exempte') continue;
    if (environnement[etape]) liste.push({ etape, categorie: 'environnement', message: environnement[etape], action: 'Problème de l\'environnement (outil absent, délai dépassé, processus interrompu) : relancer après correction ; ce n\'est pas un défaut de la refonte.' });
    else liste.push({ etape, categorie: CONTROLES[etape]?.categorie || 'qualite', message: `l'étape « ${etape} » a échoué.`, action: CONTROLES[etape]?.action || 'Lire le journal de l\'étape.' });
  }
  return liste;
}

// tests/<nom>/perimetre.json lu et validé (le contrôle lui-même est dans outils/perimetre.cjs).
function lirePerimetre(racine, nom) {
  const fichier = path.join(racine, 'tests', nom, 'perimetre.json');
  if (!fs.existsSync(fichier)) return { absent: true };
  let brut;
  try { brut = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch { return { erreur: `tests/${nom}/perimetre.json est illisible (JSON attendu).` }; }
  if (!brut || !Array.isArray(brut.proteges) || !brut.proteges.length || !brut.proteges.every((p) => typeof p === 'string' && p.trim())) {
    return { erreur: `tests/${nom}/perimetre.json : « proteges » doit être une liste non vide de motifs.` };
  }
  if (typeof brut.raison !== 'string' || brut.raison.trim().length < 15) return { erreur: `tests/${nom}/perimetre.json : « raison » manque (15 caractères au moins).` };
  return { proteges: brut.proteges, raison: brut.raison.trim() };
}

// Statut honnête de chaque contrôle attendu. `attendues` : liste des étapes qui devaient tourner.
const STATUTS = { reussi: 'RÉUSSI', echec: 'ÉCHEC', sansObjet: 'SANS OBJET', inconnu: 'INCONNU' };
function statuts(etapes, attendues) {
  const s = {};
  for (const k of attendues) {
    const v = etapes[k];
    s[k] = v === true ? STATUTS.reussi : v === 'exempte' ? STATUTS.sansObjet : v === false || v === 0 ? STATUTS.echec : STATUTS.inconnu;
  }
  return s;
}
// Contrôles attendus d'une livraison complète (le périmètre seulement s'il s'applique).
const attenduesLivraison = (racine, nom) => Object.keys(CONTROLES).filter((k) => k !== 'perimetre'
  || fs.existsSync(path.join(racine, 'tests', nom, 'perimetre.json')) || typeProjet(racine, nom) === 'serveur');

function typeProjet(racine, nom) { return fs.existsSync(path.join(racine, 'tests', nom, 'serveur.cjs')) ? 'serveur'
  : fs.existsSync(path.join(racine, 'sorties', nom, 'atelier.json')) ? 'build' : 'statique'; }

module.exports = { lirePerimetre, statuts, STATUTS, attenduesLivraison, projets, manquants, verdict, echecs, exemptions, typeProjet, CONTROLES, aScenario, aSortie, aLivrable };
