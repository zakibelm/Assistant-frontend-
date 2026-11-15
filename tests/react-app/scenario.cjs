// Scénario de non-régression de la logique métier de entrees/react-app (Frais+, React + Vite).
// Sélecteurs stables seulement : routes, data-etat, name des champs, rôles ARIA
// (aria-describedby, aria-invalid, role="status"), textes produits par src/logique/.
// Jamais de classes.

const ETAT = (e) => `[data-etat="${e}"]`;

module.exports = {
  description: "Frais+ (React + Vite) : accueil, liste et ses états, erreur simulée, formulaire validé, détail, 404",

  async scenario(page) {
    const obs = {};
    const aller = (route) => page.goto(new URL(route, page.url()).href);
    const chemin = () => new URL(page.url()).pathname;
    const texteMain = async () => (await page.getByRole('main').innerText()).replace(/\s+/g, ' ').trim();

    // 1. Accueil : résumé du mois, puis lien vers les dépenses.
    await page.waitForSelector(ETAT('pret'));
    const resume = page.getByRole('region', { name: 'Résumé du mois' });
    obs.resumePresent = (await resume.count()) === 1;
    const texteResume = (await resume.innerText()).replace(/\s+/g, ' ');
    obs.resumeTotalAuFormat = /\d[\d ]*,\d{2} €/.test(texteResume);
    obs.resumeNombre = Number((texteResume.match(/(\d+) dépenses? au total/) || [])[1]);
    await page.getByRole('main').getByRole('link', { name: /dépenses/i }).first().click();
    await page.waitForURL((u) => u.pathname === '/depenses');
    obs.lienAccueil = chemin();

    // 2. Liste : « chargement » est vu, puis « pret » ; lignes et libellés.
    await aller('/depenses');
    obs.listeChargementVu = (await page.waitForSelector(ETAT('chargement'), { timeout: 2000 }).then(() => true, () => false));
    await page.waitForSelector(ETAT('pret'));
    const lignes = page.getByRole('main').getByRole('row').filter({ has: page.getByRole('cell') });
    obs.listeNombreLignes = await lignes.count();
    obs.listeLibelles = await lignes.evaluateAll((rs) => rs.map((r) => r.querySelector('a[href^="/depenses/"]')?.textContent.trim()));

    // 3. Erreur simulée : message de src/logique/api.js et bouton « Réessayer ».
    await aller('/depenses?erreur=1');
    await page.waitForSelector(ETAT('erreur'));
    obs.erreurMessage = (await page.locator(ETAT('erreur')).innerText()).includes('Le serveur ne répond pas.');
    obs.erreurBoutonReessayer = await page.getByRole('button', { name: 'Réessayer' }).count();

    // 4. Formulaire.
    await aller('/depenses/nouvelle');
    const champs = ['montant', 'libelle', 'date', 'categorie'];
    const champ = (n) => page.locator(`[name="${n}"]`);
    const soumettre = () => page.locator('form [type="submit"]').click();
    const lireErreurs = () => page.evaluate((noms) => Object.fromEntries(noms.map((n) => {
      const el = document.querySelector(`[name="${n}"]`);
      if (!el) return [n, null];
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      const texte = ids.map((id) => document.getElementById(id)?.textContent.trim() || '').filter(Boolean).join(' ');
      return [n, { message: texte, ariaInvalid: el.getAttribute('aria-invalid') }];
    })), champs);

    // 4a. Soumission vide : une erreur par champ, aria-invalid, pas de redirection.
    await soumettre();
    obs.formVide = await lireErreurs();
    obs.formVideUrl = chemin();

    // 4b. Montant négatif.
    await champ('montant').fill('-5');
    await soumettre();
    obs.formMontantNegatif = (await lireErreurs()).montant;

    // 4c. Soumission valide : redirection, nouvelle dépense en tête, confirmation.
    await champ('montant').fill('23,40');
    await champ('libelle').fill('Parking gare Part-Dieu');
    await champ('date').fill('2026-11-10');
    await champ('categorie').selectOption('Transport');
    await soumettre();
    obs.formValideErreurs = Object.values(await lireErreurs()).filter((e) => e && e.message).length;
    await page.waitForURL((u) => u.pathname === '/depenses', { timeout: 5000 });
    obs.formValideUrl = chemin();
    await page.waitForSelector(ETAT('pret'));
    obs.formValideConfirmation = (await page.getByRole('status').innerText()).includes('Dépense « Parking gare Part-Dieu » ajoutée.');
    const lignesApres = page.getByRole('main').getByRole('row').filter({ has: page.getByRole('cell') });
    obs.formValideNombreLignes = await lignesApres.count();
    const premiere = (await lignesApres.first().innerText()).replace(/\s+/g, ' ');
    obs.formValidePremiereLigne = {
      libelle: premiere.includes('Parking gare Part-Dieu'),
      montant: premiere.includes('23,40 €'),
      categorie: premiere.includes('Transport'),
    };

    // 5. Détail d'une dépense d'exemple.
    await aller('/depenses/d2');
    await page.waitForSelector(ETAT('pret'));
    const detail = (await page.locator(ETAT('pret')).innerText()).replace(/\s+/g, ' ');
    obs.detail = {
      montant: detail.includes('112,00 €'),
      libelle: detail.includes('Train Paris – Lyon'),
      categorie: detail.includes('Transport'),
    };

    // 6. 404 sur une route inconnue.
    await aller('/nimporte');
    await page.waitForLoadState('load');
    const t404 = await texteMain();
    obs.page404 = {
      introuvable: /page introuvable/i.test(t404),
      lienAccueil: (await page.getByRole('main').locator('a[href="/"]').count()) > 0,
    };

    return obs;
  },

  // Comportements attendus, vérifiés sur l'original ET sur la refonte.
  // Routes capturées par outils/captures.cjs (la première est la page d'accueil).
  pages: ['/', '/depenses', '/depenses/nouvelle', '/depenses/d2', '/nimporte'],

  // États interactifs capturés par outils/interactions.cjs, en mobile et en bureau.
  etats: [
    { nom: 'liste-chargement', async action(page) {
      await page.goto(new URL('/depenses', page.url()).href, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('[data-etat="chargement"]');
    } },
    { nom: 'liste-erreur', async action(page) {
      await page.goto(new URL('/depenses?erreur=1', page.url()).href);
      await page.waitForSelector('[data-etat="erreur"]');
    } },
    { nom: 'formulaire-refuse', async action(page) {
      await page.goto(new URL('/depenses/nouvelle', page.url()).href);
      await page.locator('form').getByRole('button').last().click();
      await page.waitForSelector('[aria-invalid="true"]');
    } },
  ],

  attentes: {
    // Accueil : le résumé du mois est affiché, avec un total en euros et les 5 dépenses d'exemple.
    resumePresent: true,
    resumeTotalAuFormat: true,
    resumeNombre: 5,
    // Le lien de l'accueil mène à la liste.
    lienAccueil: '/depenses',
    // La liste passe par « chargement » puis « pret », avec les 5 dépenses d'exemple dans l'ordre.
    listeChargementVu: true,
    listeNombreLignes: 5,
    listeLibelles: ['Déjeuner client Dupont', 'Train Paris – Lyon', 'Hôtel Lyon, deux nuits', 'Cartouches d’imprimante', 'Taxi aéroport'],
    // ?erreur=1 : message du serveur et bouton « Réessayer ».
    erreurMessage: true,
    erreurBoutonReessayer: 1,
    // Soumission vide : un message par champ, tous en aria-invalid, aucune redirection.
    formVide: {
      montant: { message: 'Le montant est obligatoire.', ariaInvalid: 'true' },
      libelle: { message: 'Le libellé est obligatoire.', ariaInvalid: 'true' },
      date: { message: 'La date est obligatoire.', ariaInvalid: 'true' },
      categorie: { message: 'Choisissez une catégorie parmi Repas, Transport, Hébergement ou Fournitures.', ariaInvalid: 'true' },
    },
    formVideUrl: '/depenses/nouvelle',
    // Un montant négatif est refusé.
    formMontantNegatif: { message: 'Le montant doit être supérieur à 0.', ariaInvalid: 'true' },
    // Une dépense valide est enregistrée : plus d'erreur, retour à la liste, en tête, avec confirmation.
    formValideErreurs: 0,
    formValideUrl: '/depenses',
    formValideConfirmation: true,
    formValideNombreLignes: 6,
    formValidePremiereLigne: { libelle: true, montant: true, categorie: true },
    // Le détail affiche montant, libellé et catégorie.
    detail: { montant: true, libelle: true, categorie: true },
    // Toute autre route affiche la 404 avec un lien vers l'accueil.
    page404: { introuvable: true, lienAccueil: true },
  },
};
