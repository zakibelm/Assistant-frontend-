// Accueil A : animation signature « Le dispatch de nuit » (mesurée par outils/mouvement.cjs z12-ai-cfo/accueil a,
// sur le build de démonstration de bac-a-sable/z12-ai-cfo/a, page landing.html).
module.exports = {
  nom: 'Le dispatch de nuit',
  declencheur: 'toucher « Subventions disponibles 2026 » sous la vidéo',
  role: 'montrer qu\'une demande met au travail les bons spécialistes, dans l\'ordre du plan de l\'orchestrateur',
  etatFinal: 'la façade est rangée, Patrick, Sophie et Natalie portent la coche, les autres fenêtres sont en retrait, le plan affiche « synthèse prête »',
  cible: '[data-scene-collant]',
  chemin: 'landing.html',
  duree: 3600,
  async jouer(page) { await page.locator('[data-demande="subventions"]').click(); },
  async lireEtat(page) {
    await page.waitForFunction(() => /synthèse prête/.test(document.querySelector('[data-plan]')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    return page.evaluate(() => ({
      termines: [...document.querySelectorAll('[data-fenetre] .portrait[data-statut="done"]')].map((p) => p.dataset.agent).sort(),
      plan: document.querySelector('[data-plan]').textContent.trim(),
      orchestrateur: document.querySelector('[data-orch-etat]').textContent.trim(),
      demande: document.querySelector('[data-demande][aria-pressed="true"]')?.dataset.demande || null,
    }));
  },
};
