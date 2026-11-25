// Scénario de la vitrine Dept achat (mode inspiration : pas d'original, les attentes sont le seul juge).
// Écrit d'après references/dept-achat-vitrine/cahier.md, § 4 (parcours) et § 5 (contrat).
// Sélecteurs du contrat seulement : ids, name, attributs data-*, href. Jamais de classes ni de textes décoratifs.

const SECTIONS = ['entete', 'accueil', 'produit', 'principes', 'modules', 'garde-fous', 'pilote', 'faq', 'demande', 'pied'];

// Clique un lien d'ancre et dit si la section visée est visible ensuite (défilement fluide toléré).
async function mene(page, selecteurLien, idCible) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator(selecteurLien).first().click();
  await page.waitForTimeout(1600);
  return page.evaluate((id) => {
    const el = document.getElementById(id);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.top < innerHeight * 0.6 && r.bottom > 0;
  }, idCible);
}

module.exports = {
  description: 'vitrine Dept achat : actions du premier écran, ancres, preuve étiquetée, modules et états, garde-fous, questions au clavier, formulaire de demande (refus, courriel invalide, confirmation honnête sans envoi)',

  async scenario(page) {
    const obs = {};

    // 0. Sections du contrat présentes.
    obs.sectionsManquantes = await page.evaluate((ids) => ids.filter((id) => !document.getElementById(id)), SECTIONS);

    // 1. Ancres : chaque lien interne vise un id existant.
    obs.ancresCassees = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => a.getAttribute('href')).filter((h) => h.length > 1 && !document.getElementById(decodeURIComponent(h.slice(1)))));

    // 2. Les deux actions du premier écran mènent au formulaire et au produit.
    obs.ctaDemande = await page.locator('#cta-demande').getAttribute('href');
    obs.ctaProduit = await page.locator('#cta-produit').getAttribute('href');
    obs.ctaDemandeMene = await mene(page, '#cta-demande', 'demande');
    obs.ctaProduitMene = await mene(page, '#cta-produit', 'produit');

    // 3. Preuve et honnêteté des données.
    obs.preuve = await page.locator('#produit [data-preuve]').count();
    obs.demo = await page.locator('[data-demo]').count();
    obs.blocsDemoSansEtiquette = await page.evaluate(() => [...document.querySelectorAll('[data-donnees="demo"]')]
      .filter((el) => !/donn[ée]es de d[ée]monstration/i.test(el.textContent)).length);
    // Aucun montant en dollars hors d'un bloc de démonstration (les captures sont des images : non concernées).
    obs.montantsHorsDemo = await page.evaluate(() => {
      const montant = /\d[\d\s  .,]*\s?\$/;
      const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const fautifs = [];
      for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
        const p = n.parentElement;
        if (!p || p.closest('script,style,noscript')) continue;
        if (montant.test(n.textContent) && !p.closest('[data-donnees="demo"]')) fautifs.push(n.textContent.trim().slice(0, 60));
      }
      return fautifs;
    });

    // 4. Principes, modules et états, garde-fous.
    obs.principes = await page.locator('#principes li').count();
    obs.modules = await page.locator('#modules [data-module]').evaluateAll((els) => els.map((e) => e.getAttribute('data-etat')));
    obs.gardeFous = await page.locator('#garde-fous [data-garde-fou]').count();

    // 5. Questions fréquentes : ouvrir et refermer au clavier.
    obs.questions = await page.locator('#faq details > summary').count();
    const premiere = page.locator('#faq details').first();
    await premiere.locator('summary').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    obs.questionOuverteClavier = await premiere.evaluate((d) => d.open);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    obs.questionRefermeeClavier = await premiere.evaluate((d) => !d.open);

    // 6. Bandeau (s'il existe) : piste masquée aux lecteurs d'écran et bouton pause.
    obs.bandeauxNonConformes = await page.evaluate(() => [...document.querySelectorAll('[data-bandeau]')]
      .filter((b) => !b.querySelector('button[data-bandeau-pause]') || !b.querySelector('[aria-hidden="true"]')).length);

    // 7. Formulaire.
    const form = page.locator('#form-demande');
    await form.scrollIntoViewIfNeeded();
    obs.formulaireNovalidate = await form.evaluate((f) => f.noValidate);
    obs.champs = await form.locator('[name]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('name')))].sort());
    obs.types = await form.locator('[name="type"]').evaluateAll((els) => els.map((e) => e.value).sort());
    obs.confidentialite = await page.locator('#demande [data-confidentialite]').evaluateAll((els) => els.some((e) => /renseignements personnels/i.test(e.textContent)));
    const statut = page.locator('#demande-statut');
    obs.statutRole = await statut.getAttribute('role');
    const envoyer = () => form.locator('button[type="submit"]').click();

    // Aucune requête réseau pendant les envois.
    const requetes = [];
    const ecoute = (r) => { if (!r.url().startsWith('data:')) requetes.push(r.url()); };
    page.on('request', ecoute);

    // 7a. Incomplet : nom seul.
    await form.locator('[name="nom"]').fill('Camille Tremblay');
    await envoyer();
    await page.waitForTimeout(200);
    obs.statutIncomplet = (await statut.textContent()).trim();
    obs.focusApresRefus = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('name'));
    obs.champsInvalides = await form.locator('[aria-invalid="true"]').evaluateAll((els) => els.map((e) => e.getAttribute('name')).sort());

    // 7b. Courriel invalide, le reste complet.
    await form.locator('[name="courriel"]').fill('camille@');
    await form.locator('[name="organisation"]').fill('Organisation exemple');
    await form.locator('[name="taille"]').selectOption({ index: 1 });
    await form.locator('[name="type"][value="pilote"]').check({ force: true });
    await envoyer();
    await page.waitForTimeout(200);
    obs.statutCourrielInvalide = (await statut.textContent()).trim();

    // 7c. Valide.
    await form.locator('[name="courriel"]').fill('camille.tremblay@exemple.ca');
    await envoyer();
    await page.waitForTimeout(300);
    obs.statutValide = (await statut.textContent()).trim();
    obs.champsInvalidesApresValide = await form.locator('[aria-invalid="true"]').count();

    page.off('request', ecoute);
    obs.requetesALEnvoi = requetes;
    return obs;
  },

  // États interactifs à capturer pour la relecture (outils/interactions.cjs).
  etats: [
    {
      nom: 'formulaire-refuse',
      async action(page) {
        const form = page.locator('#form-demande');
        await form.scrollIntoViewIfNeeded();
        await form.locator('button[type="submit"]').click();
        await page.locator('#demande-statut').scrollIntoViewIfNeeded();
      },
    },
    {
      nom: 'formulaire-prepare',
      async action(page) {
        const form = page.locator('#form-demande');
        await form.scrollIntoViewIfNeeded();
        await form.locator('[name="nom"]').fill('Camille Tremblay');
        await form.locator('[name="courriel"]').fill('camille.tremblay@exemple.ca');
        await form.locator('[name="organisation"]').fill('Organisation exemple');
        await form.locator('[name="taille"]').selectOption({ index: 1 });
        await form.locator('button[type="submit"]').click();
        await page.locator('#demande-statut').scrollIntoViewIfNeeded();
      },
    },
    {
      nom: 'question-ouverte',
      async action(page) {
        const d = page.locator('#faq details').first();
        await d.scrollIntoViewIfNeeded();
        await d.locator('summary').click();
      },
    },
  ],

  // Comportements attendus, écrits d'après le brief et le cahier.
  attentes: {
    sectionsManquantes: [],
    ancresCassees: [],
    // Les deux actions du premier écran mènent au formulaire et au produit.
    ctaDemande: '#demande',
    ctaProduit: '#produit',
    ctaDemandeMene: true,
    ctaProduitMene: true,
    // La preuve est le produit, montré honnêtement.
    preuve: (n) => n >= 1 || 'une zone de preuve [data-preuve] est attendue dans #produit',
    demo: (n) => n >= 1 || 'une démonstration [data-demo] est attendue',
    blocsDemoSansEtiquette: 0,
    montantsHorsDemo: (v) => v.length === 0 || 'aucun montant en $ ne doit apparaître hors d\'un bloc data-donnees="demo"',
    // Méthode, périmètre honnête, confiance.
    principes: (n) => n >= 4 || 'au moins 4 principes numérotés',
    modules: (v) => (v.length >= 8 && v.every((e) => ['disponible', 'pilote', 'a-venir'].includes(e)) && v.includes('disponible') && v.includes('a-venir'))
      || 'au moins 8 modules, chacun avec un état disponible | pilote | a-venir (dont au moins un disponible et un à venir)',
    gardeFous: (n) => n >= 4 || 'au moins 4 garde-fous',
    // Questions dépliables au clavier.
    questions: (n) => n >= 6 || 'au moins 6 questions',
    questionOuverteClavier: true,
    questionRefermeeClavier: true,
    // Bandeau éventuel : pausable et masqué aux lecteurs d'écran.
    bandeauxNonConformes: 0,
    // Formulaire : champs du contrat, refus clairs, confirmation honnête, rien n'est envoyé.
    formulaireNovalidate: true,
    champs: ['courriel', 'message', 'nom', 'organisation', 'taille', 'type'],
    types: ['demonstration', 'pilote'],
    confidentialite: true,
    statutRole: 'status',
    statutIncomplet: (s) => (/manque/i.test(s) && /courriel/i.test(s) && /organisation/i.test(s)) || 'le refus doit dire ce qui manque (courriel, organisation…)',
    focusApresRefus: 'courriel',
    champsInvalides: (v) => (v.includes('courriel') && v.includes('organisation') && !v.includes('nom') && !v.includes('message')) || 'les champs manquants (et eux seuls) sont marqués aria-invalid',
    statutCourrielInvalide: (s) => /courriel/i.test(s) && /valide/i.test(s) || 'un courriel invalide est refusé avec un message qui le dit',
    statutValide: (s) => (/pr[ée]par[ée]e/i.test(s) && /pas encore transmise/i.test(s)) || 'la confirmation dit « préparée » et « pas encore transmise », sans prétendre avoir envoyé',
    champsInvalidesApresValide: 0,
    requetesALEnvoi: (v) => v.length === 0 || 'aucune requête réseau ne doit partir à l\'envoi du formulaire',
    dialogues: (d) => d.length === 0 || 'aucune boîte de dialogue (alert, confirm) attendue',
  },
};
