// Navigation hors de l'application React (page de presentation statique).
// Isole dans un module pour pouvoir etre simule dans les tests.
export const LANDING_URL = "/landing.html";

export function goToLanding(): void {
  // Démonstration statique : pas de présentation publique ni de vraie session, on recharge la démo.
  if (import.meta.env.MODE === "demo") { window.location.reload(); return; }
  window.location.replace(LANDING_URL);
}

export type AuthRoute = "login" | "register" | null;

/** Route d'authentification demandee par l'URL, ou null pour toute autre page. */
export function authRouteFromPath(pathname: string): AuthRoute {
  const path = pathname.replace(/\/+$/, "");
  if (path === "/login") return "login";
  if (path === "/register") return "register";
  return null;
}
