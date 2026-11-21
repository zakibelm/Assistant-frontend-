// Animation signature de la variante A — « Le dispatch » (format : outils/mouvement.cjs).
module.exports = {
  nom: 'Le dispatch',
  declencheur: 'toucher « Subventions disponibles 2026 » sur la scène, puis Envoyer',
  role: "montrer qui travaille sur la demande, dans quel ordre, et où en est chacun : chaque spécialiste retenu quitte sa place sur le banc pour la scène de l'orchestrateur, relié par un fil, et son anneau porte son statut",
  etatFinal: "la scène garde le plan (portraits reliés, statut « Terminé ») au-dessus de la synthèse ; sur le banc, chaque spécialiste consulté a retrouvé sa place avec une coche ; la synthèse cite chaque contribution sous le visage de son auteur",
  cible: '[data-preuve]',
  duree: 4200,
  async jouer(page) {
    await page.getByRole('button', { name: 'Subventions disponibles 2026' }).click();
    await page.getByRole('button', { name: /Envoyer/ }).click();
    await page.waitForFunction(() => document.querySelectorAll('.sa-plan .sa-ligne[data-statut="done"]').length >= 3
      && document.querySelector('.sa-contribution'), null, { timeout: 20000 });
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      plan: [...document.querySelectorAll('.sa-plan .sa-ligne')].map((l) => `${l.querySelector('.portrait')?.dataset.agent}:${l.dataset.statut}`),
      bancTermines: [...document.querySelectorAll('.sa-place .portrait[data-statut="done"]')].map((p) => p.dataset.agent),
      contributions: [...document.querySelectorAll('.sa-contribution .portrait')].map((p) => p.dataset.agent),
    }));
  },
};
