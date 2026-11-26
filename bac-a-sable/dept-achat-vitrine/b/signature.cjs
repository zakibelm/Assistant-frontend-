// Animation signature de B « Le chiffre qui se justifie » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'Le chiffre se justifie',
  declencheur: 'toucher (ou cliquer, ou Entrée au clavier) un des chiffres du cockpit de démonstration, dès le premier écran',
  role: "montrer qu'un total affiché remonte à des écritures qu'on peut lire : les lignes arrivent une à une, la somme roule jusqu'au total, et la pastille « = total affiché » confirme ; le module non branché répond « aucune donnée »",
  etatFinal: 'le chiffre choisi souligné, sa source ouverte sous le cockpit avec ses écritures, le total recalculé égal au total affiché et la mention « données de démonstration » visible',
  cible: '#cockpit',
  duree: 1100,
  async jouer(page) {
    await page.locator('#cockpit .kpi[data-kpi="engage"]').click();
  },
  async lireEtat(page) {
    await page.waitForFunction(() => document.getElementById('cockpit').dataset.verifie === 'engage', null, { timeout: 5000 }).catch(() => {});
    return page.evaluate(() => {
      const c = document.getElementById('cockpit');
      const s = c.querySelector('[data-source]:not([hidden])');
      return {
        chiffre: c.querySelector('.kpi[aria-expanded="true"]').dataset.kpi,
        source: s ? s.id : null,
        lignes: s ? [...s.querySelectorAll('.ecritures li')].map((l) => l.textContent.replace(/\s+/g, ' ').trim()) : [],
        total: s ? s.querySelector('[data-somme]').textContent.replace(/\s/g, ' ').trim() : null,
        verifie: c.dataset.verifie,
        etiquette: /données de démonstration/i.test(c.textContent),
      };
    });
  },
};
