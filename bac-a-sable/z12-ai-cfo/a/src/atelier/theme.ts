// Thème : sombre (direction 1) ou clair (direction 2). Même clé qu'avant (« z12-dark ») : le bouton
// de thème existant, qui n'avait aucun effet, pilote maintenant réellement l'interface.
// Premier lancement : préférence du système (prefers-color-scheme) ; ensuite, le choix mémorisé.
export const CLE_THEME = "z12-dark";

export function themeSombreInitial(): boolean {
  // ?theme=dark|light : pour montrer un thème précis (aperçu, captures), sans rien mémoriser.
  try {
    const force = new URLSearchParams(location.search).get("theme");
    if (force === "dark" || force === "light") return force === "dark";
  } catch { /* adresse illisible */ }
  try {
    const s = localStorage.getItem(CLE_THEME);
    if (s !== null) return JSON.parse(s) !== false;
  } catch { /* stockage indisponible */ }
  try { return !window.matchMedia("(prefers-color-scheme: light)").matches; } catch { return true; }
}

export function appliquerTheme(sombre: boolean, anime = false) {
  const racine = document.documentElement;
  const cible = sombre ? "dark" : "light";
  if (racine.dataset.theme === cible) return;
  const changer = () => {
    racine.dataset.theme = cible;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", sombre ? "#0c0f0e" : "#f4f1ea");
  };
  const reduit = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const vt = (document as any).startViewTransition;
  // Fondu enchaîné entre les deux thèmes (View Transitions : opacité seulement) ; direct en mouvement réduit.
  if (anime && vt && !reduit) vt.call(document, changer); else changer();
}
