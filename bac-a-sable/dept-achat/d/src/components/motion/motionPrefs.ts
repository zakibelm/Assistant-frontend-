/**
 * Les animations sont voulues (décision du propriétaire, 2026-11-17), mais :
 * - désactivées si l'utilisateur demande `prefers-reduced-motion`;
 * - désactivées sous jsdom (tests) pour garder des rendus déterministes.
 */
export function animationsEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    return false;
  }
  if (typeof window.matchMedia === 'function') {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return true;
}
