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

  const demarrer = () => {
    // Sceau après une décision enregistrée (le serveur a renvoyé sa notice).
    const recent = $("[data-sceau-recent]");
    if (recent) B.poserSceau(recent);

    const g = window.gsap;
    if (!g) { B.signature?.({ reduit: true }); return; }
    g.registerPlugin(...[window.ScrollTrigger, window.SplitText, window.Flip].filter(Boolean));
    g.config({ nullTargetWarn: false }); // une cible peut manquer selon l'écran (ex. pas de répartition sur un projet)

    const mm = g.matchMedia();
    mm.add({ normal: "(prefers-reduced-motion: no-preference)", reduit: "(prefers-reduced-motion: reduce)", ordi: "(min-width: 1024px)" }, (ctx) => {
      const { reduit, ordi } = ctx.conditions;
      if (reduit) { B.signature?.({ reduit: true }); return; }

      // 1. Entrée chorégraphiée (moins de 1,2 s) : aiguille du logo, titre, blocs, chiffres.
      const tl = g.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".logo .aiguille", { rotation: -70, duration: 1.1, ease: "elastic.out(1, 0.42)", transformOrigin: "16px 16px" }, 0);
      const titre = $(".titre-entree");
      if (titre && window.SplitText) {
        const split = window.SplitText.create(titre, { type: "words", mask: "words" });
        // Le masque ne doit pas couper les jambages (g, p, q) : on lui donne de l'air sous la ligne.
        (split.masks || []).forEach((m) => { m.style.paddingBottom = "0.14em"; m.style.marginBottom = "-0.14em"; });
        tl.from(split.words, { yPercent: 100, duration: 0.6, stagger: 0.045, ease: "power4.out" }, 0.05);
      }
      tl.from($$("[data-entree]").filter((el) => !el.contains(titre)), { y: ordi ? 16 : 10, opacity: 0.35, duration: 0.55, stagger: 0.07 }, 0.15);
      tl.from(".tiles .tile", { y: 8, opacity: 0.35, duration: 0.45, stagger: 0.035 }, 0.25);
      tl.from(".repartition span", { scaleX: 0.02, transformOrigin: "left center", duration: 0.8, stagger: 0.08, ease: "expo.out" }, 0.35);

      // 2. Compteurs : la valeur finale est dans le HTML, le script la fait rouler.
      $$("[data-compteur]").forEach((el) => {
        const fin = parseFloat(el.textContent);
        if (!Number.isFinite(fin) || fin === 0) return;
        const o = { v: 0 };
        tl.to(o, { v: fin, duration: 0.7, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.v); } }, 0.25);
      });

      // 3. Signature propre à la variante.
      B.signature?.({ reduit: false, ordi, tl });
      return () => B.nettoyer?.();
    });
  };

  // Polices chargées d'abord : SplitText découpe sur les vraies métriques (pas de saut de ligne après coup).
  const lancer = () => (document.fonts ? document.fonts.ready : Promise.resolve()).then(demarrer);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", lancer);
  else lancer();
})();
