// Animation signature de A « Le catalogue annoté » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La lecture annotée du cockpit',
  declencheur: 'bureau : le défilement (section épinglée) ; téléphone et clavier : toucher une pastille 01 à 04 sur la capture, ou les flèches sous les annotations',
  role: "prouver les garde-fous sur l'écran réel du produit : la zone commentée se détache, le reste s'estompe, l'annotation correspondante se déplie",
  etatFinal: "la capture réelle entière, la pastille choisie allumée sur sa zone, son annotation dépliée, l'étiquette « Capture réelle · données de démonstration » visible",
  cible: '#lecture',
  duree: 700,
  async jouer(page) {
    await page.locator('#lecture .pastille[data-aller="2"]').click();
  },
  async lireEtat(page) {
    await page.waitForTimeout(700);
    return page.evaluate(() => {
      const l = document.getElementById('lecture');
      const courante = l.querySelector('.annotation[aria-current="step"]');
      return {
        etape: l.dataset.etape,
        annotation: courante ? courante.querySelector('strong').textContent.trim() : null,
        pastilleAllumee: [...l.querySelectorAll('.pastille.actif')].map((p) => p.textContent.trim()),
        cadresVisibles: [...l.querySelectorAll('[data-cadre].actif')].map((c) => c.dataset.cadre),
        compteur: l.querySelector('[data-compteur]').textContent.trim(),
        legende: l.querySelector('figcaption').textContent.trim(),
      };
    });
  },
};
