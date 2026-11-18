import { domMax } from 'motion/react';

// Fonctions d'animation de Motion (animate/exit, layoutId de la pastille du menu), chargées à part
// par <LazyMotion> : le premier écran n'attend pas ce module pour s'afficher.
export default domMax;
