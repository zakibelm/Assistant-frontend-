// Animation signature de la variante B « Le relevé déplié » (format : outils/mouvement.cjs).
module.exports = {
  nom: 'Les écritures se rangent sous le segment',
  declencheur: 'toucher le segment « Engagé non réalisé » de la jauge',
  role: 'prouver d’où vient un montant : les écritures qui le composent remontent sous la jauge (Flip), leur somme est écrite à côté et égale au segment',
  etatFinal: 'segment choisi marqué, ses écritures en tête et surlignées, « n écritures · montant = montant du segment », les autres écritures dessous',
  chemin: 'tableau-de-bord',
  cible: '[data-preuve]',
  duree: 900,
  async jouer(page) {
    const bouton = page.getByRole('group', { name: 'Segments de l’enveloppe budgétaire' }).getByRole('button', { name: /Engagé non réalisé/ });
    const tactile = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
    if (tactile) await bouton.tap(); else await bouton.click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(700);
    return page.evaluate(() => ({
      segment: document.querySelector('[data-demo] [aria-pressed="true"]')?.textContent.replace(/\s+/g, ' ').trim(),
      somme: document.querySelector('[data-somme]')?.textContent.replace(/\s+/g, ' ').trim(),
      enTete: [...document.querySelectorAll('[data-preuve] ol > li')].slice(0, 3).map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
    }));
  },
};
