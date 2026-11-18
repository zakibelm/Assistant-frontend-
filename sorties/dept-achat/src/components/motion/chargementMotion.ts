import { useSyncExternalStore } from 'react';

// Fonctions d'animation de Motion (domMax) : module à part, demandé dès l'évaluation de ce fichier
// (sans attendre le repos de la page). Tant qu'il n'est pas arrivé, les composants m.* n'animent
// rien : useFonctionsMotionPretes() permet de ne pas leur donner d'état `initial` caché (volets
// mobiles, voile, zone principale), qu'ils garderaient sinon jusqu'à l'arrivée du module.
let pretes = false;
const abonnes = new Set<() => void>();

const fonctions = import('./fonctionsMotion').then((r) => {
  pretes = true;
  abonnes.forEach((f) => f());
  return r.default;
});

export const chargerFonctionsMotion = () => fonctions;

function abonner(f: () => void) {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

export function useFonctionsMotionPretes(): boolean {
  return useSyncExternalStore(abonner, () => pretes, () => false);
}
