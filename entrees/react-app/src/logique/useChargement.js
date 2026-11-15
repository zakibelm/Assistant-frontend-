// Hook de chargement : expose l'état (chargement | pret | erreur | vide) d'un appel à l'API.
// Logique métier : ne pas modifier lors d'une refonte.
import { useCallback, useEffect, useState } from 'react';

export function useChargement(charger, estVide = (d) => d == null || (Array.isArray(d) && d.length === 0)) {
  const [etat, setEtat] = useState('chargement');
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [essai, setEssai] = useState(0);

  useEffect(() => {
    let actif = true;
    setEtat('chargement');
    setErreur(null);
    charger()
      .then((d) => {
        if (!actif) return;
        setDonnees(d);
        setEtat(estVide(d) ? 'vide' : 'pret');
      })
      .catch((e) => {
        if (!actif) return;
        setErreur(e.message);
        setEtat('erreur');
      });
    return () => { actif = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [essai]);

  const reessayer = useCallback(() => setEssai((n) => n + 1), []);
  return { etat, donnees, erreur, reessayer };
}
