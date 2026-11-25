#!/usr/bin/env node
// Preuve que le test de logique bloque les vraies régressions.
// Usage : node outils/preuve-regressions.cjs <nom>
//
// Lit tests/<nom>/regressions.cjs : une liste de régressions volontaires.
//   module.exports = [
//     { description: 'le champ email est renommé', cote: 'apres',
//       appliquer(dossier, { modifier }) { modifier('index.html', (t) => t.replace('name="email"', 'name="courriel"')); } },
//     { description: 'un formulaire incomplet est accepté', cote: 'les-deux', appliquer(…) {…} },
//   ];
//   cote 'apres'    : la régression est injectée dans une copie de sorties/<nom> seulement ;
//   cote 'les-deux' : dans des copies de l'entrée ET de la sortie (même bogue des deux côtés :
//                     seule une attente explicite peut l'attraper).
// Création / inspiration (pas d'original) : chaque régression est injectée dans la copie de la sortie
// seulement, et seules les attentes peuvent la bloquer ; « les-deux » revient alors à « apres ».
// Pour chaque régression, outils/logique.cjs doit ÉCHOUER. Si l'une passe, la preuve échoue (code 2) :
// le scénario ne protège pas ce parcours et doit être renforcé.
// Les copies sont faites dans un dossier temporaire : entrees/ et sorties/ ne sont jamais touchés.
// Application avec serveur (API, base de données) : regressions.cjs peut exporter en plus
//   module.exports.servir = async (dossierCopie) => ({ url, fermer })
// qui construit et lance la copie ; sinon, le serveur statique de commun.cjs est utilisé.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { RACINE, lireArguments, arreter, servir, dossierDe, sansOriginal } = require('./commun.cjs');

function lancerLogique(nom, urlAvant, urlApres) {
  return new Promise((ok) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'logique.cjs'), nom, ...(urlAvant ? ['--url-avant', urlAvant] : []), '--url-apres', urlApres, '--sans-ecriture'], { cwd: RACINE });
    let sortie = '';
    p.stdout.on('data', (d) => { sortie += d; });
    p.stderr.on('data', (d) => { sortie += d; });
    p.on('close', (code) => ok({ code, sortie }));
  });
}

function copier(source, nomCopie, tmp) {
  const dest = path.join(tmp, nomCopie);
  fs.cpSync(source, dest, { recursive: true, dereference: true, filter: (s) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(s) });
  return dest;
}

const outilsModification = (dossier) => ({
  modifier(fichier, transformer) {
    const f = path.join(dossier, fichier);
    const avant = fs.readFileSync(f, 'utf8');
    const apres = transformer(avant);
    if (apres === avant) throw new Error(`la régression ne change rien dans ${fichier} : motif introuvable`);
    fs.writeFileSync(f, apres);
  },
});

(async () => {
  const { pos } = lireArguments();
  const [nom] = pos;
  if (!nom) arreter('usage : node outils/preuve-regressions.cjs <nom>');
  const fichier = path.join(RACINE, 'tests', nom, 'regressions.cjs');
  if (!fs.existsSync(fichier)) arreter(`tests/${nom}/regressions.cjs introuvable.`);
  if (!fs.existsSync(path.join(dossierDe(nom, 'apres'), 'index.html')) && !fs.existsSync(path.join(dossierDe(nom, 'apres'), 'atelier.json'))) {
    arreter(`sorties/${nom}/ n'existe pas encore : la preuve porte sur une livraison.`);
  }
  const regressions = require(fichier);
  const original = !sansOriginal(nom);
  console.log(`Preuve : ${regressions.length} régression(s) volontaire(s) sur ${nom}, chacune doit être bloquée.`);

  let passees = 0;
  const bilan = [];
  for (const [i, r] of regressions.entries()) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'regression-'));
    try {
      const avant = original ? copier(dossierDe(nom, 'avant'), 'avant', tmp) : null;
      const apres = copier(dossierDe(nom, 'apres'), 'apres', tmp);
      if (avant && r.cote === 'les-deux') r.appliquer(avant, outilsModification(avant));
      r.appliquer(apres, outilsModification(apres));
      const lancer = regressions.servir || servir;
      const sa = avant ? await lancer(avant) : null;
      const sb = await lancer(apres);
      const { code, sortie } = await lancerLogique(nom, sa && sa.url, sb.url);
      if (sa) await sa.fermer();
      await sb.fermer();
      const bloquee = code !== 0;
      if (!bloquee) passees++;
      const lignes = sortie.split('\n');
      const raison = (lignes.find((l) => /erreurs :/.test(l)) || lignes.find((l) => /^\s+\S/.test(l) && !/écart approuvé/.test(l)) || '').replace(/\s+/g, ' ').slice(0, 160);
      bilan.push({ description: r.description, cote: r.cote || 'apres', bloquee, raison: raison.trim() });
      console.log(`${bloquee ? '✓ bloquée' : '✗ PASSÉE '} ${i + 1}. ${r.description}${r.cote === 'les-deux' ? ' (des deux côtés)' : ''}${bloquee && raison ? `\n            ${raison.trim()}` : ''}`);
    } catch (e) {
      passees++;
      bilan.push({ description: r.description, cote: r.cote || 'apres', bloquee: false, raison: `erreur : ${e.message}` });
      console.log(`✗ ERREUR  ${i + 1}. ${r.description} : ${e.message}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  fs.mkdirSync(path.join(RACINE, 'references', nom), { recursive: true });
  fs.writeFileSync(path.join(RACINE, 'references', nom, 'preuve-regressions.json'), JSON.stringify({ nom, date: new Date().toISOString(), regressions: bilan }, null, 2));
  if (passees) { console.log(`✗ ${passees} régression(s) non bloquée(s) : renforcez les attentes de tests/${nom}/scenario.cjs.`); process.exit(2); }
  console.log(`✓ Les ${regressions.length} régressions sont bloquées.`);
})().catch((e) => arreter(e.message));
