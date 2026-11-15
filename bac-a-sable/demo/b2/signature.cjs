// Animation signature de la variante B2 (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La pile se distribue',
  declencheur: 'toucher « En équipe »',
  role: 'faire voir la relation entre travailler seul et en équipe : la même pile de six tâches se partage en trois colonnes, une par personne, et la formule conseillée suit',
  etatFinal: 'trois colonnes Camille · 2, Malik · 2, Inès · 2 ; chaque fiche porte l\'initiale de la personne ; « Formule adaptée : Équipe, 49 € par mois »',
  cible: '.atelier',
  duree: 850,
  async jouer(page) {
    const b = page.locator('#mode-equipe');
    try { await b.tap({ timeout: 2000 }); } catch { await b.click(); }
  },
  async lireEtat(page) {
    return page.evaluate(() => {
      const p = document.getElementById('plateau').getBoundingClientRect();
      const tetes = [...document.querySelectorAll('.tete-col')]
        .filter((t) => parseFloat(getComputedStyle(t).opacity) > 0.5)
        .map((t) => ({ nom: t.textContent.trim(), x: Math.round(t.getBoundingClientRect().left - p.left) }));
      const fiches = [...document.querySelectorAll('.fiche')].map((f) => {
        const r = f.getBoundingClientRect();
        const x = Math.round(r.left - p.left);
        const col = tetes.reduce((m, t) => (Math.abs(t.x - x) < Math.abs(m.x - x) ? t : m), tetes[0] || { x: 0, nom: null });
        return { titre: f.querySelector('.fiche-titre').textContent.trim(), colonne: col.nom, qui: f.querySelector('.qui-texte').textContent.trim() };
      });
      return {
        mode: document.getElementById('mode-equipe').getAttribute('aria-pressed') === 'true' ? 'équipe' : 'seul',
        colonnes: tetes.map((t) => t.nom),
        fiches,
        conseil: document.getElementById('conseil').textContent.trim(),
      };
    });
  },
};
