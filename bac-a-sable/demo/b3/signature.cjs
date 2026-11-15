// Animation signature de la variante B3 (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La pile se distribue',
  declencheur: 'toucher « En équipe » (ou, sur ordinateur, faire défiler le chapitre 01)',
  role: "faire voir la relation entre travailler seul et en équipe : la même pile de six tâches se distribue en trois colonnes, une par personne, et la formule conseillée passe de Pro à Équipe",
  etatFinal: 'trois colonnes Camille 2, Malik 2, Inès 2 ; « Formule adaptée : Équipe, 49 € par mois » ; légende « Trois colonnes : chacun voit ce qui lui revient. »',
  cible: '#scene',
  duree: 1300,
  async jouer(page) {
    const b = page.locator('#vue-equipe');
    try { await b.tap({ timeout: 2000 }); } catch { await b.click(); }
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      vue: document.getElementById('ch1').dataset.vue,
      equipePressee: document.getElementById('vue-equipe').getAttribute('aria-pressed'),
      colonnes: [...document.querySelectorAll('.colonne')].map((c) => ({
        nom: c.querySelector('.nom').textContent.trim(),
        compte: c.querySelector('.compte').textContent.trim(),
        fiches: [...c.querySelectorAll('.fiche-titre')].map((f) => f.textContent.trim()),
      })),
      formule: document.querySelector(`.rouleau-ligne[data-vue="${document.getElementById('ch1').dataset.vue}"]`).textContent.trim(),
      legende: document.getElementById('legende').textContent.trim(),
    }));
  },
};
