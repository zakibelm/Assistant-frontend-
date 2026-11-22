// Variante B — signature « Le fil se trace » : au défilement, un trait relie les étapes du projet
// (fiche, décisions) jusqu'à la proposition en attente ; chaque étape s'allume quand le trait l'atteint,
// et la proposition s'écrit alors comme une sortie de terminal. À la validation : la recommandation passe
// au vert, horodatée, et le sceau se pose sur l'étape. Le formulaire est envoyé normalement.
(() => {
  "use strict";
  const B = (window.Boussole = window.Boussole || {});
  const ST = () => window.ScrollTrigger;

  const toutAtteindre = () => document.querySelectorAll("[data-fil] .fil-point").forEach((p) => p.classList.add("atteint"));

  B.signature = ({ reduit } = {}) => {
    const cadre = document.querySelector("[data-fil]");
    const reco = B.ligneReco();
    const form = document.querySelector("[data-decision]");
    const g = window.gsap;

    if (cadre) {
      if (reduit || !g || !ST()) { toutAtteindre(); }
      else {
        // 1. Le trait suit la lecture (scrub), du haut du fil jusqu'à la dernière étape.
        g.fromTo(cadre.querySelector(".fil-trait"), { scaleY: 0 }, {
          scaleY: 1, ease: "none",
          scrollTrigger: { trigger: cadre, start: "top 72%", end: "bottom 72%", scrub: 0.5 },
        });
        // 2. Chaque étape s'allume quand le trait l'atteint (et s'éteint si l'on remonte).
        cadre.querySelectorAll(".fil-point").forEach((point) => {
          ST().create({
            trigger: point, start: "top 72%",
            onEnter: () => { point.classList.add("atteint"); g.fromTo(point, { scale: 1.8 }, { scale: 1, duration: 0.5, ease: "back.out(2.4)" }); },
            onLeaveBack: () => point.classList.remove("atteint"),
          });
        });
        // 3. La proposition s'écrit quand on y arrive (une fois).
        const sortie = cadre.querySelector("[data-sortie]");
        if (sortie && window.SplitText) {
          const lignes = window.SplitText.create([...sortie.children], { type: "lines", mask: "lines", aria: "none" });
          const tl = g.timeline({ scrollTrigger: { trigger: sortie, start: "top 80%", once: true } });
          tl.from(lignes.lines, { yPercent: 100, duration: 0.4, stagger: 0.05, ease: "power2.out" });
          if (reco) tl.from(reco, { x: -10, opacity: 0.4, duration: 0.4, ease: "power3.out" }, ">-0.1");
        }
      }
    }

    if (!form || form.dataset.pret) return; // écouteurs posés une seule fois (matchMedia peut rappeler)
    form.dataset.pret = "1";
    const select = form.querySelector('select[name="approach"]');
    const raison = form.querySelector('[name="reason"]');
    const propose = select.value;
    select.addEventListener("change", () => { raison.dataset.exige = select.value !== propose ? "oui" : "non"; });

    form.addEventListener("click", (e) => {
      const b = e.target.closest('button[name="verdict"]');
      if (!b) return;
      const h = B.heure();
      const etape = form.closest("[data-journal-attente]");
      if (b.value === "approve") {
        if (reco) {
          reco.classList.add("signee");
          reco.querySelector(".horodatage")?.remove();
          const s = document.createElement("span");
          s.className = "horodatage chiffre";
          s.textContent = `validation envoyée · ${h}`;
          reco.append(s);
        }
        B.poserSceau(etape, `signature envoyée · ${h}`, b);
      } else {
        B.poserSceau(etape, `refus envoyé · ${h}`, b);
      }
    });
  };
})();
