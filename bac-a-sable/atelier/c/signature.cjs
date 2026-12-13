// Animation signature de C « Le tableau d'état » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: "Le tiroir s'ouvre, l'état du projet roule",
  declencheur: 'toucher « Projets » (sur téléphone ; le tiroir se referme aussi d’un glissement vers la gauche), puis un projet',
  role: "passer d'un projet à l'autre sans perdre le fil : le tiroir glisse depuis le bord, les fiches arrivent en cascade ; au choix, il se referme et la grande étape du projet roule vers la nouvelle valeur",
  etatFinal: "« Infolettre hebdomadaire » en tête, l'étape « Livré » en très grand, la barre des sept segments pleine",
  cible: '.at',
  chemin: '?etat=termine#/atelier',
  duree: 1100,
  async jouer(page) {
    const ouvrir = page.locator('.at-vue-projets');
    if (await ouvrir.isVisible()) { await ouvrir.click(); await page.waitForTimeout(450); }
    await page.locator('.at-projet', { hasText: 'Infolettre hebdomadaire' }).first().click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(1200);
    return page.evaluate(() => ({
      projet: document.querySelector('.at-etat-projet').textContent,
      etape: document.querySelector('.at-etat-etape').textContent,
      compte: document.querySelector('.at-etat-compte').textContent,
      vue: document.querySelector('.at').getAttribute('data-vue'),
    }));
  },
};
