#!/usr/bin/env node
// Décision de livraison traçable : sorties/<nom>/decision.json relie, pour une livraison,
// la variante approuvée (et son empreinte), les contrôles passés et le verdict de relecture.
//
//   node outils/decision.cjs enregistrer <nom> --relecture <ship|fix|rebuild|recapture> [--tours 2]
//        [--note "…"]
//   node outils/decision.cjs verifier <nom>
//
// Chaîne de livraison (une seule direction, aucune preuve régénérée par la vérification) :
//   1. instantané  : outils/preuves.cjs › manifeste (livrable, approbation entière, tests, entrée) ;
//   2. CI          : outils/ci.cjs teste cet instantané et l'écrit dans ci.json avec son identifiant ;
//   3. preuves     : references/<nom>/preuve-regressions.json porte le même manifeste ;
//   4. décision    : « enregistrer » n'accepte qu'une CI et une preuve qui portent sur l'instantané
//                    ACTUEL, avec TOUS les contrôles attendus réussis (ou exemptés par écrit) ;
//   5. vérification: « verifier » recalcule l'instantané et le compare à celui de la décision.
// « enregistrer » exige aussi une approbation valide dont chaque exception a un auteur et une raison.
// « verifier » BLOQUE (code 2) si la décision manque ou est incomplète (empreintes absentes ou mal
// formées), si la relecture n'est pas « ship », ou si le livrable, l'approbation (variante, options,
// remarques, exceptions), les tests ou l'entrée ont changé depuis la décision.
const fs = require('fs');
const path = require('path');
const { spawnSync, execSync } = require('child_process');
const { RACINE, lireArguments, arreter, empreintes } = require('./commun.cjs');
const { manifeste, ecartsManifeste, ENGAGES, EMPREINTE } = require('./preuves.cjs');
const { attenduesLivraison } = require('./verdict.cjs');
const NOMS_ENGAGES = { livrable: 'le livrable sorties/<nom>/', approbation: 'l\'approbation (variante, options, remarques, exceptions)', tests: 'les tests tests/<nom>/ (scénario, régressions)', entree: 'l\'entrée entrees/<nom>/' };

// Fichiers de la sortie écrits APRÈS la décision : exclus de l'empreinte du livrable.
const HORS_LIVRABLE = ['decision.json', 'LIVRAISON.md'];

const DISPOSITIONS = ['ship', 'fix', 'rebuild', 'recapture'];
const lire = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

const { pos, opts } = lireArguments();
const [action, nom] = pos;
if (!action || !nom) arreter('usage : node outils/decision.cjs <enregistrer|verifier> <nom> …');
const fichier = path.join(RACINE, 'sorties', nom, 'decision.json');
const approbation = lire(path.join(RACINE, 'approbations', `${nom}.json`));

if (action === 'enregistrer') {
  const relecture = opts.relecture;
  if (!DISPOSITIONS.includes(relecture)) arreter(`--relecture doit valoir ${DISPOSITIONS.join(', ')} (mot exact rendu par impeccable-finish-reviewer).`);
  const verif = spawnSync(process.execPath, [path.join(__dirname, 'approbation.cjs'), 'verifier', nom], { cwd: RACINE, encoding: 'utf8' });
  if (verif.status !== 0) arreter(`approbation invalide : ${verif.stdout.trim()}`);
  const ci = lire(path.join(RACINE, 'references', nom, 'ci.json'));
  if (!ci) arreter(`aucun passage de outils/ci.cjs pour ${nom} : lancez \`node outils/ci.cjs ${nom}\` d'abord.`);
  // Une décision ne s'appuie que sur un passage complet : aucune pièce manquante, la logique vérifiée,
  // et chaque étape réussie ou exemptée par écrit (un ci.json sans étape, par ex. faute de scénario,
  // ne compte pas comme un succès).
  if (ci.manques && ci.manques.length) arreter(`le dernier passage de ci.cjs signale des pièces manquantes (${ci.manques.map((m) => m.piece).join(', ')}) : pas de décision de livraison possible.`);
  if (!ci.etapes || ci.etapes.logique !== true) arreter(`le dernier passage de ci.cjs n'a pas vérifié la logique de ${nom} : pas de décision de livraison possible.`);
  const { decision: _ignore, ...etapesHorsDecision } = ci.etapes;
  const echecs = Object.entries(etapesHorsDecision).filter(([, v]) => v !== true && v !== 'exempte').map(([k]) => k);
  if (echecs.length) arreter(`le dernier passage de ci.cjs a échoué (${echecs.join(', ')}) : pas de décision de livraison possible.`);
  // Inconnu = pas de livraison : un contrôle attendu qui n'a pas tourné n'est jamais compté comme réussi.
  const inconnus = Object.entries(ci.statuts || {}).filter(([k, v]) => v === 'INCONNU' && !['decision', 'comparaison'].includes(k)).map(([k]) => k);
  if (!ci.statuts) arreter(`le dernier passage de ci.cjs est antérieur aux statuts : relancez \`node outils/ci.cjs ${nom}\`.`);
  if (inconnus.length) arreter(`contrôle(s) attendu(s) sans résultat (INCONNU : ${inconnus.join(', ')}) : inconnu = pas de livraison.`);
  // Tous les contrôles attendus d'une livraison doivent figurer, réussis ou exemptés avec leur raison :
  // une CI qui en omet un ne vaut rien.
  const absents = attenduesLivraison(RACINE, nom).filter((k) => k !== 'decision')
    .filter((k) => !(ci.statuts[k] === 'RÉUSSI' || (ci.statuts[k] === 'SANS OBJET' && typeof ci.exemptions?.[k] === 'string')));
  if (absents.length) arreter(`le dernier passage de ci.cjs n'a pas réussi tous les contrôles attendus (${absents.map((k) => `${k} ${ci.statuts[k] || 'absent'}`).join(', ')}) : pas de décision de livraison possible.`);
  // La CI doit porter sur l'instantané actuel : sinon elle a testé autre chose que ce qu'on livre.
  const actuel = manifeste(RACINE, nom);
  const nonEngages = ENGAGES.filter((k) => !EMPREINTE.test(actuel[k] || ''));
  if (nonEngages.length) arreter(`rien à engager pour : ${nonEngages.map((k) => NOMS_ENGAGES[k].replace('<nom>', nom)).join(', ')} (absent) : pas de décision de livraison possible.`);
  if (typeof ci.date !== 'string' || Number.isNaN(Date.parse(ci.date))) arreter(`le dernier passage de ci.cjs n'a pas de date valide : relancez \`node outils/ci.cjs ${nom}\`.`);
  if (!ci.manifeste || typeof ci.execution !== 'string') arreter(`le dernier passage de ci.cjs n'a ni manifeste ni identifiant d'exécution : relancez \`node outils/ci.cjs ${nom}\`.`);
  const derive = ecartsManifeste(ci.manifeste, actuel);
  if (derive.length) arreter(`la CI ne porte pas sur l'instantané actuel : ${derive.map((k) => NOMS_ENGAGES[k].replace('<nom>', nom)).join(', ')} a/ont changé depuis. Relancez \`node outils/ci.cjs ${nom}\`.`);
  // La preuve des régressions doit porter sur ce même instantané, avec un contrôle non muté PASS.
  const preuve = lire(path.join(RACINE, 'references', nom, 'preuve-regressions.json'));
  if (!preuve || !preuve.manifeste || ecartsManifeste(preuve.manifeste, actuel).length) arreter(`references/${nom}/preuve-regressions.json absent ou portant sur un autre instantané : relancez la CI.`);
  if (preuve.controle?.statut !== 'PASS' || !Array.isArray(preuve.regressions) || preuve.regressions.length < 4 || !preuve.regressions.every((x) => x.bloquee === true)) arreter('la preuve des régressions n\'est pas complète (contrôle non muté PASS et au moins 4 régressions bloquées).');
  // Exceptions tracées : qui, pourquoi, sur quoi.
  const malTracees = (approbation.exceptions || []).filter((e) => !e.auteur || !e.raison || String(e.raison).trim().length < 15 || !e.observation).map((e) => e.observation || '?');
  if (malTracees.length) arreter(`exception(s) sans auteur ou sans raison (${malTracees.join(', ')}) : redéclarez-les avec \`node outils/approbation.cjs exception ${nom} <observation> --raison … --texte "<son accord, mot pour mot>"\`.`);
  let commit = null;
  try { commit = execSync('git rev-parse --short HEAD', { cwd: RACINE }).toString().trim(); } catch { /* hors git */ }
  const decision = {
    nom,
    date: new Date().toISOString(),
    commit,
    livrable: relecture === 'ship',
    relecture: { disposition: relecture, tours: Number(opts.tours) || 1 },
    approbation: {
      date: approbation.date, texte: approbation.texte, variante: approbation.variante.id,
      empreinteVariante: approbation.variante.empreinte, empreinteEntree: approbation.entree.empreinte,
      options: approbation.options, remarques: approbation.remarques, exceptions: approbation.exceptions,
    },
    livrable_empreinte: empreintes(path.join(RACINE, 'sorties', nom), HORS_LIVRABLE).empreinte,
    manifeste: actuel,
    controles: { commit: ci.commit, execution: ci.execution, date: ci.date, configuration: ci.manifeste.configuration, build: ci.manifeste.build || null, etapes: etapesHorsDecision, exemptions: ci.exemptions || {} },
    ...(opts.note && opts.note !== true ? { note: opts.note } : {}),
  };
  fs.writeFileSync(fichier, JSON.stringify(decision, null, 2) + '\n');
  console.log(`✓ Décision enregistrée : sorties/${nom}/decision.json (relecture « ${relecture} », variante ${decision.approbation.variante})`);
  if (!decision.livrable) console.log('  La relecture n\'est pas « ship » : la livraison reste bloquée.');
} else if (action === 'verifier') {
  const d = lire(fichier);
  const problemes = [];
  if (!d) problemes.push(`aucune décision (sorties/${nom}/decision.json) : enregistrez-la après la relecture.`);
  // Une décision incomplète ne vaut rien : chaque engagement doit être présent et bien formé.
  else if (!EMPREINTE.test(d.livrable_empreinte || '') || !d.manifeste || !ENGAGES.every((k) => EMPREINTE.test(d.manifeste[k] || '')) || typeof d.controles?.execution !== 'string' || Number.isNaN(Date.parse(d.controles?.date)) || !d.relecture || !d.approbation?.date) {
    problemes.push('décision incomplète (empreinte du livrable, manifeste ou identifiant de CI absent ou mal formé) : nouvelle CI et nouvelle décision nécessaires.');
  } else {
    const derive = ecartsManifeste(d.manifeste, manifeste(RACINE, nom));
    derive.forEach((k) => problemes.push(`${NOMS_ENGAGES[k].replace('<nom>', nom)} a changé depuis la décision : nouvelle CI, nouvelle relecture si besoin, et nouvelle décision.`));
    if (d.relecture.disposition !== 'ship') problemes.push(`relecture « ${d.relecture.disposition} » : seule « ship » permet la livraison.`);
    if (!approbation) problemes.push('approbation introuvable.');
    else {
      if (approbation.variante.empreinte !== d.approbation.empreinteVariante || approbation.variante.id !== d.approbation.variante) {
        problemes.push('l\'approbation a changé depuis la décision (autre variante ou variante modifiée) : nouvelle relecture et nouvelle décision nécessaires.');
      }
      if (approbation.entree.empreinte !== d.approbation.empreinteEntree) problemes.push('l\'entrée approuvée a changé depuis la décision.');
    }
    if (empreintes(path.join(RACINE, 'sorties', nom), HORS_LIVRABLE).empreinte !== d.livrable_empreinte) {
      problemes.push('le livrable sorties/' + nom + '/ a changé après la relecture : nouvelle relecture et nouvelle décision nécessaires.');
    }
  }
  if (problemes.length) {
    console.log(`✗ ${nom} : décision de livraison invalide.`);
    problemes.forEach((p) => console.log('  ' + p));
    process.exit(2);
  }
  console.log(`✓ ${nom} : décision valide — variante ${d.approbation.variante} approuvée le ${d.approbation.date.slice(0, 10)}, relecture « ${d.relecture.disposition} » (${d.relecture.tours} tour(s)), contrôles du ${String(d.controles.date || '?').slice(0, 10)}, exécution ${d.controles.execution}.`);
} else arreter(`action inconnue « ${action} » : enregistrer ou verifier.`);
