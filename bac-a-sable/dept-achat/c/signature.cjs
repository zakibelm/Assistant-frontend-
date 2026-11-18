// Animation signature de la variante C « L'atelier lavande » (format : outils/mouvement.cjs).
module.exports = {
  nom: 'La pastille suit le mois',
  declencheur: 'toucher la barre « juin » des dépenses et engagements par mois',
  role: 'montrer d\'où vient un montant : la pastille noire glisse au-dessus du mois avec son montant exact, la barre se remplit d\'indigo et les écritures de ce mois remontent en tête de la liste',
  etatFinal: 'pastille et barre indigo immobiles sur juin, total du mois écrit en grand, ses écritures en tête de liste',
  chemin: 'tableau-de-bord',
  cible: '[data-preuve]',
  duree: 900,
  async jouer(page) {
    const barre = page.getByRole('group', { name: 'Mois de la période' }).getByRole('button', { name: /^juin/ });
    await barre.scrollIntoViewIfNeeded();
    const tactile = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    if (tactile) await barre.tap(); else await barre.click();
  },
  async lireEtat(page) {
    await page.waitForFunction(() => document.querySelector('[data-mois="2026-06"]')?.getAttribute('aria-pressed') === 'true');
    await page.waitForTimeout(700);
    return page.evaluate(() => ({
      mois: document.querySelector('[data-preuve] [aria-pressed="true"]')?.getAttribute('aria-label'),
      total: document.querySelector('[data-preuve] [data-total]')?.textContent.replace(/\s+/g, ' ').trim(),
      pastille: document.querySelector('[data-preuve] [data-pastille]')?.textContent.replace(/\s+/g, ' ').trim(),
      premiere: document.querySelector('[data-preuve] ul li p')?.textContent.trim(),
    }));
  },
};
