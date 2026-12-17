#!/usr/bin/env node
// Test de non-régression de la logique métier, en deux contrôles :
//   1. ATTENTES : chaque version (avant ET après) doit respecter les comportements attendus
//      écrits dans le scénario (ex. « un formulaire incomplet est refusé »). Sans elles, deux
//      versions qui ont le même bogue passeraient la comparaison.
//   2. COMPARAISON : l'après donne exactement les mêmes observations que l'avant.
// Joue tests/<nom>/scenario.cjs sur entrees/<nom> (référence) puis sur sorties/<nom> s'il existe.
// Création et inspiration (pas d'interface d'origine, voir modeDe dans commun.cjs) : pas de
// référence ni de comparaison ; seules les ATTENTES sont vérifiées, sur la sortie (ou --url-apres,
// par exemple une variante du bac à sable). Le scénario est alors écrit d'après le brief.
// Usage : node outils/logique.cjs <nom> [--url-avant URL] [--url-apres URL] [--sans-ecriture] [--scenario FICHIER] [--resultat FICHIER]
//   --scenario : joue un autre fichier de scénario (ex. approbations/<nom>-scenario.cjs, le scénario approuvé).
//   --sans-ecriture : n'enregistre pas tests/<nom>/resultat-*.json (utilisé par preuve-regressions.cjs).
//   --resultat      : écrit le résultat structuré (contrat de outils/preuves.cjs) :
//     { statut, assertions: [{ cle, cote, message }], raison }
//     statut PASS             → code 0 : attentes respectées, logique identique ;
//            ASSERTION_FAILED → code 2 : une assertion nommée a échoué (attente, observation qui a
//                               changé, « dialogues », ou « scenario » si le scénario s'interrompt) ;
//            INFRA_ERROR      → code 3 : navigateur, serveur ou chargement de page en échec : rien vérifié ;
//            INVALID_EVIDENCE → code 4 : scénario absent, illisible ou sans attentes.
//   Seul ASSERTION_FAILED compte comme une régression détectée (outils/preuve-regressions.cjs).
//
// Format de tests/<nom>/scenario.cjs :
//   module.exports = {
//     description: 'ce que le scénario vérifie',
//     async scenario(page) {            // page Playwright, déjà chargée, taille bureau
//       await page.click('[onclick="startTrial()"]');
//       return { cle: valeur, ... };      // observations comparées entre avant et après
//     },
//     attentes: {                        // OBLIGATOIRE : les parcours critiques, écrits en clair
//       statut: "Merci de remplir…",      //   valeur attendue (comparée en JSON)
//       champs: (v) => v.every((x) => x === '') || 'les champs doivent être vidés',
//       dialogues: (d) => d.length === 2 || 'deux alertes attendues',  // clé spéciale : les dialogues
//     },                                  //   une fonction renvoie true, ou un message d'échec
//   };
// Les boîtes de dialogue (alert, confirm) sont acceptées et enregistrées automatiquement.
// Sélecteurs à utiliser : ceux que la refonte ne doit pas changer (ids, name, onclick, routes),
// jamais les classes ni les textes de mise en forme.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierDe, servir, modeDe, sansOriginal } = require('./commun.cjs');
const { STATUTS_PREUVE: S, CODES_SORTIE } = require('./preuves.cjs');

// Fin unique : affiche, écrit le résultat structuré si demandé, et sort avec le code du statut.
const { pos: POS, opts: OPTS } = lireArguments();
function terminer(statut, { assertions = [], raison = '' } = {}) {
  if (raison) console.log(`${statut === S.PASS ? '' : 'Erreur : '}${raison}`);
  if (OPTS.resultat && OPTS.resultat !== true) fs.writeFileSync(OPTS.resultat, JSON.stringify({ statut, assertions, raison, date: new Date().toISOString() }, null, 2));
  process.exit(CODES_SORTIE[statut]);
}
// Erreur d'infrastructure (navigateur, serveur, page qui ne se charge pas) : rien n'a été vérifié.
class ErreurInfra extends Error {}

async function jouer(url, scenario) {
  let navigateur;
  try { navigateur = await chromium.launch(); } catch (e) { throw new ErreurInfra(`navigateur : ${e.message.split('\n')[0]}`); }
  const page = await navigateur.newPage({ viewport: TAILLES.bureau });
  page.setDefaultTimeout(8000); // un élément introuvable doit échouer vite, pas au bout de 30 s
  const dialogues = [];
  const erreurs = [];
  page.on('dialog', async (d) => { dialogues.push(`${d.type()} : ${d.message()}`); await d.accept(); });
  page.on('pageerror', (e) => erreurs.push(e.message));
  try { await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }); } // chargement (CDN, polices) : 30 s ; recherche d'éléments : 8 s
  catch (e) { await navigateur.close(); throw new ErreurInfra(`page ${url} : ${e.message.split('\n')[0]}`); }
  // Coupe animations et transitions : un élément qui pulse en boucle n'est jamais « stable »
  // pour Playwright. Le mouvement ne fait pas partie de la logique métier testée ici.
  await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
  let observations;
  try { observations = await scenario.scenario(page); }
  catch (e) {
    // Le navigateur qui tombe en cours de route est une panne, pas un comportement de la page.
    if (/Target (page, context or browser )?(has been )?closed|Browser has been closed|browser has disconnected/i.test(e.message)) { await navigateur.close().catch(() => {}); throw new ErreurInfra(`navigateur fermé pendant le scénario : ${e.message.split('\n')[0]}`); }
    erreurs.push(`scénario interrompu : ${e.message.split('\n')[0]}`);
  }
  await navigateur.close();
  return { observations, dialogues, erreurs };
}

// Vérifie les attentes du scénario sur un résultat ; renvoie la liste des échecs.
function verifierAttentes(scenario, resultat, cote = 'apres') {
  const echecs = [];
  echecs.assertions = [];
  const echec = (cle, message) => { echecs.push(message); echecs.assertions.push({ cle, cote, message }); };
  const obs = resultat.observations || {};
  for (const [cle, attendu] of Object.entries(scenario.attentes || {})) {
    const valeur = cle === 'dialogues' && !(cle in obs) ? resultat.dialogues : obs[cle];
    if (typeof attendu === 'function') {
      let r;
      try { r = attendu(valeur, obs); } catch (e) { r = `exception : ${e.message}`; }
      if (r !== true) echec(cle, `${cle} : ${typeof r === 'string' ? r : 'attente non respectée'} (obtenu ${JSON.stringify(valeur)})`);
    } else if (JSON.stringify(valeur) !== JSON.stringify(attendu)) {
      echec(cle, `${cle} : attendu ${JSON.stringify(attendu)}, obtenu ${JSON.stringify(valeur)}`);
    }
  }
  return echecs;
}

// Création / inspiration : la sortie (ou la variante passée en --url-apres) doit respecter les attentes.
async function attentesSeules(nom, scenario, opts) {
  const nbAttentes = Object.keys(scenario.attentes).length;
  const sortie = dossierDe(nom, 'apres');
  const aSortie = opts['url-apres'] || ['index.html', 'atelier.json'].some((f) => fs.existsSync(path.join(sortie, f)));
  if (!aSortie) { console.log(`${modeDe(nom)} : pas encore de sorties/${nom} ; passez --url-apres pour vérifier une variante.`); return terminer(S.PASS); }
  const apres = await lancer(nom, 'apres', opts['url-apres'], scenario);
  if (!opts['sans-ecriture']) fs.writeFileSync(path.join(RACINE, 'tests', nom, 'resultat-apres.json'), JSON.stringify(apres, null, 2));
  const echecs = verifierAttentes(scenario, apres);
  const assertions = [...echecs.assertions, ...apres.erreurs.map((m) => ({ cle: 'scenario', cote: 'apres', message: m }))];
  if (!assertions.length) {
    console.log(`apres : ✓ ${nbAttentes} attente(s) respectée(s) (${modeDe(nom)} : pas d'original à comparer)`);
    return terminer(S.PASS);
  }
  console.log('apres : ✗ ATTENTES NON RESPECTÉES');
  if (apres.erreurs.length) console.log('  erreurs : ' + apres.erreurs.join(' ; '));
  echecs.forEach((e) => console.log('  ' + e));
  return terminer(S.ASSERTION_FAILED, { assertions });
}

async function lancer(nom, etat, url, scenario) {
  let serveur = null;
  if (!url) { serveur = await servir(dossierDe(nom, etat)); url = serveur.url; }
  try { return await jouer(url, scenario); } finally { if (serveur) await serveur.fermer(); }
}

(async () => {
  const pos = POS; const opts = OPTS;
  const [nom] = pos;
  if (!nom) return terminer(S.INVALID_EVIDENCE, { raison: 'usage : node outils/logique.cjs <nom>' });
  const fichier = opts.scenario && opts.scenario !== true ? path.resolve(opts.scenario) : path.join(RACINE, 'tests', nom, 'scenario.cjs');
  if (!fs.existsSync(fichier)) return terminer(S.INVALID_EVIDENCE, { raison: `${path.relative(RACINE, fichier)} introuvable : l'agent l'écrit pendant l'audit.` });
  let scenario;
  try { scenario = require(fichier); } catch (e) { return terminer(S.INVALID_EVIDENCE, { raison: `${path.relative(RACINE, fichier)} illisible : ${e.message.split('\n')[0]}` }); }
  if (typeof scenario.scenario !== 'function') return terminer(S.INVALID_EVIDENCE, { raison: `${path.relative(RACINE, fichier)} : « scenario(page) » doit être une fonction.` });
  // Aucune validation métier sans assertion vérifiable : le bloc « attentes » est obligatoire partout.
  const nbAttentes = scenario.attentes && typeof scenario.attentes === 'object' ? Object.keys(scenario.attentes).length : 0;
  if (!nbAttentes) return terminer(S.INVALID_EVIDENCE, { raison: `${path.relative(RACINE, fichier)} n'a pas de bloc « attentes » : écrivez en clair les parcours critiques (ex. « un formulaire incomplet est refusé »). Sans elles, deux versions qui ont le même bogue passeraient.` });
  const nonVerifiables = Object.entries(scenario.attentes).filter(([, v]) => v === undefined).map(([k]) => k);
  if (nonVerifiables.length) return terminer(S.INVALID_EVIDENCE, { raison: `attente(s) sans valeur ni fonction : ${nonVerifiables.join(', ')}.` });

  console.log(`Scénario : ${scenario.description || nom}`);
  if (sansOriginal(nom)) return attentesSeules(nom, scenario, opts);
  const avant = await lancer(nom, 'avant', opts['url-avant'], scenario);
  if (!opts['sans-ecriture']) fs.writeFileSync(path.join(RACINE, 'tests', nom, 'resultat-avant.json'), JSON.stringify(avant, null, 2));
  // Côté original : un échec est une vraie détection quand la régression y est injectée (« les-deux ») ;
  // hors preuve, il signale un scénario à corriger. Dans les deux cas, ce n'est pas un succès.
  const echecsAvant = verifierAttentes(scenario, avant, 'avant');
  const assertionsAvant = [...echecsAvant.assertions, ...avant.erreurs.map((m) => ({ cle: 'scenario', cote: 'avant', message: m }))];
  if (assertionsAvant.length) {
    console.log('avant : ✗ l\'original ne respecte pas les attentes ou le scénario s\'y interrompt :');
    assertionsAvant.forEach((a) => console.log('  ' + a.message));
    console.log(`  → corrigez tests/${nom}/scenario.cjs (ou signalez le bogue de l'original) avant de comparer.`);
    return terminer(S.ASSERTION_FAILED, { assertions: assertionsAvant });
  }
  console.log(`avant : ✓ référence enregistrée, ${nbAttentes} attente(s) respectée(s)`);

  const aSortie = opts['url-apres'] || ['index.html', 'atelier.json'].some((f) => fs.existsSync(path.join(dossierDe(nom, 'apres'), f)));
  if (!aSortie) { console.log('apres : pas encore de sorties/' + nom + ', seule la référence est enregistrée.'); return terminer(S.PASS); }

  const apres = await lancer(nom, 'apres', opts['url-apres'], scenario);
  if (!opts['sans-ecriture']) fs.writeFileSync(path.join(RACINE, 'tests', nom, 'resultat-apres.json'), JSON.stringify(apres, null, 2));

  const echecsApres = verifierAttentes(scenario, apres);
  if (echecsApres.length) {
    console.log('apres : ✗ ATTENTES NON RESPECTÉES');
    echecsApres.forEach((e) => console.log('  ' + e));
  }
  // Écarts approuvés par l'utilisateur (approbations/<nom>.json → exceptions) : non comparés, attentes toujours vérifiées.
  let exceptions = [];
  try { exceptions = JSON.parse(fs.readFileSync(path.join(RACINE, 'approbations', `${nom}.json`), 'utf8')).exceptions || []; } catch { /* pas d'approbation */ }
  const exclues = new Set(exceptions.map((e) => e.observation));
  const oa = { ...(avant.observations || {}), dialogues: avant.dialogues };
  const ob = { ...(apres.observations || {}), dialogues: apres.dialogues };
  const ecarts = [...new Set([...Object.keys(oa), ...Object.keys(ob)])].filter((k) => JSON.stringify(oa[k]) !== JSON.stringify(ob[k]));
  const approuves = ecarts.filter((k) => exclues.has(k));
  const nonApprouves = ecarts.filter((k) => !exclues.has(k));
  approuves.forEach((k) => console.log(`  écart approuvé « ${k} » : ${exceptions.find((e) => e.observation === k).raison}`));

  const assertions = [
    ...echecsApres.assertions,
    ...nonApprouves.map((k) => ({ cle: k, cote: 'apres', message: `${k} : avant ${JSON.stringify(oa[k])} → après ${JSON.stringify(ob[k])}` })),
    ...apres.erreurs.map((m) => ({ cle: 'scenario', cote: 'apres', message: m })),
  ];
  if (!assertions.length) {
    console.log(`apres : ✓ logique métier identique${approuves.length ? ` (hors ${approuves.length} écart(s) approuvé(s))` : ''}, ${nbAttentes} attente(s) respectée(s)`);
    return terminer(S.PASS);
  }
  if (nonApprouves.length || apres.erreurs.length) console.log('apres : ✗ LA LOGIQUE MÉTIER A CHANGÉ');
  if (apres.erreurs.length) console.log('  erreurs : ' + apres.erreurs.join(' ; '));
  nonApprouves.forEach((k) => console.log(`  ${k} : avant ${JSON.stringify(oa[k])} → après ${JSON.stringify(ob[k])}`));
  return terminer(S.ASSERTION_FAILED, { assertions });
})().catch((e) => terminer(S.INFRA_ERROR, { raison: e instanceof ErreurInfra ? e.message : `erreur inattendue : ${e.message.split('\n')[0]}` }));
