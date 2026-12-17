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
// Chaque régression nomme l'assertion qui doit l'attraper : detectePar (clé d'attente, d'observation,
// « dialogues », ou « scenario » si le scénario s'interrompt), une chaîne ou une liste.
// Règles vérifiées avant tout lancement (outils/preuves.cjs › validerRegressions) : au moins 4
// régressions, descriptions distinctes, au moins 2 assertions visées, et en refonte une « les-deux ».
//
// Contrat de preuve (outils/preuves.cjs) :
//   1. CONTRÔLE : les copies NON mutées passent (statut PASS). Sinon rien ne peut être prouvé : échec.
//   2. Pour chaque régression, logique.cjs --resultat doit rendre ASSERTION_FAILED sur l'une des
//      assertions annoncées. PASS = régression non attrapée ; INFRA_ERROR, TIMEOUT ou INVALID_EVIDENCE =
//      rien n'a été vérifié. Dans ces cas, la preuve échoue : un simple échec de processus ne prouve rien.
//   3. Deux régressions qui produisent exactement les mêmes fichiers sont refusées (doublon).
// Délai par exécution : ATELIER_DELAI_PREUVE secondes (180 par défaut), au-delà : TIMEOUT.
// Écrit references/<nom>/preuve-regressions.json avec le statut de chaque exécution et le manifeste
// de l'instantané prouvé (outils/decision.cjs refuse une preuve qui porte sur un autre livrable).
// Les copies sont faites dans un dossier temporaire : entrees/ et sorties/ ne sont jamais touchés.
// Application avec serveur (API, base de données) : regressions.cjs peut exporter en plus
//   module.exports.servir = async (dossierCopie) => ({ url, fermer })
// qui construit et lance la copie ; sinon, le serveur statique de commun.cjs est utilisé.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { RACINE, lireArguments, arreter, servir, dossierDe, sansOriginal } = require('./commun.cjs');

const { STATUTS_PREUVE: S, lireResultat, validerRegressions, regressionBloquee, manifeste } = require('./preuves.cjs');
const crypto = require('crypto');
const DELAI = Number(process.env.ATELIER_DELAI_PREUVE || 180) * 1000;

// Lance logique.cjs avec un fichier de résultat ; renvoie le résultat structuré (jamais un simple code).
function lancerLogique(nom, urlAvant, urlApres, tmp) {
  const fichier = path.join(tmp, `resultat-${crypto.randomUUID()}.json`);
  return new Promise((ok) => {
    const p = spawn(process.execPath, [path.join(__dirname, 'logique.cjs'), nom, ...(urlAvant ? ['--url-avant', urlAvant] : []), '--url-apres', urlApres, '--sans-ecriture', '--resultat', fichier], { cwd: RACINE });
    let sortie = '';
    let expire = false;
    const minuteur = setTimeout(() => { expire = true; p.kill('SIGKILL'); }, DELAI);
    p.stdout.on('data', (d) => { sortie += d; });
    p.stderr.on('data', (d) => { sortie += d; });
    p.on('error', (e) => { clearTimeout(minuteur); ok({ statut: S.INFRA_ERROR, assertions: [], raison: `logique.cjs n'a pas démarré : ${e.message}`, sortie }); });
    p.on('close', () => {
      clearTimeout(minuteur);
      if (expire) return ok({ statut: S.TIMEOUT, assertions: [], raison: `délai de ${DELAI / 1000} s dépassé`, sortie });
      ok({ ...lireResultat(fichier), sortie });
    });
  });
}
// Empreinte du contenu des copies (pour refuser deux mutations identiques).
function empreinteCopies(...dossiers) {
  const { empreintes } = require('./commun.cjs');
  return crypto.createHash('sha256').update(dossiers.filter(Boolean).map((d) => empreintes(d, []).empreinte).join(':')).digest('hex');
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
  let regressions;
  try { regressions = require(fichier); } catch (e) { arreter(`tests/${nom}/regressions.cjs illisible : ${e.message.split('\n')[0]}`); }
  const original = !sansOriginal(nom);
  const invalides = validerRegressions(regressions, { original });
  if (invalides.length) {
    console.log(`✗ tests/${nom}/regressions.cjs ne permet pas une preuve (${S.INVALID_EVIDENCE}) :`);
    invalides.forEach((e) => console.log('  ' + e));
    process.exit(2);
  }
  const instantane = manifeste(RACINE, nom);
  const lancerServeur = regressions.servir || servir;
  // Exécute une version (copies mutées ou non) et renvoie le résultat structuré.
  async function executer(tmp, avant, apres) {
    let sa = null; let sb = null;
    try {
      sa = avant ? await lancerServeur(avant) : null;
      sb = await lancerServeur(apres);
    } catch (e) {
      if (sa) await sa.fermer();
      return { statut: S.INFRA_ERROR, assertions: [], raison: `serveur : ${e.message}` };
    }
    try { return await lancerLogique(nom, sa && sa.url, sb.url, tmp); }
    finally { if (sa) await sa.fermer(); await sb.fermer(); }
  }
  const ecrireRapport = (contenu) => {
    fs.mkdirSync(path.join(RACINE, 'references', nom), { recursive: true });
    fs.writeFileSync(path.join(RACINE, 'references', nom, 'preuve-regressions.json'), JSON.stringify({ nom, date: new Date().toISOString(), manifeste: instantane, ...contenu }, null, 2));
  };

  // 1. Contrôle non muté : sans lui, une détection ne prouve rien.
  const tmpControle = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-'));
  let controle;
  try {
    const avant = original ? copier(dossierDe(nom, 'avant'), 'avant', tmpControle) : null;
    const apres = copier(dossierDe(nom, 'apres'), 'apres', tmpControle);
    controle = await executer(tmpControle, avant, apres);
  } finally { fs.rmSync(tmpControle, { recursive: true, force: true }); }
  const { sortie: _s, ...controleSansJournal } = controle;
  if (controle.statut !== S.PASS) {
    console.log(`✗ Contrôle non muté : ${controle.statut}${controle.raison ? ` (${controle.raison})` : ''}${controle.assertions.length ? ` — ${controle.assertions.map((a) => a.message).join(' ; ')}` : ''}`);
    console.log('  Aucune régression ne peut être prouvée tant que la version intacte ne passe pas.');
    ecrireRapport({ controle: controleSansJournal, regressions: [] });
    process.exit(2);
  }
  console.log(`✓ Contrôle non muté : PASS. Preuve : ${regressions.length} régression(s) volontaire(s) sur ${nom}, chacune doit être attrapée par l'assertion annoncée.`);

  // 2. Chaque mutation.
  let nonBloquees = 0;
  const bilan = [];
  const vues = new Map();
  for (const [i, r] of regressions.entries()) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'regression-'));
    const cote = original && r.cote === 'les-deux' ? 'les-deux' : 'apres';
    let mute;
    try {
      const avant = original ? copier(dossierDe(nom, 'avant'), 'avant', tmp) : null;
      const apres = copier(dossierDe(nom, 'apres'), 'apres', tmp);
      if (avant && cote === 'les-deux') r.appliquer(avant, outilsModification(avant));
      r.appliquer(apres, outilsModification(apres));
      const contenu = empreinteCopies(avant, apres);
      if (vues.has(contenu)) mute = { statut: S.INVALID_EVIDENCE, assertions: [], raison: `mutation identique à la régression ${vues.get(contenu) + 1}` };
      else { vues.set(contenu, i); mute = await executer(tmp, avant, apres); }
    } catch (e) {
      mute = { statut: S.INVALID_EVIDENCE, assertions: [], raison: `la régression ne s'applique pas : ${e.message}` };
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    const { bloquee, raison } = regressionBloquee(controle, mute, r.detectePar);
    if (!bloquee) nonBloquees++;
    bilan.push({ description: r.description, cote, detectePar: [].concat(r.detectePar), statut: mute.statut, assertions: mute.assertions.map((a) => a.cle), bloquee, raison });
    console.log(`${bloquee ? '✓ bloquée' : `✗ ${mute.statut === S.PASS ? 'PASSÉE' : mute.statut}`} ${i + 1}. ${r.description}${cote === 'les-deux' ? ' (des deux côtés)' : ''}\n            ${raison}`);
  }
  ecrireRapport({ controle: controleSansJournal, regressions: bilan });
  if (nonBloquees) { console.log(`✗ ${nonBloquees} régression(s) non prouvée(s) bloquée(s) : voir les raisons ci-dessus (renforcer tests/${nom}/scenario.cjs, corriger detectePar, ou réparer l'environnement).`); process.exit(2); }
  console.log(`✓ Les ${regressions.length} régressions sont bloquées, chacune par l'assertion annoncée.`);
})().catch((e) => arreter(e.message));
