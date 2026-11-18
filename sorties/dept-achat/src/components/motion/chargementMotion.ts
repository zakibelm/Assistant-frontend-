import { useSyncExternalStore } from 'react';

import { quandInactif } from './vie';

// Fonctions d'animation de Motion (domMax) : module à part, demandé une fois la page chargée et au
// repos, ou plus tôt au premier geste (pointerdown, keydown). Tant qu'il n'est pas arrivé, les
// composants m.* n'animent rien : useFonctionsMotionPretes() permet de ne pas leur donner d'état
// `initial` caché (volets mobiles, voile, zone principale), qu'ils garderaient sinon jusqu'à
// l'arrivée du module.
let pretes = false;
const abonnes = new Set<() => void>();

function auReposOuPremierGeste(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const geste = new Promise<void>((ok) => {
    const options = { once: true, capture: true, passive: true } as const;
    const declencher = () => {
      window.removeEventListener('pointerdown', declencher, options);
      window.removeEventListener('keydown', declencher, options);
      ok();
    };
    window.addEventListener('pointerdown', declencher, options);
    window.addEventListener('keydown', declencher, options);
  });
  return Promise.race([quandInactif(), geste]);
}

const fonctions = auReposOuPremierGeste()
  .then(() => import('./fonctionsMotion'))
  .then((r) => {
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
