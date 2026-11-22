// Préchargement pour les outils de l'atelier qui servent un dossier statique (silhouettes, apercu,
// mouvement) : l'original de Boussole n'a pas de page statique (application FastAPI), et rien ne
// s'écrit dans entrees/. Ce module redirige le service de entrees/boussole vers son export statique,
// rendu par le vrai serveur : references/boussole/original-statique (tests/boussole/statique.cjs).
// Usage : node -r ./tests/boussole/prechargement.cjs outils/silhouettes.cjs boussole
// Les outils ne sont pas modifiés : seule la fonction `servir` de outils/commun.cjs est enveloppée.
const path = require('path');
const commun = require('../../outils/commun.cjs');
const RACINE = path.resolve(__dirname, '..', '..');
const ORIGINAL = path.join(RACINE, 'entrees', 'boussole');
const EXPORT = path.join(RACINE, 'references', 'boussole', 'original-statique');
const servirStatique = commun.servir;
commun.servir = (dossier) => servirStatique(path.resolve(dossier) === ORIGINAL ? EXPORT : dossier);
