// Accueil A « Le cabinet de nuit, au travail » : la scène animée, chargée après la page (voir main.ts).
// Moment 1 (défilement, épinglé) : la caméra recule — la vidéo de la tour se range dans sa fenêtre
//   et la façade s'éclaire sur les neuf spécialistes.
// Moment 2 (geste, signature) : une demande choisie, l'orchestrateur met au travail les bons
//   spécialistes (anneau qui tourne, fenêtre qui s'allume, coche), dans l'ordre du plan.
// Moment 3 (défilement) : la chronologie du workflow se trace phase par phase.
import { gsap, ScrollTrigger, mouvementReduit, surOrdinateur, pointeurFin, socle, titre, allerA } from "../vie";

socle();
titre(document.querySelector<HTMLElement>("[data-titre-cta]"), { type: "lines", declencheur: document.querySelector("#cta")! });

const scene = document.querySelector<HTMLElement>("[data-scene]")!;
const collant = document.querySelector<HTMLElement>("[data-scene-collant]")!;
const ecran = document.querySelector<HTMLElement>("[data-ecran]")!;
const ecranInt = document.querySelector<HTMLElement>("[data-ecran-int]")!;
const place = document.querySelector<HTMLElement>("[data-place-video]")!;
const facade = document.querySelector<HTMLElement>("[data-facade]")!;
const texte = document.querySelector<HTMLElement>("[data-hero-texte]")!;
const voile = document.querySelector<HTMLElement>(".ecran-voile")!;
const fenetres = [...facade.querySelectorAll<HTMLElement>(".fenetre:not(.fenetre-video)")];
let progression = 0; // 0 = la vidéo couvre la scène, 1 = elle est rangée dans sa fenêtre
let declencheur: ScrollTrigger | null = null;

// ---------- Moment 1 : la vidéo se range (transform seulement, recadrage par contre-échelle) ----------
let cibles = { dx: 0, dy: 0, sx: 1, sy: 1 };
function mesurer() {
  gsap.set([ecran, ecranInt], { clearProps: "transform" });
  const a = collant.getBoundingClientRect();
  const b = place.getBoundingClientRect();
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
  if (ctx.conditions!.reduit) {
    // Mouvement réduit : la façade est d'emblée visible, la vidéo (poster fixe) dans sa fenêtre.
    progression = 1; mesurer();
    gsap.set(texte, { opacity: 0, pointerEvents: "none" });
    gsap.set(voile, { opacity: 0 });
    scene.classList.add("range");
    const ro = () => mesurer();
    window.addEventListener("resize", ro);
    return () => window.removeEventListener("resize", ro);
  }

  // La façade, cachée derrière la vidéo, s'allume pendant le recul.
  const recul = gsap.timeline({ defaults: { ease: "none" } });
  const proxy = { p: 0 };
  recul.to(proxy, { p: 1, duration: 1, onUpdate: () => { progression = proxy.p; poser(proxy.p); } }, 0)
    .to(texte, { y: -80, opacity: 0, duration: 0.45 }, 0)
    .to(voile, { opacity: 0, duration: 0.6 }, 0.1)
    .from(fenetres, { opacity: 0.35, scale: 0.9, stagger: { each: 0.04, from: "center" }, duration: 0.5, ease: "power2.out" }, 0.4);
  declencheur = ScrollTrigger.create({
    trigger: scene, start: "top top", end: surOrdinateur() ? "+=120%" : "+=90%",
    // Espaceur déjà présent dans le HTML : la scène n'est pas déplacée dans le DOM (pas de nouveau LCP).
    pin: collant, pinSpacer: "[data-espaceur]", scrub: 0.8, animation: recul, anticipatePin: 1,
    onRefreshInit: () => { progression = 0; }, onRefresh: () => mesurer(),
    onUpdate: (s) => { texte.style.pointerEvents = s.progress > 0.3 ? "none" : ""; scene.classList.toggle("range", s.progress > 0.98); },
  });
  mesurer();

  // Pointeur fin : la façade suit légèrement la souris (perspective), une fois rangée.
  if (pointeurFin()) {
    gsap.set(facade, { transformPerspective: 1400 });
    const rx = gsap.quickTo(facade, "rotationX", { duration: 0.8, ease: "power3.out" });
    const ry = gsap.quickTo(facade, "rotationY", { duration: 0.8, ease: "power3.out" });
    const bouger = (e: PointerEvent) => {
      if (progression < 0.95) { rx(0); ry(0); return; }
      const r = collant.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 6);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 5);
    };
    collant.addEventListener("pointermove", bouger);
    collant.addEventListener("pointerleave", () => { rx(0); ry(0); });
  }
  return () => { declencheur = null; };
});

// ---------- Moment 2 (signature) : le dispatch ----------
type Plan = { type: string; agents: string[]; secondes: number };
const PLANS: Record<string, Plan> = {
  subventions: { type: "Parallèle", agents: ["SubventionsAgent", "TaxAgent", "CashFlowAgent"], secondes: 20 },
  acquisition: { type: "Séquentiel", agents: ["OCRAgent", "FinancialAgent", "InvestmentAgent"], secondes: 30 },
  loi25: { type: "Parallèle", agents: ["ComplianceAgent", "AuditAgent"], secondes: 15 },
  diagnostic: { type: "Parallèle", agents: ["FinancialAgent", "CashFlowAgent", "TaxAgent", "AuditAgent"], secondes: 25 },
};
const DUREE: Record<string, number> = { SubventionsAgent: 1.1, TaxAgent: 1.5, CashFlowAgent: 1.9, OCRAgent: 0.8, FinancialAgent: 0.9, InvestmentAgent: 1.1, ComplianceAgent: 1.0, AuditAgent: 1.4 };
const prenomDe = (id: string) => facade.querySelector<HTMLElement>(`[data-fenetre="${id}"] .fenetre-nom`)?.textContent || id;
const orchEtat = facade.querySelector<HTMLElement>("[data-orch-etat]")!;
const planEl = document.querySelector<HTMLElement>("[data-plan]")!;
let course: gsap.core.Timeline | null = null;

function statut(id: string, s: string) {
  const f = facade.querySelector<HTMLElement>(`[data-fenetre="${id}"]`);
  f?.querySelector(".portrait")?.setAttribute("data-statut", s);
  f?.closest(".fenetre")?.classList.toggle("allumee", s === "working" || s === "done");
}
function lancer(cle: string, bouton: HTMLButtonElement) {
  const plan = PLANS[cle];
  document.querySelectorAll<HTMLButtonElement>("[data-demande]").forEach((b) => b.setAttribute("aria-pressed", String(b === bouton)));
  course?.kill();
  fenetres.forEach((f) => { f.classList.remove("choisie", "allumee"); f.querySelector(".portrait")?.setAttribute("data-statut", "idle"); });
  plan.agents.forEach((id) => facade.querySelector(`[data-fenetre="${id}"]`)?.closest(".fenetre")?.classList.add("choisie"));
  facade.classList.add("en-cours");
  const noms = plan.agents.map(prenomDe).join(", ");
  orchEtat.textContent = `Plan : ${plan.type.toLowerCase()} · ${plan.agents.length} spécialistes`;
  const fin = () => {
    orchEtat.textContent = "Synthèse prête";
    planEl.textContent = `${plan.type} · ${noms} · synthèse prête (≈ ${plan.secondes} s en réel)`;
  };
  if (mouvementReduit()) { plan.agents.forEach((id) => statut(id, "done")); fin(); return; }
  planEl.textContent = `${plan.type} · ${noms} · au travail…`;
  course = gsap.timeline();
  let t = 0.2;
  plan.agents.forEach((id, i) => {
    const debut = plan.type === "Séquentiel" ? t : 0.2 + i * 0.12;
    course!.call(() => statut(id, "pending"), [], 0)
      .call(() => statut(id, "working"), [], debut)
      .call(() => statut(id, "done"), [], debut + DUREE[id]);
    const portrait = facade.querySelector(`[data-fenetre="${id}"] .portrait`);
    if (portrait) course!.fromTo(portrait, { scale: 1 }, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, debut + DUREE[id]);
    t = debut + DUREE[id];
  });
  const total = plan.type === "Séquentiel" ? t : Math.max(...plan.agents.map((id, i) => 0.2 + i * 0.12 + DUREE[id]));
  course.call(fin, [], total + 0.2);
}
document.querySelectorAll<HTMLButtonElement>("[data-demande]").forEach((b) => b.addEventListener("click", () => {
  // La façade doit être visible : on termine le recul d'abord (défilement jusqu'à la fin de l'épinglage).
  if (progression < 0.98 && declencheur) {
    allerA(declencheur.end + 2);
    gsap.delayedCall(mouvementReduit() ? 0 : 1.1, () => lancer(b.dataset.demande!, b));
  } else lancer(b.dataset.demande!, b);
}));

// Toucher une fenêtre : le domaine du spécialiste s'affiche sous la façade.
const fiche = document.querySelector<HTMLElement>("[data-fiche]")!;
const DOMAINES: Record<string, string> = {};
document.querySelectorAll<HTMLElement>(".carte-agent").forEach((c) => {
  const id = c.querySelector<HTMLElement>(".portrait")?.dataset.agent;
  if (id) DOMAINES[id] = `${c.querySelector(".carte-nom")?.textContent} — ${c.querySelector(".carte-titre")?.textContent} · ${c.querySelector(".carte-domaine")?.textContent} (spécialiste IA)`;
});
facade.querySelectorAll<HTMLButtonElement>("[data-fenetre]").forEach((b) => b.addEventListener("click", () => {
  facade.querySelectorAll("[data-fenetre]").forEach((x) => x.removeAttribute("aria-current"));
  b.setAttribute("aria-current", "true");
  fiche.textContent = DOMAINES[b.dataset.fenetre!] || "";
}));

// ---------- Moment 3 : la chronologie du workflow ----------
const chrono = document.querySelector<HTMLElement>("[data-chrono]")!;
const minuteur = chrono.querySelector<HTMLElement>("[data-minuteur]")!;
const phases = [...document.querySelectorAll<HTMLElement>("[data-phase]")];
const groupes = [...chrono.querySelectorAll<HTMLElement>(".chrono-phase")];
const synthese = chrono.querySelector<HTMLElement>("[data-synthese]")!;
mm.add({ normal: "(prefers-reduced-motion: no-preference)", ordi: "(min-width: 900px)" }, (ctx) => {
  if (!ctx.conditions!.normal) { phases.forEach((p) => p.classList.add("active")); return; }
  const temps = { s: 0 };
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  const reperes = [1.4, 8.4, 38.0];
  // Les phases restent lisibles (opacité pleine) : la phase en cours est marquée par son filet (.active).
  groupes.forEach((g, i) => {
    const barres = g.querySelectorAll("[data-barre]");
    tl.call(() => phases.forEach((p, k) => p.classList.toggle("active", k === i)), [], i)
      .fromTo(barres, { scaleX: 0 }, { scaleX: 1, duration: 0.9, stagger: 0.05, ease: "power2.out" }, i)
      .to(temps, { s: reperes[i], duration: 0.9, onUpdate: () => { minuteur.textContent = temps.s.toFixed(1).replace(".", ",") + " s"; } }, i);
  });
  // La synthèse arrive par l'échelle seulement : elle reste lisible (contraste AA) avant son tour.
  tl.fromTo(synthese, { scale: 0.94 }, { scale: 1, duration: 0.5, ease: "back.out(2)" }, 3);
  // Le point « live » ne pulse que pendant que la chronologie se déroule ; immobile avant et après.
  tl.eventCallback("onUpdate", () => { chrono.classList.toggle("en-cours", tl.progress() > 0 && tl.progress() < 1); });
  if (ctx.conditions!.ordi) {
    ScrollTrigger.create({ trigger: "#orchestration", start: "top top", end: "+=140%", pin: "[data-chrono-collant]", scrub: 0.6, animation: tl, anticipatePin: 1 });
  } else {
    tl.pause();
    tl.timeScale(1.4);
    ScrollTrigger.create({ trigger: chrono, start: "top 75%", once: true, onEnter: () => tl.play() });
  }
});


// Scène prête : rejoue la demande touchée pendant le chargement, s'il y en a une.
(window as any).__sceneA = true;
const enAttente = (window as any).__demandeEnAttente;
if (enAttente) document.querySelector<HTMLButtonElement>(`[data-demande="${enAttente}"]`)?.click();
