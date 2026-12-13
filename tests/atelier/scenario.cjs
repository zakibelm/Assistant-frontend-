// Scénario de non-régression de la logique métier de la page Atelier (entrees/atelier : index.html + atelier.js).
// L'API est simulée par page.route avec les bouchons de tests/atelier/bouchons.cjs (formes JSON du serveur réel).
// Chaque appel POST (chemin + charge utile) et chaque lecture de fichier est enregistré : c'est le contrat à garder.
// Sélecteurs : #nav, #app, textarea, select (par valeur), rôles + noms accessibles des boutons et liens
// (libellés produits par le script), textes fonctionnels. Jamais de classe.
const { repondre, P_ANCIEN, P_TERMINE, P_COURANT } = require('./bouchons.cjs');

const ETATS_PAGES = ['en-cours', 'vide', 'clarification', 'revue', 'directions', 'termine'];

module.exports = {
  description: 'Atelier Mon-Dev-Z12 : envoi d’une demande, note au projet ouvert, clarification, revue, directions, fichiers, aperçu, zip, crédit, panneaux',

  // Captures, accessibilité, interactions : un état par route (servi par tests/atelier/serveur.cjs, ?etat=…).
  pages: ETATS_PAGES.map((e) => `/?etat=${e}#/atelier`),

  async scenario(page) {
    const obs = {};
    let etat = 'vide';
    const posts = [];
    const lectures = new Set();
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const u = new URL(req.url());
      const chemin = u.pathname + u.search;
      if (req.method() === 'POST') {
        let corps = req.postData() || null;
        try { corps = corps ? JSON.parse(corps) : null; } catch { /* texte brut */ }
        posts.push({ chemin, corps });
      } else if (!/^\/api\/(turns|credit)$/.test(u.pathname)) lectures.add(chemin);
      const r = repondre(etat, req.method(), chemin, req.postData()) || { status: 404, body: { error: 'not_found' } };
      await route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.body) });
    });
    const base = new URL(page.url()).origin + '/';
    const texte = (t) => page.getByText(t, { exact: false }).first();
    // Les onglets peuvent être des boutons (original) ou des role=tab (refonte) : on accepte les deux.
    const bouton = (nom, exact = true) => page.getByRole('button', { name: nom, exact }).or(page.getByRole('tab', { name: nom, exact })).first();
    const sansAccent = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const attendrePosts = async (n) => { for (let i = 0; i < 60 && posts.length < n; i++) await page.waitForTimeout(50); };
    async function aller(nouvelEtat) {
      etat = nouvelEtat;
      await page.goto(base + '#/atelier', { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'networkidle' });
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    }

    // 1. Navigation par hash : trois entrées, l'Atelier est une route.
    await aller('vide');
    obs.nav = await page.locator('#nav a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    obs.titreDocument = await page.title();
    obs.vide = await texte('Aucun projet pour le moment.').isVisible();

    // 2. Demande vide : rien n'est envoyé.
    await bouton('Envoyer').click();
    await page.waitForTimeout(200);
    obs.postsApresEnvoiVide = posts.length;

    // 3. Nouvelle demande avec un mode : POST /api/turns/plan { text, mode }, mode mémorisé.
    const modeGlobal = page.locator('#app select').filter({ has: page.locator('option[value="fullstack"]') }).first();
    await modeGlobal.selectOption('front');
    obs.modeMemorise = await page.evaluate(() => localStorage.getItem('at-mode'));
    await page.locator('#app textarea').fill('Une application de rendez-vous pour une clinique');
    await bouton('Envoyer').click();
    await attendrePosts(1);
    await texte('Projet créé : le plan est prêt').waitFor();
    obs.messagePlan = await texte('Projet créé : le plan est prêt').textContent();
    obs.textareaApresPlan = await page.locator('#app textarea').inputValue();

    // 4. Serveur occupé (409), envoi par Entrée ; Maj+Entrée n'envoie pas.
    await page.locator('#app textarea').fill('occupe');
    await page.locator('#app textarea').press('Shift+Enter');
    await page.waitForTimeout(150);
    obs.postsApresMajEntree = posts.length;
    await page.locator('#app textarea').fill('occupe');
    await page.locator('#app textarea').press('Enter');
    await attendrePosts(2);
    await texte('Une demande est déjà en cours').waitFor();
    obs.messageOccupe = await texte('Une demande est déjà en cours').textContent();
    obs.textareaApresOccupe = await page.locator('#app textarea').inputValue();

    // 5. Clarification : réponse partielle (null = recommandé), puis « Lancer la revue ».
    await aller('clarification');
    await bouton('SMS').click();
    await bouton('Valider mes choix').click();
    await attendrePosts(3);
    await texte('✓ Choix enregistrés dans le plan').waitFor();
    obs.messageClarification = await texte('✓ Choix enregistrés dans le plan').textContent();
    await bouton('Lancer la revue').click();
    await attendrePosts(4);
    await aller('clarification');
    await bouton('Je ne sais pas, décide pour moi').click();
    await attendrePosts(5);

    // 6. Revue REVISE : verdict, remarques, « Appliquer au plan », « Corriger le plan (Claude) ».
    await aller('revue');
    await texte('verdict : REVISE').waitFor();
    obs.verdict = await texte('verdict : REVISE').textContent();
    obs.remarque = await texte('[R-01] (high)').textContent();
    obs.compteurCorrections = await texte('Corrections : ').textContent();
    await bouton('Appliquer au plan').click();
    await attendrePosts(6);
    await texte('Plan en cours de correction…').waitFor();
    await bouton('Corriger le plan (Claude)').click();
    await attendrePosts(7);

    // 7. Directions : lues dans bac-a-sable/ui/directions.json, « Valider » inactif tant que rien n'est choisi.
    await aller('directions');
    await bouton('Direction 2 : Tableau de bord dense').waitFor();
    obs.directions = await page.getByRole('button', { name: /^Direction \d : / }).allTextContents();
    obs.validerDirectionAvantChoix = await bouton('Valider mon choix').isDisabled();
    await bouton('Direction 2 : Tableau de bord dense').click();
    await bouton('Valider mon choix').click();
    await attendrePosts(8);
    await texte('Choix envoyé : Direction 2').waitFor();
    obs.messageDirection = await texte('Choix envoyé : Direction 2').textContent();

    // 8. Projet terminé : bilan de preuves, zip contrôlé, fichiers, code.
    await aller('termine');
    await page.getByRole('link', { name: 'Télécharger le zip' }).waitFor();
    obs.zip = await page.getByRole('link', { name: 'Télécharger le zip' }).getAttribute('href');
    obs.bilan = await page.getByText(/^(✅|⚠️|❌) /).allTextContents();
    obs.relanceInactive = await bouton('Relancer la construction').isDisabled();
    await bouton('Voir les fichiers').click();
    await bouton('src/factures.js').click();
    await texte('lignes.reduce').waitFor();
    obs.code = (await texte('lignes.reduce').textContent()).trim();

    // 9. Ouvrir un projet dans la liste : fichiers, aperçu protégé, note au projet ouvert, mode du projet, « Nouveau projet ».
    await page.getByText('Infolettre hebdomadaire', { exact: true }).first().click();
    await bouton('index.html').waitFor();
    obs.contexte = await texte('Tu écris dans le projet ouvert').textContent();
    await bouton('Aperçu').click();
    const cadre = page.locator('#app iframe').first();
    await page.waitForFunction(() => { const f = document.querySelector('#app iframe'); return f && f.srcdoc && f.srcdoc.includes('Infolettre'); });
    obs.apercu = await cadre.evaluate((f) => ({ sandbox: f.getAttribute('sandbox'), base: f.srcdoc.includes('<base href="about:srcdoc">'), garde: f.srcdoc.includes('data-apercu-garde') }));
    await page.locator('#app textarea').fill('Ajoute un export CSV');
    await bouton('Envoyer').click();
    await attendrePosts(9);
    await texte('✓ Remarque ajoutée au plan du projet ouvert').waitFor();
    const modeProjet = page.locator('#app select:not([disabled])').filter({ has: page.locator('option[value="fullstack"]') });
    const n = await modeProjet.count();
    for (let i = 0; i < n; i++) {
      if ((await modeProjet.nth(i).inputValue()) === 'front') { await modeProjet.nth(i).selectOption('code'); break; }
    }
    await attendrePosts(10);
    await bouton('Nouveau projet').click();
    obs.contexteNouveau = await texte('Nouvelle demande : elle crée un projet.').textContent();
    await page.locator('#app textarea').fill('Un autre projet');
    await bouton('Envoyer').click();
    await attendrePosts(11);

    // 10. Construction en cours : activité, crédit épuisé, réessai, lien vers les abonnements, panneaux repliables.
    await aller('en-cours');
    await texte('En cours · Construction de la solution').waitFor();
    obs.activite = await texte('En cours · Construction de la solution').textContent();
    obs.duree = await texte('Durée estimée : ').textContent();
    obs.chrono = await texte('Temps écoulé : ').textContent();
    obs.credit = await texte('Crédit épuisé pour').textContent();
    obs.detail = await page.getByRole('link', { name: 'Détail' }).getAttribute('href');
    await bouton('Réessayer maintenant').click();
    await attendrePosts(12);
    obs.onglets = await Promise.all(['Aperçu', 'Code', 'Fichiers'].map((k) => bouton(k).isVisible()));
    await page.getByRole('button', { name: /^Projets : replier$/ }).first().click();
    obs.panneauGauche = await page.evaluate(() => localStorage.getItem('at-side'));
    obs.libelleReplie = sansAccent(await page.getByRole('button', { name: /^Projets : / }).first().getAttribute('aria-label'));
    await page.getByRole('button', { name: /^Aper[cç]u : replier$/ }).first().click();
    obs.panneaux = await page.evaluate(() => localStorage.getItem('at-side'));
    obs.ongletsPanneauReplie = await Promise.all(['Aperçu', 'Code', 'Fichiers'].map((k) => bouton(k).isVisible()));

    obs.posts = posts;
    obs.lectures = [...lectures].sort();
    return obs;
  },

  // États interactifs pour la relecture (outils/interactions.cjs).
  etats: [
    { nom: 'clarification-choix', async action(page) { await page.goto(page.url().replace(/[?#].*$/, '') + '?etat=clarification#/atelier'); await page.getByRole('button', { name: 'SMS', exact: true }).click(); } },
    { nom: 'directions-choix', async action(page) { await page.goto(page.url().replace(/[?#].*$/, '') + '?etat=directions#/atelier'); await page.getByRole('button', { name: /^Direction 2 : / }).click(); } },
    { nom: 'fichier-ouvert', async action(page) { await page.goto(page.url().replace(/[?#].*$/, '') + '?etat=termine#/atelier'); await page.getByRole('button', { name: 'Voir les fichiers' }).click(); await page.getByRole('button', { name: 'src/factures.js' }).click(); } },
  ],

  // Parcours critiques, vérifiés sur l'original ET sur la refonte.
  attentes: {
    nav: ['#/projets', '#/atelier', '#/parametres'],
    titreDocument: 'Atelier — Mon-Dev-Z12',
    vide: true,
    postsApresEnvoiVide: 0,
    modeMemorise: 'front',
    messagePlan: 'Projet créé : le plan est prêt. Clique sur « Lancer la revue » juste en dessous.',
    textareaApresPlan: '',
    postsApresMajEntree: 1,
    messageOccupe: 'Une demande est déjà en cours, réessaie dans un instant.',
    textareaApresOccupe: 'occupe',
    messageClarification: '✓ Choix enregistrés dans le plan : Les deux · SMS. Prochaine étape : clique « Lancer la revue » juste en dessous.',
    verdict: (v) => /verdict : REVISE$/.test(String(v).trim()) || 'le verdict REVISE doit être affiché',
    remarque: (v) => /R-01.*high.*créneau déjà pris/.test(v) || 'la remarque R-01 doit être affichée avec sa gravité',
    compteurCorrections: 'Corrections : 0/2',
    directions: ['Direction 1 : Cabinet calme', 'Direction 2 : Tableau de bord dense', 'Direction 3 : Rendez-vous chaleureux'],
    validerDirectionAvantChoix: true,
    messageDirection: 'Choix envoyé : Direction 2. Confirmation dans un instant…',
    zip: `/api/projects/${P_TERMINE}/zip`,
    bilan: (b) => (Array.isArray(b) && b.length === 3 && b[0].startsWith('✅ Tests du projet · 42 tests · 42 réussis · 0 échoué') && b[2].startsWith('✅ Contrôle des secrets')) || 'le bilan doit lister tests, tests indépendants et secrets',
    relanceInactive: true,
    code: (c) => /return lignes\.reduce/.test(c) || 'le contenu du fichier ouvert doit s’afficher',
    contexte: (t) => /^Tu écris dans le projet ouvert : Infolettre hebdomadaire/.test(t) || 'le projet ouvert doit être annoncé au-dessus du champ',
    apercu: { sandbox: 'allow-scripts', base: true, garde: true },
    contexteNouveau: (t) => /Nouvelle demande : elle crée un projet\./.test(t) || 'le mode « nouveau projet » doit être annoncé',
    activite: (t) => /^En cours · Construction de la solution · étape 2 sur 3/.test(t.trim()) || 'l’étape en cours doit être affichée',
    duree: 'Durée estimée : 15 min 0 s',
    chrono: (t) => /^Temps écoulé : 1 min \d+ s$/.test(t) || 'le chrono doit afficher le temps écoulé',
    credit: 'Crédit épuisé pour Codex (ChatGPT) — travail en pause',
    detail: '#/parametres/abonnements',
    panneauGauche: '{"l":1}',
    libelleReplie: 'Projets : deplier',
    panneaux: '{"l":1,"r":1}',
    onglets: [true, true, true],
    ongletsPanneauReplie: [false, false, false],
    // Le contrat d'API : chemins et charges utiles, dans l'ordre.
    posts: [
      { chemin: '/api/turns/plan', corps: { text: 'Une application de rendez-vous pour une clinique', mode: 'front' } },
      { chemin: '/api/turns/plan', corps: { text: 'occupe', mode: 'front' } },
      { chemin: `/api/turns/${P_COURANT}/clarify`, corps: { answers: [null, 1] } },
      { chemin: `/api/turns/${P_COURANT}/review`, corps: null },
      { chemin: `/api/turns/${P_COURANT}/clarify`, corps: { answers: [null, null] } },
      { chemin: `/api/turns/${P_COURANT}/apply`, corps: null },
      { chemin: `/api/turns/${P_COURANT}/resolve`, corps: null },
      { chemin: `/api/turns/${P_COURANT}/direction`, corps: { n: 2 } },
      { chemin: `/api/turns/${P_ANCIEN}/note`, corps: { text: 'Ajoute un export CSV' } },
      { chemin: `/api/turns/${P_ANCIEN}/mode`, corps: { mode: 'code' } },
      { chemin: '/api/turns/plan', corps: { text: 'Un autre projet', mode: 'auto' } },
      { chemin: '/api/credit/chatgpt/clear', corps: null },
    ],
    lectures: (l) => [
      `/api/projects/${P_COURANT}/file?path=bac-a-sable/ui/directions.json`,
      `/api/projects/${P_TERMINE}/zip?controle=1`,
      `/api/projects/${P_TERMINE}/files`,
      `/api/projects/${P_TERMINE}/file?path=src%2Ffactures.js`,
      `/api/projects/${P_ANCIEN}/files`,
      `/api/projects/${P_ANCIEN}/file?path=index.html`,
    ].every((x) => l.includes(x)) || 'lectures attendues : directions, contrôle du zip, liste et contenu des fichiers, aperçu',
  },
};
