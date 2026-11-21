// Moteur de mouvement des deux accueils, chargé après la page : défilement fluide (ordinateur),
// révélations, compteurs, rotation de mots, titres qui se composent (SplitText).
// Règles (skill motion-site) : transform et opacity seulement, tout part d'un état visible,
// mouvement réduit = état final direct et vidéo jamais lue.
import { gsap, ScrollTrigger, SplitText, mouvementReduit } from "../atelier/motion";
import Lenis from "lenis";

export { gsap, ScrollTrigger, SplitText, mouvementReduit };
export const surOrdinateur = () => window.matchMedia("(min-width: 900px)").matches;
export const pointeurFin = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// ---------- Défilement fluide (ordinateur, sans mouvement réduit) ----------
export let lenis: Lenis | null = null;
export function defilement() {
  if (mouvementReduit() || !pointeurFin() || !surOrdinateur()) return;
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
export function allerA(cible: Element | number) {
  if (lenis) lenis.scrollTo(cible as any, { duration: 1.4 });
  else if (typeof cible === "number") window.scrollTo({ top: cible, behavior: mouvementReduit() ? "auto" : "smooth" });
  else (cible as HTMLElement).scrollIntoView({ behavior: mouvementReduit() ? "auto" : "smooth" });
}

// ---------- Révélations, compteurs, rotation de mots ----------
export function vie() {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    gsap.utils.toArray<HTMLElement>("[data-revele]").forEach((el) => {
      gsap.from(el, { y: 28, opacity: 0.35, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
    });
    // Compteurs : la valeur finale est dans le HTML, le script la fait rouler une fois.
    gsap.utils.toArray<HTMLElement>("[data-compteur]").forEach((el) => {
      const fin = parseFloat(el.dataset.compteur || "0");
      const dec = parseInt(el.dataset.decimales || "0", 10);
      const ecrire = (v: number) => { el.textContent = v.toFixed(dec).replace(".", ","); };
      const o = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: "top 90%", once: true,
        onEnter: () => gsap.fromTo(o, { v: 0 }, { v: fin, duration: 1.6, ease: "expo.out", onUpdate: () => ecrire(o.v) }) });
    });
    // La tour de l'appel final : ses fenêtres s'allument d'étage en étage à son arrivée (CSS, déclenché ici).
    document.querySelectorAll<HTMLElement>("[data-tour]").forEach((tour) => {
      tour.classList.add("eteinte");
      ScrollTrigger.create({ trigger: tour, start: "top 85%", once: true, onEnter: () => tour.classList.remove("eteinte") });
    });
    // Rotation de mots du premier écran.
    document.querySelectorAll<HTMLElement>("[data-rotation]").forEach((boite) => {
      const mots = [...boite.children] as HTMLElement[];
      gsap.set(mots, { yPercent: 110, opacity: 1 });
      gsap.set(mots[0], { yPercent: 0 });
      const tl = gsap.timeline({ repeat: -1 });
      mots.forEach((_, k) => {
        const cur = mots[k], suiv = mots[(k + 1) % mots.length];
        tl.to(cur, { yPercent: -110, duration: 0.5, ease: "power3.in" }, "+=1.8")
          .fromTo(suiv, { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: "power3.out" }, "<0.15");
      });
    });
  });
}

// ---------- Titre qui se compose (SplitText, accessible : aria-label sur le parent) ----------
export function titre(el: HTMLElement | null, options: { delai?: number; type?: "words" | "lines"; declencheur?: Element } = {}) {
  if (!el || mouvementReduit()) return null;
  // autoSplit : redécoupe quand la police arrive ou que la largeur change ; découpe accessible (aria-label).
  const tl = gsap.timeline({ paused: !!options.declencheur });
  SplitText.create(el, {
    type: options.type === "lines" ? "lines" : "words", mask: options.type === "lines" ? "lines" : "words", autoSplit: true,
    onSplit(self: any) {
      tl.clear();
      const morceaux = options.type === "lines" ? self.lines : self.words;
      tl.from(morceaux, { yPercent: 105, opacity: 0.001, duration: 0.9, stagger: 0.08, ease: "power4.out", delay: options.delai || 0 });
      return tl;
    },
  });
  if (options.declencheur) ScrollTrigger.create({ trigger: options.declencheur, start: "top 80%", once: true, onEnter: () => tl.play() });
  return tl;
}

// ---------- Ancres internes : défilement fluide si Lenis est actif ----------
export function ancres() {
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href")!.slice(1);
    const cible = id ? document.getElementById(id) : null;
    if (!cible || !lenis) return;
    e.preventDefault();
    lenis.scrollTo(cible, { offset: -88, duration: 1.2 });
    history.replaceState(null, "", "#" + id);
    if (id === "contenu") (cible as HTMLElement).focus?.();
  }));
}

export function socle() {
  defilement();
  ancres();
  vie();
}
