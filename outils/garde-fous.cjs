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
//      Pendant une fusion (MERGE_HEAD), seule la règle 2 s'applique : fusionner la branche
//      principale dans un travail apporte légitimement des changements de la solution.
//
//   B. Hooks Claude Code (.claude/settings.json), pour tous les agents :
//      - PreToolUse Edit/Write/MultiEdit/NotebookEdit : règles 1 et 4 avant l'écriture ;
//        approbations/<nom>-scenario.cjs (scénario approuvé) n'est jamais réécrit à la main ;
//      - PreToolUse Bash : refuse ce qui désarmerait la couche A (--no-verify, git commit -n,
//        core.hooksPath, .git/hooks) et réactive core.hooksPath s'il a disparu ;
//      - PostToolUse Bash : compare l'état de entrees/ avant et après la commande ; une entrée déjà
//        commitée modifiée, supprimée ou complétée est signalée à Claude avec la commande pour la restaurer.
//
//   C. CI (outils/ci.cjs → verifierBrancheCI) : sur la branche principale et ses pull requests,
//      échoue si un travail autre que demo est présent. C'est le filet pour ce qui contourne les
//      hooks git (fusion en avance rapide, cherry-pick, commit fait ailleurs).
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

const DOSSIERS_TRAVAIL = ['entrees', 'bac-a-sable', 'sorties', 'references', 'tests'];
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
const estScenarioApprouve = (chemin) => /^approbations\/.+-scenario\.cjs$/.test(normal(chemin));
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

// Ce qui, dans une commande, désarmerait les hooks git. Renvoie la raison, ou null.
// Recherche volontairement grossière sur le texte brut : elle voit aussi l'intérieur de
// sh -c "…", eval, alias ; mieux vaut un faux refus (expliqué) qu'un hook contourné.
function desarmement(commande) {
  if (/--no-verify\b/.test(commande)) return '--no-verify saute les hooks git de l\'atelier';
  // Changer core.hooksPath (git config …, git -c core.hooksPath=…) ; le lire reste permis.
  if (/hooks-?path\s*=/i.test(commande)) return 'core.hooksPath désigne les hooks git de l\'atelier ; ne pas le changer';
  const config = commande.match(/\bconfig\b[^\n;&|]*hooks-?path[^\n;&|]*/i);
  if (config && !/--get\b|--get-all\b|--list\b|\s-l\b/.test(config[0])) return 'core.hooksPath désigne les hooks git de l\'atelier ; ne pas le changer';
  if (/\.git\/hooks\b/.test(commande)) return '.git/hooks ne doit pas être modifié';
  if (/ATELIER_SANS_GARDE_FOUS/.test(commande)) return 'ATELIER_SANS_GARDE_FOUS est réservé à l\'utilisateur';
  for (const mots of segments(commande)) {
    for (let i = 0; i < mots.length; i++) {
      if (mots[i] !== 'git') continue;
      let j = i + 1;
      while (j < mots.length && mots[j].startsWith('-')) j += mots[j] === '-C' || mots[j] === '-c' ? 2 : 1;
      if (mots[j] === 'commit' && mots.slice(j + 1).some((a) => /^-[a-zA-Z]*n[a-zA-Z]*$/.test(a) && !a.startsWith('--'))) {
        return 'git commit -n (--no-verify) saute les hooks git de l\'atelier';
      }
    }
  }
  return null;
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

// Règle 1 après une commande : compare deux instantanés { chemin: signature } de entrees/.
// suivis : Set des fichiers de entrees/ commités ; deposees : interfaces déjà déposées.
function comparerInstantanes(avant, apres, suivis, deposees) {
  const touches = [];
  for (const chemin of new Set([...Object.keys(avant), ...Object.keys(apres)])) {
    if (avant[chemin] === apres[chemin]) continue;
    if (suivis.has(chemin) || deposees.has(interfaceDe(chemin))) touches.push(chemin);
  }
  return touches.sort();
}

// ---------- Accès à git et au système de fichiers ----------

function git(racine, args) {
  return execFileSync('git', args, { cwd: racine, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}
const listeZ = (sortie) => sortie.split('\0').filter(Boolean);
function racineDe(cwd) {
  try { return git(cwd, ['rev-parse', '--show-toplevel']).trim(); } catch { return null; }
}
function brancheDe(racine) {
  try { return git(racine, ['symbolic-ref', '--short', '-q', 'HEAD']).trim() || null; } catch { return null; }
}
// Fichiers de entrees/ commités (index), et interfaces déjà déposées.
function etatEntrees(racine) {
  const suivis = new Set(listeZ(git(racine, ['ls-files', '-z', '--', 'entrees'])));
  return { suivis, deposees: new Set([...suivis].map(interfaceDe).filter(Boolean)) };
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
  const branche = brancheDe(racine);
  if (!branche) return []; // HEAD détachée (cherry-pick de rattrapage) : la CI reste le filet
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
  const apres = entree.hook_event_name === 'PostToolUse';

  if (['Edit', 'MultiEdit', 'Write', 'NotebookEdit'].includes(outil) && !apres) {
    const rel = versRacine(donnees.file_path || donnees.notebook_path);
    if (!rel) return null;
    if (estEntree(rel)) {
      const { suivis, deposees } = etatEntrees(racine);
      if (suivis.has(rel) || fs.existsSync(path.join(racine, rel)) || deposees.has(interfaceDe(rel))) {
        return `${rel} appartient à une entrée déposée : elle n'est jamais modifiée ni complétée (CLAUDE.md). `
          + `Travaillez dans bac-a-sable/ ou sorties/. Déposer une nouvelle interface dans entrees/ reste permis.`;
      }
    }
    if (estScenarioApprouve(rel)) return `${rel} est la copie du scénario approuvé : seul node outils/approbation.cjs enregistrer l'écrit.`;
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
    installer(racine); // réarme les hooks git s'ils ont été perdus (nouveau clone, config effacée)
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
  const { suivis, deposees } = etatEntrees(racine);
  const touches = comparerInstantanes(avant, instantane(racine), suivis, deposees);
  if (!touches.length) return null;
  return `cette commande a modifié, supprimé ou ajouté des fichiers d'une entrée déposée : ${touches.join(', ')}. `
    + `Les entrées ne changent jamais (CLAUDE.md). Restaurez : git restore --source=HEAD --staged --worktree -- ${touches.filter((t) => suivis.has(t)).join(' ') || '<fichier>'} `
    + `et supprimez les fichiers ajoutés. Puis signalez-le à l'utilisateur.`;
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
  return { branche, intrus: horsBranche(branche, fichiers) };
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
    if (sans) process.exit(0);
    let brut = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (d) => { brut += d; });
    process.stdin.on('end', () => {
      let entree;
      try { entree = JSON.parse(brut); } catch { process.exit(0); }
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
  interfaceDe, estSolution, segments, desarmement, horsBranche, logiqueARejouer,
  entreesAlterees, comparerInstantanes, brancheCI, verifierBrancheCI, preCommit, hookClaude,
};
