// Socle léger de la page d'accueil, exécuté tout de suite (aucun moteur d'animation ici) :
// thème partagé avec l'application, vidéo d'ouverture, FAQ. Le moteur de mouvement (GSAP, Lenis)
// arrive après le chargement de la page (apresChargement) : il ne retarde pas le premier affichage.
import { CLE_THEME, appliquerTheme, themeSombreInitial } from "../atelier/theme";
import videoMobile from "./media/cabinet-640.mp4";
import videoBureau from "./media/cabinet-1280.mp4";

const surOrdinateur = () => window.matchMedia("(min-width: 900px)").matches;

// ---------- Thème : même clé (« z12-dark ») et même règle que l'application ----------
export function theme() {
  appliquerTheme(themeSombreInitial());
  const boutons = [...document.querySelectorAll<HTMLButtonElement>("[data-bascule-theme]")];
  const maj = () => {
    const sombre = document.documentElement.dataset.theme !== "light";
    boutons.forEach((b) => b.setAttribute("aria-pressed", String(sombre)));
  };
  maj();
  boutons.forEach((b) => b.addEventListener("click", () => {
    const sombre = document.documentElement.dataset.theme === "light";
    try { localStorage.setItem(CLE_THEME, JSON.stringify(sombre)); } catch { /* stockage indisponible */ }
    appliquerTheme(sombre, true);
    maj();
  }));
}

// ---------- Vidéo : poster tout de suite, vidéo après le chargement de la page ----------
export function video() {
  const cadre = document.querySelector<HTMLElement>("[data-cinema]");
  const v = document.querySelector<HTMLVideoElement>("[data-video]");
  const bouton = document.querySelector<HTMLButtonElement>("[data-video-bascule]");
  if (!cadre || !v) return;
  const source = v.querySelector("source");
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)");
  let voulue = !reduit.matches; // l'utilisateur n'a pas demandé la pause
  let visible = true;
  let chargee = false;
  let pret = false;

  const majBouton = () => {
    if (!bouton) return;
    bouton.hidden = reduit.matches;
    bouton.setAttribute("aria-pressed", String(!voulue));
    bouton.querySelector("span")!.textContent = voulue ? "Mettre la vidéo en pause" : "Lire la vidéo";
  };
  const appliquer = () => {
    if (!pret) return;
    if (voulue && visible && !reduit.matches) {
      if (!chargee) {
        chargee = true;
        const src = surOrdinateur() ? videoBureau : videoMobile;
        if (source) source.setAttribute("src", src); else v.src = src;
        v.load();
      }
      v.play().catch(() => { /* lecture refusée (économie de données) : le poster reste */ });
    } else v.pause();
    majBouton();
  };
  v.addEventListener("playing", () => cadre.classList.add("en-lecture"));
  bouton?.addEventListener("click", () => { voulue = !voulue; appliquer(); });
  reduit.addEventListener?.("change", () => { voulue = !reduit.matches; appliquer(); });
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; appliquer(); }).observe(cadre);
  apresChargement(() => { pret = true; appliquer(); });
  majBouton();
}

// ---------- FAQ (boutons aria-expanded, une réponse ouverte à la fois) ----------
export function faq() {
  const boutons = [...document.querySelectorAll<HTMLButtonElement>("[data-faq]")];
  boutons.forEach((b) => b.addEventListener("click", () => {
    const item = b.closest(".faq-item")!;
    const ouvrir = b.getAttribute("aria-expanded") !== "true";
    boutons.forEach((x) => { x.setAttribute("aria-expanded", "false"); x.closest(".faq-item")!.classList.remove("ouvert"); });
    if (ouvrir) { b.setAttribute("aria-expanded", "true"); item.classList.add("ouvert"); }
  }));
}

// ---------- Après le chargement de la page ----------
// La vidéo arrive un peu après le chargement ; le moteur d'animation (scène épinglée, défilement fluide)
// arrive au premier geste (souris, toucher, molette, clavier, défilement) : rien de ce qui prépare le
// défilement ne touche le premier écran avant que le visiteur ne bouge, et le premier affichage (LCP)
// n'attend jamais ces scripts.
function file(evts: string[], tardMs: number | null) {
  let attente: (() => void)[] | null = [];
  const liberer = () => {
    if (!attente) return;
    const fns = attente; attente = null;
    evts.forEach((e) => window.removeEventListener(e, liberer));
    fns.forEach((fn) => fn());
  };
  evts.forEach((e) => window.addEventListener(e, liberer, { passive: true }));
  if (tardMs !== null) {
    const tard = () => setTimeout(() => ((window as any).requestIdleCallback ? (window as any).requestIdleCallback(liberer, { timeout: 500 }) : liberer()), tardMs);
    if (document.readyState === "complete") tard(); else window.addEventListener("load", tard, { once: true });
  }
  return (fn: () => void) => { if (attente) attente.push(fn); else fn(); };
}
const GESTES = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"];
export const apresChargement = file(GESTES, 1200);
const auPremierGeste = file(GESTES, null);

// Les outils de l'atelier attendent cette promesse avant de mesurer : elle se résout quand la scène est
// en place, ou au plus tard 1,5 s après le chargement (la scène arrivera alors au premier défilement).
export function scene(charger: () => Promise<unknown>) {
  let pret: () => void = () => {};
  (window as any).atelierPret = new Promise<void>((r) => { pret = r; });
  apresChargement(() => setTimeout(() => pret(), 300));
  auPremierGeste(() => { charger().then(() => pret(), () => pret()); });
}
