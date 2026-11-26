#!/usr/bin/env node
// Garde-fous de l'atelier : trois règles de CLAUDE.md appliquées par un hook PreToolUse
// (.claude/settings.json) au lieu d'être confiées à la mémoire de l'agent. Une règle écrite peut
// être oubliée ; un hook s'exécute à chaque appel d'outil, sous-agents compris.
//
//   1. entrees/ n'est jamais modifié : Edit, MultiEdit, NotebookEdit d'un fichier de entrees/ sont
//      refusés, ainsi que Write, rm, mv, sed -i, truncate, tee et les redirections (> >>) sur un
//      fichier qui y existe déjà. Créer un fichier reste permis : c'est ainsi qu'on dépose une interface.
//   2. Un travail ne quitte pas sa branche : un commit hors de travaux/<nom> (et hors archives/)
//      qui contient entrees/, bac-a-sable/, sorties/, references/, tests/<nom>/ ou
//      approbations/<nom>*.json d'une autre interface que demo est refusé. Sur travaux/<nom>,
//      un commit qui embarque le travail d'une autre interface est refusé aussi.
//   3. La logique métier ne change jamais : sur travaux/<nom>, un commit qui touche sorties/<nom>/
//      ou tests/<nom>/ lance d'abord outils/logique.cjs <nom> (avec tests/<nom>/serveur.cjs s'il
//      existe) et est refusé s'il n'affiche pas « logique métier identique ».
//
// Les fichiers du commit sont ceux déjà indexés, plus ceux qu'ajoutent les `git add` et
// `git commit -a` de la même commande (« git add -A && git commit … » est vérifié avant l'ajout).
//
// Entrée : le JSON du hook sur stdin ({ tool_name, tool_input, cwd }).
// Sortie : code 0 = autorisé ; code 2 + message sur stderr = refusé (le message est rendu à Claude).
// Pour couper les garde-fous le temps d'une manipulation voulue : ATELIER_SANS_GARDE_FOUS=1
// dans l'environnement de Claude Code (l'agent ne peut pas le poser lui-même pour le hook).
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const DOSSIERS_TRAVAIL = ['entrees', 'bac-a-sable', 'sorties', 'references', 'tests'];
const INTERFACE_SOLUTION = 'demo';

// ---------- Fonctions pures (testées dans outils/tests/garde-fous.test.cjs) ----------

// Interface à laquelle appartient un chemin (relatif à la racine), ou null si c'est la solution.
function interfaceDe(chemin) {
  const c = chemin.split(path.sep).join('/');
  const m = c.match(/^([^/]+)\/([^/]+)\//);
  if (m && DOSSIERS_TRAVAIL.includes(m[1])) return m[2];
  const a = c.match(/^approbations\/(.+?)(-direction)?\.json$/);
  if (a) return a[1];
  return null;
}

const estEntree = (chemin) => chemin.split(path.sep).join('/').startsWith('entrees/');

// Découpe une commande shell en segments (&&, ||, ;, |, retour à la ligne) puis en mots.
// Volontairement simple : guillemets simples et doubles gérés, pas de sous-shell ni de variables.
function segments(commande) {
  const resultat = [];
  let mots = [];
  let mot = '';
  let guillemet = null;
  let aMot = false;
  const finMot = () => { if (aMot) mots.push(mot); mot = ''; aMot = false; };
  const finSegment = () => { finMot(); if (mots.length) resultat.push(mots); mots = []; };
  for (let i = 0; i < commande.length; i++) {
    const c = commande[i];
    if (guillemet) {
      if (c === guillemet) guillemet = null;
      else if (c === '\\' && guillemet === '"' && i + 1 < commande.length) mot += commande[++i];
      else mot += c;
      continue;
    }
    if (c === '"' || c === "'") { guillemet = c; aMot = true; continue; }
    if (c === '\\' && i + 1 < commande.length) { mot += commande[++i]; aMot = true; continue; }
    if (c === '\n' || c === ';') { finSegment(); continue; }
    if ((c === '&' || c === '|') && commande[i + 1] === c) { finSegment(); i++; continue; }
    if (c === '|' || c === '&') { finSegment(); continue; }
    if (c === '>') {
      finMot();
      if (commande[i + 1] === '>') i++;
      if (commande[i + 1] === '&') { i++; while (/[0-9-]/.test(commande[i + 1] || '')) i++; continue; } // 2>&1 : pas un fichier
      mots.push('>');
      continue;
    }
    if (/\s/.test(c)) { finMot(); continue; }
    mot += c; aMot = true;
  }
  finSegment();
  return resultat;
}

// Retire les préfixes « VAR=x », « env », « sudo », « command » d'un segment.
function sansPrefixes(mots) {
  let i = 0;
  while (i < mots.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(mots[i]) || ['env', 'sudo', 'command', 'exec'].includes(mots[i]))) i++;
  return mots.slice(i);
}

// Lit un appel git : { sousCommande, args } en sautant -C dir, -c clé=val et les options globales.
function lireGit(mots) {
  const m = sansPrefixes(mots);
  if (m[0] !== 'git') return null;
  let i = 1;
  let dossier = null;
  while (i < m.length && m[i].startsWith('-')) {
    if (m[i] === '-C') { dossier = m[i + 1]; i += 2; continue; }
    if (m[i] === '-c') { i += 2; continue; }
    i++;
  }
  return { sousCommande: m[i], args: m.slice(i + 1), dossier };
}

// Ce que prépare une commande pour un commit : est-ce un commit, et quels fichiers elle ajoutera.
//   { commit: bool, ajoutTout: bool, ajoutSuivis: bool, chemins: [chemins passés à git add] }
function analyserCommit(commande) {
  const r = { commit: false, ajoutTout: false, ajoutSuivis: false, chemins: [] };
  for (const mots of segments(commande)) {
    const g = lireGit(mots);
    if (!g) continue;
    if (g.sousCommande === 'add') {
      const options = g.args.filter((a) => a.startsWith('-'));
      const chemins = g.args.filter((a) => !a.startsWith('-'));
      if (options.some((o) => ['-A', '--all'].includes(o)) || chemins.some((c) => c === '.' || c === ':/' || c === '*')) r.ajoutTout = true;
      else if (options.some((o) => ['-u', '--update'].includes(o))) r.ajoutSuivis = true;
      r.chemins.push(...chemins);
    }
    if (g.sousCommande === 'commit') {
      r.commit = true;
      if (g.args.some((a) => a === '-a' || a === '--all' || /^-[a-zA-Z]*a[a-zA-Z]*$/.test(a) && !a.startsWith('--'))) r.ajoutSuivis = true;
    }
  }
  return r;
}

// Fichiers existants de entrees/ qu'une commande shell modifierait ou supprimerait.
// existe(chemin relatif) → bool ; versRacine(mot) → chemin relatif à la racine.
function entreesTouchees(commande, versRacine, existe) {
  const touches = new Set();
  const viser = (mot) => {
    const rel = versRacine(mot);
    if (rel && estEntree(rel) && existe(rel)) touches.add(rel);
  };
  for (const brut of segments(commande)) {
    // Redirections : le mot qui suit « > » ou « >> ».
    brut.forEach((m, i) => { if (m === '>' && brut[i + 1]) viser(brut[i + 1]); });
    const mots = sansPrefixes(brut.filter((m, i) => m !== '>' && brut[i - 1] !== '>'));
    const [cmd, ...args] = mots;
    const operandes = args.filter((a) => !a.startsWith('-'));
    if (['rm', 'unlink', 'truncate', 'shred', 'tee'].includes(cmd)) operandes.forEach(viser);
    if (cmd === 'mv') operandes.forEach(viser); // la source disparaît, la cible est écrasée
    if (cmd === 'sed' && args.some((a) => /^-[a-zA-Z]*i/.test(a) || a.startsWith('--in-place'))) operandes.forEach(viser);
    const g = lireGit(mots);
    if (g && (g.sousCommande === 'rm' || g.sousCommande === 'mv')) g.args.filter((a) => !a.startsWith('-')).forEach(viser);
  }
  return [...touches];
}

// Règle 2 : fichiers d'un commit qui n'ont rien à faire sur cette branche.
function horsBranche(branche, fichiers) {
  if (!branche || branche.startsWith('archives/')) return [];
  const travail = branche.startsWith('travaux/') ? branche.slice('travaux/'.length) : null;
  return fichiers.filter((f) => {
    const nom = interfaceDe(f);
    if (!nom || nom === INTERFACE_SOLUTION) return false;
    return nom !== travail;
  });
}

// Règle 3 : faut-il rejouer la logique avant ce commit ? Renvoie le nom de l'interface ou null.
function logiqueARejouer(branche, fichiers) {
  if (!branche || !branche.startsWith('travaux/')) return null;
  const nom = branche.slice('travaux/'.length);
  return fichiers.some((f) => {
    const c = f.split(path.sep).join('/');
    return c.startsWith(`sorties/${nom}/`) || c.startsWith(`tests/${nom}/`);
  }) ? nom : null;
}

// ---------- Accès à git et au système de fichiers ----------

function git(racine, args) {
  return execFileSync('git', args, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

const listeZ = (sortie) => sortie.split('\0').filter(Boolean);

// Fichiers que le commit contiendra, d'après l'index et les ajouts prévus par la commande.
function fichiersDuCommit(racine, cwd, analyse) {
  const fichiers = new Set(listeZ(git(racine, ['diff', '--cached', '--name-only', '-z'])));
  if (analyse.ajoutSuivis || analyse.ajoutTout || analyse.chemins.length) {
    // Porcelain v1 -z : « XY chemin\0 », avec un second chemin pour les renommages.
    const brut = listeZ(git(racine, ['status', '--porcelain=v1', '-z', '--untracked-files=all']));
    const changes = [];
    for (let i = 0; i < brut.length; i++) {
      const etat = brut[i].slice(0, 2);
      changes.push({ etat, chemin: brut[i].slice(3) });
      if (etat[0] === 'R' || etat[0] === 'C') i++;
    }
    const prefixes = analyse.chemins.map((c) => path.relative(racine, path.resolve(cwd, c)).split(path.sep).join('/'));
    for (const { etat, chemin } of changes) {
      if (analyse.ajoutTout) fichiers.add(chemin);
      else if (analyse.ajoutSuivis && etat !== '??') fichiers.add(chemin);
      else if (prefixes.some((p) => p === '' || chemin === p || chemin.startsWith(p.replace(/\/$/, '') + '/'))) fichiers.add(chemin);
    }
  }
  return [...fichiers];
}

// Rejoue outils/logique.cjs comme le fait outils/ci.cjs (serveurs de tests/<nom>/serveur.cjs compris).
async function rejouerLogique(racine, nom) {
  const args = [path.join(racine, 'outils', 'logique.cjs'), nom, '--sans-ecriture'];
  const serveurs = [];
  const fichierServeur = path.join(racine, 'tests', nom, 'serveur.cjs');
  try {
    if (fs.existsSync(fichierServeur)) {
      const { servir } = require(fichierServeur);
      const avant = await servir(path.join(racine, 'entrees', nom));
      serveurs.push(avant);
      args.push('--url-avant', avant.url);
      if (fs.existsSync(path.join(racine, 'sorties', nom))) {
        const apres = await servir(path.join(racine, 'sorties', nom));
        serveurs.push(apres);
        args.push('--url-apres', apres.url);
      }
    }
    return await new Promise((ok) => {
      let sortie = '';
      const enfant = spawn(process.execPath, args, { cwd: racine });
      enfant.stdout.on('data', (d) => { sortie += d; });
      enfant.stderr.on('data', (d) => { sortie += d; });
      enfant.on('error', (e) => ok({ code: 1, sortie: e.message }));
      enfant.on('close', (code) => ok({ code, sortie }));
    });
  } finally {
    for (const s of serveurs) { try { await s.fermer(); } catch { /* déjà fermé */ } }
  }
}

// ---------- Décision ----------

function refuser(message) {
  process.stderr.write(`Garde-fou de l'atelier (outils/garde-fous.cjs) : ${message}\n`);
  process.exit(2);
}

async function decider(entree) {
  const outil = entree.tool_name;
  const donnees = entree.tool_input || {};
  const cwd = entree.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  let racine;
  try { racine = git(cwd, ['rev-parse', '--show-toplevel']).trim(); } catch { return; } // hors dépôt : rien à garder
  const versRacine = (p) => {
    if (!p || p.startsWith('-')) return null;
    const rel = path.relative(racine, path.resolve(cwd, p));
    return rel.startsWith('..') || path.isAbsolute(rel) ? null : rel.split(path.sep).join('/');
  };
  const existe = (rel) => fs.existsSync(path.join(racine, rel));

  // Règle 1 par les outils de fichiers.
  if (['Edit', 'MultiEdit', 'Write', 'NotebookEdit'].includes(outil)) {
    const rel = versRacine(donnees.file_path || donnees.notebook_path);
    if (rel && estEntree(rel) && (outil !== 'Write' || existe(rel))) {
      refuser(`${rel} est une entrée déposée par l'utilisateur : elle n'est jamais modifiée (CLAUDE.md). `
        + `Travaillez dans bac-a-sable/ ou sorties/. Déposer un nouveau fichier dans entrees/ reste permis.`);
    }
    return;
  }
  if (outil !== 'Bash' || typeof donnees.command !== 'string') return;
  const commande = donnees.command;

  // Règle 1 par le shell.
  const touchees = entreesTouchees(commande, versRacine, existe);
  if (touchees.length) {
    refuser(`cette commande modifierait ou supprimerait ${touchees.join(', ')}. `
      + `Les entrées ne sont jamais modifiées (CLAUDE.md) ; travaillez sur une copie dans bac-a-sable/ ou sorties/.`);
  }

  // Règles 2 et 3 : seulement pour un commit.
  const analyse = analyserCommit(commande);
  if (!analyse.commit) return;
  let branche;
  try { branche = git(racine, ['rev-parse', '--abbrev-ref', 'HEAD']).trim(); } catch { return; }
  const fichiers = fichiersDuCommit(racine, cwd, analyse);

  const intrus = horsBranche(branche, fichiers);
  if (intrus.length) {
    const noms = [...new Set(intrus.map(interfaceDe))];
    const exemples = intrus.slice(0, 5).join(', ') + (intrus.length > 5 ? `… (${intrus.length} fichiers)` : '');
    refuser(branche.startsWith('travaux/')
      ? `la branche ${branche} ne porte que le travail « ${branche.slice(8)} », mais ce commit contient celui de ${noms.join(', ')} : ${exemples}. Un travail = une branche travaux/<nom>.`
      : `la branche ${branche} porte la solution, pas les travaux. Ce commit contient le travail de ${noms.join(', ')} : ${exemples}. `
        + `Placez-vous sur travaux/${noms[0]} (git switch -c travaux/${noms[0]} emporte les fichiers non commités), ou retirez ces fichiers de l'index (git restore --staged <fichier>).`);
  }

  const nom = logiqueARejouer(branche, fichiers);
  if (nom) {
    const { code, sortie } = await rejouerLogique(racine, nom);
    if (code !== 0 || !sortie.includes('logique métier identique')) {
      const fin = sortie.trim().split('\n').slice(-12).join('\n');
      refuser(`le test de logique de « ${nom} » ne confirme pas « logique métier identique » : le commit est refusé (CLAUDE.md). `
        + `Corrigez la refonte, ou faites approuver l'écart par l'utilisateur (approbations/${nom}.json → exceptions).\n${fin}`);
    }
  }
}

if (require.main === module) {
  if (process.env.ATELIER_SANS_GARDE_FOUS === '1') process.exit(0);
  let brut = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (d) => { brut += d; });
  process.stdin.on('end', () => {
    let entree;
    try { entree = JSON.parse(brut); } catch { process.exit(0); } // entrée illisible : ne pas bloquer le travail
    decider(entree).then(() => process.exit(0), (e) => {
      // Une panne du garde-fou lui-même ne doit pas bloquer : elle est signalée, sans refus.
      process.stderr.write(`garde-fous.cjs : erreur interne, appel laissé passer (${e.message})\n`);
      process.exit(0);
    });
  });
}

module.exports = { interfaceDe, segments, analyserCommit, entreesTouchees, horsBranche, logiqueARejouer, fichiersDuCommit };
