import { Link, useLocation } from 'react-router-dom';
import { listerDepenses } from '../logique/api.js';
import { formaterDate, formaterMontant } from '../logique/format.js';
import { useChargement } from '../logique/useChargement.js';
import { Chargement, Erreur, Vide } from '../composants/Etats.jsx';

export default function ListeDepenses() {
  const { etat, donnees, erreur, reessayer } = useChargement(listerDepenses);
  const confirmation = useLocation().state?.confirmation;

  return (
    <div className="page" data-etat={etat}>
      <h1>📋 Mes dépenses</h1>
      <p className="texte-secondaire">Retrouvez ici toutes vos notes de frais 🙌</p>

      {confirmation && <div className="alerte-succes" role="status">✅ {confirmation}</div>}

      {etat === 'chargement' && <Chargement />}
      {etat === 'erreur' && <Erreur message={erreur} onReessayer={reessayer} />}
      {etat === 'vide' && <Vide />}
      {etat === 'pret' && (
        <div className="carte">
          <table className="tableau">
            <thead>
              <tr>
                <th>Date</th>
                <th>Libellé</th>
                <th>Catégorie</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Justificatif</th>
              </tr>
            </thead>
            <tbody>
              {donnees.map((d) => (
                <tr key={d.id}>
                  <td>{formaterDate(d.date)}</td>
                  <td><Link to={`/depenses/${d.id}`}>{d.libelle}</Link></td>
                  <td><span className="badge">{d.categorie}</span></td>
                  <td>{formaterMontant(d.montant)}</td>
                  <td className="texte-secondaire">En attente de validation</td>
                  <td className="texte-secondaire">Aucun fichier joint</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Link className="bouton" to="/depenses/nouvelle">➕ Ajouter une dépense</Link>
    </div>
  );
}
