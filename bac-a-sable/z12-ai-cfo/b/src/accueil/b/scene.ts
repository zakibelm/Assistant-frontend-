// Accueil B « Le grand livre » : la scène animée, chargée après la page (voir main.ts).
// Moment 1 (défilement, épinglé) : on ouvre la pièce au dossier — la vidéo quitte sa feuille et
//   remplit l'écran, la couverture s'efface, une phrase se pose sur l'image.
// Moment 2 (pointeur) : le registre des spécialistes ; le portrait suit la souris de ligne en ligne.
// Moment 3 (défilement + geste, signature) : le dossier se monte — trois feuilles signées glissent et
//   se rangent, la synthèse se pose en couverture avec son tampon ; les onglets ramènent une page devant.
import { gsap, ScrollTrigger, mouvementReduit, surOrdinateur, pointeurFin, socle, titre, allerA } from "../vie";

socle();
titre(document.querySelector<HTMLElement>("[data-titre-cta]"), { type: "lines", declencheur: document.querySelector("#cta")! });

const collant = document.querySelector<HTMLElement>("[data-scene-collant]")!;
const scene = document.querySelector<HTMLElement>("[data-scene]")!;
const piece = document.querySelector<HTMLElement>("[data-piece]")!;
const ecran = document.querySelector<HTMLElement>("[data-ecran]")!;
const ecranInt = document.querySelector<HTMLElement>("[data-ecran-int]")!;
const texte = document.querySelector<HTMLElement>("[data-hero-texte]")!;
const citation = document.querySelector<HTMLElement>("[data-citation]")!;
let progression = 0;

// ---------- Moment 1 : la pièce s'ouvre en grand (transform, recadrage par contre-échelle) ----------
let cibles = { dx: 0, dy: 0, sx: 1, sy: 1 };
function mesurer() {
  gsap.set([ecran, ecranInt, piece], { clearProps: "transform" });
  const a = ecran.getBoundingClientRect();
  const b = collant.getBoundingClientRect();
  cibles = { dx: b.left - a.left, dy: b.top - a.top, sx: b.width / a.width, sy: b.height / a.height };
  poser(progression);
}
function poser(p: number) {
  // Au repos (p = 0), aucun style n'est posé : l'image reste telle que le HTML l'a peinte.
  if (p <= 0) { gsap.set([ecran, ecranInt], { clearProps: "transform" }); return; }
  const sx = 1 + (cibles.sx - 1) * p, sy = 1 + (cibles.sy - 1) * p;
  const m = Math.max(sx, sy);
  gsap.set(ecran, { x: cibles.dx * p, y: cibles.dy * p, scaleX: sx, scaleY: sy });
  gsap.set(ecranInt, { scaleX: m / sx, scaleY: m / sy });
}

const mm = gsap.matchMedia();
mm.add({ normal: "(prefers-reduced-motion: no-preference)", reduit: "(prefers-reduced-motion: reduce)" }, (ctx) => {
  if (ctx.conditions!.reduit) return; // état de repos : couverture et pièce posées, tout est lisible

  const proxy = { p: 0 };
  const ouverture = gsap.timeline({ defaults: { ease: "none" } })
    .to(proxy, { p: 1, duration: 1, ease: "power2.inOut", onUpdate: () => { progression = proxy.p; poser(proxy.p); } }, 0)
    .to(texte, { x: -60, opacity: 0, duration: 0.5 }, 0)
    .to("[data-papier]", { opacity: 0, rotate: -8, duration: 0.4 }, 0)
    .to("[data-legende]", { opacity: 0, duration: 0.2 }, 0)
    .fromTo(citation, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, 0.65);
  ScrollTrigger.create({
    trigger: scene, start: "top top", end: surOrdinateur() ? "+=120%" : "+=90%",
    // Espaceur déjà présent dans le HTML : la scène n'est pas déplacée dans le DOM (pas de nouveau LCP).
    pin: collant, pinSpacer: "[data-espaceur]", scrub: 0.8, animation: ouverture, anticipatePin: 1,
    onRefreshInit: () => { progression = 0; }, onRefresh: () => mesurer(),
    onUpdate: (s) => { texte.style.pointerEvents = s.progress > 0.3 ? "none" : ""; },
  });
  mesurer();

  // Pointeur fin : la pièce s'incline vers la souris tant qu'elle est sur sa feuille.
  if (pointeurFin()) {
    gsap.set(piece, { transformPerspective: 1000 });
    const rx = gsap.quickTo(piece, "rotationX", { duration: 0.7, ease: "power3.out" });
    const ry = gsap.quickTo(piece, "rotationY", { duration: 0.7, ease: "power3.out" });
    collant.addEventListener("pointermove", (e) => {
      if (progression > 0.02) { rx(0); ry(0); return; }
      const r = collant.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 10);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
    });
    collant.addEventListener("pointerleave", () => { rx(0); ry(0); });
  }
});

// ---------- Moment 2 : le registre, portrait qui suit le pointeur ----------
const cadre = document.querySelector<HTMLElement>("[data-registre]")!;
const suiveur = cadre.querySelector<HTMLElement>("[data-suiveur]")!;
mm.add({ normal: "(prefers-reduced-motion: no-preference)", fin: "(hover: hover) and (pointer: fine) and (min-width: 900px)" }, (ctx) => {
  if (!ctx.conditions!.fin) return;
  const reduit = !ctx.conditions!.normal;
  const qx = gsap.quickTo(suiveur, "x", { duration: reduit ? 0.01 : 0.5, ease: "power3.out" });
  const qy = gsap.quickTo(suiveur, "y", { duration: reduit ? 0.01 : 0.5, ease: "power3.out" });
  let courant = "";
  const lignes = [...cadre.querySelectorAll<HTMLElement>("[data-agent-ligne]")];
  lignes.forEach((l) => l.addEventListener("pointerenter", () => {
    const id = l.dataset.agentLigne!;
    if (id === courant) return;
    courant = id;
    const p = l.querySelector(".portrait")!.cloneNode(true) as HTMLElement;
    p.removeAttribute("role"); p.removeAttribute("aria-label"); p.style.setProperty("--s", "200px");
    p.querySelector("img")?.setAttribute("sizes", "200px");
    suiveur.replaceChildren(p);
    gsap.fromTo(p, { scale: 0.85, opacity: 0.4, rotate: -4 }, { scale: 1, opacity: 1, rotate: 0, duration: reduit ? 0.01 : 0.45, ease: "power3.out" });
  }));
  const bouger = (e: PointerEvent) => { const r = cadre.getBoundingClientRect(); qx(e.clientX - r.left + 24); qy(e.clientY - r.top - 100); };
  cadre.addEventListener("pointermove", bouger);
  cadre.addEventListener("pointerenter", () => gsap.to(suiveur, { opacity: 1, duration: 0.25 }));
  cadre.addEventListener("pointerleave", () => { courant = ""; gsap.to(suiveur, { opacity: 0, duration: 0.25 }); });
});

// ---------- Moment 3 (signature) : le dossier se monte ----------
const feuilles = [...document.querySelectorAll<HTMLElement>("[data-feuille]")];
const onglets = [...document.querySelectorAll<HTMLButtonElement>("[data-onglet]")];
const minuteur = document.querySelector<HTMLElement>("[data-minuteur]")!;
const tampon = document.querySelector<HTMLElement>("[data-tampon]")!;
// Décalage de pile : chaque feuille un peu plus bas que la précédente ; la dernière arrivée est devant.
const POSE = [{ x: -18, y: -18, r: -2.2 }, { x: -6, y: -6, r: 1.4 }, { x: 6, y: 6, r: -0.8 }, { x: 14, y: 16, r: 0.6 }];
feuilles.forEach((f, i) => { f.style.zIndex = String(i + 1); });
const poserPile = () => feuilles.forEach((f, i) => gsap.set(f, { x: POSE[i].x, y: POSE[i].y, rotation: POSE[i].r }));
let devant = 4;
let manuel = false; // un onglet touché : le montage automatique ne change plus la page devant
function majOnglets() { onglets.forEach((o) => o.setAttribute("aria-pressed", String(Number(o.dataset.onglet) === devant))); }
function ramener(n: number) {
  manuel = true;
  devant = n;
  const f = feuilles[n - 1];
  feuilles.forEach((x) => { if (Number(x.style.zIndex) > Number(f.style.zIndex)) x.style.zIndex = String(Number(x.style.zIndex) - 1); });
  f.style.zIndex = String(feuilles.length);
  majOnglets();
  if (mouvementReduit()) return;
  gsap.fromTo(f, { x: POSE[n - 1].x + 60, xPercent: 0, rotation: POSE[n - 1].r + 4, opacity: 0.6 }, { x: POSE[n - 1].x, xPercent: 0, scale: 1, rotation: POSE[n - 1].r, opacity: 1, duration: 0.55, ease: "power3.out" });
}
// Montage du dossier (scrub sur ordinateur, lecture au défilement sur téléphone) : un onglet touché
// avant la fin du montage le termine d'abord, pour que la page demandée soit bien dans la pile.
let montage: gsap.core.Timeline | null = null;
let declencheurDossier: ScrollTrigger | null = null;
onglets.forEach((o) => o.addEventListener("click", () => {
  const n = Number(o.dataset.onglet);
  if (montage && montage.progress() < 1) {
    if (declencheurDossier) { allerA(declencheurDossier.end + 2); gsap.delayedCall(mouvementReduit() ? 0 : 1, () => ramener(n)); return; }
    montage.progress(1);
  }
  ramener(n);
}));
poserPile();
majOnglets();

mm.add({ normal: "(prefers-reduced-motion: no-preference)", ordi: "(min-width: 900px)" }, (ctx) => {
  if (!ctx.conditions!.normal) return;
  const temps = { s: 0 };
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  feuilles.forEach((f, i) => {
    const derniere = i === feuilles.length - 1;
    tl.fromTo(f, derniere ? { scale: 1.18, opacity: 0.001, x: POSE[i].x, y: POSE[i].y - 30, rotation: -6 } : { xPercent: 110, opacity: 0.35, rotation: 8 },
      derniere ? { scale: 1, opacity: 1, y: POSE[i].y, rotation: POSE[i].r, duration: 0.7, ease: "back.out(1.6)" } : { xPercent: 0, opacity: 1, rotation: POSE[i].r, duration: 0.8 }, i)
      .call(() => { if (!manuel) { devant = i + 1; majOnglets(); } }, [], i + 0.4);
  });
  tl.to(temps, { s: 38, duration: 3, ease: "none", onUpdate: () => { minuteur.textContent = temps.s.toFixed(1) + "s"; } }, 0.2)
    .fromTo(tampon, { scale: 1.6, opacity: 0.001 }, { scale: 1, opacity: 1, duration: 0.3, ease: "back.out(3)" }, 3.6);
  montage = tl;
  if (ctx.conditions!.ordi) {
    declencheurDossier = ScrollTrigger.create({ trigger: "#orchestration", start: "top top", end: "+=150%", pin: "[data-dossier-collant]", scrub: 0.6, animation: tl, anticipatePin: 1 });
  } else {
    tl.pause();
    ScrollTrigger.create({ trigger: "[data-pile]", start: "top 70%", once: true, onEnter: () => tl.play() });
  }
});

