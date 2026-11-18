// Animation signature de la variante A « Le cockpit » (format : outils/mouvement.cjs).
module.exports = {
  nom: 'La jauge du budget glisse',
  declencheur: 'toucher « 3 mois » dans la fenêtre temporelle du tableau de bord',
  role: 'montrer la relation budget / engagé / réalisé : les segments glissent vers leurs nouvelles proportions au lieu de recompter les montants',
  etatFinal: 'jauge immobile aux proportions des 3 mois, montants exacts et pourcentages écrits sous la barre',
  chemin: 'tableau-de-bord',
  cible: '[data-preuve]',
  duree: 1100,
  async jouer(page) {
    const bouton = page.getByRole('group', { name: 'Fenêtre temporelle' }).getByRole('button', { name: '3 mois' });
    const tactile = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    if (tactile) await bouton.tap(); else await bouton.click();
    await page.waitForFunction(() => document.querySelector('[data-preuve] [role="img"]')?.getAttribute('aria-label')?.includes('engagé'));
  },
  async lireEtat(page) {
    await page.waitForFunction(() => document.querySelector('[aria-pressed="true"]')?.textContent?.includes('3 mois'));
    await page.waitForTimeout(900);
    return page.evaluate(() => ({
      periode: document.querySelector('[role="group"][aria-label="Fenêtre temporelle"] [aria-pressed="true"]')?.textContent.trim(),
      jauge: document.querySelector('[data-preuve] [role="img"]')?.getAttribute('aria-label'),
      disponible: document.querySelector('[data-preuve] p')?.textContent.replace(/\s+/g, ' ').trim(),
    }));
  },
};
