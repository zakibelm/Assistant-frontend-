// Chargement différé du moteur de mouvement (GSAP + plugins + Lenis, src/atelier/motion.ts).
// Le premier rendu n'attend jamais GSAP : le module est demandé quand le navigateur est inactif
// (dès l'écran de connexion), puis gardé en mémoire. Une animation d'entrée ne joue que si le
// moteur est déjà là au montage (sinon l'écran reste tel quel, entièrement visible) ; les
// animations déclenchées plus tard (geste, plan de l'orchestrateur, défilement) l'attendent.
type Moteur = typeof import("./motion");

let promesse: Promise<Moteur> | null = null;
let moteur: Moteur | null = null;

export const mouvementReduit = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function chargerMouvement(): Promise<Moteur> {
  if (!promesse) promesse = import("./motion").then((m) => (moteur = m));
  return promesse;
}

/** Le moteur s'il est déjà chargé (usage synchrone dans un effet), sinon null. Ne déclenche aucun
 *  téléchargement : c'est prechargerMouvement() qui le demande, après le premier affichage. */
export function moteurPret(): Moteur | null {
  return moteur;
}

/** Demande le moteur après le chargement de la page, quand le navigateur est inactif : jamais en
 *  concurrence avec les ressources du premier affichage (script principal, polices, portraits). */
export function prechargerMouvement() {
  const go = () => { chargerMouvement().catch(() => {}); };
  const plusTard = () => setTimeout(() => {
    const ric = (window as any).requestIdleCallback;
    if (ric) ric(go, { timeout: 2000 }); else go();
  }, 2500);
  if (document.readyState === "complete") plusTard(); else window.addEventListener("load", plusTard, { once: true });
}
