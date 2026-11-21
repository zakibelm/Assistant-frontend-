// Moteur de mouvement commun : GSAP 3.13 (gratuit, plugins inclus) + Lenis sur ordinateur.
// Règles (skill motion-site) : seulement transform et opacity ; tout part d'un état visible ;
// en mouvement réduit, état final direct (gsap.matchMedia).
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, Flip, SplitText);
gsap.defaults({ ease: "power3.out", duration: 0.5 });
// Exposé pour les outils de l'atelier (attente de la fin des animations avant capture).
(window as any).gsap = gsap;

export { gsap, ScrollTrigger, Flip, SplitText };

export const mouvementReduit = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const surOrdinateur = () => !!window.matchMedia?.("(min-width: 900px) and (pointer: fine)").matches;

/** Révèle au défilement chaque élément [data-revele] d'un conteneur défilant, depuis un état visible. */
export function revelerAuDefilement(scroller: HTMLElement, racine: ParentNode = scroller) {
  const mm = gsap.matchMedia();
  mm.add({ normal: "(prefers-reduced-motion: no-preference)", reduit: "(prefers-reduced-motion: reduce)" }, (ctx) => {
    if (ctx.conditions?.reduit) return;
    gsap.utils.toArray<HTMLElement>(racine.querySelectorAll("[data-revele]")).forEach((el, i) => {
      gsap.from(el, { y: 24, opacity: 0.35, duration: 0.7, delay: (i % 3) * 0.05,
        scrollTrigger: { trigger: el, scroller, start: "top 94%", once: true } });
    });
  });
  return () => mm.revert();
}

/** Défilement fluide d'un conteneur (ordinateur, sans mouvement réduit), branché sur ScrollTrigger. */
export function defilementFluide(wrapper: HTMLElement, content: HTMLElement) {
  if (mouvementReduit() || !surOrdinateur()) return () => {};
  const lenis = new Lenis({ wrapper, content, lerp: 0.12, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  const tic = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tic);
  return () => { gsap.ticker.remove(tic); lenis.destroy(); };
}

/** Entrée chorégraphiée d'un écran : les éléments [data-entree] arrivent en décalé (< 1 s au total). */
export function entreeEcran(racine: HTMLElement | null) {
  if (!racine || mouvementReduit()) return () => {};
  const els = racine.querySelectorAll("[data-entree]");
  if (!els.length) return () => {};
  // Opacité pleine dès le départ : le titre de l'écran (souvent l'élément LCP) est lisible tout de suite.
  const tw = gsap.from(els, { y: 12, duration: 0.5, stagger: 0.06, clearProps: "transform" });
  return () => { tw.progress(1).kill(); };
}

/** Compteurs : la valeur finale est dans le HTML ; le script la fait rouler depuis zéro (ordinateur et téléphone). */
export function animerCompteurs(racine: ParentNode | null, selecteur = ".tile-val") {
  if (!racine || mouvementReduit()) return () => {};
  const tweens: gsap.core.Tween[] = [];
  racine.querySelectorAll<HTMLElement>(selecteur).forEach((el) => {
    const final = el.textContent || "";
    const m = final.match(/^([^\d]*)([\d\s]+(?:,\d+)?)(.*)$/);
    if (!m) return;
    const decimales = (m[2].split(",")[1] || "").length;
    const cible = parseFloat(m[2].replace(/\s/g, "").replace(",", "."));
    if (!Number.isFinite(cible)) return;
    const etat = { v: 0 };
    const format = (v: number) => m[1] + v.toLocaleString("fr-CA", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }) + m[3];
    tweens.push(gsap.to(etat, { v: cible, duration: 0.9, ease: "power2.out", onUpdate: () => { el.textContent = format(etat.v); },
      onComplete: () => { el.textContent = final; } }));
  });
  return () => tweens.forEach((t) => { t.progress(1).kill(); });
}
