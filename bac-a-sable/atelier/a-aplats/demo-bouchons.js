// GÉNÉRÉ depuis tests/atelier/bouchons.cjs — bac à sable seulement, absent de la refonte.
(function(){var module={exports:{}};
// Bouchons d'API de la page Atelier (Mon-Dev-Z12), d'après entrees/atelier/_reference-serveur/server.cjs.
// Chaque état reproduit une réponse réelle de GET /api/turns (projection readTurns), de GET /api/credit
// et des fichiers de projet lus par la page. Utilisé par tests/atelier/serveur.cjs (captures, Lighthouse,
// accessibilité, CI) et par tests/atelier/scenario.cjs (logique métier, via page.route).
// Ne fait pas partie de la refonte : entrees/ n'est jamais modifié.

const P_ANCIEN = 'p-20261208-091200-3c1d';
const P_TERMINE = 'p-20261210-143005-9e2a';
const P_COURANT = 'p-20261212-101500-a1b2';

// Champs communs de la projection readTurns (valeurs par défaut du serveur).
function projet(extra) {
  return Object.assign({
    id: P_COURANT, titre: 'Projet', etat: 'plan_pret', creee: '2026-12-12T10:15:00Z', message: '', statut: null,
    phase: null, variante: null, direction: 0, mode: 'auto', modeEff: 'code', contrat: false, questions: [],
    verdict: null, approval: false, tours_correction: 0, reprise: false, reserves_acceptees: [], resume: null,
    remarques: [], zip_disponible: false,
  }, extra);
}

const BILAN_OK = [
  { controle: 'tests', statut: 'pass', compteurs: { tests: 42, pass: 42, fail: 0, skipped: 1 } },
  { controle: 'frozen', statut: 'pass', compteurs: { tests: 12, pass: 12, fail: 0 } },
  { controle: 'secrets', statut: 'pass', compteurs: { fichiers: 37, alertes: 0 } },
];

const ancien = projet({
  id: P_ANCIEN, titre: 'Infolettre hebdomadaire', etat: 'construit', creee: '2026-12-08T09:12:00Z',
  phase: 'complet', modeEff: 'front', mode: 'front', verdict: 'APPROVE', approval: true, variante: 'A',
});
const termine = projet({
  id: P_TERMINE, titre: 'API de facturation PME', etat: 'construit', creee: '2026-12-10T14:30:05Z',
  phase: 'complet', modeEff: 'code', mode: 'code', verdict: 'APPROVE', approval: true,
  bilan: BILAN_OK, rapport_preuves: true, zip_disponible: true,
});

// L'activité « depuis » est recalculée à chaque requête (95 s écoulées) pour un chrono réaliste.
function enCours() {
  const depuis = new Date(Date.now() - 95000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  return projet({
    titre: 'Carnet de rendez-vous clinique', etat: 'construction_en_cours', mode: 'fullstack', modeEff: 'fullstack',
    contrat: true, verdict: 'APPROVE', approval: true, variante: 'A', message: 'Construction lancée par le propriétaire',
    activite: { etape: 'construction', nom_etape: 'Construction de la solution', numero: 2, sur: 3, tour: 1, tours_max: 3, depuis, attendu_secondes: 900 },
  });
}

const QUESTIONS = [
  { id: 'q1', q: 'Qui prend les rendez-vous ?', options: ['Les patients en ligne', 'La réception seulement', 'Les deux'], defaut: 2 },
  { id: 'q2', q: 'Faut-il des rappels automatiques ?', options: ['Courriel', 'SMS', 'Aucun'], defaut: 0 },
];

const REMARQUES = [
  { id: 'R-01', gravite: 'high', constat: 'Le plan ne dit pas comment un créneau déjà pris est refusé.', correctif: 'Ajouter une contrainte d’unicité sur (praticien, début) et un test de conflit.' },
  { id: 'R-02', gravite: 'medium', constat: 'Aucune règle de fuseau horaire pour les rappels.', correctif: 'Stocker en UTC, afficher en America/Toronto.' },
];

const DIRECTIONS_FICHIER = JSON.stringify({ directions: [
  { nom: 'Cabinet calme', concept: 'Blanc cassé, typographie humaniste' },
  { nom: 'Tableau de bord dense', concept: 'Grille serrée, chiffres en avant' },
  { nom: 'Rendez-vous chaleureux', concept: 'Tons terre, grandes cartes' },
] });

const CREDIT_OK = { connu: true, claude: { epuise: false }, chatgpt: { epuise: false } };
const CREDIT_EPUISE = { connu: true, claude: { epuise: false }, chatgpt: { epuise: true, prochain_essai: '2026-12-12T16:40:00Z' } };

// États nommés : turns() → corps de GET /api/turns ; credit → GET /api/credit.
const ETATS = {
  vide: { turns: () => ({ projets: [] }), credit: CREDIT_OK },
  'en-cours': { turns: () => ({ projets: [ancien, termine, enCours()] }), credit: CREDIT_EPUISE },
  clarification: {
    turns: () => ({ projets: [ancien, projet({ titre: 'Carnet de rendez-vous clinique', etat: 'plan_pret', mode: 'auto', modeEff: 'fullstack', questions: QUESTIONS })] }),
    credit: CREDIT_OK,
  },
  revue: {
    turns: () => ({ projets: [ancien, projet({ titre: 'Carnet de rendez-vous clinique', etat: 'revue_terminee', verdict: 'REVISE', mode: 'code', modeEff: 'code', resume: 'Plan solide, deux points à préciser avant de construire.', remarques: REMARQUES, tours_correction: 0 })] }),
    credit: CREDIT_OK,
  },
  directions: {
    turns: () => ({ projets: [ancien, projet({ titre: 'Carnet de rendez-vous clinique', etat: 'construit', phase: 'front1', mode: 'front', modeEff: 'front', verdict: 'APPROVE', approval: true })] }),
    credit: CREDIT_OK,
  },
  termine: { turns: () => ({ projets: [ancien, termine] }), credit: CREDIT_OK },
};

// Fichiers des projets (GET /api/projects/<id>/files et /file?path=…).
const FICHIERS = {
  [P_TERMINE]: {
    'README.md': '# API de facturation PME\n\nServeur Node, tests node:test.\n',
    'package.json': '{\n  "name": "facturation",\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n',
    'src/factures.js': 'export function total(lignes) {\n  return lignes.reduce((s, l) => s + l.qte * l.prix, 0);\n}\n',
    'test/factures.test.js': "import { total } from '../src/factures.js';\n",
  },
  [P_COURANT]: {
    'bac-a-sable/ui/directions.json': DIRECTIONS_FICHIER,
    'plan.md': '# Carnet de rendez-vous\n',
  },
  [P_ANCIEN]: {
    'index.html': '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Infolettre</title></head><body style="font:16px system-ui;padding:24px"><h1>Infolettre hebdomadaire</h1><p>Aperçu construit.</p></body></html>',
    // Deux modèles d'aperçu : servent à vérifier qu'un changement de modèle efface le précédent (variantes).
    'variante-a.html': '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Infolettre A</title></head><body style="font:16px system-ui;padding:24px"><h1>Infolettre hebdomadaire — modèle A</h1><script>window.minuterie = setInterval(function () {}, 1000);</script></body></html>',
    'variante-b.html': '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Infolettre B</title></head><body style="font:16px system-ui;padding:24px"><h1>Infolettre hebdomadaire — modèle B</h1></body></html>',
  },
};

// Répond à une requête d'API. Renvoie { status, body } (body objet JSON) ou null si non géré.
// `etat` : nom d'état ; `methode`, `chemin` (avec la chaîne de requête), `corps` (texte).
function repondre(etat, methode, chemin, corps) {
  const e = ETATS[etat] || ETATS['en-cours'];
  const u = new URL(chemin, 'http://x');
  const p = u.pathname;
  if (methode === 'GET' && p === '/api/turns') return { status: 200, body: e.turns() };
  if (methode === 'GET' && p === '/api/credit') return { status: 200, body: e.credit };
  let m = /^\/api\/projects\/(p-\d{8}-\d{6}-[0-9a-f]{4})\/(files|file|zip)$/.exec(p);
  if (m && methode === 'GET') {
    const f = FICHIERS[m[1]] || {};
    if (m[2] === 'files') return { status: 200, body: { files: Object.keys(f).sort() } };
    if (m[2] === 'zip') return u.searchParams.get('controle') === '1' ? { status: 200, body: { zip_disponible: m[1] === P_TERMINE } } : { status: 200, body: { zip: true } };
    const chemin2 = u.searchParams.get('path') || '';
    return f[chemin2] != null ? { status: 200, body: { path: chemin2, content: f[chemin2] } } : { status: 404, body: { error: 'introuvable' } };
  }
  m = /^\/api\/turns\/(p-\d{8}-\d{6}-[0-9a-f]{4})\/(note|review|build|accept-build|front|front2|contrat|clarify|resolve|apply|direction|choix|mode)$/.exec(p);
  if ((m || p === '/api/turns/plan') && methode === 'POST') {
    let j = null; try { j = corps ? JSON.parse(corps) : null; } catch { j = null; }
    if (p === '/api/turns/plan' && j && j.text === 'occupe') return { status: 409, body: { error: 'busy' } };
    return { status: 202, body: { ok: true } };
  }
  if (/^\/api\/credit\/(chatgpt|claude)\/clear$/.test(p) && methode === 'POST') return { status: 202, body: { ok: true } };
  if (p.startsWith('/api/')) return { status: 404, body: { error: 'not_found' } };
  return null;
}

module.exports = { ETATS, FICHIERS, repondre, P_ANCIEN, P_TERMINE, P_COURANT, QUESTIONS, REMARQUES };
window.ATELIER_BOUCHONS=module.exports;})();
