import { Link } from 'react-router-dom';

export function Chargement() {
  return (
    <div className="chargement">
      <div className="spinner"></div>
      <p className="texte-secondaire">Chargement en cours... ⏳</p>
    </div>
  );
}

export function Erreur({ message, onReessayer }) {
  return (
    <div className="carte carte-erreur">
      <h2>😱 Oups, une erreur !</h2>
      <p>{message}</p>
      <button type="button" className="bouton" onClick={onReessayer}>Réessayer</button>
    </div>
  );
}

export function Vide() {
  return (
    <div className="carte">
      <h2>📭 Aucune dépense pour l'instant</h2>
      <p className="texte-secondaire">Commencez par enregistrer votre première note de frais.</p>
      <Link className="bouton" to="/depenses/nouvelle">Ajouter une dépense</Link>
    </div>
  );
}
