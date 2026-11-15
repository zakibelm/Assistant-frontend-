// Animation signature de A3 « Le bureau » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La semaine se range',
  declencheur: 'toucher « Trier ma semaine » (ou attraper une tâche et la lancer vers sa colonne)',
  role: 'montrer en un geste que TaskFlow classe les tâches par échéance',
  etatFinal: 'les 6 tâches rangées dans Aujourd\'hui, Demain et Plus tard ; Aujourd\'hui s\'éclaire, le compteur passe à « 6 rangées »',
  cible: '#bureau',
  duree: 1400,
  async jouer(page) {
    await page.locator('#trier').click();
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      bouton: document.querySelector('#trier').textContent.trim(),
      compteur: document.querySelector('#compteur').textContent.replace(/\s+/g, ' ').trim(),
      couloirs: [...document.querySelectorAll('.couloir')].map((c) => `${c.dataset.couloir}:${c.querySelectorAll('.tache').length}`),
    }));
  },
};
