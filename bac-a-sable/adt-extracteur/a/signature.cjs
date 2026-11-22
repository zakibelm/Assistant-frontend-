// Animation signature de la variante A : « Le tampon » (format en tête de outils/mouvement.cjs).
// Joue le parcours réel sur le build « IA locale » du serveur de test (faux Supabase, fausse IA) :
// connexion, import d'une image TCT, extraction, puis Sauvegarder : le tampon se pose sur la feuille,
// puis reste comme reçu sur la vue d'ensemble.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==', 'base64');
const sansHeure = (t) => (t || '').replace(/\d{1,2}\s?h\s?\d{2}/g, 'HH h MM').replace(/\s+/g, ' ').trim();

module.exports = {
  nom: 'Le tampon',
  declencheur: 'toucher « Sauvegarder » sous le tableau vérifié',
  role: "rendre la sauvegarde indiscutable : ce qui est enregistré, combien de lignes, de quel document, à quelle heure",
  etatFinal: "le tampon « Enregistré · 4 lignes · TCT · heure » reste sur la vue d'ensemble, dans « Dernière action de la session »",
  cible: '.feuille',
  chemin: 'ia-locale/',
  duree: 3200,
  async jouer(page) {
    await page.locator('#dome').fill('405');
    await page.locator('#employee-id').fill('ADT-2041');
    await page.locator('#auth-form').evaluate((f) => f.requestSubmit());
    await page.locator('#main-content').waitFor();
    await page.getByRole('button', { name: 'Documents TCT', exact: true }).click();
    await page.locator('#source-files').setInputFiles({ name: 'releve-tct.png', mimeType: 'image/png', buffer: PNG });
    await page.locator('img[alt*="releve-tct.png"]').waitFor();
    await page.getByRole('button', { name: /^Extraire/ }).click();
    await page.locator('table').waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'Sauvegarder', exact: true }).click();
    await page.locator('.feuille .tampon').waitFor({ timeout: 8000 });
  },
  async lireEtat(page) {
    await page.locator('.recu').waitFor({ timeout: 8000 });
    return {
      tampon: sansHeure(await page.locator('.recu .tampon').innerText()),
      recu: sansHeure(await page.locator('.recu-texte').innerText()),
    };
  },
};
