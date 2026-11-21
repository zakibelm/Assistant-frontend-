import '@testing-library/jest-dom';

// jsdom n'implémente pas matchMedia : le moteur de mouvement (GSAP, ScrollTrigger) et la règle de thème
// l'interrogent dès l'import. Réponse neutre : aucune media query ne correspond.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) => ({
    matches: false, media: query, onchange: null,
    addListener: () => {}, removeListener: () => {},
    addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
  }) as MediaQueryList;
}
