// Scénario de non-régression de la logique métier de entrees/demo (app.js).
// Sélecteurs stables seulement : attributs onclick, id du formulaire, name des champs.
module.exports = {
  description: "démo TaskFlow : essai gratuit, choix de formule, validation et envoi du formulaire",

  async scenario(page) {
    const obs = {};

    // 1. Les deux boutons d'essai déclenchent startTrial() (une alerte chacun).
    const essais = page.locator('[onclick="startTrial()"]');
    obs.boutonsEssai = await essais.count();
    for (let i = 0; i < obs.boutonsEssai; i++) await essais.nth(i).click();

    // 2. Chaque formule enregistre son code dans localStorage.
    obs.formules = [];
    for (const code of ['free', 'pro', 'team']) {
      await page.click(`[onclick="choosePlan('${code}')"]`);
      obs.formules.push(await page.evaluate(() => localStorage.getItem('plan')));
    }

    // 3. Formulaire incomplet : message d'erreur, pas d'envoi.
    const form = page.locator('#contact-form');
    obs.champs = await form.locator('[name]').evaluateAll((els) => els.map((e) => e.getAttribute('name')).sort());
    await form.locator('[name="nom"]').fill('Alice');
    await form.locator('button[type="submit"], input[type="submit"]').click();
    obs.statutIncomplet = (await page.locator('#form-status').textContent()).trim();

    // 4. Formulaire complet : message de confirmation, champs vidés.
    await form.locator('[name="email"]').fill('alice@example.com');
    await form.locator('[name="message"]').fill('Bonjour');
    await form.locator('button[type="submit"], input[type="submit"]').click();
    obs.statutEnvoye = (await page.locator('#form-status').textContent()).trim();
    obs.champsApresEnvoi = await form.locator('[name]').evaluateAll((els) => els.map((e) => e.value));

    return obs;
  },
};
