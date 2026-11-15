// Animation signature de la variante B4 « Le fil » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'Le fil se range',
  declencheur: 'faire défiler le fil (chaque message qui arrive se décompose), ou toucher « Rejouer le fil » dans la semaine',
  role: "montrer ce que l'outil comprend d'un message : le jour et la @personne se surlignent en brique, rejoignent la carte de la tâche, et la carte s'envole vers le bon jour de la semaine",
  etatFinal: "lundi 1, mardi 1, mercredi 1, jeudi 1, vendredi 1 ; « 5 tâches, 3 personnes, rien d'oublié. » ; le message du café n'a rien rangé",
  cible: '#tableau',
  duree: 3400,
  async jouer(page) {
    const b = page.locator('#rejouer');
    try { await b.tap({ timeout: 2000 }); } catch { await b.click(); }
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      jours: [...document.querySelectorAll('#semaine .jour')].map((j) => ({
        jour: j.dataset.jour,
        compte: Number(j.querySelector('.compte').dataset.valeur),
        cartes: [...j.querySelectorAll('.jour-liste .tache .tache-titre')].map((t) => t.textContent.trim()),
      })),
      total: document.getElementById('total').textContent.trim(),
      synthese: document.getElementById('synthese').textContent.trim(),
      motsReconnus: document.querySelectorAll('.mot.reconnu').length,
    }));
  },
};
