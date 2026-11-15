// Animation signature de A « Le poste » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'Le point du jour se règle',
  declencheur: 'toucher « Je m\'en occupe » sur la carte bloquée',
  role: 'montrer que le point du jour est recalculé à chaque geste : le problème se replie en « ✓ Réglé », le compteur descend, et la conséquence (la surcharge de Zaki) apparaît dans « À surveiller »',
  etatFinal: 'la carte réglée en une ligne avec « Annuler », « 0 décision » dans l\'en-tête, la carte « Surcharge » de Zaki à sa place, brièvement surlignée',
  cible: '#file',
  duree: 900,
  async jouer(page) {
    if (await page.locator('#tour-close').count()) await page.locator('#tour-close').click();
    await page.locator('[id^="card-blocked"] [data-q="take"]').click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(700);
    return page.evaluate(() => {
      const net = (s) => String(s || '').replace(/\s+/g, ' ').trim();
      const bloque = document.querySelector('[id^="card-blocked"]');
      return {
        entete: net(document.querySelector('#hero')?.innerText),
        regle: !!bloque && /Réglé/.test(bloque.innerText) && !!bloque.querySelector('[data-undo]'),
        surchargeZaki: !!document.querySelector('[id="card-load:Zaki"]'),
      };
    });
  },
};
