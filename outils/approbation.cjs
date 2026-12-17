#!/usr/bin/env node
// Approbation traçable : lie la validation de l'utilisateur à une variante précise et à une entrée précise.
//
//   node outils/approbation.cjs enregistrer <nom> --variante a [--options "1A 2A 3A"]
//        [--remarques "…"] [--texte "validation mot pour mot"] [--note "…"]
//   node outils/approbation.cjs verifier <nom>
//   node outils/approbation.cjs exception <nom> <cle-observation> --raison "…" --texte "accord mot pour mot"
//   node outils/approbation.cjs direction <nom> --choix 1 [--options "1A 2B"] [--remarques "…"] [--texte "…"]
//   node outils/approbation.cjs verifier-direction <nom>
//
// « direction » (point de validation 1, AVANT tout code de variante) écrit approbations/<nom>-direction.json :
// la direction choisie (copie complète), le tour, l'empreinte de bac-a-sable/<nom>/directions.json, les options,
// les ajustements demandés et le texte exact. « verifier-direction » BLOQUE (code 2) si aucune direction n'est
// validée pour ce tour, ou si directions.json a changé depuis (il faut redemander la validation).
//
// « enregistrer » écrit approbations/<nom>.json : date, commit, empreinte SHA-256 de chaque fichier
// de l'entrée (entrees/<nom>/, hors BRIEF.md) et de la variante approuvée (bac-a-sable/<nom>/<id>/),
// options, remarques, texte exact de la validation.
// « verifier » refait les empreintes et BLOQUE (code 2) si :
//   - aucune approbation n'existe ;
//   - un fichier source de l'entrée a changé, disparu ou été ajouté (les sources doivent rester intactes) ;
//   - la variante approuvée a changé après la validation (il faut une nouvelle approbation).
// « enregistrer » copie aussi tests/<nom>/scenario.cjs dans approbations/<nom>-scenario.cjs (scénario
// approuvé) : la CI le rejoue en plus du scénario courant, qui peut être renforcé mais pas affaibli.
// « verifier » bloque si cette copie a été retouchée.
// Création / inspiration (pas d'interface d'origine) : le brief ET les inspirations sont la source ;
// ils entrent donc dans l'empreinte de l'entrée (un brief réécrit après la validation bloque aussi).
// « exception » déclare un écart de logique approuvé par l'utilisateur (ex. un texte réécrit que le
// scénario observe) : outils/logique.cjs ne compare plus cette observation, mais ses attentes restent vérifiées.
//
// Preuve de la validation : « direction », « enregistrer » et « exception » exigent --texte, la réponse
// de l'utilisateur mot pour mot, et refusent si ce texte ne figure dans aucun de ses messages journalisés
// (.git/atelier/journal.jsonl, tenu par le hook UserPromptSubmit de outils/garde-fous.cjs) postérieurs à
// l'étape précédente : présentation des directions, direction validée, approbation. L'agent ne peut donc
// pas valider à la place de l'utilisateur. L'enregistrement garde la date et l'empreinte du message.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { RACINE, lireArguments, arreter } = require('./commun.cjs');

const { empreintes: empreintesDossier, sansOriginal } = require('./commun.cjs');
// En refonte, le brief n'est pas une source (il peut être complété) ; sans original, il l'est.
const empreintes = (dossier) => (dossier === dossierEntree && sansOriginal(nom) ? empreintesDossier(dossier, []) : empreintesDossier(dossier));
const gardeFous = require('./garde-fous.cjs');
const sha256 = (texte) => require('crypto').createHash('sha256').update(texte).digest('hex');

// Retrouve le message de l'utilisateur qui contient texte, postérieur à depuis ; arrête sinon.
function preuveUtilisateur(action, texte, depuis, minimum) {
  if (process.env[gardeFous.VARIABLE_ECHAPPEMENT] === '1') return { contournee: true };
  texte = texte === true ? '' : String(texte || '').trim();
  if (texte.length < minimum) arreter(`--texte est obligatoire : la réponse de l'utilisateur, mot pour mot (${minimum} caractères au moins).`);
  const journal = gardeFous.lireJournal(RACINE);
  if (!journal.length) arreter(`aucun message de l'utilisateur n'est journalisé (.git/atelier/journal.jsonl) : le hook UserPromptSubmit de .claude/settings.json doit être actif. « ${action} » refusé.`);
  const message = gardeFous.trouverMessage(journal, texte, depuis);
  if (!message) {
    arreter(`« ${texte} » ne figure dans aucun message de l'utilisateur${depuis ? ` postérieur au ${depuis}` : ''} : « ${action} » refusé. `
      + 'Copiez sa réponse mot pour mot ; s\'il n\'a pas encore répondu, demandez-lui.');
  }
  return { date: message.date, empreinte: sha256(message.prompt) };
}
const dateDe = (fichier) => { try { return fs.statSync(fichier).mtime.toISOString(); } catch { return null; } };

function differences(enregistre, actuel) {
  const diffs = [];
  for (const [f, h] of Object.entries(enregistre)) {
    if (!(f in actuel)) diffs.push(`supprimé : ${f}`);
    else if (actuel[f] !== h) diffs.push(`modifié : ${f}`);
  }
  for (const f of Object.keys(actuel)) if (!(f in enregistre)) diffs.push(`ajouté : ${f}`);
  return diffs;
}

const fichierApprobation = (nom) => path.join(RACINE, 'approbations', `${nom}.json`);
const lireApprobation = (nom) => { try { return JSON.parse(fs.readFileSync(fichierApprobation(nom), 'utf8')); } catch { return null; } };
const commitActuel = () => { try { return execSync('git rev-parse --short HEAD', { cwd: RACINE }).toString().trim(); } catch { return null; } };

const { pos, opts } = lireArguments();
const [action, nom, cle] = pos;
if (!action || !nom) arreter('usage : node outils/approbation.cjs <enregistrer|verifier|exception> <nom> …');
const dossierEntree = path.join(RACINE, 'entrees', nom);
if (!fs.existsSync(dossierEntree)) arreter(`entrees/${nom}/ introuvable.`);

if (action === 'enregistrer') {
  const variante = opts.variante;
  if (!variante || variante === true) arreter('--variante <id> est obligatoire (ex. --variante a).');
  const dossierVariante = path.join(RACINE, 'bac-a-sable', nom, String(variante).toLowerCase());
  if (!fs.existsSync(dossierVariante)) arreter(`bac-a-sable/${nom}/${variante}/ introuvable.`);
  const precedente = lireApprobation(nom);
  let directionValidee = null;
  try { directionValidee = JSON.parse(fs.readFileSync(path.join(RACINE, 'approbations', `${nom}-direction.json`), 'utf8')); } catch { /* sans direction */ }
  const preuve = preuveUtilisateur('enregistrer', opts.texte, directionValidee?.date || null, 5);
  const fScenario = path.join(RACINE, 'tests', nom, 'scenario.cjs');
  let scenario;
  if (fs.existsSync(fScenario)) {
    const copie = path.join(RACINE, 'approbations', `${nom}-scenario.cjs`);
    fs.mkdirSync(path.dirname(copie), { recursive: true });
    fs.copyFileSync(fScenario, copie);
    scenario = { fichier: path.relative(RACINE, copie), sha256: require('crypto').createHash('sha256').update(fs.readFileSync(copie)).digest('hex') };
  }
  const approbation = {
    nom,
    date: new Date().toISOString(),
    commit: commitActuel(),
    texte: opts.texte === true ? '' : (opts.texte || ''),
    variante: { id: String(variante).toLowerCase(), ...empreintes(dossierVariante) },
    options: opts.options && opts.options !== true ? String(opts.options).split(/[\s,]+/).filter(Boolean) : [],
    remarques: opts.remarques === true ? '' : (opts.remarques || ''),
    entree: empreintes(dossierEntree),
    exceptions: precedente?.exceptions || [],
    ...(scenario ? { scenario } : {}),
    preuve,
    ...(opts.note && opts.note !== true ? { note: opts.note } : {}),
    ...(precedente ? { remplace: { date: precedente.date, variante: precedente.variante.id, empreinte: precedente.variante.empreinte } } : {}),
  };
  fs.mkdirSync(path.dirname(fichierApprobation(nom)), { recursive: true });
  fs.writeFileSync(fichierApprobation(nom), JSON.stringify(approbation, null, 2) + '\n');
  console.log(`✓ Approbation enregistrée : approbations/${nom}.json`);
  console.log(`  variante ${approbation.variante.id} · empreinte ${approbation.variante.empreinte.slice(0, 12)} · ${Object.keys(approbation.variante.fichiers).length} fichier(s)`);
  console.log(`  entrée · empreinte ${approbation.entree.empreinte.slice(0, 12)} · options ${approbation.options.join(' ') || '(recommandations)'}`);
} else if (action === 'verifier') {
  const a = lireApprobation(nom);
  if (!a) { console.log(`✗ ${nom} : aucune approbation (approbations/${nom}.json). La livraison est bloquée.`); process.exit(2); }
  const problemes = [];
  const entree = differences(a.entree.fichiers, empreintes(dossierEntree).fichiers);
  if (entree.length) problemes.push(`les sources de entrees/${nom}/ ont changé depuis la validation :`, ...entree.map((d) => `  ${d}`));
  if (a.scenario) {
    const copie = path.join(RACINE, a.scenario.fichier);
    const sha = fs.existsSync(copie) ? require('crypto').createHash('sha256').update(fs.readFileSync(copie)).digest('hex') : null;
    if (sha !== a.scenario.sha256) problemes.push(`le scénario approuvé ${a.scenario.fichier} a ${sha ? 'été retouché' : 'disparu'} après la validation`);
  }
  const dossierVariante = path.join(RACINE, 'bac-a-sable', nom, a.variante.id);
  if (!fs.existsSync(dossierVariante)) problemes.push(`la variante approuvée bac-a-sable/${nom}/${a.variante.id}/ a disparu`);
  else {
    const variante = differences(a.variante.fichiers, empreintes(dossierVariante).fichiers);
    if (variante.length) problemes.push(`la variante ${a.variante.id} a changé après la validation (nouvelle approbation nécessaire) :`, ...variante.map((d) => `  ${d}`));
  }
  if (problemes.length) {
    console.log(`✗ ${nom} : approbation invalide, la livraison est bloquée.`);
    problemes.forEach((p) => console.log('  ' + p));
    process.exit(2);
  }
  console.log(`✓ ${nom} : approbation valide (variante ${a.variante.id}, ${a.date.slice(0, 10)}${a.options.length ? `, options ${a.options.join(' ')}` : ''}${a.exceptions.length ? `, ${a.exceptions.length} écart(s) approuvé(s)` : ''}) ; sources intactes.`);
} else if (action === 'exception') {
  const a = lireApprobation(nom);
  if (!a) arreter(`aucune approbation pour ${nom} : enregistrez-la d'abord.`);
  if (!cle) arreter('usage : node outils/approbation.cjs exception <nom> <cle-observation> --raison "…"');
  if (!opts.raison || opts.raison === true || String(opts.raison).trim().length < 15) arreter('--raison est obligatoire (15 caractères au moins) : quel changement l\'utilisateur a approuvé.');
  const preuve = preuveUtilisateur('exception', opts.texte, a.date, 10);
  // Périmètre : l'exception ne couvre que cette observation. Auteur : l'utilisateur, prouvé par son message journalisé.
  a.exceptions = a.exceptions.filter((e) => e.observation !== cle).concat({
    observation: cle, perimetre: `observation « ${cle} » du scénario de ${nom}`, raison: String(opts.raison).trim(),
    auteur: 'utilisateur', texte: opts.texte, preuve, date: new Date().toISOString(),
  });
  fs.writeFileSync(fichierApprobation(nom), JSON.stringify(a, null, 2) + '\n');
  console.log(`✓ Écart approuvé enregistré pour ${nom} : « ${cle} » (${opts.raison})`);
} else if (action === 'direction') {
  const fDirections = path.join(RACINE, 'bac-a-sable', nom, 'directions.json');
  if (!fs.existsSync(fDirections)) arreter(`bac-a-sable/${nom}/directions.json introuvable.`);
  const d = JSON.parse(fs.readFileSync(fDirections, 'utf8'));
  const choix = opts.choix && opts.choix !== true ? String(opts.choix) : (d.directions.find((x) => x.recommandee) || {}).id;
  const direction = d.directions.find((x) => String(x.id) === choix);
  if (!direction) arreter(`direction « ${choix} » introuvable dans directions.json.`);
  const preuve = preuveUtilisateur('direction', opts.texte, dateDe(fDirections), 5);
  const approbation = {
    nom, tour: d.tour, date: new Date().toISOString(), commit: commitActuel(),
    texte: opts.texte === true ? '' : (opts.texte || ''),
    choix, recommandee: !!direction.recommandee,
    options: opts.options && opts.options !== true ? String(opts.options).split(/[\s,]+/).filter(Boolean) : [],
    ajustements: opts.remarques === true ? '' : (opts.remarques || ''),
    preuve,
    empreinteDirections: require('crypto').createHash('sha256').update(fs.readFileSync(fDirections)).digest('hex'),
    direction,
  };
  const f = path.join(RACINE, 'approbations', `${nom}-direction.json`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(approbation, null, 2) + '\n');
  console.log(`✓ Direction validée : approbations/${nom}-direction.json (tour ${d.tour}, direction ${choix} « ${direction.titre} »${approbation.ajustements ? `, ajustements : ${approbation.ajustements}` : ''})`);
} else if (action === 'verifier-direction') {
  const f = path.join(RACINE, 'approbations', `${nom}-direction.json`);
  const fDirections = path.join(RACINE, 'bac-a-sable', nom, 'directions.json');
  let a = null; try { a = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* absente */ }
  if (!a) { console.log(`✗ ${nom} : aucune direction validée (point de validation 1). Présentez les directions et attendez la réponse.`); process.exit(2); }
  if (!fs.existsSync(fDirections)) { console.log(`✗ ${nom} : directions.json a disparu.`); process.exit(2); }
  const d = JSON.parse(fs.readFileSync(fDirections, 'utf8'));
  const empreinte = require('crypto').createHash('sha256').update(fs.readFileSync(fDirections)).digest('hex');
  if (a.tour !== d.tour) { console.log(`✗ ${nom} : la direction validée est celle du tour ${a.tour}, les directions présentées sont celles du tour ${d.tour}.`); process.exit(2); }
  if (empreinte !== a.empreinteDirections) { console.log(`✗ ${nom} : directions.json a changé depuis la validation : redemandez-la.`); process.exit(2); }
  console.log(`✓ ${nom} : direction ${a.choix} « ${a.direction.titre} » validée (tour ${a.tour}, ${a.date.slice(0, 10)})${a.ajustements ? ` ; ajustements : ${a.ajustements}` : ''}.`);
} else arreter(`action inconnue « ${action} » : enregistrer, verifier, exception, direction ou verifier-direction.`);
