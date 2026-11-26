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

    // 3 bis. Un seul des deux champs obligatoires : toujours refusé (email sans message, puis l'inverse).
    await form.locator('[name="email"]').fill('alice@example.com');
    await form.locator('button[type="submit"], input[type="submit"]').click();
    obs.statutSansMessage = (await page.locator('#form-status').textContent()).trim();
    await form.locator('[name="email"]').fill('');
    await form.locator('[name="message"]').fill('Bonjour');
    await form.locator('button[type="submit"], input[type="submit"]').click();
    obs.statutSansEmail = (await page.locator('#form-status').textContent()).trim();

    // 4. Formulaire complet : message de confirmation, champs vidés.
    await form.locator('[name="email"]').fill('alice@example.com');
    await form.locator('[name="message"]').fill('Bonjour');
    await form.locator('button[type="submit"], input[type="submit"]').click();
    obs.statutEnvoye = (await page.locator('#form-status').textContent()).trim();
    obs.champsApresEnvoi = await form.locator('[name]').evaluateAll((els) => els.map((e) => e.value));

    return obs;
  },

  // États interactifs à capturer pour la relecture (outils/interactions.cjs), en mobile et en bureau.
  etats: [
    {
      nom: 'formulaire-refuse',
      async action(page) {
        const form = page.locator('#contact-form');
        await form.scrollIntoViewIfNeeded();
        await form.locator('button[type="submit"], input[type="submit"]').click();
        await page.locator('#form-status').scrollIntoViewIfNeeded();
      },
    },
    {
      nom: 'formulaire-envoye',
      async action(page) {
        const form = page.locator('#contact-form');
        await form.scrollIntoViewIfNeeded();
        await form.locator('[name="nom"]').fill('Alice');
        await form.locator('[name="email"]').fill('alice@example.com');
        await form.locator('[name="message"]').fill('Bonjour');
        await form.locator('button[type="submit"], input[type="submit"]').click();
        await page.locator('#form-status').scrollIntoViewIfNeeded();
      },
    },
    {
      nom: 'survol-formule-pro',
      async action(page) {
        const pro = page.locator(`[onclick="choosePlan('pro')"]`);
        await pro.evaluate((el) => el.scrollIntoView({ block: 'center' }));
        await pro.hover({ force: true }); // force : l'original fait pulser la carte, jamais « stable »
      },
    },
  ],

  // Comportements attendus, vérifiés sur l'original ET sur la refonte.
  attentes: {
    // Les deux boutons d'essai lancent l'essai gratuit (une alerte chacun).
    boutonsEssai: 2,
    dialogues: (d) => (d.length === 2 && d.every((m) => m === 'alert : Essai gratuit lancé !')) || 'deux alertes « Essai gratuit lancé ! » attendues',
    // Chaque formule enregistre son propre code.
    formules: ['free', 'pro', 'team'],
    // Le formulaire garde ses trois champs.
    champs: ['email', 'message', 'nom'],
    // Un formulaire incomplet (sans email ni message) est refusé avec un message clair.
    statutIncomplet: "Merci de remplir l'email et le message.",
    // L'email ET le message sont obligatoires : un seul des deux ne suffit pas.
    statutSansMessage: "Merci de remplir l'email et le message.",
    statutSansEmail: "Merci de remplir l'email et le message.",
    // Un formulaire complet est accepté, avec le nom saisi dans la confirmation…
    statutEnvoye: 'Message envoyé, merci Alice !',
    // …et les champs sont vidés après l'envoi.
    champsApresEnvoi: (v) => (Array.isArray(v) && v.length === 3 && v.every((x) => x === '')) || 'les trois champs doivent être vidés après envoi',
  },
};
