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
      if (!Number.isFinite(fin) || fin === 0) return;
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

  // GSAP hors du chemin critique : l'entrée, les jauges, l'anneau et l'instrument sont en CSS natif ;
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

  // Repli de sibling-index() (cascades d'entrée) pour les navigateurs qui ne l'ont pas encore.
  const rangs = () => {
    if (CSS.supports("animation-delay: calc(sibling-index() * 0.1s)")) return;
    document.querySelectorAll(".tiles, [data-sortie], .anneau svg").forEach((parent) => {
      [...parent.children].forEach((el, i) => el.style.setProperty("--sibling-index", i + 1));
    });
  };
  rangs(); // tout de suite (script différé : le DOM est lu), avant le premier rendu des animations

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
