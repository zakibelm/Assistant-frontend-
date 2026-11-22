// Variante A — animation signature « La ligne humaine » (rejouée par outils/mouvement.cjs sur la version statique).
module.exports = {
  nom: 'La ligne humaine',
  declencheur: 'choisir une autre approche dans « Approche retenue », puis toucher « Valider et signer »',
  role: "montrer l'écart entre ce que l'agent propose et ce que l'humain décide (raison exigée), puis la signature qui se pose dans le journal",
  etatFinal: "la ligne « décision humaine » écrite sous la sortie de l'agent, la recommandation en vert horodatée, la pastille « signature envoyée » posée dans le journal",
  cible: '.flux',
  chemin: 'projet-erp.html',
  duree: 1600,
  async jouer(page) {
    await page.selectOption('select[name="approach"]', 'predictive');
    await page.waitForTimeout(700);
    await page.selectOption('select[name="approach"]', 'hybrid');
    await page.locator('button[name="verdict"][value="approve"]').click();
  },
  async lireEtat(page) {
    return page.evaluate(() => ({
      ligneHumaine: document.querySelector('[data-ligne-humaine] [data-visible]').textContent.replace(/\d{2}:\d{2}:\d{2}/, 'hh:mm:ss'),
      recommandationSignee: !!document.querySelector('.ligne-reco.signee'),
      sceauDansLeJournal: (document.querySelector('[data-journal] .puce-sceau')?.textContent || '').replace(/\d{2}:\d{2}:\d{2}/, 'hh:mm:ss'),
    }));
  },
};
