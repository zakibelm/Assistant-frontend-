// Animation signature de B « La file » (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La décision se range',
  declencheur: "toucher « Je m'en occupe » sur la carte du dessus (ou la glisser vers la droite au doigt)",
  role: "montrer que le point du jour est recalculé à chaque geste : la décision réglée quitte la pile et se range dans « Réglé aujourd'hui », la suivante monte, et la conséquence calculée par l'outil (la surcharge de Zaki) arrive sur la pile",
  etatFinal: "la carte réglée dans « Réglé aujourd'hui » avec « Annuler », la surcharge de Zaki sur le dessus de la pile, le compteur à « Décision 1 sur 2 », la phrase du jour à jour",
  cible: '.jour',
  duree: 1100,
  async jouer(page) {
    // Le bouton, pas le glissement : le contrôle reste fiable et la même action est rejouée en mouvement réduit.
    await page.locator('.card[data-pile="dessus"] [data-q="take"]').click();
  },
  async lireEtat(page) {
    await page.waitForFunction(() => document.querySelector('.card.resolved') && !document.querySelector('.fantome'), null, { timeout: 6000 }).catch(() => {});
    return page.evaluate(() => ({
      entete: document.querySelector('#hero .headline').textContent.trim(),
      regle: document.querySelectorAll('.card.resolved').length,
      regleTexte: (document.querySelector('.card.resolved .kind') || {}).textContent || null,
      compteur: document.querySelector('.compteur').textContent.replace(/\s+/g, ' ').trim(),
      dessus: (document.querySelector('.card[data-pile="dessus"]') || {}).id || null,
    }));
  },
};
