// Régressions volontaires de Boussole : chacune doit être bloquée par outils/logique.cjs (scénario et attentes).
// Lancées par outils/preuve-regressions.cjs sur des copies jetables : entrees/ et sorties/ restent intacts.
// Chemins relatifs à la racine de l'interface (copie de entrees/boussole ou de sorties/boussole).
const T = 'src/boussole/ui/templates/';

module.exports = [
  {
    description: 'le champ « reason » du formulaire de décision est renommé (la raison n\'est plus envoyée)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier(`${T}project.html`, (t) => t.replace('name="reason"', 'name="raison"')); },
  },
  {
    description: 'la réponse d\'un agent ne s\'insère plus dans #answers (hx-target changé)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier(`${T}project.html`, (t) => t.replace('hx-target="#answers"', 'hx-target="#reponses"')); },
  },
  {
    description: 'le nom du projet n\'est plus obligatoire dans le navigateur (required retiré)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier(`${T}projects.html`, (t) => t.replace(/name="name" required/, 'name="name"')); },
  },
  {
    description: 'les liens de la liste ne mènent plus à la page du projet',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier(`${T}projects.html`, (t) => t.replace('href="/projects/{{ p.id }}"', 'href="/projet/{{ p.id }}"')); },
  },
  {
    description: 'le choix du modèle d\'un agent n\'affiche plus son statut (hx-target changé)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier(`${T}_agent_row.html`, (t) => t.split('hx-target="#status-{{ slug }}"').join('hx-target="#etat-{{ slug }}"')); },
  },
  {
    description: 'un refus sans raison est accepté, dans l\'original ET la refonte (contrôle Python retiré)',
    cote: 'les-deux',
    appliquer(d, { modifier }) { modifier('src/boussole/projects/assistant.py', (t) => t.replace('if not reason.strip():\n            raise ValueError("Un refus demande une raison.")', 'pass')); },
  },
];

// Application avec serveur : chaque copie est lancée par le vrai serveur de test (SQLite jetable, sans clé).
module.exports.servir = (dossierCopie) => require('./serveur.cjs').servir(dossierCopie);
