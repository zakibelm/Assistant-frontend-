// Accueil A « Le cabinet de nuit, au travail » : point d'entrée léger. Le premier écran s'affiche et
// s'anime en CSS ; la scène (GSAP, ScrollTrigger, Lenis) arrive après le chargement de la page.
import "./a.css";
import { theme, video, faq, scene } from "../base";

theme();
video();
faq();
// Une demande touchée avant l'arrivée de la scène n'est pas perdue : la scène la rejoue en arrivant.
document.querySelectorAll<HTMLElement>("[data-demande]").forEach((b) => b.addEventListener("click", () => {
  if (!(window as any).__sceneA) (window as any).__demandeEnAttente = b.dataset.demande;
}));
scene(() => import("./scene"));
