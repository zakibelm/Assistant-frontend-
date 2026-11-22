// Version statique de démonstration de Boussole (copiée dans <variante>/static/demo.js par statique.cjs).
// Aucun appel réseau : chaque formulaire montre ce qui se passerait, sans rien envoyer. Les animations
// de la variante (signature, sceau) se jouent normalement, puisqu'elles partent du geste et non du serveur.
(() => {
  "use strict";
  const B = (window.Boussole = window.Boussole || {});
  B.demo = true;

  let minuteur = null;
  const toast = (texte) => {
    document.querySelector(".toast")?.remove();
    const t = document.createElement("p");
    t.className = "toast verre";
    t.setAttribute("role", "status");
    t.textContent = texte;
    document.body.append(t);
    clearTimeout(minuteur);
    minuteur = setTimeout(() => t.remove(), 4200);
  };

  // Réponse du vrai serveur sans clé d'IA (fragment _answer.html), reprise mot pour mot.
  const SANS_CLE = "Clé OpenRouter absente : saisis-la dans la page Paramètres.";

  document.addEventListener("submit", (e) => {
    const f = e.target;
    e.preventDefault();
    setTimeout(() => { // les formulaires qui désactivent leur bouton (onsubmit) redeviennent utilisables
      f.querySelectorAll("button").forEach((b) => { b.disabled = false; });
      f.querySelectorAll(".wait").forEach((w) => { w.hidden = true; });
    }, 1400);
    if (f.matches("[data-decision]")) {
      const v = e.submitter && e.submitter.value;
      toast(v === "approve"
        ? "Démonstration : la décision serait envoyée au serveur, qui la signe dans le journal d'audit."
        : "Démonstration : le refus serait envoyé au serveur avec sa raison.");
      return;
    }
    const hx = f.getAttribute("hx-post") || "";
    if (hx.endsWith("/ask")) {
      const zone = document.querySelector(f.getAttribute("hx-target"));
      if (zone) {
        const p = document.createElement("p");
        p.className = "error";
        p.setAttribute("role", "alert");
        p.textContent = SANS_CLE;
        zone.prepend(p);
      }
      f.reset();
      toast("Démonstration : réponse identique à celle du serveur sans clé d'IA.");
      return;
    }
    toast("Démonstration : rien n'est envoyé, le formulaire reste tel quel.");
  }, true);

  // Panneau du skill : rendu par le vrai serveur au moment de l'export, rangé dans un <template>.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[hx-get]");
    if (!b) return;
    const modele = document.querySelector(`template[data-fragment="${b.getAttribute("hx-get")}"]`);
    const cible = document.querySelector(b.getAttribute("hx-target"));
    if (modele && cible) cible.replaceChildren(modele.content.cloneNode(true));
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[hx-post]:not(form)");
    if (b && b.tagName === "BUTTON" && !b.closest("form")) toast("Démonstration : rien n'est envoyé.");
  });

  // Modèle d'un agent : statut démonstratif à la place de l'enregistrement.
  document.addEventListener("change", (e) => {
    const el = e.target.closest('[hx-post$="/model"]');
    if (!el) return;
    const c = document.querySelector(el.getAttribute("hx-target"));
    if (c) c.innerHTML = '<span class="notice">Démonstration : non enregistré</span>';
  });

  // Bandeau discret : on sait qu'on manipule une démonstration.
  document.addEventListener("DOMContentLoaded", () => {
    const m = document.createElement("p");
    m.className = "bandeau-demo";
    m.textContent = "Démo statique · rien n'est envoyé";
    document.body.prepend(m);
  });
})();
