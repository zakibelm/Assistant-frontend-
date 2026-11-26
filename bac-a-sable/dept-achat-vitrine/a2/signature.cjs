// Animation signature de A2 « Le modèle, section par section » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: "La visite dans l'écran fixe",
  declencheur: "bureau : le défilement (l'écran reste fixe, épinglé ~2 écrans) ; téléphone et clavier : toucher une étape 01 à 04 sous l'écran",
  role: "montrer l'application réelle sans maquette : la caméra glisse et zoome dans les vraies captures (cockpit, source affichée, assistant et ses agents, validation humaine) pendant que l'étape s'allume",
  etatFinal: "l'écran cadré sur la zone de l'étape choisie, l'étape allumée, sa phrase lisible dessous, l'étiquette « Données de démonstration » visible dans l'écran",
  cible: '#visite',
  duree: 1000,
  async jouer(page) {
    await page.locator('#visite [data-aller="2"]').click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(1000);
    return page.evaluate(() => {
      const v = document.getElementById('visite');
      return {
        etape: v.dataset.etape,
        etapeAllumee: v.querySelector('[aria-current="step"]').textContent.replace(/\s+/g, ' ').trim(),
        texte: v.querySelector('[data-texte]').textContent.trim(),
        etiquette: /données de démonstration/i.test(v.querySelector('.appareil-ecran').textContent),
      };
    });
  },
};
