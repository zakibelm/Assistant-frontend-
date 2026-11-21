// Accueil B « Le grand livre » : point d'entrée léger. Le premier écran s'affiche et s'anime en CSS ;
// la scène (GSAP, ScrollTrigger, Lenis) arrive après le chargement de la page.
import "./b.css";
import { theme, video, faq, scene } from "../base";

// La pile du dossier se forme tout de suite (sans script, les pages restent en liste lisible).
document.documentElement.classList.add("pile-active");
theme();
video();
faq();
scene(() => import("./scene"));
