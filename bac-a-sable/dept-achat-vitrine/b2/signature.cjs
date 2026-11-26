// Animation signature de B2 « La pile des couches » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La pile des quatre couches',
  declencheur: "toucher une des quatre couches sous l'accroche, dès le premier écran (la pile s'est dépliée à l'arrivée)",
  role: "montrer comment Dept achat est construit et où sont les garde-fous : la couche choisie se soulève de la pile, les autres s'estompent, et sa légende dit son garde-fou",
  etatFinal: 'la pile dépliée, la couche choisie soulevée et cerclée, son bouton enfoncé, sa légende (numéro, titre, garde-fou) lisible à côté',
  cible: '#couches',
  duree: 800,
  async jouer(page) {
    await page.locator('#couches [data-couche="2"]').click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(800);
    return page.evaluate(() => {
      const c = document.getElementById('couches');
      return {
        actif: c.dataset.actif,
        bouton: c.querySelector('[aria-pressed="true"]').textContent.replace(/\s+/g, ' ').trim(),
        plaque: c.querySelector('.plaque.actif').dataset.plaque,
        legende: [...c.querySelectorAll('.couches-legende p')].map((p) => p.textContent.trim()),
      };
    });
  },
};
