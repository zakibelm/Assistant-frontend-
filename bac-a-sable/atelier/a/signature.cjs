// Animation signature de A « Trois postes » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'Les tours se rangent en tranches',
  declencheur: 'toucher une tranche repliée du fil (ex. « Bonjour… »)',
  role: "montrer que le fil garde tout l'historique sans encombrer : les tours finis se rangent en tranches d'une ligne, ce qui attend ta main reste ouvert, une tranche touchée se déplie à sa place",
  etatFinal: 'le message déplié en entier, épinglé ouvert ; la carte du projet et ses actions toujours visibles en dessous',
  cible: '.at-msgs',
  chemin: '?etat=termine#/atelier',
  duree: 800,
  async jouer(page) {
    const t = page.locator('.at-msgs > .at-msg.tranche').first();
    await t.waitFor();
    await t.click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(900);
    return page.evaluate(() => {
      const msgs = [...document.querySelectorAll('.at-msgs > .at-msg')];
      const premier = msgs[0];
      return {
        tranches: msgs.filter((m) => m.classList.contains('tranche')).length,
        deplie: premier ? !premier.classList.contains('tranche') : null,
        texte: premier ? premier.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : null,
        actionVisible: !!document.querySelector('.at-carte .at-primaire'),
      };
    });
  },
};
