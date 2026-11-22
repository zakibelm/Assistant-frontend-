// Scénario de non-régression de la logique métier de Boussole (FastAPI + Jinja2 + HTMX).
// Servi par tests/boussole/serveur.cjs : vrai serveur, base SQLite jetable, aucune clé d'IA, trois
// projets de démonstration à identifiants fixes, et une proposition d'approche en attente sur le
// deuxième (« Migration ERP finance »).
// Sélecteurs stables seulement : routes (action, href), attributs hx-*, ids, name des champs.
// Jamais de classes, ni de titres ou libellés (la refonte a le droit de les réécrire). Les textes
// observés sont ceux que produit le serveur Python (messages d'erreur métier, noms de projets).
const ID = {
  portail: 'b0550000-0000-4000-8000-000000000001',
  erp: 'b0550000-0000-4000-8000-000000000002',
  mobile: 'b0550000-0000-4000-8000-000000000003',
  inconnu: 'b0550000-0000-4000-8000-000000000009',
};
const DEMO = ['Application mobile terrain', 'Migration ERP finance', 'Refonte du portail client'];
const MSG = {
  sansNom: 'Le projet doit avoir un nom.',
  sansCle: 'Proposition impossible : Clé OpenRouter absente : saisis-la dans la page Paramètres.',
  cleAbsente: 'Clé OpenRouter absente : saisis-la dans la page Paramètres.',
  raisonChangement: 'Une approche différente de la proposition demande une raison.',
  raisonRefus: 'Un refus demande une raison.',
  signature: "Clé de signature du journal absente : un humain doit la créer (init-key).",
};

// Le texte visible de la page contient-il ce message du serveur ?
const contient = (page, texte) => page.evaluate((t) => document.body.innerText.includes(t), texte);
const noms = (loc) => loc.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('name')))].sort());
async function envoyer(page, bouton) {
  await Promise.all([page.waitForLoadState('load'), page.waitForNavigation({ timeout: 15000 }), bouton.click()]);
}
const decision = (page) => page.locator(`form[action^="/projects/${ID.erp}/decisions/"]`);

module.exports = {
  description: 'Boussole : liste et création de projets, décision tracée sur une proposition, question à un agent, réglages, page d\'erreur',

  // Routes capturées par captures, accessibilite, interactions (relatives à /projects).
  pages: ['/projects', `/projects/${ID.erp}`, `/projects/${ID.portail}`, '/settings', `/projects/${ID.inconnu}`],

  async scenario(page) {
    const obs = {};
    const base = new URL(page.url()).origin;

    // 1. La liste affiche les trois projets de démonstration, chacun avec un lien vers sa page.
    const liens = page.locator('a[href^="/projects/"]');
    obs.liste = (await liens.evaluateAll((els) => els.map((e) => `${e.textContent.trim()} → ${e.getAttribute('href')}`))).sort();

    // 2. Le formulaire de création garde sa route et ses champs.
    const creer = page.locator('form[action="/projects"][method="post"]');
    obs.champsCreation = await noms(creer.locator('[name]'));
    obs.nomObligatoire = await creer.locator('[name="name"]').evaluate((e) => e.required && e.maxLength === 200);

    // 3. Créer un projet sans nom est refusé : le navigateur bloque l'envoi…
    await creer.locator('[type="submit"]').click();
    obs.sansNom = { reste: new URL(page.url()).pathname, invalide: await creer.locator('[name="name"]').evaluate((e) => e.validity.valueMissing) };
    // …et un nom fait d'espaces est refusé par le serveur, avec son message.
    await creer.locator('[name="name"]').fill('   ');
    await envoyer(page, creer.locator('[type="submit"]'));
    obs.nomEspaces = await contient(page, MSG.sansNom);

    // 4. Un projet créé apparaît, et sa page dit que la proposition est impossible sans clé.
    await page.goto(`${base}/projects`);
    await creer.locator('[name="name"]').fill('Essai atelier');
    await creer.locator('[name="description"]').fill('Projet créé par le scénario.');
    await envoyer(page, creer.locator('[type="submit"]'));
    obs.creationSansCle = await contient(page, MSG.sansCle);
    await page.goto(`${base}/projects`);
    obs.projetCree = (await liens.evaluateAll((els) => els.map((e) => e.textContent.trim()))).includes('Essai atelier');
    obs.nombreProjets = await liens.count();

    // 5. Projet sans proposition : le bouton de demande renvoie l'échec sans clé.
    await page.goto(`${base}/projects/${ID.portail}`);
    const demander = page.locator(`form[action="/projects/${ID.portail}/approach"][method="post"]`);
    obs.demandeApproche = await demander.count();
    await envoyer(page, demander.locator('[type="submit"]'));
    obs.demandeSansCle = await contient(page, MSG.sansCle);

    // 6. Projet avec proposition en attente : le formulaire de décision garde ses champs et valeurs.
    await page.goto(`${base}/projects/${ID.erp}`);
    obs.champsDecision = await noms(decision(page).locator('[name]'));
    obs.verdicts = (await decision(page).locator('[name="verdict"]').evaluateAll((els) => els.map((e) => `${e.type}:${e.value}`))).sort();
    obs.approches = await decision(page).locator('select[name="approach"] option').evaluateAll((els) => els.map((e) => e.value));
    obs.approcheProposee = await decision(page).locator('select[name="approach"]').inputValue();
    obs.methodeDecision = await decision(page).getAttribute('method');

    // 7. Les règles de décision tracée : changer d'approche ou refuser sans raison est refusé…
    await decision(page).locator('select[name="approach"]').selectOption('predictive');
    await envoyer(page, decision(page).locator('[name="verdict"][value="approve"]'));
    obs.changementSansRaison = await contient(page, MSG.raisonChangement);
    await page.goto(`${base}/projects/${ID.erp}`);
    await envoyer(page, decision(page).locator('[name="verdict"][value="reject"]'));
    obs.refusSansRaison = await contient(page, MSG.raisonRefus);
    // …et valider sans clé de signature du journal est refusé : rien n'est décidé sans signature.
    await page.goto(`${base}/projects/${ID.erp}`);
    await envoyer(page, decision(page).locator('[name="verdict"][value="approve"]'));
    obs.validationSansSignature = await contient(page, MSG.signature);
    await page.goto(`${base}/projects/${ID.erp}`);
    obs.toujoursEnAttente = await decision(page).count();

    // 8. Question à un agent (HTMX) : route, champs, et réponse insérée dans #answers.
    const question = page.locator(`form[hx-post="/projects/${ID.erp}/ask"]`);
    obs.questionHtmx = {
      cible: await question.getAttribute('hx-target'),
      echange: await question.getAttribute('hx-swap'),
      indicateur: await question.getAttribute('hx-indicator'),
      champs: await noms(question.locator('[name]')),
      agents: await question.locator('select[name="agent"] option').count(),
    };
    await question.locator('[name="question"]').fill('Quel est le risque principal ?');
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/ask')), question.locator('[type="submit"]').click()]);
    await page.waitForFunction((t) => document.getElementById('answers')?.innerText.includes(t), MSG.cleAbsente);
    obs.reponseSansCle = (await page.locator('#answers').innerText()).trim();

    // 9. Réglages : clé d'API, budget, agents (modèle et skill).
    await page.goto(`${base}/settings`);
    const cle = page.locator('#key-section form[hx-post="/settings/api-key"]');
    obs.reglages = {
      cle: { formulaire: await cle.count(), champs: await noms(cle.locator('[name]')), cible: await cle.getAttribute('hx-target') },
      budget: await contient(page, '0.00 $ CA') && await contient(page, '20.00 $ CA'),
      modeles: await page.locator('[name="model"][hx-post$="/model"]').evaluateAll((els) => els.map((e) => `${e.getAttribute('hx-post')} → ${e.getAttribute('hx-target')}`)),
      skills: await page.locator('[hx-get^="/settings/agents/"][hx-get$="/skill"]').count(),
    };
    // Ouvrir le skill du premier agent : le panneau HTMX arrive avec son formulaire.
    const premier = page.locator('[hx-get^="/settings/agents/"][hx-get$="/skill"]').first();
    const cible = await premier.getAttribute('hx-target');
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/skill')), premier.click()]);
    await page.locator(`${cible} textarea[name="text"]`).waitFor();
    obs.panneauSkill = {
      cible,
      enregistrer: await page.locator(`${cible} form[hx-post$="/skill"]`).count(),
      raffiner: await page.locator(`${cible} form[hx-post$="/skill/refine"]`).count(),
      champs: await noms(page.locator(`${cible} [name]`)),
    };

    // 10. Page d'erreur : un projet inconnu répond 404 avec le message du serveur.
    const r = await page.goto(`${base}/projects/${ID.inconnu}`);
    obs.erreur = { statut: r.status(), message: await contient(page, 'Projet inconnu'), retour: await page.locator('a[href="/projects"]').count() > 0 };

    return obs;
  },

  // États que les captures initiales ne montrent pas (outils/interactions.cjs).
  etats: [
    {
      nom: 'creation-refusee',
      async action(page) {
        const creer = page.locator('form[action="/projects"][method="post"]');
        await creer.locator('[name="name"]').fill('   ');
        await envoyer(page, creer.locator('[type="submit"]'));
      },
    },
    {
      nom: 'decision-en-attente',
      async action(page) {
        await page.goto(`${new URL(page.url()).origin}/projects/${ID.erp}`);
        await decision(page).scrollIntoViewIfNeeded();
      },
    },
    {
      nom: 'decision-refusee-sans-raison',
      async action(page) {
        await page.goto(`${new URL(page.url()).origin}/projects/${ID.erp}`);
        await envoyer(page, decision(page).locator('[name="verdict"][value="reject"]'));
      },
    },
    {
      nom: 'question-sans-cle',
      async action(page) {
        await page.goto(`${new URL(page.url()).origin}/projects/${ID.erp}`);
        const q = page.locator(`form[hx-post="/projects/${ID.erp}/ask"]`);
        await q.locator('[name="question"]').fill('Quel est le risque principal ?');
        await Promise.all([page.waitForResponse((r) => r.url().endsWith('/ask')), q.locator('[type="submit"]').click()]);
        await page.locator('#answers').scrollIntoViewIfNeeded();
      },
    },
    {
      nom: 'skill-ouvert',
      async action(page) {
        await page.goto(`${new URL(page.url()).origin}/settings`);
        const b = page.locator('[hx-get^="/settings/agents/"][hx-get$="/skill"]').first();
        const cible = await b.getAttribute('hx-target');
        await Promise.all([page.waitForResponse((r) => r.url().endsWith('/skill')), b.click()]);
        await page.locator(`${cible} textarea[name="text"]`).scrollIntoViewIfNeeded();
      },
    },
  ],

  // Parcours critiques, écrits en clair, vérifiés sur l'original ET sur la refonte.
  attentes: {
    // La liste affiche les trois projets de démonstration, avec leur lien.
    liste: [
      `${DEMO[0]} → /projects/${ID.mobile}`,
      `${DEMO[1]} → /projects/${ID.erp}`,
      `${DEMO[2]} → /projects/${ID.portail}`,
    ],
    champsCreation: ['description', 'name'],
    nomObligatoire: true,
    // Créer un projet sans nom est refusé (navigateur), et un nom vide d'espaces aussi (serveur).
    sansNom: { reste: '/projects', invalide: true },
    nomEspaces: true,
    // Un projet créé apparaît dans la liste ; sans clé, sa page affiche « Proposition impossible ».
    creationSansCle: true,
    projetCree: true,
    nombreProjets: 4,
    demandeApproche: 1,
    demandeSansCle: true,
    // Les formulaires de décision gardent leurs champs verdict, approach, reason, en POST classique.
    champsDecision: ['approach', 'reason', 'verdict'],
    verdicts: ['submit:approve', 'submit:reject'],
    approches: ['predictive', 'adaptive', 'hybrid'],
    approcheProposee: 'hybrid',
    methodeDecision: 'post',
    // Décision tracée : pas de changement ni de refus sans raison, pas de validation sans signature.
    changementSansRaison: true,
    refusSansRaison: true,
    validationSansSignature: true,
    toujoursEnAttente: 1,
    // La question à un agent reste en HTMX, et sans clé la réponse le dit.
    questionHtmx: { cible: '#answers', echange: 'afterbegin', indicateur: '#asking', champs: ['agent', 'question'], agents: 21 },
    reponseSansCle: MSG.cleAbsente,
    // La page des réglages affiche ses sections : clé d'API, budget, modèle et skill de chaque agent.
    reglages: (v) => (v && v.cle.formulaire === 1 && JSON.stringify(v.cle.champs) === '["api_key"]' && v.cle.cible === '#key-section'
      && v.budget === true && v.modeles.length >= 20 && v.modeles.every((m) => /^\/settings\/agents\/[\w.]+\/model → #status-[\w-]+$/.test(m))
      && v.skills === v.modeles.length) || 'clé, budget, modèles et skills attendus avec leurs routes HTMX',
    panneauSkill: (v) => (v && /^#skill-/.test(v.cible) && v.enregistrer >= 1 && v.raffiner === 1 && v.champs.includes('text') && v.champs.includes('instruction') && v.champs.includes('reason')) || 'le panneau du skill doit garder ses formulaires (texte, motif, consigne)',
    // Page d'erreur : 404, message du serveur, retour aux projets.
    erreur: { statut: 404, message: true, retour: true },
    // Aucun dialogue sans clé enregistrée (hx-confirm n'apparaît qu'avec une clé).
    dialogues: [],
  },
};
