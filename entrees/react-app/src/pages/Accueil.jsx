import { Link } from 'react-router-dom';
import { listerDepenses, resumerMois } from '../logique/api.js';
import { formaterMontant } from '../logique/format.js';
import { useChargement } from '../logique/useChargement.js';
import { Chargement, Erreur, Vide } from '../composants/Etats.jsx';

export default function Accueil() {
  const { etat, donnees, erreur, reessayer } = useChargement(listerDepenses);
  const resume = donnees ? resumerMois(donnees) : null;

  return (
    <div className="page" data-etat={etat}>
      <section className="hero">
        <h1>🚀 Bienvenue sur Frais+ !</h1>
        <p className="texte-secondaire">La solution révolutionnaire pour gérer vos notes de frais en toute simplicité ✨</p>
      </section>

      {etat === 'chargement' && <Chargement />}
      {etat === 'erreur' && <Erreur message={erreur} onReessayer={reessayer} />}
      {etat === 'vide' && <Vide />}
      {etat === 'pret' && (
        <section className="grille-resume" aria-label="Résumé du mois">
          <div className="carte">
            <h2>💰 Total du mois</h2>
            <p className="chiffre">{formaterMontant(resume.total)}</p>
            <p className="texte-secondaire">{resume.nombreDuMois} dépense{resume.nombreDuMois > 1 ? 's' : ''} ce mois-ci</p>
          </div>
          <div className="carte">
            <h2>📊 Nombre de dépenses</h2>
            <p className="chiffre">{resume.nombre}</p>
            <p className="texte-secondaire">{resume.nombre} dépense{resume.nombre > 1 ? 's' : ''} au total</p>
          </div>
        </section>
      )}

      <Link className="bouton bouton-grand" to="/depenses">Voir mes dépenses 👉</Link>
    </div>
  );
}
