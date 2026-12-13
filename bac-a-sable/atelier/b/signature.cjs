// Animation signature de B « Le carrousel » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La fiche vient au centre et ses étapes s’allument',
  declencheur: 'toucher la fiche d’un autre projet dans le carrousel (on peut d’abord les balayer du doigt)',
  role: "montrer quel projet est sur l'établi et où il en est : la fiche glisse au centre, la lampe s'y pose et les crans de l'anneau s'allument un à un jusqu'à l'étape en cours",
  etatFinal: "la fiche « API de facturation PME » au centre, éclairée, son anneau à 7/7 ; le fil en dessous écrit dans ce projet",
  cible: '.at-projets',
  chemin: '?etat=en-cours#/atelier',
  duree: 1000,
  async jouer(page) {
    await page.locator('.at-projet', { hasText: 'API de facturation PME' }).first().click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(1200);
    return page.evaluate(() => {
      const cur = document.querySelector('.at-projet[aria-current="true"]');
      const sc = document.querySelector('.at-liste');
      let centre = null;
      if (cur && sc && sc.scrollWidth > sc.clientWidth + 2) { const a = sc.getBoundingClientRect(); const b = cur.getBoundingClientRect(); centre = Math.abs((b.left + b.width / 2) - (a.left + a.width / 2)) < 24; }
      return {
        projet: cur ? cur.querySelector('.t').textContent : null,
        lampe: !!(cur && cur.querySelector('.at-lampe')),
        crans: cur ? cur.querySelectorAll('.at-cran[data-etat="fait"], .at-cran[data-etat="courant"]').length : 0,
        centre,
      };
    });
  },
};
