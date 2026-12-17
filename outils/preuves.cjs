// Fonctions pures de fiabilité des preuves (M0), testées sans navigateur (outils/tests/preuves.test.cjs).
//
//   - STATUTS_PREUVE et lireResultat : le contrat de résultat de outils/logique.cjs (--resultat).
//     Seul ASSERTION_FAILED prouve qu'une régression est détectée ; une erreur d'infrastructure, un
//     délai dépassé ou une preuve absente ne prouvent jamais rien.
//   - empreinteJson : empreinte canonique d'un objet (clés triées), pour l'approbation entière.
//   - manifeste : l'instantané testé (livrable, approbation, tests, entrée, configuration).
//   - valider* : schémas stricts des rapports de contrôle (vides, incomplets ou non finis refusés).
//   - validerRegressions : au moins 4 mutations distinctes, chacune avec l'assertion qui doit l'attraper.
//   - dansDossier : frontière stricte d'un dossier servi (chemins réels, liens symboliques résolus).
//   - chercherSecrets : clés, jetons et fichiers d'environnement avant une publication.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ── Contrat de résultat ──────────────────────────────────────────────────────
const STATUTS_PREUVE = {
  PASS: 'PASS', // scénario joué, attentes respectées, logique identique
  ASSERTION_FAILED: 'ASSERTION_FAILED', // scénario joué, une assertion nommée a échoué
  INFRA_ERROR: 'INFRA_ERROR', // navigateur, serveur, chargement de page : rien n'a été vérifié
  TIMEOUT: 'TIMEOUT', // exécution arrêtée : rien n'a été vérifié
  INVALID_EVIDENCE: 'INVALID_EVIDENCE', // résultat absent, illisible ou incohérent
};
const CODES_SORTIE = { PASS: 0, ASSERTION_FAILED: 2, INFRA_ERROR: 3, INVALID_EVIDENCE: 4, TIMEOUT: 5 };

// Lit et valide un résultat écrit par logique.cjs --resultat. Renvoie toujours un objet avec un statut :
// un fichier absent ou incohérent devient INVALID_EVIDENCE (jamais un succès, jamais une détection).
function lireResultat(fichier) {
  let r;
  try { r = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch { return { statut: STATUTS_PREUVE.INVALID_EVIDENCE, raison: 'résultat absent ou illisible' }; }
  if (!r || !Object.values(STATUTS_PREUVE).includes(r.statut)) return { statut: STATUTS_PREUVE.INVALID_EVIDENCE, raison: `statut inconnu « ${r && r.statut} »` };
  if (!Array.isArray(r.assertions)) return { statut: STATUTS_PREUVE.INVALID_EVIDENCE, raison: 'liste « assertions » absente' };
  if (r.statut === STATUTS_PREUVE.ASSERTION_FAILED && !r.assertions.length) return { statut: STATUTS_PREUVE.INVALID_EVIDENCE, raison: 'ASSERTION_FAILED sans assertion nommée' };
  if (r.statut === STATUTS_PREUVE.PASS && r.assertions.length) return { statut: STATUTS_PREUVE.INVALID_EVIDENCE, raison: 'PASS avec des assertions en échec' };
  return r;
}

// ── Empreintes ───────────────────────────────────────────────────────────────
function canonique(v) {
  if (Array.isArray(v)) return v.map(canonique);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonique(v[k])]));
  return v;
}
const empreinteJson = (v) => crypto.createHash('sha256').update(JSON.stringify(canonique(v))).digest('hex');
const EMPREINTE = /^[0-9a-f]{64}$/;

// Instantané d'un travail : ce que la CI a testé et ce qu'une décision engage.
// Le livrable exclut ce qui s'écrit après la décision (decision.json, LIVRAISON.md).
function manifeste(racine, nom) {
  const { empreintes } = require('./commun.cjs');
  const dossier = (d) => (fs.existsSync(d) ? empreintes(d, []).empreinte : null);
  let approbation = null;
  try { approbation = empreinteJson(JSON.parse(fs.readFileSync(path.join(racine, 'approbations', `${nom}.json`), 'utf8'))); } catch { /* absente */ }
  const fichierOuNull = (f) => (fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : null);
  const outils = path.join(racine, 'outils');
  const configuration = crypto.createHash('sha256').update(JSON.stringify({
    node: process.versions.node.split('.')[0],
    verrou: fichierOuNull(path.join(racine, 'package-lock.json')),
    outils: fs.existsSync(outils) ? fs.readdirSync(outils).filter((f) => f.endsWith('.cjs')).sort().map((f) => [f, fichierOuNull(path.join(outils, f))]) : [],
  })).digest('hex');
  const sortie = path.join(racine, 'sorties', nom);
  return {
    livrable: fs.existsSync(sortie) ? empreintes(sortie, ['decision.json', 'LIVRAISON.md']).empreinte : null,
    approbation,
    // Les résultats régénérés par logique.cjs (non versionnés) ne font pas partie de ce qui est testé.
    tests: fs.existsSync(path.join(racine, 'tests', nom)) ? empreintes(path.join(racine, 'tests', nom), ['resultat-avant.json', 'resultat-apres.json']).empreinte : null,
    entree: dossier(path.join(racine, 'entrees', nom)),
    configuration,
  };
}
// Champs du manifeste qu'une décision engage : tout changement l'invalide.
const ENGAGES = ['livrable', 'approbation', 'tests', 'entree'];
const ecartsManifeste = (a, b) => ENGAGES.filter((k) => !a || !b || a[k] !== b[k]);

// ── Schémas des rapports ─────────────────────────────────────────────────────
const fini = (v) => typeof v === 'number' && Number.isFinite(v);
const APPAREILS = ['mobile', 'bureau'];
const NOTES = ['performance', 'accessibilite', 'bonnesPratiques', 'seo'];
const MESURES = { lcp: [0, 120000], cls: [0, 10], tbt: [0, 120000], poids: [0, 1e9] };
const TAILLES = ['mobile', 'tablette', 'bureau'];
const IMPACTS = ['critique', 'grave', 'modere', 'mineur'];

function validerLighthouse(r, f = 'lighthouse') {
  const e = [];
  if (!r || typeof r !== 'object' || !r.appareils || typeof r.appareils !== 'object') return [`${f} : « appareils » manque`];
  for (const a of APPAREILS) {
    const ap = r.appareils[a];
    if (!ap) { e.push(`${f} : appareil « ${a} » manquant`); continue; }
    for (const n of NOTES) if (!fini(ap.notes?.[n]) || ap.notes[n] < 0 || ap.notes[n] > 100) e.push(`${f} · ${a} : note « ${n} » absente ou hors de 0 à 100 (${JSON.stringify(ap.notes?.[n])})`);
    for (const [m, [min, max]] of Object.entries(MESURES)) if (!fini(ap.mesures?.[m]) || ap.mesures[m] < min || ap.mesures[m] > max) e.push(`${f} · ${a} : mesure « ${m} » absente ou hors domaine (${JSON.stringify(ap.mesures?.[m])})`);
  }
  return e;
}

function validerControle(r, f = 'controle') {
  if (!r || typeof r !== 'object') return [`${f} : rapport absent`];
  const pages = r.pages || (r.tailles ? { '/': r.tailles } : null);
  if (!pages || typeof pages !== 'object' || !Object.keys(pages).length) return [`${f} : aucune page mesurée`];
  const e = [];
  for (const [route, tailles] of Object.entries(pages)) {
    for (const t of TAILLES) {
      const x = tailles?.[t];
      if (!x) { e.push(`${f} · ${route} : taille « ${t} » manquante`); continue; }
      if (typeof x.debordementHorizontal !== 'boolean') e.push(`${f} · ${route} · ${t} : « debordementHorizontal » n'est pas un booléen`);
      if (!fini(x.largeurContenu) || !fini(x.largeurEcran) || x.largeurEcran <= 0) e.push(`${f} · ${route} · ${t} : largeurs absentes ou invalides`);
      if (!Array.isArray(x.console)) e.push(`${f} · ${route} · ${t} : « console » n'est pas une liste`);
    }
  }
  return e;
}

function validerAxe(r, f = 'accessibilite') {
  if (!r || typeof r !== 'object' || !r.pages || typeof r.pages !== 'object' || !Object.keys(r.pages).length) return [`${f} : aucune page auditée`];
  const e = [];
  if (!r.total || !IMPACTS.every((i) => fini(r.total[i]) && r.total[i] >= 0)) e.push(`${f} : « total » incomplet`);
  for (const [route, tailles] of Object.entries(r.pages)) {
    if (!tailles || !Object.keys(tailles).length) { e.push(`${f} · ${route} : aucune taille auditée`); continue; }
    for (const [t, x] of Object.entries(tailles)) {
      if (!Array.isArray(x?.violations)) { e.push(`${f} · ${route} · ${t} : « violations » n'est pas une liste`); continue; }
      x.violations.forEach((v, i) => { if (typeof v?.regle !== 'string' || !IMPACTS.includes(v?.impact)) e.push(`${f} · ${route} · ${t} : violation ${i + 1} sans règle ou impact valide`); });
    }
  }
  return e;
}

function validerInteractions(r, f = 'interactions') {
  if (!r || typeof r !== 'object') return [`${f} : rapport absent`];
  const e = [];
  if (!r.clavier || !fini(r.clavier.arrets) || !Array.isArray(r.clavier.sansFocusVisible) || typeof r.clavier.piege !== 'boolean') e.push(`${f} : « clavier » incomplet`);
  if (!r.zoom || !Object.keys(r.zoom).length || !Object.values(r.zoom).every((z) => typeof z?.debordement === 'boolean')) e.push(`${f} : « zoom » incomplet`);
  const mr = r.mouvementReduit && (r.mouvementReduit.pages || { '/': r.mouvementReduit });
  if (!mr || !Object.values(mr).every((m) => Array.isArray(m?.animationsEnBoucle))) e.push(`${f} : « mouvementReduit » incomplet`);
  if (!Array.isArray(r.etats)) e.push(`${f} : « etats » n'est pas une liste`);
  return e;
}

// ── Régressions volontaires ──────────────────────────────────────────────────
// Chaque régression nomme l'assertion qui doit l'attraper (detectePar : clé d'attente, d'observation,
// « dialogues » ou « scenario » pour un scénario interrompu). Règles : au moins 4, descriptions
// distinctes, au moins 2 assertions différentes visées, et en refonte au moins une « les-deux ».
const MIN_REGRESSIONS = 4;
function validerRegressions(liste, { original }) {
  const e = [];
  if (!Array.isArray(liste)) return ['regressions.cjs doit exporter une liste'];
  if (liste.length < MIN_REGRESSIONS) e.push(`${liste.length} régression(s) : il en faut au moins ${MIN_REGRESSIONS}, sur des parcours différents`);
  const descriptions = new Set();
  liste.forEach((r, i) => {
    const n = `régression ${i + 1}`;
    if (typeof r?.description !== 'string' || r.description.trim().length < 10) e.push(`${n} : description absente ou trop courte`);
    else if (descriptions.has(r.description.trim())) e.push(`${n} : description en double (« ${r.description} »)`);
    else descriptions.add(r.description.trim());
    if (typeof r?.appliquer !== 'function') e.push(`${n} : « appliquer » doit être une fonction`);
    if (r?.cote !== undefined && !['apres', 'les-deux'].includes(r.cote)) e.push(`${n} : « cote » doit valoir apres ou les-deux`);
    const d = r?.detectePar;
    if (!(typeof d === 'string' && d.trim()) && !(Array.isArray(d) && d.length && d.every((x) => typeof x === 'string' && x.trim()))) {
      e.push(`${n} : « detectePar » manque (l'assertion ou l'observation qui doit attraper cette régression)`);
    }
  });
  const visees = new Set(liste.flatMap((r) => [].concat(r?.detectePar || [])));
  if (liste.length >= MIN_REGRESSIONS && visees.size < 2) e.push('toutes les régressions visent la même assertion : il en faut au moins 2 différentes');
  if (original && !liste.some((r) => r?.cote === 'les-deux')) e.push('refonte : au moins une régression doit être injectée des deux côtés (cote: \'les-deux\'), que seule une attente peut attraper');
  return e;
}
// Une régression est bloquée seulement si le contrôle non muté passe ET si la version mutée échoue
// sur l'une des assertions annoncées.
function regressionBloquee(controle, mute, detectePar) {
  if (controle?.statut !== STATUTS_PREUVE.PASS) return { bloquee: false, raison: `contrôle non muté ${controle?.statut || 'absent'} : aucune preuve possible` };
  if (mute?.statut !== STATUTS_PREUVE.ASSERTION_FAILED) return { bloquee: false, raison: mute?.statut === STATUTS_PREUVE.PASS ? 'la régression passe : aucune assertion ne l\'attrape' : `${mute?.statut || 'résultat absent'} : rien n'a été vérifié (${mute?.raison || 'voir le journal'})` };
  const visees = [].concat(detectePar);
  const touchees = mute.assertions.map((a) => a.cle);
  if (!visees.some((v) => touchees.includes(v))) return { bloquee: false, raison: `attrapée par ${touchees.join(', ')}, pas par l'assertion annoncée (${visees.join(', ')}) : corriger detectePar ou renforcer le scénario` };
  return { bloquee: true, raison: mute.assertions.filter((a) => visees.includes(a.cle)).map((a) => a.message).join(' ; ').slice(0, 200) };
}

// ── Frontière d'un dossier servi ─────────────────────────────────────────────
// Vrai seulement si `fichier`, une fois ses liens symboliques résolus, est DANS `racine` (racine
// elle-même résolue). Refuse les dossiers voisins au nom plus long (sorties/demo2 pour sorties/demo).
function dansDossier(racine, fichier) {
  let r, f;
  try { r = fs.realpathSync(racine); f = fs.realpathSync(fichier); } catch { return false; }
  return f === r || f.startsWith(r + path.sep);
}

// ── Secrets avant publication ────────────────────────────────────────────────
const FICHIERS_SECRETS = /^(\.env(\..*)?|.*\.(pem|key|p12|pfx)|id_(rsa|ed25519|ecdsa)|\.npmrc|\.netrc|credentials(\.json)?|.*\.sqlite3?|.*\.db)$/i;
const MOTIFS_SECRETS = [
  ['clé privée', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['clé AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['jeton GitHub', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['clé API (sk-…)', /\bsk-(?:ant-|proj-|live_|test_)?[A-Za-z0-9_-]{20,}\b/],
  ['jeton Slack', /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/],
  ['clé Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['secret en clair', /\b(?:api[_-]?key|secret|password|mot[_-]?de[_-]?passe|token)\s*[:=]\s*["'][^"'\s]{12,}["']/i],
];
function chercherSecrets(dossier) {
  const trouves = [];
  (function parcourir(d) {
    for (const n of fs.readdirSync(d)) {
      const c = path.join(d, n);
      const rel = path.relative(dossier, c).split(path.sep).join('/');
      const st = fs.statSync(c);
      if (st.isDirectory()) { parcourir(c); continue; }
      if (FICHIERS_SECRETS.test(n)) { trouves.push(`${rel} : fichier sensible`); continue; }
      if (st.size > 2 * 1024 * 1024 || !/\.(html?|css|m?js|json|txt|md|svg|xml|map)$/i.test(n)) continue;
      const t = fs.readFileSync(c, 'utf8');
      for (const [quoi, re] of MOTIFS_SECRETS) if (re.test(t)) trouves.push(`${rel} : ${quoi}`);
    }
  })(dossier);
  return trouves;
}

module.exports = {
  STATUTS_PREUVE, CODES_SORTIE, lireResultat, empreinteJson, EMPREINTE, manifeste, ENGAGES, ecartsManifeste,
  validerLighthouse, validerControle, validerAxe, validerInteractions,
  MIN_REGRESSIONS, validerRegressions, regressionBloquee, dansDossier, chercherSecrets,
};
