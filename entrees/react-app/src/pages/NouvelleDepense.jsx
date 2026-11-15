import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ajouterDepense, messageAjout } from '../logique/api.js';
import { CATEGORIES, normaliserDepense, validerDepense } from '../logique/validation.js';

const VIDE = { montant: '', libelle: '', date: '', categorie: '' };

export default function NouvelleDepense() {
  const navigate = useNavigate();
  const [valeurs, setValeurs] = useState(VIDE);
  const [erreurs, setErreurs] = useState({});
  const [envoi, setEnvoi] = useState(false);
  const [erreurServeur, setErreurServeur] = useState(null);

  function changer(e) {
    setValeurs({ ...valeurs, [e.target.name]: e.target.value });
  }

  async function soumettre(e) {
    e.preventDefault();
    const trouvees = validerDepense(valeurs);
    setErreurs(trouvees);
    setErreurServeur(null);
    if (Object.keys(trouvees).length) return;
    setEnvoi(true);
    try {
      const nouvelle = await ajouterDepense(normaliserDepense(valeurs));
      navigate('/depenses', { state: { confirmation: messageAjout(nouvelle) } });
    } catch (err) {
      setErreurServeur(err.message);
      setEnvoi(false);
    }
  }

  const champ = (nom) => ({
    id: `champ-${nom}`,
    name: nom,
    value: valeurs[nom],
    onChange: changer,
    'aria-invalid': erreurs[nom] ? 'true' : 'false',
    'aria-describedby': `erreur-${nom}`,
  });

  const message = (nom) => (
    <p className="message-erreur" id={`erreur-${nom}`}>{erreurs[nom] || ''}</p>
  );

  return (
    <div className="page">
      <h1>✍️ Nouvelle dépense</h1>
      <p className="texte-secondaire">Remplissez le formulaire ci-dessous pour ajouter une note de frais 🎉</p>

      <form className="carte formulaire" onSubmit={soumettre} noValidate>
        <label htmlFor="champ-montant">Montant (€)</label>
        <input type="text" inputMode="decimal" placeholder="Ex : 42,50" {...champ('montant')} />
        {message('montant')}

        <label htmlFor="champ-libelle">Libellé</label>
        <input type="text" placeholder="Ex : Déjeuner client" {...champ('libelle')} />
        {message('libelle')}

        <label htmlFor="champ-date">Date</label>
        <input type="date" {...champ('date')} />
        {message('date')}

        <label htmlFor="champ-categorie">Catégorie</label>
        <select {...champ('categorie')}>
          <option value="">-- Choisir --</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {message('categorie')}

        {erreurServeur && <p className="message-erreur" role="alert">{erreurServeur}</p>}

        <button type="submit" className="bouton bouton-grand" disabled={envoi}>
          {envoi ? 'Envoi... ⏳' : '💾 Enregistrer la dépense'}
        </button>
      </form>
    </div>
  );
}
