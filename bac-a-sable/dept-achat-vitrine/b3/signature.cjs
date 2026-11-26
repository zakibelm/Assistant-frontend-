// Animation signature de B3 « Le rail de l'application » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: "L'état réel, trié",
  declencheur: "toucher un filtre d'état (« En pilote », « Disponible », « À venir », « Tous ») au-dessus de la liste des modules",
  role: "montrer honnêtement ce qui existe : les lignes qui ne correspondent pas s'effacent et les autres glissent à leur nouvelle place (transition de vue native), le compteur dit combien il en reste",
  etatFinal: "seuls les modules de l'état choisi restent, avec leur numéro et leur pastille d'état ; le filtre choisi est enfoncé",
  cible: '#modules',
  duree: 700,
  async jouer(page) {
    await page.locator('.filtres [data-filtre="pilote"]').click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(700);
    return page.evaluate(() => ({
      filtre: document.querySelector('.filtres [aria-pressed="true"]').dataset.filtre,
      visibles: [...document.querySelectorAll('#modules [data-module]:not([hidden]) .nom')].map((n) => n.textContent.trim()),
      etats: [...document.querySelectorAll('#modules [data-module]:not([hidden])')].map((m) => m.dataset.etat),
    }));
  },
};
