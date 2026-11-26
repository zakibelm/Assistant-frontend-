#!/usr/bin/env node
// Garde-fous de l'atelier : les règles de CLAUDE.md appliquées par la machine plutôt que confiées à
// la mémoire de l'agent. Trois couches, chacune placée là où l'information est sûre :
//
//   A. Hook git pre-commit / pre-merge-commit (outils/git-hooks/, activé par core.hooksPath) :
//      voit le VRAI index et la VRAIE branche, quelle que soit la forme de la commande
//      (alias, sh -c, git commit <chemins>, git switch … && git commit, commit fait à la main).
//        1. un fichier déjà commité de entrees/ n'est ni modifié ni supprimé, et on n'ajoute rien
//           à une entrée déjà déposée (déposer une nouvelle interface reste permis) ;
//        2. un travail ne quitte pas sa branche : hors de travaux/<nom> (et archives/), aucun fichier
//           d'une interface autre que demo ; sur travaux/<nom>, aucun fichier d'une autre interface ;
//        3. sur travaux/<nom>, un commit qui touche sorties/<nom>/ ou tests/<nom>/ exige
//           « logique métier identique » (outils/logique.cjs, rejoué ici, délai de 4 min) ;
//        4. sur travaux/<nom>, la solution (outils/, .claude/, modeles/, CI, package*.json, CLAUDE.md)
//           ne change pas : une amélioration de l'outil se fait sur la branche principale.
//        5. .claude/settings.json garde ses quatre hooks garde-fous, sans échappatoire ni disableAllHooks.
//      Pendant une fusion (MERGE_HEAD), seules les règles 2 et 5 s'appliquent : fusionner la branche
//      principale dans un travail apporte légitimement des changements de la solution.
//      HEAD détachée : règles de la branche principale. Pendant un rebase : la branche rebasée.
//
//   B. Hooks Claude Code (.claude/settings.json), pour tous les agents :
//      - SessionStart : active core.hooksPath (couche A) dès l'ouverture de la session ;
//      - UserPromptSubmit : journalise chaque message de l'utilisateur dans .git/atelier/journal.jsonl
//        (hors de l'arbre de travail, jamais versionné, 500 messages). outils/approbation.cjs y cherche
//        la réponse citée par --texte : seule une validation réellement écrite par l'utilisateur
//        s'enregistre (direction, variante, exception de logique) ;
//      - PreToolUse Edit/Write/MultiEdit/NotebookEdit : règles 1 et 4 avant l'écriture ; approbations/
//        n'est écrit que par approbation.cjs ; .git/ ne s'édite pas ; aucun réglages Claude Code
//        (projet ou utilisateur) ne peut couper les hooks ;
//      - PreToolUse Bash : refuse ce qui désarmerait les garde-fous (--no-verify, git commit -n,
//        core.hooksPath, écriture dans .git/hooks, la config git ou le journal, variable d'échappement).
//        Analyse par mots : messages de commit, chaînes et corps de heredoc sont du texte, mais
//        sh -c, eval et un heredoc passé à un interpréteur sont analysés à leur tour ;
//      - PostToolUse Bash : compare entrees/ et approbations/ avant et après la commande ; une entrée
//        déposée retouchée, ou une approbation écrite par un autre outil que approbation.cjs, est
//        signalée à Claude avec la commande pour restaurer. Un fichier remis dans son état commité
//        (git switch, git restore) n'est pas une retouche.
//
//   C. CI (outils/ci.cjs → verifierBrancheCI) : sur la branche principale et ses pull requests,
//      échoue si un travail autre que demo est présent, et partout si .claude/settings.json est
//      désarmé. C'est le filet pour ce qui contourne les hooks (avance rapide, cherry-pick, poste
//      sans hooks).
//
// Limites connues : un programme (python, node…) qui lance lui-même git avec --no-verify n'est pas
// analysé ; la couche C le rattrape pour la règle 2, pas pour les règles 1 et 3. Le journal prouve
// qu'un texte a été écrit par l'utilisateur, pas qu'il voulait dire ce que l'agent en a compris.
//
// Échappatoire voulue par l'utilisateur : ATELIER_SANS_GARDE_FOUS=1 dans l'environnement
// (de Claude Code pour B, de git pour A). La CI ne connaît pas d'échappatoire.
//
// Usage : node outils/garde-fous.cjs                 (hook Claude Code, JSON sur stdin)
//         node outils/garde-fous.cjs pre-commit      (hook git)
//         node outils/garde-fous.cjs installer       (git config core.hooksPath outils/git-hooks)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const DOSSIERS_TRAVAIL = ['entrees', 'bac-a-sable', 'creations', 'sorties', 'references', 'tests'];
const INTERFACE_SOLUTION = 'demo';
const CHEMIN_HOOKS = 'outils/git-hooks';
const DELAI_LOGIQUE_MS = 4 * 60 * 1000;
// Fichiers de la solution, figés sur une branche travaux/<nom> (règle 4).
const SOLUTION = ['outils/', '.claude/', 'modeles/', '.github/', 'package.json', 'package-lock.json',
  'CLAUDE.md', 'skills-lock.json', '.mcp.json', '.nvmrc'];
const HORS_SOLUTION = ['.claude/settings.local.json']; // personnel, non versionné

// ---------- Fonctions pures (testées dans outils/tests/garde-fous.test.cjs) ----------

const normal = (chemin) => chemin.split(path.sep).join('/');

// Interface à laquelle appartient un chemin (relatif à la racine), ou null si c'est la solution.
function interfaceDe(chemin) {
  const c = normal(chemin);
  const m = c.match(/^([^/]+)\/([^/]+)\//);
  if (m && DOSSIERS_TRAVAIL.includes(m[1])) return m[2];
  const a = c.match(/^approbations\/(.+?)(-direction|-scenario)?\.(json|cjs)$/);
  if (a) return a[1];
  return null;
}

const estEntree = (chemin) => normal(chemin).startsWith('entrees/');
const estSolution = (chemin) => {
  const c = normal(chemin);
  return !HORS_SOLUTION.includes(c) && SOLUTION.some((s) => (s.endsWith('/') ? c.startsWith(s) : c === s));
};
const estApprobation = (chemin) => normal(chemin).startsWith('approbations/');
// Retire les préfixes « VAR=x », « env », « sudo », « command », « exec » d'un segment.
function sansPrefixes(mots) {
  let i = 0;
  while (i < mots.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(mots[i]) || ['env', 'sudo', 'command', 'exec', 'nohup', 'time', 'export'].includes(mots[i]))) i++;
  return mots.slice(i);
}
const travailDe = (branche) => (branche && branche.startsWith('travaux/') ? branche.slice('travaux/'.length) : null);

// Découpe une commande shell en segments (&&, ||, ;, |, retour à la ligne) puis en mots.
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
    if (/\s/.test(c)) { finMot(); continue; }
    mot += c; aMot = true;
  }
  finSegment();
  return resultat;
}

// Sépare les corps de heredoc (<<EOF … EOF) du reste : un corps est du texte (message de commit,
// fichier écrit), sauf s'il alimente un interpréteur (sh, bash…), auquel cas il est analysé aussi.
function heredocs(commande) {
  const lignes = commande.split('\n');
  const reste = [];
  const corps = [];
  for (let i = 0; i < lignes.length; i++) {
    reste.push(lignes[i]);
    const m = lignes[i].match(/<<(-?)\s*(['"]?)([A-Za-z_][\w-]*)\2/);
    if (!m) continue;
    const contenu = [];
    let j = i + 1;
    while (j < lignes.length && (m[1] ? lignes[j].trim() : lignes[j]) !== m[3]) contenu.push(lignes[j++]);
    const interprete = /(^|[\s|;&(])(sh|bash|zsh|dash|ksh|eval|xargs)\b/.test(lignes[i].slice(0, m.index) + lignes[i].slice(m.index + m[0].length));
    corps.push({ texte: contenu.join('\n'), interprete });
    i = j;
  }
  return { reste: reste.join('\n'), corps };
}

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh']);
const LECTEURS = new Set(['cat', 'ls', 'head', 'tail', 'grep', 'rg', 'less', 'more', 'wc', 'stat', 'file', 'diff', 'test', '[']);
const OPTIONS_A_VALEUR_GIT = new Set(['-m', '-F', '--message', '--file', '-C', '-c', '--author', '--date', '-t', '--template', '--trailer']);
const VARIABLE_ECHAPPEMENT = 'ATELIER_SANS_GARDE_FOUS';

// Ce qui, dans une commande, désarmerait les garde-fous. Renvoie la raison, ou null.
// Analyse par mots (les guillemets et les corps de heredoc sont du texte, donc permis) ; l'intérieur
// de sh -c "…", eval et des heredocs passés à un interpréteur est analysé à son tour.
function desarmement(commande, profondeur = 0) {
  if (profondeur > 4) return 'commande trop imbriquée pour être vérifiée';
  const { reste, corps } = heredocs(commande);
  for (const c of corps) if (c.interprete) { const r = desarmement(c.texte, profondeur + 1); if (r) return r; }
  for (const brut of segments(reste)) {
    // La variable d'échappement ne se pose pas depuis une commande (VAR=1 cmd, export VAR=1, env VAR=1).
    if (brut.some((m) => m.startsWith(`${VARIABLE_ECHAPPEMENT}=`))) return `${VARIABLE_ECHAPPEMENT} est réservée à l'utilisateur`;
    const mots = sansPrefixes(brut);
    const [cmd, ...args] = mots;
    if (!cmd) continue;
    if (SHELLS.has(cmd)) {
      const i = args.findIndex((a) => /^-[a-z]*c[a-z]*$/.test(a));
      if (i >= 0 && args[i + 1]) { const r = desarmement(args[i + 1], profondeur + 1); if (r) return r; }
    }
    if (cmd === 'eval') { const r = desarmement(args.join(' '), profondeur + 1); if (r) return r; }
    // Fichiers sensibles : .git/hooks, la config git, le journal des validations. Les lire reste permis.
    const redirige = mots.some((m) => /^\d*>|>$/.test(m)); // « cat x > fichier » écrit
    if ((!LECTEURS.has(cmd) || redirige) && mots.some((m) => /(^|\/)\.git\/(hooks\b|config$|atelier\b)/.test(m) || /atelier\/journal/.test(m))) {
      return 'les hooks git, la configuration git et le journal des validations ne se modifient pas à la main';
    }
    if (cmd !== 'git') continue;
    let i = 0;
    while (i < args.length && args[i].startsWith('-')) {
      if (args[i] === '-c' && /^core\.hooks-?path=/i.test(args[i + 1] || '')) return 'core.hooksPath désigne les hooks git de l\'atelier ; ne pas le changer';
      i += args[i] === '-C' || args[i] === '-c' ? 2 : 1;
    }
    const sous = args[i];
    // Options de la sous-commande, sans les valeurs de -m, -F… (un message de commit peut tout contenir).
    const options = [];
    for (let k = i + 1; k < args.length; k++) {
      if (OPTIONS_A_VALEUR_GIT.has(args[k])) { k++; continue; }
      if (args[k].startsWith('-') && !/^--(message|file|author|date|template|trailer)=/.test(args[k])) options.push(args[k]);
    }
    if (options.includes('--no-verify')) return '--no-verify saute les hooks git de l\'atelier';
    if (sous === 'commit' && options.some((o) => /^-[a-zA-Z]*n/.test(o) && !o.startsWith('--'))) return 'git commit -n saute les hooks git de l\'atelier';
    if (sous === 'config' && args.slice(i + 1).some((a) => /hooks-?path/i.test(a))
      && !options.some((o) => ['--get', '--get-all', '--list', '-l', '--show-origin'].includes(o))) {
      return 'core.hooksPath désigne les hooks git de l\'atelier ; ne pas le changer';
    }
  }
  return null;
}

// Réglages Claude Code (.claude/settings*.json, y compris ceux de l'utilisateur) : renvoie la raison
// pour laquelle ce contenu désarmerait les garde-fous, ou null. projet : true pour le settings.json
// versionné du projet, qui doit garder les quatre hooks.
function reglagesDesarmes(contenu, projet) {
  if (contenu.includes(VARIABLE_ECHAPPEMENT)) return `${VARIABLE_ECHAPPEMENT} ne se pose pas dans les réglages (elle est réservée à l'utilisateur, au lancement)`;
  let r;
  try { r = JSON.parse(contenu); } catch { return projet ? 'réglages illisibles (JSON invalide)' : null; }
  if (r && r.disableAllHooks) return 'disableAllHooks couperait les garde-fous';
  if (!projet) return null;
  const manquants = ['PreToolUse', 'PostToolUse', 'UserPromptSubmit', 'SessionStart'].filter((evt) => !((r.hooks || {})[evt] || [])
    .some((g) => (g.hooks || []).some((h) => typeof h.command === 'string' && h.command.includes('outils/garde-fous.cjs'))));
  return manquants.length ? `le hook garde-fous.cjs doit rester branché sur ${manquants.join(', ')}` : null;
}
const estReglages = (chemin) => /(^|\/)\.claude\/settings(\.local)?\.json$/.test(normal(chemin));

// Retrouve, dans le journal des messages de l'utilisateur, celui qui contient texte (espaces
// normalisés, casse ignorée) et date d'après depuis. Renvoie l'entrée, ou null.
function trouverMessage(journal, texte, depuis) {
  const n = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase();
  const cherche = n(texte);
  if (!cherche) return null;
  const apres = depuis ? Date.parse(depuis) : 0;
  return [...journal].reverse().find((e) => Date.parse(e.date) >= apres && n(e.prompt).includes(cherche)) || null;
}

// Règle 2 : fichiers qui n'ont rien à faire sur cette branche.
function horsBranche(branche, fichiers) {
  if (branche && branche.startsWith('archives/')) return [];
  const travail = travailDe(branche);
  return fichiers.filter((f) => {
    const nom = interfaceDe(f);
    return nom && nom !== INTERFACE_SOLUTION && nom !== travail;
  });
}

// Règle 3 : interface dont il faut rejouer la logique avant ce commit, ou null.
function logiqueARejouer(branche, fichiers) {
  const nom = travailDe(branche);
  if (!nom) return null;
  return fichiers.some((f) => normal(f).startsWith(`sorties/${nom}/`) || normal(f).startsWith(`tests/${nom}/`)) ? nom : null;
}

// Règle 1 sur un commit : changements [{ etat: 'A'|'M'|'D'|'R'…, chemin }] qui touchent une entrée
// déjà déposée. deposees : Set des interfaces qui ont déjà des fichiers commités dans entrees/.
function entreesAlterees(changements, deposees) {
  return changements.filter(({ etat, chemin }) => {
    if (!estEntree(chemin)) return false;
    if (etat !== 'A') return true;
    return deposees.has(interfaceDe(chemin));
  });
}

// Après une commande : compare deux instantanés { chemin: signature } de entrees/ et approbations/.
// suivis : Set des fichiers de entrees/ commités ; deposees : interfaces déjà déposées ;
// parOutil : la commande est outils/approbation.cjs, seul auteur permis de approbations/.
// sales : Set des chemins qui diffèrent du commit courant (git status). Un fichier remis dans l'état
// commité (git switch, git restore…) n'est pas une retouche : seul ce qui reste « sale » compte.
function comparerInstantanes(avant, apres, { suivis, deposees, sales }, parOutil = false) {
  const touches = [];
  for (const chemin of new Set([...Object.keys(avant), ...Object.keys(apres)])) {
    if (avant[chemin] === apres[chemin] || !sales.has(chemin)) continue;
    if (estApprobation(chemin)) { if (!parOutil) touches.push(chemin); continue; }
    if (suivis.has(chemin) || deposees.has(interfaceDe(chemin))) touches.push(chemin);
  }
  return touches.sort();
}
// La commande ne fait qu'appeler l'outil d'approbation (node outils/approbation.cjs … / npm run approbation …).
const estCommandeApprobation = (commande) => segments(commande).length === 1
  && /^(node\s+(\.\/)?outils\/approbation\.cjs|npm\s+run\s+approbation)\s/.test(commande.trim() + ' ');

// ---------- Accès à git et au système de fichiers ----------

function git(racine, args) {
  return execFileSync('git', args, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}
const listeZ = (sortie) => sortie.split('\0').filter(Boolean);
function racineDe(cwd) {
  try { return git(cwd, ['rev-parse', '--show-toplevel']).trim(); } catch { return null; }
}
// Branche courante ; pendant un rebase, la branche rebasée ; HEAD détachée : null.
function brancheDe(racine) {
  try { return git(racine, ['symbolic-ref', '--short', '-q', 'HEAD']).trim() || null; } catch { /* détachée ? */ }
  for (const d of ['rebase-merge', 'rebase-apply']) {
    try {
      const f = path.resolve(racine, git(racine, ['rev-parse', '--git-path', `${d}/head-name`]).trim());
      if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').trim().replace(/^refs\/heads\//, '');
    } catch { /* pas de rebase */ }
  }
  return null;
}
// Journal des messages de l'utilisateur, écrit par le hook UserPromptSubmit dans .git/atelier/ (hors
// de l'arbre de travail, jamais versionné). C'est la preuve qu'un texte de validation vient bien de lui.
function fichierJournal(racine) {
  return path.join(path.resolve(racine, git(racine, ['rev-parse', '--git-common-dir']).trim()), 'atelier', 'journal.jsonl');
}
function lireJournal(racine) {
  try {
    return fs.readFileSync(fichierJournal(racine), 'utf8').split('\n').filter(Boolean)
      .map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch { return []; }
}
function journaliser(racine, entree) {
  const f = fichierJournal(racine);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const anciennes = lireJournal(racine).slice(-499); // borne : 500 messages
  const nouvelle = { date: new Date().toISOString(), session: entree.session_id || null, prompt: String(entree.prompt || '') };
  fs.writeFileSync(f, [...anciennes, nouvelle].map((e) => JSON.stringify(e)).join('\n') + '\n');
}
// Fichiers de entrees/ commités (index), et interfaces déjà déposées.
function etatEntrees(racine) {
  const suivis = new Set(listeZ(git(racine, ['ls-files', '-z', '--', 'entrees'])));
  return { suivis, deposees: new Set([...suivis].map(interfaceDe).filter(Boolean)) };
}
// Chemins de entrees/ et approbations/ qui diffèrent du commit courant (modifiés, supprimés, nouveaux).
function salesDe(racine) {
  const brut = listeZ(git(racine, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames', '--', 'entrees', 'approbations']));
  return new Set(brut.map((l) => l.slice(3)));
}
// Dossiers jamais versionnés (voir .gitignore) : inutile de les parcourir à chaque commande.
const IGNORES = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', '.nuxt', '.svelte-kit', '.astro', '.vite', '.parcel-cache', '.turbo', '.cache', 'coverage']);
// Instantané de entrees/ : signature (taille + date de modification) de chaque fichier, hors node_modules.
function instantane(racine) {
  const resultat = {};
  const parcourir = (dossier) => {
    let entrees;
    try { entrees = fs.readdirSync(path.join(racine, dossier), { withFileTypes: true }); } catch { return; }
    for (const e of entrees) {
      const rel = `${dossier}/${e.name}`;
      if (e.isDirectory()) { if (!IGNORES.has(e.name)) parcourir(rel); continue; }
      try { const s = fs.statSync(path.join(racine, rel)); resultat[rel] = `${s.size}:${s.mtimeMs}`; } catch { /* disparu */ }
    }
  };
  parcourir('entrees');
  parcourir('approbations');
  return resultat;
}

// Rejoue outils/logique.cjs comme outils/ci.cjs (serveurs de tests/<nom>/serveur.cjs compris).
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
      // Un test bloqué refuse le commit (jamais d'autorisation par épuisement du délai).
      const minuterie = setTimeout(() => { enfant.kill('SIGKILL'); sortie += `\n(délai de ${DELAI_LOGIQUE_MS / 60000} min dépassé)`; }, DELAI_LOGIQUE_MS);
      enfant.stdout.on('data', (d) => { sortie += d; });
      enfant.stderr.on('data', (d) => { sortie += d; });
      enfant.on('error', (e) => { clearTimeout(minuterie); ok({ code: 1, sortie: e.message }); });
      enfant.on('close', (code) => { clearTimeout(minuterie); ok({ code, sortie }); });
    });
  } finally {
    for (const s of serveurs) { try { await s.fermer(); } catch { /* déjà fermé */ } }
  }
}

function installer(racine) {
  try {
    if (git(racine, ['config', '--get', 'core.hooksPath']).trim() === CHEMIN_HOOKS) return false;
  } catch { /* non configuré */ }
  try { execFileSync('git', ['config', 'core.hooksPath', CHEMIN_HOOKS], { cwd: racine, stdio: 'ignore' }); return true; } catch { return false; }
}

// ---------- Couche A : hook git ----------

async function preCommit(racine) {
  // HEAD détachée : traitée comme la branche principale (règle 2 stricte) ; règles 3 et 4 sans objet.
  const branche = brancheDe(racine) || '(HEAD détachée)';
  let fusion = false;
  try { fusion = fs.existsSync(path.resolve(racine, git(racine, ['rev-parse', '--git-path', 'MERGE_HEAD']).trim())); } catch { /* pas de fusion */ }
  const brut = listeZ(git(racine, ['diff', '--cached', '--name-status', '-z', '--no-renames']));
  const changements = [];
  for (let i = 0; i + 1 < brut.length; i += 2) changements.push({ etat: brut[i][0], chemin: brut[i + 1] });
  const fichiers = changements.map((c) => c.chemin);
  const refus = [];

  const intrus = horsBranche(branche, fichiers);
  if (intrus.length) {
    const noms = [...new Set(intrus.map(interfaceDe))];
    const ex = intrus.slice(0, 5).join(', ') + (intrus.length > 5 ? `… (${intrus.length} fichiers)` : '');
    refus.push(travailDe(branche)
      ? `la branche ${branche} ne porte que le travail « ${travailDe(branche)} », mais ce commit contient celui de ${noms.join(', ')} : ${ex}.`
      : `la branche ${branche} porte la solution, pas les travaux ; ce commit contient le travail de ${noms.join(', ')} : ${ex}. `
        + `Placez-vous sur travaux/${noms[0]} (git switch -c travaux/${noms[0]} emporte les fichiers non commités) ou retirez-les de l'index (git restore --staged <fichier>).`);
  }
  // Les réglages du projet gardent les hooks branchés et sans échappatoire.
  if (fichiers.includes('.claude/settings.json')) {
    let contenu = null;
    try { contenu = git(racine, ['show', ':.claude/settings.json']); } catch { /* supprimé */ }
    const raison = contenu === null ? 'supprimer .claude/settings.json couperait les garde-fous' : reglagesDesarmes(contenu, true);
    if (raison) refus.push(`.claude/settings.json : ${raison}.`);
  }
  if (fusion) return refus;

  let deposees = new Set();
  try { deposees = new Set(listeZ(git(racine, ['ls-tree', '-r', '-z', '--name-only', 'HEAD', '--', 'entrees'])).map(interfaceDe)); } catch { /* premier commit */ }
  const alterees = entreesAlterees(changements, deposees);
  if (alterees.length) {
    refus.push(`les entrées déjà déposées ne changent jamais : ${alterees.map((c) => `${c.chemin} (${c.etat})`).join(', ')}. `
      + `Restaurez-les : git restore --staged --worktree --source=HEAD -- <fichier> (un fichier ajouté : git rm --cached <fichier>).`);
  }

  const nom = travailDe(branche);
  if (nom) {
    const solution = fichiers.filter(estSolution);
    if (solution.length) {
      refus.push(`la solution ne change pas sur ${branche} : ${solution.join(', ')}. `
        + `Faites l'amélioration sur la branche principale (commit séparé), puis git merge dans ${branche}.`);
    }
  }
  const aRejouer = logiqueARejouer(branche, fichiers);
  if (aRejouer && !refus.length) {
    const { code, sortie } = await rejouerLogique(racine, aRejouer);
    if (code !== 0 || !sortie.includes('logique métier identique')) {
      refus.push(`le test de logique de « ${aRejouer} » ne confirme pas « logique métier identique ». `
        + `Corrigez la refonte, ou faites approuver l'écart par l'utilisateur (node outils/approbation.cjs exception …).\n`
        + sortie.trim().split('\n').slice(-12).join('\n'));
    }
  }
  return refus;
}

// ---------- Couche B : hooks Claude Code ----------

const dossierInstantanes = path.join(os.tmpdir(), 'atelier-garde-fous');
const fichierInstantane = (id) => path.join(dossierInstantanes, `${String(id).replace(/[^\w-]/g, '_')}.json`);

function hookClaude(entree) {
  const outil = entree.tool_name;
  const donnees = entree.tool_input || {};
  const cwd = entree.cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const racine = racineDe(cwd);
  if (!racine) return null;
  const versRacine = (p) => {
    if (!p) return null;
    const rel = path.relative(racine, path.resolve(cwd, p));
    return rel.startsWith('..') || path.isAbsolute(rel) ? null : normal(rel);
  };
  const evenement = entree.hook_event_name;
  if (evenement === 'SessionStart') { installer(racine); return null; }
  const apres = evenement === 'PostToolUse';

  if (['Edit', 'MultiEdit', 'Write', 'NotebookEdit'].includes(outil) && !apres) {
    const cible = donnees.file_path || donnees.notebook_path;
    if (!cible) return null;
    const absolu = path.resolve(cwd, cible);
    // Réglages Claude Code, du projet ou de l'utilisateur (~/.claude) : jamais désarmés.
    if (estReglages(absolu)) {
      const raison = reglagesDesarmes(contenuApres(outil, donnees, absolu), versRacine(absolu) === '.claude/settings.json');
      if (raison) return `${normal(cible)} : ${raison}.`;
    }
    if (/(^|\/)\.git(\/|$)/.test(normal(absolu))) return 'le dossier .git (hooks, configuration, journal des validations) ne se modifie pas à la main.';
    const rel = versRacine(cible);
    if (!rel) return null;
    if (estApprobation(rel)) return `${rel} n'est écrit que par node outils/approbation.cjs, qui vérifie que la validation vient de l'utilisateur.`;
    if (estEntree(rel)) {
      const { suivis, deposees } = etatEntrees(racine);
      if (suivis.has(rel) || fs.existsSync(path.join(racine, rel)) || deposees.has(interfaceDe(rel))) {
        return `${rel} appartient à une entrée déposée : elle n'est jamais modifiée ni complétée (CLAUDE.md). `
          + `Travaillez dans bac-a-sable/ ou sorties/. Déposer une nouvelle interface dans entrees/ reste permis.`;
      }
    }
    const branche = brancheDe(racine);
    if (travailDe(branche) && estSolution(rel)) {
      return `${rel} fait partie de la solution, figée sur ${branche}. Une amélioration de l'outil se fait sur la branche principale (commit séparé), puis se récupère avec git merge.`;
    }
    return null;
  }
  if (outil !== 'Bash' || typeof donnees.command !== 'string') return null;

  if (!apres) {
    const raison = desarmement(donnees.command);
    if (raison) return `commande refusée : ${raison}.`;
    if (/\bgit\b/.test(donnees.command)) installer(racine); // réarme les hooks git s'ils ont été perdus
    if (entree.tool_use_id) {
      fs.mkdirSync(dossierInstantanes, { recursive: true });
      fs.writeFileSync(fichierInstantane(entree.tool_use_id), JSON.stringify(instantane(racine)));
    }
    return null;
  }
  // PostToolUse : qu'a fait la commande à entrees/ ?
  if (!entree.tool_use_id) return null;
  let avant;
  try { avant = JSON.parse(fs.readFileSync(fichierInstantane(entree.tool_use_id), 'utf8')); } catch { return null; }
  fs.rmSync(fichierInstantane(entree.tool_use_id), { force: true });
  const etat = { ...etatEntrees(racine), sales: salesDe(racine) };
  const touches = comparerInstantanes(avant, instantane(racine), etat, estCommandeApprobation(donnees.command));
  if (!touches.length) return null;
  const suivisTouches = touches.filter((t) => etat.suivis.has(t) || estApprobation(t));
  return `cette commande a modifié, supprimé ou ajouté des fichiers protégés : ${touches.join(', ')}. `
    + `Les entrées déposées ne changent jamais, et approbations/ n'est écrit que par node outils/approbation.cjs (CLAUDE.md). `
    + `Restaurez : git restore --source=HEAD --staged --worktree -- ${suivisTouches.join(' ') || '<fichier>'} (les fichiers ajoutés se suppriment), puis signalez-le à l'utilisateur.`;
}

// Contenu qu'aurait le fichier après l'écriture demandée (Write, Edit, MultiEdit).
function contenuApres(outil, donnees, absolu) {
  if (outil === 'Write') return String(donnees.content || '');
  let texte = '';
  try { texte = fs.readFileSync(absolu, 'utf8'); } catch { /* nouveau */ }
  const remplacements = outil === 'MultiEdit' ? donnees.edits || [] : [donnees];
  for (const r of remplacements) {
    if (typeof r.old_string !== 'string') continue;
    texte = r.replace_all ? texte.split(r.old_string).join(r.new_string || '') : texte.replace(r.old_string, () => r.new_string || '');
  }
  return texte;
}

// ---------- Couche C : CI ----------

// Branche que représente le run de CI (la base d'une pull request : c'est elle qui recevra le travail).
function brancheCI(env, racine) {
  if (env.GITHUB_EVENT_NAME === 'pull_request' && env.GITHUB_BASE_REF) return env.GITHUB_BASE_REF;
  if (env.GITHUB_REF_NAME) return env.GITHUB_REF_NAME;
  return brancheDe(racine);
}

// Renvoie la liste des fichiers versionnés qui n'ont rien à faire sur la branche de la CI.
function verifierBrancheCI(racine, env = process.env) {
  const branche = brancheCI(env, racine);
  if (!branche) return { branche, intrus: [] };
  let fichiers = [];
  try { fichiers = listeZ(git(racine, ['ls-files', '-z'])); } catch { /* hors git */ }
  let reglages = null;
  const f = path.join(racine, '.claude', 'settings.json');
  if (fichiers.length) reglages = fs.existsSync(f) ? reglagesDesarmes(fs.readFileSync(f, 'utf8'), true) : 'fichier absent';
  return { branche, intrus: horsBranche(branche, fichiers), reglages };
}

// ---------- Entrée ----------

if (require.main === module) {
  const mode = process.argv[2];
  const sans = process.env.ATELIER_SANS_GARDE_FOUS === '1';
  if (mode === 'installer') {
    const racine = racineDe(process.cwd());
    if (racine) installer(racine);
    process.exit(0);
  }
  if (mode === 'pre-commit') {
    if (sans) process.exit(0);
    const racine = racineDe(process.cwd());
    if (!racine) process.exit(0);
    preCommit(racine).then((refus) => {
      if (!refus.length) process.exit(0);
      process.stderr.write(`\n✗ Commit refusé par les garde-fous de l'atelier (outils/garde-fous.cjs) :\n${refus.map((r) => `  - ${r}`).join('\n')}\n\n`);
      process.exit(1);
    }, (e) => {
      process.stderr.write(`✗ garde-fous.cjs : erreur interne, commit refusé par prudence (${e.message}). L'utilisateur peut passer outre avec ATELIER_SANS_GARDE_FOUS=1.\n`);
      process.exit(1);
    });
  } else {
    let brut = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (d) => { brut += d; });
    process.stdin.on('end', () => {
      let entree;
      try { entree = JSON.parse(brut); } catch { process.exit(0); }
      // Le journal des messages est tenu même quand les garde-fous sont coupés : c'est un témoin,
      // pas un contrôle. Rien n'est écrit sur stdout (il serait ajouté au contexte de Claude).
      if (entree.hook_event_name === 'UserPromptSubmit') {
        try { const racine = racineDe(entree.cwd || process.cwd()); if (racine) journaliser(racine, entree); } catch { /* jamais bloquant */ }
        process.exit(0);
      }
      if (sans) process.exit(0);
      let message = null;
      try { message = hookClaude(entree); } catch (e) {
        // Couche B en panne : signalée sans bloquer ; les couches A et C restent en place.
        process.stderr.write(`garde-fous.cjs : erreur interne, appel laissé passer (${e.message})\n`);
        process.exit(0);
      }
      if (!message) process.exit(0);
      process.stderr.write(`Garde-fou de l'atelier (outils/garde-fous.cjs) : ${message}\n`);
      process.exit(2);
    });
  }
}

module.exports = {
  interfaceDe, estSolution, segments, heredocs, desarmement, reglagesDesarmes, horsBranche, logiqueARejouer,
  entreesAlterees, comparerInstantanes, estCommandeApprobation, trouverMessage, lireJournal, journaliser,
  fichierJournal, brancheCI, verifierBrancheCI, preCommit, hookClaude, VARIABLE_ECHAPPEMENT,
};
