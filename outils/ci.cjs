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
// Écrit references/<nom>/ci.json (statut de chaque étape, commit) et un résumé dans
// $GITHUB_STEP_SUMMARY quand il tourne dans GitHub Actions. Code de sortie : 0 si tout passe, 1 sinon.
const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');
const { RACINE } = require('./commun.cjs');
const { projets, manquants, verdict, aLivrable } = require('./verdict.cjs');
const { verifierBrancheCI } = require('./garde-fous.cjs');

const noms = process.argv.slice(2).length ? process.argv.slice(2) : projets(RACINE);
let commit = null;
try { commit = execSync('git rev-parse --short HEAD', { cwd: RACINE }).toString().trim(); } catch { /* hors git */ }

// Asynchrone obligatoirement : un serveur fourni par tests/<nom>/serveur.cjs tourne dans ce même
// processus (frontal HTTP). Un spawnSync gèlerait sa boucle d'événements et chaque page expirerait.
function etape(titre, script, args) {
  console.log(`\n▶ ${titre}`);
  return new Promise((ok) => {
    const enfant = spawn(process.execPath, [path.join(RACINE, 'outils', script), ...args], { cwd: RACINE, stdio: 'inherit' });
    enfant.on('error', () => ok(false));
    enfant.on('close', (code) => ok(code === 0));
  });
}

const COLONNES = ['pieces', 'logique', 'approbation', 'regressions', 'captures', 'interactions', 'accessibilite', 'lighthouse', 'seuils', 'decision', 'comparaison'];
const lignes = [`| Interface | ${COLONNES.join(' | ')} |`, `| --- |${COLONNES.map(() => ' --- |').join('')}`];
let toutPasse = true;
const ok = (b) => (b === undefined ? '—' : b ? '✓' : '✗');

(async () => {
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
  console.log(`\n══════ ${nom} ══════`);
  const sortie = path.join(RACINE, 'sorties', nom);
  const aSortie = aLivrable(RACINE, nom);
  const manques = manquants(RACINE, nom);
  for (const m of manques) console.log(`\n✗ Pièce obligatoire manquante (${m.piece}) : ${m.message}\n  → ${m.action}`);
  const sansScenario = manques.some((m) => m.piece === 'scenario');
  // Serveurs fournis par l'interface (facultatif).
  const fichierServeur = path.join(RACINE, 'tests', nom, 'serveur.cjs');
  const serveurs = {};
  const url = { avant: [], apres: [] };
  if (!sansScenario && fs.existsSync(fichierServeur)) {
    const { servir } = require(fichierServeur);
    console.log(`\n▶ Serveurs de l'interface (tests/${nom}/serveur.cjs)`);
    serveurs.avant = await servir(path.join(RACINE, 'entrees', nom));
    if (aSortie) serveurs.apres = await servir(sortie);
    for (const etat of Object.keys(serveurs)) { url[etat] = ['--url', serveurs[etat].url]; console.log(`  ${etat} : ${serveurs[etat].url}`); }
  }
  const urlLogique = [...(serveurs.avant ? ['--url-avant', serveurs.avant.url] : []), ...(serveurs.apres ? ['--url-apres', serveurs.apres.url] : [])];
  const r = {};
  try {
  // Sans scénario, rien ne peut être vérifié : aucune étape n'est lancée et l'interface échoue.
  if (!sansScenario) r.logique = await etape('Logique métier', 'logique.cjs', [nom, ...urlLogique]);
  // Le scénario approuvé (copié par approbation.cjs) doit passer aussi : le scénario courant peut être
  // renforcé après la validation, pas affaibli.
  const scenarioApprouve = path.join(RACINE, 'approbations', `${nom}-scenario.cjs`);
  if (!sansScenario && fs.existsSync(scenarioApprouve)) {
    r.logique = (await etape('Logique métier (scénario approuvé)', 'logique.cjs', [nom, '--scenario', scenarioApprouve, '--sans-ecriture', ...urlLogique])) && r.logique;
  }
  if (!sansScenario && aSortie) {
    r.approbation = await etape('Approbation liée à la variante', 'approbation.cjs', ['verifier', nom]);
    // Obligatoire pour une livraison : son absence est un manque (voir verdict.cjs), jamais une étape sautée.
    r.regressions = fs.existsSync(path.join(RACINE, 'tests', nom, 'regressions.cjs')) && await etape('Preuve : les régressions sont bloquées', 'preuve-regressions.cjs', [nom]);
    r.captures = (await etape('Captures avant', 'captures.cjs', [nom, 'avant', ...url.avant])) & await etape('Captures après', 'captures.cjs', [nom, 'apres', ...url.apres]);
    r.interactions = (await etape('Interactions avant', 'interactions.cjs', [nom, 'avant', ...url.avant])) & await etape('Interactions après', 'interactions.cjs', [nom, 'apres', ...url.apres]);
    r.accessibilite = (await etape('Accessibilité WCAG 2.2 avant (axe-core)', 'accessibilite.cjs', [nom, 'avant', ...url.avant])) & await etape('Accessibilité WCAG 2.2 après (axe-core)', 'accessibilite.cjs', [nom, 'apres', ...url.apres]);
    r.lighthouse = (await etape('Lighthouse avant', 'lighthouse.cjs', [nom, 'avant', ...url.avant])) & await etape('Lighthouse après', 'lighthouse.cjs', [nom, 'apres', ...url.apres]);
    for (const k of ['captures', 'interactions', 'accessibilite', 'lighthouse']) r[k] = !!r[k];
    r.seuils = r.lighthouse && await etape('Seuils de qualité', 'seuils.cjs', [nom]);
    r.decision = await etape('Décision de livraison', 'decision.cjs', ['verifier', nom]);
  }
  } finally {
    for (const s of Object.values(serveurs)) await s.fermer();
  }
  fs.mkdirSync(path.join(RACINE, 'references', nom), { recursive: true });
  const ecrireCi = () => {
    const passe = verdict(r, manques);
    fs.writeFileSync(path.join(RACINE, 'references', nom, 'ci.json'), JSON.stringify({ nom, commit, date: new Date().toISOString(), passe, manques, etapes: r }, null, 2));
    return passe;
  };
  ecrireCi();
  // La page de comparaison lit ci.json : elle est produite après son écriture, sinon elle montre la
  // série précédente. Elle fait partie du livrable : son échec fait échouer la livraison, et ci.json
  // est réécrit avec ce résultat.
  if (!sansScenario && aSortie) {
    r.comparaison = await etape('Page de comparaison', 'comparaison.cjs', [nom]);
    if (!r.comparaison) console.log(`\n✗ La page de comparaison n'a pas pu être produite : la livraison ${nom} est refusée.`);
  }
  const passe = ecrireCi();
  if (!passe) toutPasse = false;
  lignes.push(`| ${nom} | ${COLONNES.map((c) => (c === 'pieces' ? ok(manques.length === 0) : ok(r[c]))).join(' | ')} |`);
}

const resume = `## Contrôles de l'atelier${commit ? ` · ${commit}` : ''}\n\n${lignes.join('\n')}\n\n${toutPasse ? 'Tout passe.' : 'Au moins un contrôle échoue : voir le journal de l\'étape.'}\n`;
console.log(`\n${resume}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resume);
process.exit(toutPasse ? 0 : 1);
})().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
