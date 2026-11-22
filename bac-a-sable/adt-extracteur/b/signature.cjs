// Animation signature de la variante B : « Le sommaire se déplie » (format en tête de outils/mouvement.cjs).
// Après connexion, toucher une ligne du sommaire : la ligne choisie (numéro et titre) devient le titre
// du bordereau ouvert (transition de vue native), le reste de la page se renouvelle en fondu.
module.exports = {
  nom: 'Le sommaire se déplie',
  declencheur: 'toucher « 01 Bordereau TCT » dans le sommaire',
  role: "montrer que la page qui s'ouvre est le bordereau qu'on vient de choisir : la ligne du sommaire devient le titre",
  etatFinal: "la page « 01 Bordereau TCT » est ouverte, titre en haut, bandeau de session et zone d'import en dessous",
  cible: '#main-content',
  duree: 1400,
  async jouer(page) {
    await page.locator('#dome').fill('405');
    await page.locator('#employee-id').fill('ADT-2041');
    await page.locator('#auth-form').evaluate((f) => f.requestSubmit());
    await page.locator('[data-bordereau="TCT"]').waitFor();
    await page.waitForTimeout(500);
    await page.locator('[data-bordereau="TCT"]').click();
    await page.locator('.bordereau-titre').waitFor();
  },
  async lireEtat(page) {
    return {
      titre: (await page.locator('.bordereau-titre').innerText()).replace(/\s+/g, ' ').trim(),
      type: (await page.locator('.bandeau-session dd').first().innerText()).trim(),
    };
  },
};
