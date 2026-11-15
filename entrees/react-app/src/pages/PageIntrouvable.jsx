import { Link } from 'react-router-dom';

export default function PageIntrouvable() {
  return (
    <div className="page">
      <div className="carte">
        <h1>🙈 Oups ! 404</h1>
        <p>Page introuvable.</p>
        <p className="texte-secondaire">La page que vous cherchez n'existe pas ou a été déplacée.</p>
        <Link className="bouton" to="/">🏠 Retour à l'accueil</Link>
      </div>
    </div>
  );
}
