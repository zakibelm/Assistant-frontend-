// Scénario de non-régression de la logique métier de Z12 AI CFO Suite (application React derrière la connexion).
// Joué contre le VRAI backend FastAPI + PostgreSQL jetable lancé par tests/z12-ai-cfo/serveur.cjs
// (aucune clé OpenRouter : la réponse d'un spécialiste est le refus clair du serveur).
//
// Sélecteurs stables seulement : ids des champs de connexion (#z12-*), type des boutons, rôles ARIA,
// data-testid, aria-label, routes, clés localStorage et appels /api/*. Aucune classe, aucun texte décoratif.
// Exceptions assumées (libellés fonctionnels que la refonte doit garder dans le NOM ACCESSIBLE des contrôles) :
//   « S'inscrire » / « Se connecter » (bascule de mode), « Créer une invitation », « RAG client », « + Client »,
//   « Envoyer » (bouton d'envoi du Studio), « Se déconnecter » (aria-label).
// La navigation entre écrans passe par la clé localStorage « z12-view » (état de l'application), pas par le menu.
const { COMPTE } = require('./serveur.cjs');
// Page d'accueil publique : mêmes observations et attentes que tests/z12-ai-cfo/accueil/scenario.cjs.
const { observerAccueil, ATTENTES_ACCUEIL } = require('./accueil/scenario.cjs');

// Vérifie un groupe d'attentes (valeur exacte ou fonction) ; renvoie true ou la liste des écarts.
function attentesDe(groupe) {
  return (v) => {
    const ecarts = [];
    for (const [cle, attendu] of Object.entries(groupe)) {
      const val = v ? v[cle] : undefined;
      const r = typeof attendu === 'function' ? attendu(val) : JSON.stringify(val) === JSON.stringify(attendu) || `attendu ${JSON.stringify(attendu)}`;
      if (r !== true) ecarts.push(`${cle} : ${r} (obtenu ${JSON.stringify(val)})`);
    }
    return ecarts.length ? ecarts.join(' ; ') : true;
  };
}

const VUES = ['studio', 'dashboard', 'docs', 'pipeline', 'governance', 'team', 'settings', 'sandbox', 'bankreconciliation'];

// Journal des appels /api/* (méthode + chemin, sans paramètres), par étape.
function journal(page) {
  const vus = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/')) vus.push(`${r.method()} ${u.pathname}`);
  });
  return {
    depuis(i) { return [...new Set(vus.slice(i))].sort(); },
    get n() { return vus.length; },
  };
}

async function texteAlerte(page) {
  const a = page.locator('[role="alert"]').first();
  await a.waitFor({ state: 'visible', timeout: 5000 });
  return (await a.textContent()).trim();
}

async function allerVue(page, vue) {
  await page.evaluate((v) => localStorage.setItem('z12-view', JSON.stringify(v)), vue);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
}

async function seConnecter(page, base) {
  await page.goto(new URL('login', base).href, { waitUntil: 'networkidle' });
  await page.fill('#z12-email', COMPTE.email);
  await page.fill('#z12-password', COMPTE.motDePasse);
  await page.click('button[type="submit"]');
  await page.waitForFunction(() => location.pathname === '/', null, { timeout: 15000 });
  await page.waitForLoadState('networkidle');
}

module.exports = {
  description: 'Z12 AI CFO Suite : porte d\'entrée et page d\'accueil, connexion (refus puis succès), inscription sur invitation, '
    + 'question à l\'orchestrateur et routage vers un spécialiste, écrans et leurs appels API, invitation, dossier client, déconnexion',

  // Connexion pour les outils (captures, Lighthouse, accessibilité, interactions).
  async connexion(page) {
    await seConnecter(page, page.url());
  },

  // Écrans capturés une fois connecté (la vue est choisie par ?vue= puis localStorage ; voir etats).
  pages: ['/'],
  // Pages publiques capturées avant la connexion (outils/captures.cjs).
  pagesSansConnexion: ['/landing.html'],

  async scenario(page) {
    const obs = {};
    const api = journal(page);
    const base = new URL('/', page.url()).href;

    // 1. Sans session, « / » renvoie vers la présentation statique (sans attendre ses ressources externes).
    // La redirection (location.replace) peut interrompre la navigation en cours (net::ERR_ABORTED) :
    // ce n'est pas un échec de l'application, on relit alors l'adresse atteinte.
    await page.goto(base, { waitUntil: 'commit' }).catch(() => {});
    await page.waitForURL(/landing\.html/, { timeout: 15000, waitUntil: 'commit' })
      .catch(async () => { await page.waitForTimeout(1500); });
    obs.porteEntree = new URL(page.url()).pathname;

    // 1 bis. La page d'accueil : liens d'entrée, ancres, vidéo, titre, FAQ (sans session).
    await page.goto(new URL('landing.html', base).href, { waitUntil: 'load' });
    obs.accueil = await observerAccueil(page);

    // 2. Connexion : champs vides refusés côté client, mauvais mot de passe refusé par le serveur.
    await page.goto(new URL('login', base).href, { waitUntil: 'networkidle' });
    obs.champsConnexion = await page.locator('input').evaluateAll((els) => els.map((e) => `${e.id}:${e.type}:${e.autocomplete}`));
    let i = api.n;
    await page.click('button[type="submit"]');
    obs.connexionVide = await texteAlerte(page);
    obs.appelsConnexionVide = api.depuis(i);
    await page.fill('#z12-email', COMPTE.email);
    await page.fill('#z12-password', 'mauvais-mot-de-passe');
    i = api.n;
    await page.click('button[type="submit"]');
    await page.waitForTimeout(1200);
    obs.connexionRefusee = await texteAlerte(page);
    obs.appelsConnexionRefusee = api.depuis(i);

    // 3. Inscription (mode « invite » du serveur) : mot de passe court, puis code d'invitation manquant.
    await page.getByRole('button', { name: /S'inscrire/ }).click();
    obs.routeInscription = new URL(page.url()).pathname;
    obs.champsInscription = await page.locator('input').evaluateAll((els) => els.map((e) => e.id).sort());
    await page.fill('#z12-email', 'nouveau@example.test');
    await page.fill('#z12-password', 'court');
    await page.click('button[type="submit"]');
    obs.inscriptionCourte = await texteAlerte(page);
    await page.fill('#z12-password', 'assez-long-pour-passer');
    await page.click('button[type="submit"]');
    obs.inscriptionSansCode = await texteAlerte(page);
    await page.getByRole('button', { name: /Se connecter/ }).last().click();
    obs.routeRetourConnexion = new URL(page.url()).pathname;

    // 4. Connexion réussie : cookie HttpOnly, retour sur « / », compte administrateur.
    i = api.n;
    await page.fill('#z12-email', COMPTE.email);
    await page.fill('#z12-password', COMPTE.motDePasse);
    await page.click('button[type="submit"]');
    await page.waitForFunction(() => location.pathname === '/', null, { timeout: 15000 });
    await page.waitForLoadState('networkidle');
    obs.appelsConnexion = api.depuis(i).filter((a) => a.includes('/auth/'));
    const cookie = (await page.context().cookies()).find((c) => c.name === 'phoenix_session');
    obs.cookieSession = cookie ? { httpOnly: cookie.httpOnly, sameSite: cookie.sameSite } : null;
    obs.jetonDansStockage = await page.evaluate(() => Object.keys(localStorage).some((k) => /token|jwt/i.test(k)));
    obs.badgeAdmin = await page.locator('[data-testid="admin-badge"]').count();

    // 5. Écrans : chaque vue déclenche ses propres appels au serveur.
    obs.appelsParVue = {};
    for (const vue of VUES) {
      i = api.n;
      await allerVue(page, vue);
      obs.appelsParVue[vue] = api.depuis(i).filter((a) => !a.startsWith('GET /api/auth/local/me'));
    }

    // 6. Studio : question → plan de routage (repli local faute de clé) → spécialiste → refus clair du serveur.
    await allerVue(page, 'studio');
    obs.speciaListesAvant = await page.locator('[data-testid="active-roster"] > *').count();
    i = api.n;
    const corps = [];
    const ecoute = (r) => { if (new URL(r.url()).pathname === '/api/chat') corps.push(JSON.parse(r.postData() || '{}')); };
    page.on('request', ecoute);
    await page.locator('textarea').first().fill('Quelles subventions pour une PME manufacturière ?');
    await page.getByRole('button', { name: /Envoyer/ }).click();
    await page.waitForFunction(() => {
      try { return (JSON.parse(localStorage.getItem('z12-conversations')) || []).length > 0; } catch { return false; }
    }, null, { timeout: 20000 });
    await page.waitForTimeout(500);
    page.off('request', ecoute);
    obs.appelsQuestion = api.depuis(i).filter((a) => a.startsWith('POST'));
    obs.chat = corps.map((c) => ({ purpose: c.purpose, model: c.model, max_tokens: c.max_tokens, messages: (c.messages || []).length }));
    const convs = await page.evaluate(() => JSON.parse(localStorage.getItem('z12-conversations')));
    obs.conversation = convs.map((c) => ({ title: c.title, agentId: c.agentId, roles: c.messages.map((m) => m.role),
      reponse: c.messages[c.messages.length - 1].content, agent: c.messages[c.messages.length - 1].agent }));
    obs.specialistesApres = await page.locator('[data-testid="active-roster"] > *').count();

    // 7. Paramètres (administrateur) : créer une invitation → code affiché une seule fois.
    await allerVue(page, 'settings');
    await page.locator('[data-testid="settings-tab-access"]').click();
    await page.locator('[data-testid="invitations-panel"] input').first().fill('Cabinet Atelier');
    i = api.n;
    await page.getByRole('button', { name: /Créer une invitation/ }).click();
    await page.locator('[data-testid="invitation-code"]').waitFor({ timeout: 8000 });
    obs.appelsInvitation = api.depuis(i);
    obs.codeInvitation = /^[A-Z0-9-]{8,}$/.test((await page.locator('[data-testid="invitation-code"]').textContent()).trim());
    obs.ongletsParametres = await page.locator('[role="tab"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));

    // 8. Documents : créer un dossier client.
    await allerVue(page, 'docs');
    await page.getByRole('button', { name: /RAG client/ }).first().click();
    await page.locator('[data-testid="client-folders"]').waitFor({ timeout: 8000 });
    await page.getByLabel('Nom du client').fill('Les Entreprises Atelier');
    i = api.n;
    await page.getByRole('button', { name: /\+ Client/ }).click();
    await page.waitForTimeout(1200);
    // Seuls les envois comptent : la relecture de la liste (GET) qui suit arrive plus ou moins vite selon la machine.
    obs.appelsDossierClient = api.depuis(i).filter((a) => !a.startsWith('GET '));
    obs.dossierClientCree = await page.locator('[data-testid="client-folders"]').evaluate((el) => el.textContent.includes('Les Entreprises Atelier'));

    // 9. Déconnexion : cookie invalidé, retour à la présentation.
    await allerVue(page, 'studio');
    i = api.n;
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await page.waitForURL(/landing\.html/, { timeout: 10000, waitUntil: 'commit' })
      .catch(async () => { await page.waitForTimeout(1500); });
    obs.appelsDeconnexion = api.depuis(i).filter((a) => a.includes('/auth/'));
    obs.apresDeconnexion = new URL(page.url()).pathname;
    obs.sessionApresDeconnexion = (await page.request.get(new URL('api/auth/local/me', base).href)).status();
    return obs;
  },

  // États capturés par outils/interactions.cjs (page déjà connectée, sur l'URL de base).
  etats: [
    { nom: 'studio-reponse', async action(page) {
      await allerVue(page, 'studio');
      await page.locator('textarea').first().fill('Quelles subventions pour une PME manufacturière ?');
      await page.getByRole('button', { name: /Envoyer/ }).click();
      await page.waitForTimeout(2500);
    } },
    { nom: 'equipe', async action(page) { await allerVue(page, 'team'); } },
    { nom: 'tableau-de-bord', async action(page) { await allerVue(page, 'dashboard'); } },
    { nom: 'parametres', async action(page) { await allerVue(page, 'settings'); } },
  ],

  attentes: {
    porteEntree: '/landing.html',
    accueil: attentesDe(ATTENTES_ACCUEIL),
    connexionVide: 'Adresse courriel et mot de passe requis',
    appelsConnexionVide: (v) => !v.includes('POST /api/auth/local/login') || 'un formulaire vide ne doit pas partir au serveur',
    connexionRefusee: 'Email ou mot de passe incorrect',
    appelsConnexionRefusee: (v) => v.includes('POST /api/auth/local/login') || 'le mauvais mot de passe doit être vérifié par le serveur',
    routeInscription: '/register',
    champsInscription: (v) => ['z12-email', 'z12-invite', 'z12-name', 'z12-password'].every((x) => v.includes(x)) || 'nom, courriel, mot de passe et code d\'invitation attendus',
    inscriptionCourte: 'Le mot de passe doit contenir au moins 10 caractères',
    inscriptionSansCode: 'Un code d\'invitation est requis pour créer un compte',
    routeRetourConnexion: '/login',
    appelsConnexion: (v) => v.includes('POST /api/auth/local/login') && v.includes('GET /api/auth/local/me') || 'login puis me attendus',
    cookieSession: (v) => (v && v.httpOnly === true) || 'cookie de session HttpOnly attendu',
    jetonDansStockage: false,
    badgeAdmin: 1,
    appelsParVue: (v) => (v.docs.includes('GET /api/knowledge/list') && v.settings.length > 0) || 'Documents doit lister la base, Paramètres doit interroger le serveur',
    speciaListesAvant: 0,
    appelsQuestion: (v) => v.includes('POST /api/chat') || 'la question doit partir à /api/chat',
    chat: (v) => (v.length === 2 && v[0].purpose === 'routing' && v[1].purpose === 'agent') || 'un appel de routage puis un appel spécialiste attendus',
    conversation: (v) => (v.length === 1 && v[0].agentId === 'SubventionsAgent' && /OPENROUTER_API_KEY/.test(v[0].reponse))
      || 'une conversation routée vers les subventions, avec le refus clair du serveur (pas de clé)',
    specialistesApres: 1,
    appelsInvitation: (v) => v.includes('POST /api/admin/invitations') || 'création d\'invitation attendue',
    codeInvitation: true,
    appelsDossierClient: (v) => v.includes('POST /api/clients') || 'création de dossier client attendue',
    dossierClientCree: true,
    appelsDeconnexion: (v) => v.includes('POST /api/auth/local/logout') || 'déconnexion côté serveur attendue',
    apresDeconnexion: '/landing.html',
    sessionApresDeconnexion: 401,
  },
};
