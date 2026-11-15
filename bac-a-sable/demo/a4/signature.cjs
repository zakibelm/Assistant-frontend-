// Animation signature de A4 « La phrase » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La phrase se décompose',
  declencheur: 'toucher une suggestion sous le champ (ou taper sa phrase et valider)',
  role: "rendre visible ce que TaskFlow comprend d'une phrase : le jour, la personne et le projet deviennent des étiquettes, puis une tâche rangée",
  etatFinal: 'la tâche rangée dans « Cette semaine » avec son jour et son avatar ; le champ et la carte de nouveau vides',
  cible: '#demo',
  duree: 2700,
  async jouer(page) {
    await page.locator('#demo .suggestion').first().click();
  },
  async lireEtat(page) {
    await page.waitForFunction(() => document.querySelector('#phrase').value === '' && !document.querySelector('.fantome'), null, { timeout: 6000 }).catch(() => {});
    return page.evaluate(() => {
      const d = document.querySelector('#semaine .ligne[data-derniere]');
      return {
        cartes: document.querySelectorAll('#semaine .ligne:not(.libre)').length,
        compteur: document.querySelector('#semaine-n').textContent.trim(),
        titre: d ? d.querySelector('.ligne-titre').textContent.trim() : null,
        date: d ? d.querySelector('.jour').textContent.trim() : null,
        personne: d ? d.dataset.personne : null,
        champ: document.querySelector('#phrase').value,
      };
    });
  },
};
