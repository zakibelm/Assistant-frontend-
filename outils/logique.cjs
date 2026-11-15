#!/usr/bin/env node
// Test de non-régression de la logique métier.
// Joue tests/<nom>/scenario.cjs sur entrees/<nom> (référence) puis sur sorties/<nom> s'il existe,
// et vérifie que les deux donnent exactement les mêmes observations.
// Usage : node outils/logique.cjs <nom> [--url-avant URL] [--url-apres URL]
//
// Format de tests/<nom>/scenario.cjs :
//   module.exports = {
//     description: 'ce que le scénario vérifie',
//     async scenario(page) {            // page Playwright, déjà chargée, taille bureau
//       await page.click('[onclick="startTrial()"]');
//       return { cle: valeur, ... };      // observations comparées entre avant et après
//     },
//   };
// Les boîtes de dialogue (alert, confirm) sont acceptées et enregistrées automatiquement.
// Sélecteurs à utiliser : ceux que la refonte ne doit pas changer (ids, name, onclick, routes),
// jamais les classes ni les textes de mise en forme.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierDe, arreter, servir } = require('./commun.cjs');

async function jouer(url, scenario) {
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: TAILLES.bureau });
  const dialogues = [];
  const erreurs = [];
  page.on('dialog', async (d) => { dialogues.push(`${d.type()} : ${d.message()}`); await d.accept(); });
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  // Coupe animations et transitions : un élément qui pulse en boucle n'est jamais « stable »
  // pour Playwright. Le mouvement ne fait pas partie de la logique métier testée ici.
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
  let observations;
  try { observations = await scenario.scenario(page); }
  catch (e) { erreurs.push(`scénario interrompu : ${e.message.split('\n')[0]}`); }
  await navigateur.close();
  return { observations, dialogues, erreurs };
}

async function lancer(nom, etat, url, scenario) {
  let serveur = null;
  if (!url) { serveur = await servir(dossierDe(nom, etat)); url = serveur.url; }
  try { return await jouer(url, scenario); } finally { if (serveur) await serveur.fermer(); }
}

(async () => {
  const { pos, opts } = lireArguments();
  const [nom] = pos;
  if (!nom) arreter('usage : node outils/logique.cjs <nom>');
  const fichier = path.join(RACINE, 'tests', nom, 'scenario.cjs');
  if (!fs.existsSync(fichier)) arreter(`${path.relative(RACINE, fichier)} introuvable : l'agent l'écrit pendant l'audit.`);
  const scenario = require(fichier);

  console.log(`Scénario : ${scenario.description || nom}`);
  const avant = await lancer(nom, 'avant', opts['url-avant'], scenario);
  fs.writeFileSync(path.join(RACINE, 'tests', nom, 'resultat-avant.json'), JSON.stringify(avant, null, 2));
  if (avant.erreurs.length) {
    console.log(`avant : ✗ ${avant.erreurs.join(' ; ')}`);
    arreter('le scénario échoue déjà sur l\'interface d\'origine : corrigez tests/' + nom + '/scenario.cjs avant de comparer.');
  }
  console.log('avant : ✓ référence enregistrée');

  const aSortie = opts['url-apres'] || fs.existsSync(path.join(dossierDe(nom, 'apres'), 'index.html'));
  if (!aSortie) { console.log('apres : pas encore de sorties/' + nom + ', seule la référence est enregistrée.'); return; }

  const apres = await lancer(nom, 'apres', opts['url-apres'], scenario);
  fs.writeFileSync(path.join(RACINE, 'tests', nom, 'resultat-apres.json'), JSON.stringify(apres, null, 2));

  const a = JSON.stringify({ o: avant.observations, d: avant.dialogues });
  const b = JSON.stringify({ o: apres.observations, d: apres.dialogues });
  if (a === b && !apres.erreurs.length) { console.log('apres : ✓ logique métier identique'); return; }

  console.log('apres : ✗ LA LOGIQUE MÉTIER A CHANGÉ');
  if (apres.erreurs.length) console.log('  erreurs : ' + apres.erreurs.join(' ; '));
  const oa = avant.observations || {}; const ob = apres.observations || {};
  for (const k of new Set([...Object.keys(oa), ...Object.keys(ob)])) {
    if (JSON.stringify(oa[k]) !== JSON.stringify(ob[k])) console.log(`  ${k} : avant ${JSON.stringify(oa[k])} → après ${JSON.stringify(ob[k])}`);
  }
  if (JSON.stringify(avant.dialogues) !== JSON.stringify(apres.dialogues)) console.log(`  dialogues : ${JSON.stringify(avant.dialogues)} → ${JSON.stringify(apres.dialogues)}`);
  process.exit(2);
})().catch((e) => arreter(e.message));
