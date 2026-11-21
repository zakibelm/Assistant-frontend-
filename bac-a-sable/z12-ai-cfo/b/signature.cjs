// Animation signature de la variante B — « Le dossier qui se monte » (format : outils/mouvement.cjs).
module.exports = {
  nom: 'Le dossier qui se monte',
  declencheur: 'toucher l\'exemple « Subventions disponibles 2026 », puis Envoyer',
  role: "faire sentir que plusieurs experts contribuent à un livrable unique et ordonné : la question devient le titre du dossier, chaque page rédigée glisse et se range dans la pile, signée du portrait de son auteur, puis la synthèse se pose en couverture",
  etatFinal: "un dossier titré par la question, couverture (synthèse) devant, pages signées rangées dessous, signets-portraits en marge et sommaire à jour ; toucher un signet ramène sa page devant",
  cible: '[data-preuve]',
  duree: 4200,
  async jouer(page) {
    await page.getByRole('button', { name: 'Subventions disponibles 2026' }).click();
    await page.getByRole('button', { name: /Envoyer/ }).click();
    await page.waitForSelector('.sb-pile .sb-feuille.couverture.devant', { timeout: 20000 });
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      titre: document.querySelector('h1')?.textContent?.trim(),
      pages: [...document.querySelectorAll('.sb-pile .sb-feuille')].map((f) => `${f.dataset.page}:${f.dataset.statut}`),
      devant: document.querySelector('.sb-pile .sb-feuille.devant')?.dataset.page,
      signets: document.querySelectorAll('.sb-pile .sb-signet').length,
    }));
  },
};
