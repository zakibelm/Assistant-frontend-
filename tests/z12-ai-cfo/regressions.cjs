// Régressions volontaires sur les parcours critiques de Z12 AI CFO Suite : chacune doit être bloquée
// par outils/logique.cjs (attentes du scénario, ou comparaison avec l'original).
// Lancées par outils/preuve-regressions.cjs sur des copies jetables (entrees/ et sorties/ intacts),
// avec le vrai backend jetable de tests/z12-ai-cfo/serveur.cjs.
const { servir } = require('./serveur.cjs');

module.exports = [
  {
    description: 'un formulaire de connexion vide part au serveur, dans l\'original ET la refonte',
    cote: 'les-deux',
    appliquer(d, { modifier }) {
      modifier('src/components/LoginView.tsx', (t) => t.replace('if (!email.trim() || !password) {', 'if (false) {'));
    },
  },
  {
    description: 'le bouton « Se déconnecter » ne ferme plus la session côté serveur',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('App.tsx', (t) => t.replace('className="bouton-sortie" onClick={()=>auth?.logout()}', 'className="bouton-sortie" onClick={()=>{}}'));
    },
  },
  {
    description: 'les appels à s\'inscrire de la page d\'accueil pointent vers une route qui n\'existe pas',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('landing.html', (t) => t.replaceAll('href="/register"', 'href="/inscription"'));
    },
  },
  {
    description: 'la FAQ de la page d\'accueil ne s\'ouvre plus (script de la FAQ non branché)',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/accueil/a/main.ts', (t) => t.replace(/\nfaq\(\);/, '\n'));
    },
  },
  {
    description: 'le bouton « + Client » n\'envoie plus la création du dossier client',
    cote: 'apres',
    appliquer(d, { modifier }) {
      modifier('src/components/ClientFolders.tsx', (t) => t.replace('call("/api/clients", "POST", { name })', 'call("/api/clients", "GET")'));
    },
  },
];

module.exports.servir = servir;
