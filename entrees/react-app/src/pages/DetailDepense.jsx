import { Link, useParams } from 'react-router-dom';
import { obtenirDepense } from '../logique/api.js';
import { formaterDate, formaterMontant } from '../logique/format.js';
import { useChargement } from '../logique/useChargement.js';
import { Chargement, Erreur } from '../composants/Etats.jsx';

export default function DetailDepense() {
  const { id } = useParams();
  const { etat, donnees, erreur, reessayer } = useChargement(() => obtenirDepense(id));

  return (
    <div className="page" data-etat={etat}>
      {etat === 'chargement' && <Chargement />}
      {etat === 'erreur' && <Erreur message={erreur} onReessayer={reessayer} />}
      {etat === 'vide' && (
        <div className="carte">
          <h1>🤷 Dépense introuvable</h1>
          <p className="texte-secondaire">Cette dépense n'existe pas ou a été supprimée.</p>
          <Link className="bouton" to="/depenses/nouvelle">Ajouter une dépense</Link>
        </div>
      )}
      {etat === 'pret' && (
        <div className="carte">
          <h1>🧾 {donnees.libelle}</h1>
          <dl className="details">
            <dt>Montant</dt>
            <dd className="chiffre">{formaterMontant(donnees.montant)}</dd>
            <dt>Libellé</dt>
            <dd>{donnees.libelle}</dd>
            <dt>Catégorie</dt>
            <dd><span className="badge">{donnees.categorie}</span></dd>
            <dt>Date</dt>
            <dd>{formaterDate(donnees.date)}</dd>
          </dl>
        </div>
      )}
      <Link className="bouton" to="/depenses">⬅️ Retour à la liste</Link>
    </div>
  );
}
