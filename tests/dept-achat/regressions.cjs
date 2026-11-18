// Régressions volontaires sur Dept achat : chacune doit être bloquée par outils/logique.cjs.
// Lancées par outils/preuve-regressions.cjs, sur des copies jetables (entrees/ et sorties/ intacts).
//
// L'application a besoin de son serveur (Express + SQLite) : `servir` (tests/dept-achat/serveur.cjs)
// construit chaque copie et la lance avec une base jetable et le compte de test du scénario.
const { servir } = require('./serveur.cjs');

const regressions = [
  {
    description: 'un message vide n\'est plus refusé (« Veuillez saisir une demande… » disparaît)',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/App.tsx', (t) => t.replace('setInputError(\'Veuillez saisir une demande avant d’envoyer un message.\');', 'setInputError(null);'));
    },
  },
  {
    description: 'Escape ne ferme plus le menu mobile',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/components/LeftSidebar.tsx', (t) => t.replace("if (event.key === 'Escape') {", "if (event.key === 'Esc-perdu') {"));
    },
  },
  {
    description: '« Tout autoriser » ne coche plus les agents',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/components/AgentsSidebar.tsx', (t) => t.replace('onClick={onSelectAll}', 'onClick={() => {}}'));
    },
  },
  {
    description: 'un mauvais mot de passe n\'affiche plus « Identifiants invalides. », dans l\'original ET la refonte',
    cote: 'les-deux',
    appliquer(d, { modifier }) {
      modifier('src/services/authClient.ts', (t) => t.replace("message: 'Identifiants invalides.'", "message: 'Erreur.'"));
    },
  },
  {
    description: 'Escape ne ferme plus le volet des agents mobile, dans l\'original ET la refonte',
    cote: 'les-deux',
    appliquer(d, { modifier }) {
      modifier('src/components/AgentsSidebar.tsx', (t) => t.replace("if (event.key === 'Escape') {", "if (event.key === 'Esc-perdu') {"));
    },
  },
];

module.exports = regressions;
module.exports.servir = servir;
