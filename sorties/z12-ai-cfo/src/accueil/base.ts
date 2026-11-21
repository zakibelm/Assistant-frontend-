// Socle léger de la page d'accueil : FAQ (aucun moteur d'animation).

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
