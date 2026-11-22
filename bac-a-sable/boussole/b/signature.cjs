// Variante B — animation signature « Le fil se trace » (rejouée par outils/mouvement.cjs sur la version statique).
module.exports = {
  nom: 'Le fil se trace',
  declencheur: 'faire défiler la page du projet jusqu\'à la proposition, puis toucher « Valider et signer »',
  role: "montrer qu'une décision s'ajoute à une suite d'étapes tracées (fiche, décisions) : le journal devient visible",
  etatFinal: 'le trait relie toutes les étapes, chaque point est allumé, la proposition est écrite et porte la pastille « signature envoyée »',
  cible: '[data-fil]',
  chemin: 'projet-erp.html',
  duree: 2200,
  async jouer(page) {
    await page.evaluate(async () => {
      window.scrollTo(0, 0);
      const fin = document.documentElement.scrollHeight;
      for (let y = 0; y < fin; y += 140) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    });
    await page.locator('button[name="verdict"][value="approve"]').click();
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      etapesAllumees: `${document.querySelectorAll('[data-fil] .fil-point.atteint').length} / ${document.querySelectorAll('[data-fil] .fil-point').length}`,
      recommandationSignee: !!document.querySelector('.ligne-reco.signee'),
      sceau: (document.querySelector('[data-journal-attente] .puce-sceau')?.textContent || '').replace(/\d{2}:\d{2}:\d{2}/, 'hh:mm:ss'),
    }));
  },
};
