#!/usr/bin/env node
// Rejoue tous les contrôles de l'atelier, pour chaque interface qui a un scénario (tests/<nom>/) OU une
// sortie (sorties/<nom>/) : une sortie sans scénario est contrôlée, et refusée.
// Usage : node outils/ci.cjs [nom…]    (sans nom : toutes les interfaces)
//
// Pour chaque interface :
//   - toujours : test de logique (attentes + comparaison si une sortie existe) ;
//   - si sorties/<nom>/ existe (une livraison) :
//       approbation liée à la variante et sources intactes, preuve que les régressions volontaires
//       sont bloquées, captures, interactions, accessibilité WCAG 2.2 (axe-core) et Lighthouse avant ET après (refaits dans le même
//       environnement pour être comparables), seuils de qualité, décision de livraison enregistrée,
//       page de comparaison (son échec fait échouer la livraison).
// Pièces obligatoires (outils/verdict.cjs) : un scénario pour toute interface, et pour toute livraison
// un livrable et tests/<nom>/regressions.cjs. Une pièce manquante fait échouer l'interface.
// Interface à serveur (API, base de données) : si tests/<nom>/serveur.cjs exporte
//   servir(dossierSource) → Promise<{ url, fermer }>
// ci lance l'avant (entrees/<nom>) et l'après (sorties/<nom>) avec, puis passe leurs URL aux outils
// (--url-avant / --url-apres pour la logique, --url pour captures, interactions et Lighthouse).
// Sans ce fichier, rien ne change : chaque outil sert le dossier en statique.
// Création / inspiration (entrees/<nom>/ sans interface, voir modeDe dans commun.cjs) : pas d'« avant ».
// Les mesures ne portent que sur la sortie ; les seuils sont absolus (accessibilité ≥ 95, budgets,
// aucune violation WCAG grave, ni débordement ni console) ; la logique se limite aux attentes.
// Instantané (outils/preuves.cjs › manifeste) : empreintes du livrable, de l'approbation, des tests et de
// l'entrée prises AVANT les contrôles et vérifiées APRÈS ; s'ils ont changé en cours de route, la CI est
// refusée (pièce « instantane »). ci.json porte ce manifeste et un identifiant d'exécution : une décision
// (outils/decision.cjs) ne s'appuie que sur une CI qui a testé exactement le livrable qu'elle engage.
// Écrit references/<nom>/ci.json (statut de chaque étape, commit) et un résumé dans
// $GITHUB_STEP_SUMMARY quand il tourne dans GitHub Actions. Code de sortie : 0 si tout passe, 1 sinon.
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');
const { RACINE, sansOriginal, modeDe, preparer, empreintes } = require('./commun.cjs');
const { manifeste, ecartsManifeste } = require('./preuves.cjs');
const EXECUTION = `${process.env.GITHUB_RUN_ID ? `gh-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT || 1}-` : ''}${require('crypto').randomUUID()}`;
const { projets, manquants, verdict, echecs, exemptions, typeProjet, aLivrable, statuts, attenduesLivraison } = require('./verdict.cjs');
const { verifierBrancheCI } = require('./garde-fous.cjs');

const noms = process.argv.slice(2).length ? process.argv.slice(2) : projets(RACINE);
let commit = null;
try { commit = execSync('git rev-parse --short HEAD', { cwd: RACINE }).toString().trim(); } catch { /* hors git */ }

// Asynchrone obligatoirement : un serveur fourni par tests/<nom>/serveur.cjs tourne dans ce même
// processus (frontal HTTP). Un spawnSync gèlerait sa boucle d'événements et chaque page expirerait.
//
// Délai : chaque étape a au plus ATELIER_DELAI_ETAPE secondes (15 min par défaut). Au-delà, elle est
// arrêtée et son échec est classé « environnement », comme un outil qui ne démarre pas ou un processus
// tué : ce n'est pas un défaut de la refonte. Les processus en cours sont arrêtés si ci.cjs est
// interrompu, et les serveurs de l'interface sont fermés même quand leur démarrage échoue.
const DELAI_ETAPE = Number(process.env.ATELIER_DELAI_ETAPE || 900) * 1000;
const SCRIPT_ETAPE = { 'logique.cjs': 'logique', 'approbation.cjs': 'approbation', 'preuve-regressions.cjs': 'regressions', 'captures.cjs': 'captures', 'interactions.cjs': 'interactions', 'accessibilite.cjs': 'accessibilite', 'lighthouse.cjs': 'lighthouse', 'seuils.cjs': 'seuils', 'decision.cjs': 'decision', 'comparaison.cjs': 'comparaison' };
const enCours = new Set();
let environnement = {};
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    for (const e of enCours) e.kill('SIGKILL');
    console.error(`\nci.cjs interrompu (${signal}) : ${enCours.size} processus arrêté(s).`);
    process.exit(130);
  });
}
function etape(titre, script, args) {
  console.log(`\n▶ ${titre}`);
  const cle = SCRIPT_ETAPE[script] || script;
  return new Promise((ok) => {
    const enfant = spawn(process.execPath, [path.join(RACINE, 'outils', script), ...args], { cwd: RACINE, stdio: 'inherit' });
    enCours.add(enfant);
    const minuteur = setTimeout(() => {
      environnement[cle] = `délai dépassé (${DELAI_ETAPE / 1000} s) pour « ${titre} » : étape arrêtée.`;
      console.log(`\n✗ ${environnement[cle]}`);
      enfant.kill('SIGKILL');
    }, DELAI_ETAPE);
    const fin = (reussi) => { clearTimeout(minuteur); enCours.delete(enfant); ok(reussi); };
    enfant.on('error', (e) => { environnement[cle] = `« ${titre} » n'a pas pu démarrer : ${e.message}`; fin(false); });
    enfant.on('close', (code, signal) => {
      if (signal && !environnement[cle]) environnement[cle] = `« ${titre} » a été interrompu (signal ${signal}).`;
      fin(code === 0);
    });
  });
}

const COLONNES = ['pieces', 'logique', 'perimetre', 'approbation', 'regressions', 'captures', 'interactions', 'accessibilite', 'lighthouse', 'seuils', 'decision', 'comparaison'];
const lignes = [`| Interface | ${COLONNES.join(' | ')} |`, `| --- |${COLONNES.map(() => ' --- |').join('')}`];
let toutPasse = true;
const detailsEchecs = [];
const ok = (b) => (b === undefined ? '—' : b === 'exempte' ? 'exempté' : b ? '✓' : '✗');

(async () => {
// Environnement d'abord : sans Node, dépendances, Chromium ou port local, aucun contrôle n'a de sens.
if (!(await etape('Diagnostic de l\'environnement', 'diagnostic.cjs', []))) {
  const resume = `## Contrôles de l'atelier${commit ? ` · ${commit}` : ''}\n\nRefusé : **environnement** non prêt (voir l'étape « Diagnostic de l'environnement »). Aucune interface n'a été contrôlée ; ce n'est pas un défaut des refontes.\n`;
  console.log(`\n${resume}`);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resume);
  process.exit(1);
}
// Filet des garde-fous : un travail (autre que demo) ne vit que sur sa branche travaux/<nom>.
// Attrape ce qui contourne les hooks git (fusion en avance rapide, cherry-pick, commit fait ailleurs).
const branche = verifierBrancheCI(RACINE);
if (branche.intrus.length) {
  toutPasse = false;
  const noms = [...new Set(branche.intrus.map((f) => f.split('/')[1].replace(/(-direction|-scenario)?\.(json|cjs)$/, '')))];
  console.log(`\n✗ Branche ${branche.branche} : elle contient le travail de ${noms.join(', ')} (${branche.intrus.length} fichier(s), ex. ${branche.intrus.slice(0, 3).join(', ')}).`);
  console.log('  → Un travail vit sur travaux/<nom> et n\'arrive jamais sur la branche principale (CLAUDE.md).');
  lignes.push(`| (branche ${branche.branche}) | ✗ travail de ${noms.join(', ')} présent |${COLONNES.slice(1).map(() => ' — |').join('')}`);
}
if (branche.reglages) {
  toutPasse = false;
  console.log(`\n✗ .claude/settings.json désarme les garde-fous : ${branche.reglages}.`);
  lignes.push(`| (réglages) | ✗ ${branche.reglages} |${COLONNES.slice(1).map(() => ' — |').join('')}`);
}
for (const nom of noms) {
  const original = !sansOriginal(nom);
  console.log(`\n══════ ${nom} (${modeDe(nom)}) ══════`);
  const sortie = path.join(RACINE, 'sorties', nom);
  const aSortie = aLivrable(RACINE, nom);
  environnement = {};
  const manques = manquants(RACINE, nom);
  // Projet avec build : l'artefact testé et livré est reconstruit depuis les sources engagées, puis son
  // empreinte est relevée (manifeste.build) et revérifiée à la fin ; un dist/ préexistant n'est jamais repris.
  const empreinteBuild = () => {
    const d = path.join(RACINE, 'sorties', nom);
    if (!fs.existsSync(path.join(d, 'atelier.json')) || fs.existsSync(path.join(RACINE, 'tests', nom, 'serveur.cjs'))) return null;
    const dist = path.join(d, JSON.parse(fs.readFileSync(path.join(d, 'atelier.json'), 'utf8')).dist || 'dist');
    return fs.existsSync(dist) ? empreintes(dist, []).empreinte : null;
  };
  if (!fs.existsSync(path.join(RACINE, 'tests', nom, 'serveur.cjs'))) {
    for (const d of [...(sansOriginal(nom) ? [] : [path.join(RACINE, 'entrees', nom)]), path.join(RACINE, 'sorties', nom)]) {
      if (fs.existsSync(path.join(d, 'atelier.json'))) { console.log(`\n▶ Reconstruction depuis les sources : ${path.relative(RACINE, d)}`); preparer(d, { reconstruire: true }); }
    }
  }
  const instantane = { ...manifeste(RACINE, nom), build: empreinteBuild() };
  const ex = exemptions(RACINE, nom);
  manques.push(...ex.manques);
  const exempte = ex.exemptions;
  for (const [k, raison] of Object.entries(exempte)) console.log(`\n▷ ${k} exempté : ${raison}`);
  for (const m of manques) console.log(`\n✗ Pièce obligatoire manquante (${m.piece}) : ${m.message}\n  → ${m.action}`);
  const sansScenario = manques.some((m) => m.piece === 'scenario');
  // Serveurs fournis par l'interface (facultatif).
  const fichierServeur = path.join(RACINE, 'tests', nom, 'serveur.cjs');
  const serveurs = {};
  const url = { avant: [], apres: [] };
  const r = {};
  const constats = {};
  let pret = false;
  try {
  if (!sansScenario && fs.existsSync(fichierServeur)) {
    console.log(`\n▶ Serveurs de l'interface (tests/${nom}/serveur.cjs)`);
    try {
      const { servir } = require(fichierServeur);
      if (original) serveurs.avant = await servir(path.join(RACINE, 'entrees', nom));
      if (aSortie) serveurs.apres = await servir(sortie);
      for (const etat of Object.keys(serveurs)) { url[etat] = ['--url', serveurs[etat].url]; console.log(`  ${etat} : ${serveurs[etat].url}`); }
    } catch (e) {
      r.serveur = false;
      environnement.serveur = `le serveur de l'interface n'a pas démarré : ${e.message}`;
      console.log(`\n✗ ${environnement.serveur}`);
    }
  }
  const urlLogique = [...(serveurs.avant ? ['--url-avant', serveurs.avant.url] : []), ...(serveurs.apres ? ['--url-apres', serveurs.apres.url] : [])];
  pret = !sansScenario && r.serveur !== false;
  // Sans scénario, rien ne peut être vérifié : aucune étape n'est lancée et l'interface échoue.
  if (pret) r.logique = await etape('Logique métier', 'logique.cjs', [nom, ...urlLogique]);
  // Le scénario approuvé (copié par approbation.cjs) doit passer aussi : le scénario courant peut être
  // renforcé après la validation, pas affaibli.
  const scenarioApprouve = path.join(RACINE, 'approbations', `${nom}-scenario.cjs`);
  if (pret && fs.existsSync(scenarioApprouve)) {
    r.logique = (await etape('Logique métier (scénario approuvé)', 'logique.cjs', [nom, '--scenario', scenarioApprouve, '--sans-ecriture', ...urlLogique])) && r.logique;
  }
  if (pret && aSortie) {
    // Fichiers protégés (logique, services, types) identiques à l'entrée, si le périmètre est écrit.
    if (fs.existsSync(path.join(RACINE, 'tests', nom, 'perimetre.json'))) r.perimetre = await etape('Périmètre : fichiers protégés intacts', 'perimetre.cjs', [nom, 'apres']);
    r.approbation = await etape('Approbation liée à la variante', 'approbation.cjs', ['verifier', nom]);
    // Obligatoire pour une livraison : son absence est un manque (voir verdict.cjs), jamais une étape sautée.
    r.regressions = fs.existsSync(path.join(RACINE, 'tests', nom, 'regressions.cjs')) && await etape('Preuve : les régressions sont bloquées', 'preuve-regressions.cjs', [nom]);
    // Contrôles de qualité : avant ET après, sauf exemption écrite (tests/<nom>/exemptions.json).
    // Création / inspiration (pas d'original) : après seulement.
    const paire = async (k, titre, script) => (exempte[k] ? 'exempte'
      : !!((original ? await etape(`${titre} avant`, script, [nom, 'avant', ...url.avant]) : true) & await etape(`${titre} après`, script, [nom, 'apres', ...url.apres])));
    r.captures = await paire('captures', 'Captures', 'captures.cjs');
    r.interactions = await paire('interactions', 'Interactions', 'interactions.cjs');
    r.accessibilite = await paire('accessibilite', 'Accessibilité WCAG 2.2 (axe-core)', 'accessibilite.cjs');
    r.lighthouse = await paire('lighthouse', 'Lighthouse', 'lighthouse.cjs');
    // Les seuils lisent les rapports Lighthouse : sans Lighthouse (exempté), ils ne peuvent pas s'appliquer.
    r.seuils = exempte.seuils || r.lighthouse === 'exempte' ? 'exempte' : r.lighthouse && await etape('Seuils de qualité', 'seuils.cjs', [nom]);
    r.decision = await etape('Décision de livraison', 'decision.cjs', ['verifier', nom]);
    // Constat, hors verdict : code ancien avant/après (Modern Web Guidance, ~20 % des guides couverts).
    const fini = await etape('Modernité du code (constat, non bloquant)', 'modernite.cjs', [nom]);
    const lireM = (etat) => { try { return JSON.parse(fs.readFileSync(path.join(RACINE, 'references', nom, `modernite-${etat}.json`), 'utf8')); } catch { return null; } };
    const [mAvant, mApres] = [lireM('avant'), lireM('apres')];
    constats.modernite = fini && mAvant && mApres
      ? { avant: mAvant.total, apres: mApres.total, ajouts: require('./modernite.cjs').ajouts(mAvant, mApres), version: mApres.version }
      : { indisponible: true };
  }
  } finally {
    for (const s of Object.values(serveurs)) await s.fermer();
  }
  fs.mkdirSync(path.join(RACINE, 'references', nom), { recursive: true });
  // Le livrable, l'approbation, les tests ou l'entrée ont changé pendant les contrôles : rien de ce qui a
  // été mesuré ne porte sur un instantané unique.
  const deriveEnCours = ecartsManifeste(instantane, manifeste(RACINE, nom)).filter((k) => !(k === 'approbation' && !instantane.approbation));
  if (instantane.build && empreinteBuild() !== instantane.build) deriveEnCours.push('build (dist/)');
  if (deriveEnCours.length) manques.push({ piece: 'instantane', message: `${deriveEnCours.join(', ')} modifié(s) pendant la CI : les preuves ne portent pas sur un instantané unique.`, action: 'Relancer la CI sans modifier le travail pendant son exécution.' });
  const ecrireCi = () => {
    const passe = verdict(r, manques);
    fs.writeFileSync(path.join(RACINE, 'references', nom, 'ci.json'), JSON.stringify({
      nom, commit, execution: EXECUTION, date: new Date().toISOString(), type: typeProjet(RACINE, nom), passe, manifeste: instantane,
      manques, exemptions: exempte, etapes: r,
      statuts: aSortie ? statuts(r, attenduesLivraison(RACINE, nom)) : statuts(r, ['logique']), echecs: echecs(r, manques, environnement), constats,
    }, null, 2));
    return passe;
  };
  ecrireCi();
  // La page de comparaison lit ci.json : elle est produite après son écriture, sinon elle montre la
  // série précédente. Elle fait partie du livrable : son échec fait échouer la livraison, et ci.json
  // est réécrit avec ce résultat.
  if (pret && aSortie) {
    r.comparaison = await etape('Page de comparaison', 'comparaison.cjs', [nom]);
    if (!r.comparaison) console.log(`\n✗ La page de comparaison n'a pas pu être produite : la livraison ${nom} est refusée.`);
  }
  const passe = ecrireCi();
  const st = aSortie ? statuts(r, attenduesLivraison(RACINE, nom)) : statuts(r, ['logique']);
  console.log(`\nStatuts de ${nom} : ${Object.entries(st).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  if (!passe) {
    toutPasse = false;
    console.log(`\n✗ ${nom} refusé :`);
    const liste = echecs(r, manques, environnement).map((e) => ({ ...e, action: e.action.replace(/<nom>/g, nom) }));
    for (const e of liste) console.log(`  [${e.categorie}] ${e.etape} — ${e.message}\n    → ${e.action}`);
    detailsEchecs.push(...liste.map((e) => `- **${nom}** · ${e.categorie} · ${e.etape} : ${e.message} → ${e.action}`));
  }
  lignes.push(`| ${nom} | ${COLONNES.map((c) => (c === 'pieces' ? ok(manques.length === 0) : ok(r[c]))).join(' | ')} |`);
}

const resume = `## Contrôles de l'atelier${commit ? ` · ${commit}` : ''}\n\n${lignes.join('\n')}\n\n${toutPasse ? 'Tout passe.' : `Refusé :\n\n${detailsEchecs.join('\n')}`}\n`;
console.log(`\n${resume}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resume);
process.exit(toutPasse ? 0 : 1);
})().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
