#!/usr/bin/env node
// Rejoue tous les contrôles de l'atelier, pour chaque interface qui a un scénario (tests/<nom>/).
// Usage : node outils/ci.cjs [nom…]    (sans nom : toutes les interfaces)
//
// Pour chaque interface :
//   - toujours : test de logique (attentes + comparaison si une sortie existe) ;
//   - si sorties/<nom>/ existe (une livraison) :
//       approbation liée à la variante et sources intactes, preuve que les régressions volontaires
//       sont bloquées, captures, interactions, accessibilité WCAG 2.2 (axe-core) et Lighthouse avant ET après (refaits dans le même
//       environnement pour être comparables), seuils de qualité, décision de livraison enregistrée,
//       page de comparaison.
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

const noms = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(path.join(RACINE, 'tests')).filter((n) => fs.existsSync(path.join(RACINE, 'tests', n, 'scenario.cjs'))).sort();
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

const COLONNES = ['logique', 'approbation', 'regressions', 'captures', 'interactions', 'accessibilite', 'lighthouse', 'seuils', 'decision'];
const lignes = [`| Interface | ${COLONNES.join(' | ')} |`, `| --- |${COLONNES.map(() => ' --- |').join('')}`];
let toutPasse = true;
const ok = (b) => (b === undefined ? '—' : b ? '✓' : '✗');

(async () => {
for (const nom of noms) {
  console.log(`\n══════ ${nom} ══════`);
  const sortie = path.join(RACINE, 'sorties', nom);
  const aSortie = fs.existsSync(path.join(sortie, 'index.html')) || fs.existsSync(path.join(sortie, 'atelier.json'));
  // Serveurs fournis par l'interface (facultatif).
  const fichierServeur = path.join(RACINE, 'tests', nom, 'serveur.cjs');
  const serveurs = {};
  const url = { avant: [], apres: [] };
  if (fs.existsSync(fichierServeur)) {
    const { servir } = require(fichierServeur);
    console.log(`\n▶ Serveurs de l'interface (tests/${nom}/serveur.cjs)`);
    serveurs.avant = await servir(path.join(RACINE, 'entrees', nom));
    if (aSortie) serveurs.apres = await servir(sortie);
    for (const etat of Object.keys(serveurs)) { url[etat] = ['--url', serveurs[etat].url]; console.log(`  ${etat} : ${serveurs[etat].url}`); }
  }
  const urlLogique = [...(serveurs.avant ? ['--url-avant', serveurs.avant.url] : []), ...(serveurs.apres ? ['--url-apres', serveurs.apres.url] : [])];
  const r = {};
  try {
  r.logique = await etape('Logique métier', 'logique.cjs', [nom, ...urlLogique]);
  if (aSortie) {
    r.approbation = await etape('Approbation liée à la variante', 'approbation.cjs', ['verifier', nom]);
    if (fs.existsSync(path.join(RACINE, 'tests', nom, 'regressions.cjs'))) r.regressions = await etape('Preuve : les régressions sont bloquées', 'preuve-regressions.cjs', [nom]);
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
  const passe = Object.values(r).every(Boolean);
  if (!passe) toutPasse = false;
  fs.mkdirSync(path.join(RACINE, 'references', nom), { recursive: true });
  fs.writeFileSync(path.join(RACINE, 'references', nom, 'ci.json'), JSON.stringify({ nom, commit, date: new Date().toISOString(), passe, etapes: r }, null, 2));
  // La page de comparaison lit ci.json : elle est produite après son écriture, sinon elle montre la série précédente.
  if (aSortie) await etape('Page de comparaison', 'comparaison.cjs', [nom]);
  lignes.push(`| ${nom} | ${COLONNES.map((c) => ok(r[c])).join(' | ')} |`);
}

const resume = `## Contrôles de l'atelier${commit ? ` · ${commit}` : ''}\n\n${lignes.join('\n')}\n\n${toutPasse ? 'Tout passe.' : 'Au moins un contrôle échoue : voir le journal de l\'étape.'}\n`;
console.log(`\n${resume}`);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, resume);
process.exit(toutPasse ? 0 : 1);
})().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
