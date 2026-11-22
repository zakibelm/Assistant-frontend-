// Boussole — signature « La ligne humaine » (variante A approuvée, enrichie de l'instrument de cap) : la proposition de l'agent s'écrit comme une sortie de
// terminal, puis la décision humaine s'écrit dessous et dit, au choix de l'approche, si elle suit la
// proposition ou s'en écarte (raison obligatoire). À la validation : la recommandation passe au vert,
// horodatée, et le sceau se pose dans le journal. Le formulaire est envoyé normalement (aucun blocage).
(() => {
  "use strict";
  const B = (window.Boussole = window.Boussole || {});
  let decoupe = null;

  // Le texte visible s'anime (aria-hidden) ; la copie masquée est annoncée d'un bloc aux lecteurs d'écran.
  function ecrire(ligne, texte) {
    decoupe?.revert(); decoupe = null;
    ligne.querySelector("[data-visible]").textContent = texte;
    ligne.querySelector("[data-annonce]").textContent = texte;
  }

  // Instrument de cap : l'aiguille « cap retenu » suit le choix ; la proposition reste en pointillé.
  const ANGLES = { predictive: -60, hybrid: 0, adaptive: 60, undecided: -90 };
  function orienter(select, animer) {
    const fig = document.querySelector("[data-instrument]");
    if (!fig) return;
    const avant = parseFloat(getComputedStyle(fig).getPropertyValue("--cap-retenu")) || 0;
    const apres = ANGLES[select.value] ?? -90;
    fig.style.setProperty("--cap-retenu", `${apres}deg`);
    const lib = fig.querySelector("[data-cap-retenu]");
    if (lib) lib.textContent = libelle(select);
    const titre = fig.querySelector("title");
    if (titre) titre.textContent = titre.textContent.replace(/cap retenu .*$/, `cap retenu ${libelle(select)}`);
    const g = window.gsap;
    if (animer && g && !B.reduit()) {
      g.fromTo(fig.querySelector("[data-anim-retenu]"), { rotation: avant - apres, svgOrigin: "120 120" },
        { rotation: 0, svgOrigin: "120 120", duration: 0.9, ease: "elastic.out(1, 0.55)", overwrite: true });
    }
  }

  const libelle = (select) => select.options[select.selectedIndex]?.textContent.trim() || "";

  // Texte de la ligne humaine (libellés d'interface, aucun message du serveur).
  function majLigne(select, ligne, raison, animer) {
    const propose = select.dataset.propose;
    const ecart = select.value !== propose;
    const proposeLib = [...select.options].find((o) => o.value === propose)?.textContent.trim();
    ligne.dataset.ecart = ecart ? "oui" : "non";
    ecrire(ligne, ecart
      ? `› décision humaine : ${libelle(select)} · écart avec la proposition (${proposeLib}) : raison obligatoire`
      : `› décision humaine : ${libelle(select)} · conforme à la proposition`);
    if (raison) raison.dataset.exige = ecart ? "oui" : "non";
    orienter(select, animer);
    const g = window.gsap;
    if (!animer || !g || !window.SplitText || B.reduit()) return;
    decoupe?.revert();
    decoupe = window.SplitText.create(ligne.querySelector("[data-visible]"), { type: "chars", aria: "none" });
    g.from(decoupe.chars, { opacity: 0, duration: 0.01, stagger: 0.011, ease: "none" });
    if (raison && ecart) g.fromTo(raison, { x: -4 }, { x: 0, duration: 0.4, ease: "elastic.out(1, 0.3)" });
  }

  B.signature = ({ reduit, tl } = {}) => {
    const form = document.querySelector("[data-decision]");
    const sortie = document.querySelector("[data-sortie]");
    const reco = B.ligneReco();
    if (!form) return;
    const premiere = !form.dataset.pret;
    form.dataset.pret = "1";
    const select = form.querySelector('select[name="approach"]');
    const raison = form.querySelector('[name="reason"]');
    const ligne = document.querySelector("[data-ligne-humaine]");
    if (premiere) select.dataset.propose = select.value;

    // 1. La sortie de l'agent s'écrit, ligne par ligne, puis la recommandation s'allume.
    const g = window.gsap;
    if (!reduit && g && window.SplitText && sortie) {
      const blocs = [...sortie.querySelectorAll(":scope > *")];
      const lignes = window.SplitText.create(blocs, { type: "lines", mask: "lines", aria: "none" });
      (tl || g).from(lignes.lines, { yPercent: 100, duration: 0.42, stagger: 0.05, ease: "power2.out" }, tl ? 0.3 : 0);
      if (reco) (tl || g).from(reco, { x: -10, opacity: 0.4, duration: 0.4, ease: "power3.out" }, ">-0.1");
    }

    if (!premiere) return; // matchMedia peut rappeler la signature : écouteurs posés une seule fois.
    // 2. La ligne humaine répond au choix de l'approche.
    select.addEventListener("change", () => majLigne(select, ligne, raison, true));

    // 3. Validation ou refus : vert et horodatage, sceau dans le journal ; l'envoi continue.
    form.addEventListener("click", (e) => {
      const b = e.target.closest('button[name="verdict"]');
      if (!b) return;
      const h = B.heure();
      const entree = document.querySelector('[data-journal] li[data-statut="proposed"]');
      if (b.value === "approve") {
        if (reco) {
          reco.classList.add("signee");
          reco.querySelector(".horodatage")?.remove();
          const s = document.createElement("span");
          s.className = "horodatage chiffre";
          s.textContent = `validation envoyée · ${h}`;
          reco.append(s);
          if (g && !B.reduit()) g.fromTo(reco, { scale: 0.98 }, { scale: 1, duration: 0.35, ease: "back.out(3)" });
        }
        ecrire(ligne, `› décision humaine : ${libelle(select)} · envoyée pour signature à ${h}`);
        B.poserSceau(entree, `signature envoyée · ${h}`, reco);
        const moyeu = document.querySelector("[data-instrument] .i-moyeu");
        if (moyeu && g && !B.reduit()) g.fromTo(moyeu, { scale: 1.8, svgOrigin: "120 120" }, { scale: 1, svgOrigin: "120 120", duration: 0.6, ease: "back.out(3)" });
      } else {
        ligne.dataset.ecart = "oui";
        ecrire(ligne, `› décision humaine : refus envoyé à ${h}`);
      }
    });
  };

  // Mouvement réduit ou sans GSAP : même information, état final direct.
  B.nettoyer = () => { decoupe?.revert(); decoupe = null; };
})();
