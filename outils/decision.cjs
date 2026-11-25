#!/usr/bin/env node
// Décision de livraison traçable : sorties/<nom>/decision.json relie, pour une livraison,
// la variante approuvée (et son empreinte), les contrôles passés et le verdict de relecture.
//
//   node outils/decision.cjs enregistrer <nom> --relecture <ship|fix|rebuild|recapture> [--tours 2]
//        [--note "…"]
//   node outils/decision.cjs verifier <nom>
//
// « enregistrer » exige une approbation valide (outils/approbation.cjs verifier) et un dernier passage
// de outils/ci.cjs réussi pour cette interface (references/<nom>/ci.json), puis écrit decision.json.
// « verifier » BLOQUE (code 2) si la décision manque, si la relecture n'est pas « ship », ou si
// l'approbation a changé depuis la décision (autre variante, autre empreinte, autre entrée), ou si le
// livrable sorties/<nom>/ a été modifié après la relecture.
const fs = require('fs');
const path = require('path');
const { spawnSync, execSync } = require('child_process');
const { RACINE, lireArguments, arreter, empreintes } = require('./commun.cjs');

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
    controles: { commit: ci.commit, date: ci.date, etapes: etapesHorsDecision, exemptions: ci.exemptions || {} },
    ...(opts.note && opts.note !== true ? { note: opts.note } : {}),
  };
  fs.writeFileSync(fichier, JSON.stringify(decision, null, 2) + '\n');
  console.log(`✓ Décision enregistrée : sorties/${nom}/decision.json (relecture « ${relecture} », variante ${decision.approbation.variante})`);
  if (!decision.livrable) console.log('  La relecture n\'est pas « ship » : la livraison reste bloquée.');
} else if (action === 'verifier') {
  const d = lire(fichier);
  const problemes = [];
  if (!d) problemes.push(`aucune décision (sorties/${nom}/decision.json) : enregistrez-la après la relecture.`);
  else {
    if (d.relecture.disposition !== 'ship') problemes.push(`relecture « ${d.relecture.disposition} » : seule « ship » permet la livraison.`);
    if (!approbation) problemes.push('approbation introuvable.');
    else {
      if (approbation.variante.empreinte !== d.approbation.empreinteVariante || approbation.variante.id !== d.approbation.variante) {
        problemes.push('l\'approbation a changé depuis la décision (autre variante ou variante modifiée) : nouvelle relecture et nouvelle décision nécessaires.');
      }
      if (approbation.entree.empreinte !== d.approbation.empreinteEntree) problemes.push('l\'entrée approuvée a changé depuis la décision.');
    }
    if (d.livrable_empreinte && empreintes(path.join(RACINE, 'sorties', nom), HORS_LIVRABLE).empreinte !== d.livrable_empreinte) {
      problemes.push('le livrable sorties/' + nom + '/ a changé après la relecture : nouvelle relecture et nouvelle décision nécessaires.');
    }
  }
  if (problemes.length) {
    console.log(`✗ ${nom} : décision de livraison invalide.`);
    problemes.forEach((p) => console.log('  ' + p));
    process.exit(2);
  }
  console.log(`✓ ${nom} : décision valide — variante ${d.approbation.variante} approuvée le ${d.approbation.date.slice(0, 10)}, relecture « ${d.relecture.disposition} » (${d.relecture.tours} tour(s)), contrôles du ${d.controles.date.slice(0, 10)}.`);
} else arreter(`action inconnue « ${action} » : enregistrer ou verifier.`);
