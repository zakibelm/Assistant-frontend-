// Socle léger de la page d'accueil : thème partagé avec l'application et FAQ (aucun moteur d'animation).
import { CLE_THEME, appliquerTheme, themeSombreInitial } from "../atelier/theme";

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
