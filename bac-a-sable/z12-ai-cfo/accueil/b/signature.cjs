// Accueil B : animation signature « Le dossier qui se monte » (mesurée par outils/mouvement.cjs z12-ai-cfo/accueil b,
// sur le build de démonstration de bac-a-sable/z12-ai-cfo/b, page landing.html).
module.exports = {
  nom: 'Le dossier qui se monte',
  declencheur: 'toucher l\'onglet « Phase 2 » à côté de la pile',
  role: 'montrer que le travail des spécialistes forme un dossier signé, page par page, et qu\'on peut en ressortir chaque page',
  etatFinal: 'la page « Quatre experts analysent en parallèle » est devant la pile, signée de ses quatre portraits, l\'onglet Phase 2 est actif',
  cible: '[data-pile]',
  chemin: 'landing.html',
  duree: 1600,
  async jouer(page) { await page.locator('[data-onglet="2"]').click(); },
  async lireEtat(page) {
    await page.waitForTimeout(1500);
    return page.evaluate(() => {
      const feuilles = [...document.querySelectorAll('[data-feuille]')];
      const devant = feuilles.sort((a, b) => Number(b.style.zIndex) - Number(a.style.zIndex))[0];
      return {
        onglet: document.querySelector('[data-onglet][aria-pressed="true"]')?.dataset.onglet || null,
        pageDevant: devant?.dataset.feuille || null,
        titreDevant: devant?.querySelector('.feuille-titre')?.textContent.trim() || null,
        signets: devant ? devant.querySelectorAll('.feuille-signets .portrait').length : 0,
      };
    });
  },
};
