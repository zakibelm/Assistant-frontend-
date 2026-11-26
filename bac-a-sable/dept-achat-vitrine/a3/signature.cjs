// Animation signature de A3 « La barre flottante » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: "L'écran réel commenté",
  declencheur: "toucher l'onglet « Assistant IA » (ou « Tableau de bord ») au-dessus de la capture, dans « Le produit »",
  role: "montrer les vraies captures de l'application et ce qu'elles prouvent : l'écran change en fondu (transition de vue), puis les pastilles 1 à 3 et leurs annotations arrivent une à une",
  etatFinal: "la capture choisie avec ses trois pastilles, les trois annotations lisibles à côté, l'étiquette « Capture réelle · données de démonstration » visible",
  cible: '#produit',
  duree: 900,
  async jouer(page) {
    await page.locator('#onglet-assistant').click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(900);
    return page.evaluate(() => {
      const v = document.querySelector('.vue:not([hidden])');
      return {
        onglet: document.querySelector('.onglet[aria-selected="true"]').textContent.trim(),
        vue: v.id,
        notes: [...v.querySelectorAll('.notes strong')].map((s) => s.textContent.trim()),
        pastilles: v.querySelectorAll('.pastille').length,
        etiquette: v.querySelector('.etiquette-demo').textContent.trim(),
      };
    });
  },
};
