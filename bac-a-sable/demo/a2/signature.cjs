// Animation signature de la variante A2 (format : en-tête de outils/mouvement.cjs).
module.exports = {
  nom: 'La semaine se range',
  declencheur: 'toucher « Trier ma semaine »',
  role: 'montrer en un geste ce que TaskFlow fait d\'une liste notée en vrac : chaque tâche rejoint son échéance',
  etatFinal: 'cinq tâches alignées sous Aujourd\'hui (2), Demain (2) et Plus tard (1) ; compteur « 5 triées » ; le bouton propose « Remettre en vrac »',
  cible: '[data-demo]',
  duree: 650,
  async jouer(page) {
    const b = page.locator('#trier');
    try { await b.tap({ timeout: 2000 }); } catch { await b.click(); }
  },
  async lireEtat(page) {
    return page.evaluate(() => {
      const scene = document.getElementById('scene').getBoundingClientRect();
      const groupes = [...document.querySelectorAll('.groupe')]
        .filter((g) => parseFloat(getComputedStyle(g).opacity) > 0.5)
        .map((g) => ({ nom: g.textContent.trim(), y: Math.round(g.getBoundingClientRect().top - scene.top) }));
      const taches = [...document.querySelectorAll('.tache')]
        .map((t) => ({ texte: t.querySelector('.libelle').textContent.trim(), y: Math.round(t.getBoundingClientRect().top - scene.top) }))
        .sort((a, b) => a.y - b.y)
        .map((t) => ({ texte: t.texte, groupe: (groupes.filter((g) => g.y <= t.y).pop() || {}).nom || null }));
      return {
        bouton: document.getElementById('trier').textContent.trim(),
        compteur: document.getElementById('demo-compteur').textContent.trim(),
        groupes: groupes.map((g) => g.nom),
        taches,
      };
    });
  },
};
