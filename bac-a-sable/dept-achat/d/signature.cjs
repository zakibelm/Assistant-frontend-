// Animation signature de la variante D « Le studio indigo » (format : outils/mouvement.cjs).
module.exports = {
  nom: 'Le pipeline se recompose',
  declencheur: 'toucher « 3 mois » au-dessus des indicateurs',
  role: 'montrer à quelle étape de validation en sont les engagements de la période : les cartes qui restent glissent vers leur place, celles qui sortent de la période disparaissent, les totaux de colonnes sont exacts',
  etatFinal: 'pipeline immobile sur 3 mois : 1 en attente, 1 approuvée, 2 comptabilisées, totaux écrits en tête de colonne',
  chemin: 'tableau-de-bord',
  cible: '[data-preuve]',
  duree: 900,
  async jouer(page) {
    const bouton = page.getByRole('group', { name: 'Fenêtre temporelle' }).getByRole('button', { name: '3 mois' });
    const tactile = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    if (tactile) await bouton.tap(); else await bouton.click();
    await page.locator('[data-preuve]').scrollIntoViewIfNeeded();
  },
  async lireEtat(page) {
    await page.waitForFunction(() => document.querySelector('[data-preuve] p')?.textContent?.includes('3 mois'));
    await page.waitForTimeout(800);
    return page.evaluate(() => [...document.querySelectorAll('[data-preuve] ul[aria-label]')].map((u) => u.getAttribute('aria-label')));
  },
};
