// Boussole — mouvement commun aux deux variantes (direction 3 « Salle de contrôle »).
// Règles : n'animer que transform et opacity ; partir d'un état visible ; mouvement réduit = état final.
// Aucune logique métier ici : les formulaires, routes et attributs hx-* restent ceux du serveur.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const heure = () => { const d = new Date(), z = (n) => String(n).padStart(2, "0"); return `${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };

  // Questions types : remplissent le champ, n'envoient rien.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-suggestion]");
    if (!b) return;
    const champ = b.closest("form")?.querySelector('[name="question"]');
    if (champ) { champ.value = b.dataset.suggestion; champ.focus(); }
  });

  // Le menu replié se ferme quand on choisit un lien.
  document.addEventListener("click", (e) => {
    const menu = $("#menu");
    if (menu && e.target.closest("#menu a") && menu.matches(":popover-open")) menu.hidePopover();
  });

  // API partagée avec signature.js (variante) et demo.js (version statique).
  const B = (window.Boussole = window.Boussole || {});
  B.heure = heure;
  B.reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Ligne de recommandation dans la sortie de l'agent (« Approche recommandée : … »).
  B.ligneReco = (racine = document) => {
    const lignes = $$("[data-sortie] p, [data-sortie] li", racine);
    const l = lignes.reverse().find((p) => /approche\s+recommand/i.test(p.textContent));
    if (l) l.classList.add("ligne-reco");
    return l || null;
  };

  // Sceau : une pastille horodatée part de `depuis` (la ligne verte) et se pose dans l'entrée du journal (Flip).
  // Mouvement réduit ou sans GSAP : la pastille est posée directement, même information.
  B.poserSceau = (entree, texte, depuis) => {
    if (!entree) return;
    const g = window.gsap, Flip = window.Flip, anim = !!(g && Flip && !B.reduit());
    entree.classList.add("sceau-pose");
    let puce = null;
    if (texte) {
      entree.querySelector(".puce-sceau")?.remove();
      puce = document.createElement("span");
      puce.className = "puce-sceau chiffre";
      puce.textContent = texte;
      (depuis && anim ? depuis : entree).append(puce);
    }
    if (anim && puce && depuis) {
      const etat = Flip.getState(puce);
      entree.append(puce);
      Flip.from(etat, { duration: 0.75, ease: "power3.inOut", absolute: true, scale: true });
    }
    const point = entree.querySelector(".sceau, .fil-point");
    if (anim && point) g.fromTo(point, { scale: 2.4, opacity: 0.4 }, { scale: 1, opacity: 1, duration: 0.6, ease: "back.out(2.2)", delay: depuis ? 0.55 : 0 });
  };

  // Fond vivant : la grille s'éclaire sous le pointeur et une lueur le suit avec retard.
  // Pointeur fin seulement, mouvement réduit exclu ; la boucle ne tourne que pendant un déplacement et
  // s'arrête quand l'onglet est caché (guide « efficient-background-processing »).
  B.fond = () => {
    const fond = $(".fond-vivant");
    if (!fond || B.reduit() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const vise = { x: innerWidth * 0.7, y: innerHeight * 0.2 };
    const lueur = { ...vise };
    let boucle = 0, repos = 0;
    const pas = () => {
      lueur.x += (vise.x - lueur.x) * 0.08;
      lueur.y += (vise.y - lueur.y) * 0.08;
      fond.style.setProperty("--px", `${vise.x}px`);
      fond.style.setProperty("--py", `${vise.y}px`);
      fond.style.setProperty("--lx", `${lueur.x}px`);
      fond.style.setProperty("--ly", `${lueur.y}px`);
      boucle = Math.abs(vise.x - lueur.x) + Math.abs(vise.y - lueur.y) > 0.5 && !document.hidden ? requestAnimationFrame(pas) : 0;
    };
    addEventListener("pointermove", (e) => {
      vise.x = e.clientX; vise.y = e.clientY;
      fond.toggleAttribute("data-actif", true);
      clearTimeout(repos);
      repos = setTimeout(() => fond.removeAttribute("data-actif"), 1600);
      if (!boucle) boucle = requestAnimationFrame(pas);
    }, { passive: true });
    document.addEventListener("visibilitychange", () => { if (document.hidden && boucle) { cancelAnimationFrame(boucle); boucle = 0; } });
  };

  // Compteurs du tableau de bord : la valeur finale est dans le HTML, le script la fait rouler (sans GSAP).
  const compteurs = () => {
    if (B.reduit()) return;
    $$("[data-compteur]").forEach((el) => {
      const fin = parseInt(el.textContent, 10);
      // Un roulement n'a de sens que pour un nombre assez grand ; en dessous, la valeur reste posée.
      if (!Number.isFinite(fin) || fin < 10) return;
      const debut = performance.now() + 250, duree = 700;
      const pas = (t) => {
        const k = Math.min(1, Math.max(0, (t - debut) / duree));
        el.textContent = Math.round(fin * (1 - (1 - k) ** 3));
        if (k < 1) requestAnimationFrame(pas);
      };
      el.textContent = "0";
      requestAnimationFrame(pas);
    });
  };

  // GSAP hors du chemin critique : les jauges, la rose des caps et l'instrument sont en CSS natif ;
  // GSAP (SplitText pour la ligne humaine, Flip pour le sceau) est chargé après l'événement « load ».
  // Avant son arrivée, ou sans lui, chaque geste donne la même information, sans animation.
  const ICI = document.currentScript ? document.currentScript.src : location.href;
  const INTEGRITE = {
    "gsap.min.js": "sha384-HOvlOYPIs/zjoIkWUGXkVmXsjr8GuZLV+Q+rcPwmJOVZVpvTSXQChiN4t9Euv9Vc",
    "SplitText.min.js": "sha384-xb96EMJeax+NLXMC88ZBa1xAeAW+kn+horHh/zFlbMLG2UPWhMJJSlv7fi57hS+Q",
    "Flip.min.js": "sha384-lg3+EgIwmxYq9YD4ix279pdUEasqmOS17fF+2mI/NEg6JHkawYaWYpJ6nKZenPOy",
  };
  let chargement = null;
  B.chargerGsap = () => (chargement ||= Object.keys(INTEGRITE).reduce((suite, f) => suite.then(() => new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = new URL(`gsap/${f}`, ICI).href;
    s.integrity = INTEGRITE[f];
    s.onload = ok; s.onerror = ko;
    document.head.append(s);
  })), Promise.resolve()).then(() => {
    window.gsap.registerPlugin(window.SplitText, window.Flip);
    window.gsap.config({ nullTargetWarn: false });
  }).catch(() => { /* sans GSAP : états finaux directs */ }));

  // La sortie de l'agent s'écrit vraiment : pour chaque ligne visuelle (rectangles de la plage de texte),
  // un voile de la couleur du terminal se retire de gauche à droite en steps(n caractères), ~25 ms par
  // caractère, 1,2 s au plus pour toute la sortie ; un curseur avance avec lui. Le texte est dans le HTML
  // dès le départ (lisible sans script) ; seules des transformations sont animées (Web Animations API).
  B.ecrireSortie = async () => {
    const sortie = $("[data-sortie]");
    const terminal = sortie?.closest(".terminal");
    if (!sortie || !terminal || B.reduit() || !Element.prototype.animate) return;
    try { await document.fonts.load('400 15px "JetBrains Mono"'); } catch { /* police de repli */ }
    const base = terminal.getBoundingClientRect();
    const ch = parseFloat(getComputedStyle(terminal).fontSize) * 0.6;
    const lignes = [];
    for (const bloc of sortie.querySelectorAll("p, li, h4, td")) {
      if (bloc.querySelector("p, li")) continue;
      const plage = document.createRange();
      plage.selectNodeContents(bloc);
      const parLigne = new Map();
      for (const r of plage.getClientRects()) {
        if (r.width < 1) continue;
        const cle = Math.round(r.top);
        const l = parLigne.get(cle) || { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right);
        l.top = Math.min(l.top, r.top); l.bottom = Math.max(l.bottom, r.bottom);
        parLigne.set(cle, l);
      }
      // Le voile prend la couleur de ce qu'il couvre (ex. la ligne recommandée, sur fond teinté).
      const fondBloc = getComputedStyle(bloc).backgroundColor;
      const teinte = /rgba?\(0, 0, 0, 0\)|transparent/.test(fondBloc) ? "" : `linear-gradient(${fondBloc}, ${fondBloc}), var(--fond-2)`;
      lignes.push(...[...parLigne.values()].sort((a, b) => a.top - b.top).map((l) => ({ ...l, teinte })));
    }
    if (!lignes.length) return;
    const caracteres = lignes.map((l) => Math.max(1, Math.round((l.right - l.left) / ch)));
    const total = caracteres.reduce((a, b) => a + b, 0);
    const parCar = Math.min(25, 1200 / total);
    let t = 120;
    const fin = [];
    lignes.forEach((l, i) => {
      const n = caracteres[i], duree = n * parCar;
      const voile = document.createElement("div");
      voile.className = "voile";
      voile.setAttribute("aria-hidden", "true");
      if (l.teinte) voile.style.background = l.teinte;
      Object.assign(voile.style, { left: `${l.left - base.left - 1}px`, top: `${l.top - base.top}px`, width: `${l.right - l.left + 12}px`, height: `${l.bottom - l.top + 1}px` });
      const curseur = document.createElement("span");
      curseur.className = "curseur-ecriture";
      curseur.setAttribute("aria-hidden", "true");
      curseur.style.height = `${l.bottom - l.top}px`;
      terminal.append(voile, curseur);
      const x0 = l.left - base.left, x1 = l.right - base.left, y = l.top - base.top;
      const a = voile.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: duree, delay: t, easing: `steps(${n})`, fill: "both" });
      curseur.animate([{ transform: `translate(${x0}px, ${y}px)`, opacity: 1 }, { transform: `translate(${x1}px, ${y}px)`, opacity: 1 }], { duration: duree, delay: t, easing: `steps(${n})` });
      fin.push(a.finished.then(() => { voile.remove(); curseur.remove(); }));
      t += duree;
    });
    await Promise.all(fin);
    // La recommandation s'allume une fois la sortie écrite.
    $(".ligne-reco")?.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 300, easing: "ease-out" });
  };

  // Barre « Décider » (mobile) : elle s'efface quand le dock de décision est à l'écran, pour ne jamais
  // rester inutilement par-dessus le texte.
  const barreDecider = () => {
    const barre = $(".aller-decision"), dock = $("#decision");
    if (!barre || !dock || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(([e]) => barre.toggleAttribute("data-cache", e.isIntersecting), { threshold: 0.15 }).observe(dock);
  };

  const demarrer = () => {
    B.fond();
    barreDecider();
    compteurs();
    B.signature?.({ reduit: B.reduit() });
    B.ecrireSortie();
    // Sceau après une décision enregistrée (le serveur a renvoyé sa notice).
    const recent = $("[data-sceau-recent]");
    if (recent) B.poserSceau(recent);
    if (!B.reduit()) {
      const charger = () => ("requestIdleCallback" in window ? requestIdleCallback(B.chargerGsap, { timeout: 1500 }) : setTimeout(B.chargerGsap, 300));
      if (document.readyState === "complete") charger(); else addEventListener("load", charger, { once: true });
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();
})();
