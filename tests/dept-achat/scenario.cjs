// Scénario de non-régression de la logique métier de entrees/dept-achat (Dept achat :
// React 19 + Vite 8 + Tailwind 4, servi par Express + SQLite, connexion obligatoire).
//
// L'application ne se sert pas en statique : lancer le serveur (voir l'audit, « Lancer l'application »)
// et passer --url http://127.0.0.1:PORT/ à chaque outil (--url-avant / --url-apres pour logique.cjs).
// Le compte de test est créé au démarrage par ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD.
//
// Sélecteurs stables seulement : ids (login-email, login-password, local-thread-selector,
// orchestrator-message-input, left-navigation-sidebar[-mobile], right-agents-sidebar[-mobile]),
// aria-controls / aria-expanded / aria-current / aria-label des landmarks, rôles ARIA, clé
// localStorage `dept_achat.conversations.v1`, routes, et textes produits par le code métier
// (data/navigation.ts, App.tsx, authClient.ts, API). Jamais de classes.

const COMPTE = {
  courriel: process.env.DEPT_ACHAT_COURRIEL || 'atelier@example.test',
  motDePasse: process.env.DEPT_ACHAT_MOT_DE_PASSE || 'Atelier-Test-2026!',
};
const CLE_CONVERSATIONS = 'dept_achat.conversations.v1';
const LIBELLES = [
  'Tableau de bord', 'Assistant IA / Orchestrateur', 'Demandes & Communications', 'Achats & Commandes',
  'Fournisseurs & Sourcing', 'Stocks & Approvisionnements', 'Kanban', 'Calendrier', 'Analyses & Rapports', 'Paramètres',
];
const MODULES = LIBELLES.filter((l) => !['Tableau de bord', 'Assistant IA / Orchestrateur'].includes(l));

const nav = (page) => page.getByRole('navigation', { name: 'Menu principal Dept achat' });
const texte = (s) => (s || '').replace(/\s+/g, ' ').trim();

// Remplit et envoie le formulaire de connexion ; renvoie le message d'erreur affiché (ou null).
async function soumettreConnexion(page, courriel, motDePasse) {
  await page.locator('#login-email').fill(courriel);
  await page.locator('#login-password').fill(motDePasse);
  await page.locator('#login-password').press('Enter');
}

async function connexion(page) {
  await page.locator('#login-email').waitFor();
  await soumettreConnexion(page, COMPTE.courriel, COMPTE.motDePasse);
  await nav(page).first().waitFor({ state: 'attached' });
}

async function lireConversations(page) {
  return page.evaluate((cle) => {
    try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; }
  }, CLE_CONVERSATIONS);
}

// État d'un volet : bouton qui le commande + panneau (bureau) ou dialogue (mobile).
async function etatVolet(page, idPanneau) {
  return page.evaluate((id) => {
    const bouton = document.querySelector(`[aria-controls="${id}"]`);
    const panneau = document.getElementById(id);
    const dialogue = document.getElementById(`${id}-mobile`);
    return {
      boutonExpanded: bouton ? bouton.getAttribute('aria-expanded') : null,
      panneauInert: panneau ? panneau.hasAttribute('inert') : null,
      panneauAriaHidden: panneau ? panneau.getAttribute('aria-hidden') : null,
      dialogueOuvert: !!dialogue,
      dialogueModal: dialogue ? dialogue.getAttribute('aria-modal') : null,
      focusDansDialogue: !!(dialogue && dialogue.contains(document.activeElement)),
      focusSurBouton: !!bouton && document.activeElement === bouton,
    };
  }, idPanneau);
}

module.exports = {
  description: 'Dept achat : connexion (refus puis succès), 10 entrées de menu, volets gauche et agents (bureau et mobile, Escape, retour du focus), conversations locales persistées, orchestrateur « indisponible », tableau de bord « Non connecté » / « Démonstration », pages « Module à développer »',

  connexion,

  async scenario(page) {
    const obs = {};
    const base = page.url();

    // 1. Connexion : mauvais mot de passe refusé, puis connexion réussie.
    await page.locator('#login-email').waitFor();
    obs.pageConnexion = {
      champCourriel: await page.locator('#login-email').getAttribute('type'),
      champMotDePasse: await page.locator('#login-password').getAttribute('type'),
      autocomplete: [await page.locator('#login-email').getAttribute('autocomplete'), await page.locator('#login-password').getAttribute('autocomplete')],
    };
    await soumettreConnexion(page, COMPTE.courriel, 'mauvais-mot-de-passe-123');
    const alerte = page.getByRole('alert');
    await alerte.waitFor();
    obs.connexionRefusee = {
      message: texte(await alerte.innerText()),
      toujoursSurConnexion: (await page.locator('#login-email').count()) === 1,
      motDePasseVide: (await page.locator('#login-password').inputValue()) === '',
      menuAbsent: (await nav(page).count()) === 0,
    };
    await connexion(page);
    obs.connexionReussie = {
      formulaireDisparu: (await page.locator('#login-email').count()) === 0,
      deconnexionPresente: (await page.getByRole('button', { name: 'Se déconnecter' }).count()) === 1,
    };

    // 2. Menu : 10 entrées, section par défaut = Assistant IA (route /).
    const boutonsNav = nav(page).first().getByRole('button');
    obs.menuLibelles = (await boutonsNav.allInnerTexts()).map(texte);
    obs.sectionParDefaut = texte(await nav(page).first().locator('[aria-current="page"]').innerText());

    // 3. Volets en bureau : menu gauche et volet des agents, rétractables indépendamment.
    const boutonMenu = page.locator('[aria-controls="left-navigation-sidebar"]');
    const boutonAgents = page.locator('[aria-controls="right-agents-sidebar"]');
    obs.bureauInitial = { menu: await etatVolet(page, 'left-navigation-sidebar'), agents: await etatVolet(page, 'right-agents-sidebar') };
    await boutonMenu.click();
    obs.bureauMenuFerme = { menu: await etatVolet(page, 'left-navigation-sidebar'), agents: await etatVolet(page, 'right-agents-sidebar') };
    await boutonAgents.click();
    obs.bureauAgentsFerme = { menu: await etatVolet(page, 'left-navigation-sidebar'), agents: await etatVolet(page, 'right-agents-sidebar') };
    await boutonMenu.click();
    await boutonAgents.click();
    obs.bureauRouverts = { menu: await etatVolet(page, 'left-navigation-sidebar'), agents: await etatVolet(page, 'right-agents-sidebar') };

    // Volet des agents : 9 agents, cases et compteur.
    const panneauAgents = page.locator('#right-agents-sidebar');
    obs.agents = {
      cases: await panneauAgents.getByRole('checkbox').count(),
      cochees: await panneauAgents.getByRole('checkbox', { checked: true }).count(),
      compteur: texte(await boutonAgents.innerText()),
    };
    await panneauAgents.getByRole('button', { name: 'Tout autoriser' }).click();
    obs.agentsToutAutoriser = { cochees: await panneauAgents.getByRole('checkbox', { checked: true }).count(), compteur: texte(await boutonAgents.innerText()) };
    await panneauAgents.getByRole('button', { name: 'Tout décocher' }).click();
    obs.agentsToutDecocher = { cochees: await panneauAgents.getByRole('checkbox', { checked: true }).count(), compteur: texte(await boutonAgents.innerText()) };
    await panneauAgents.getByRole('checkbox').first().check();
    obs.agentsUnCoche = texte(await boutonAgents.innerText());

    // 4. Assistant IA : message vide refusé, puis demande envoyée → orchestrateur « indisponible ».
    const champ = page.locator('#orchestrator-message-input');
    await champ.fill('   ');
    await champ.press('Enter');
    obs.messageVide = texte(await page.getByRole('main').getByRole('alert').innerText());
    await champ.fill('Comparer trois devis de chaises ergonomiques');
    await champ.press('Enter');
    await page.waitForFunction((cle) => {
      const d = JSON.parse(localStorage.getItem(cle) || 'null');
      const t = d && d.threads.find((x) => x.id === d.activeThreadId);
      return t && t.messages.length >= 2;
    }, CLE_CONVERSATIONS);
    const apresEnvoi = await lireConversations(page);
    const filActif = apresEnvoi.threads.find((t) => t.id === apresEnvoi.activeThreadId);
    obs.envoi = {
      champVide: (await champ.inputValue()) === '',
      titreFil: filActif.title,
      roles: filActif.messages.map((m) => m.role),
      contenuDemande: filActif.messages[0].content,
      agentsEligibles: filActif.messages[0].eligibleAgentIds.length,
      agentsExclus: filActif.messages[0].excludedAgentIds.length,
      statutReponse: filActif.messages[1].status,
      reponseAffichee: (await page.getByRole('main').getByText(filActif.messages[1].content, { exact: false }).count()) > 0,
    };

    // 5. Nouvelle conversation, persistance locale après rechargement, effacement de l'historique.
    await page.getByRole('button', { name: /nouvelle conversation/i }).click();
    const apresNouvelle = await lireConversations(page);
    obs.nouvelleConversation = {
      version: apresNouvelle.schemaVersion,
      nombreFils: apresNouvelle.threads.length,
      actifEstNouveau: apresNouvelle.activeThreadId === apresNouvelle.threads[0].id,
      titreNouveau: apresNouvelle.threads[0].title,
      messagesNouveau: apresNouvelle.threads[0].messages.length,
      focusSurChamp: await champ.evaluate((el) => document.activeElement === el),
      selecteurFils: await page.locator('#local-thread-selector option').count(),
    };
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('#local-thread-selector').waitFor();
    const apresRechargement = await lireConversations(page);
    obs.persistance = {
      nombreFils: apresRechargement.threads.length,
      memeFilActif: apresRechargement.activeThreadId === apresNouvelle.activeThreadId,
      ancienFilConserve: apresRechargement.threads.some((t) => t.title === filActif.title && t.messages.length === 2),
      options: await page.locator('#local-thread-selector option').count(),
    };
    await page.locator('#local-thread-selector').selectOption({ index: 1 });
    obs.changementDeFil = (await page.getByRole('main').getByText('Comparer trois devis de chaises ergonomiques').count()) > 0;
    await page.getByRole('button', { name: /effacer l.historique local/i }).click();
    const apresEffacement = await lireConversations(page);
    obs.effacement = { nombreFils: apresEffacement.threads.length, messages: apresEffacement.threads[0].messages.length, selecteur: await page.locator('#local-thread-selector').count() };

    // 6. Navigation entre les 10 entrées : titre, état honnête de chaque module.
    obs.navigation = {};
    for (const libelle of LIBELLES) {
      await nav(page).first().getByRole('button', { name: libelle, exact: true }).click();
      const main = page.getByRole('main');
      await main.waitFor();
      const courant = texte(await nav(page).first().locator('[aria-current="page"]').innerText());
      const contenu = texte(await main.innerText());
      const r = { courant, filAriane: texte(await page.getByRole('navigation', { name: 'Fil d’Ariane' }).locator('[aria-current="page"]').innerText()) };
      if (MODULES.includes(libelle)) {
        r.titre = texte(await main.getByRole('heading', { level: 1 }).innerText());
        r.moduleADevelopper = contenu.includes('Module à développer');
        r.aucuneDonnee = contenu.includes('Aucune donnée métier connectée');
        r.boutonAssistant = await main.getByRole('button', { name: /assistant ia/i }).count();
        r.boutonAgents = await page.locator('[aria-controls="right-agents-sidebar"]').count();
      }
      if (libelle === 'Tableau de bord') {
        await main.getByRole('heading', { level: 1 }).waitFor();
        await page.waitForFunction(() => !document.querySelector('main')?.innerText.includes('Chargement des écritures'));
        // Contenu relu après le chargement (sinon course : « Démonstration » arrive avec les données).
        const charge = texte(await main.innerText());
        r.nonConnecte = (charge.match(/Non connecté/g) || []).length > 0;
        r.demonstration = charge.includes('Démonstration');
        r.surveillance = (await main.getByRole('region', { name: 'Surveillance des approvisionnements' }).count()) === 1;
        r.surveillanceNonConnectee = texte(await main.getByRole('region', { name: 'Surveillance des approvisionnements' }).innerText()).includes('Non connecté');
        r.journal = (await main.getByRole('region', { name: 'Journal des écritures' }).count()) === 1;
        r.lignesJournal = await main.getByRole('region', { name: 'Journal des écritures' }).locator('tbody tr').count();
        r.fenetreTemporelle = await main.getByRole('group', { name: 'Fenêtre temporelle' }).getByRole('button').allInnerTexts();
        r.boutonAgents = await page.locator('[aria-controls="right-agents-sidebar"]').count();
      }
      obs.navigation[libelle] = r;
    }
    // Retour à l'Assistant IA depuis une page module.
    await nav(page).first().getByRole('button', { name: 'Kanban', exact: true }).click();
    await page.getByRole('main').getByRole('button', { name: /assistant ia/i }).click();
    obs.retourAssistant = texte(await nav(page).first().locator('[aria-current="page"]').innerText());

    // 7. Route directe /tableau-de-bord : le tableau de bord s'ouvre d'emblée.
    await page.goto(new URL('tableau-de-bord', base).href, { waitUntil: 'networkidle' });
    await nav(page).first().waitFor({ state: 'attached' });
    obs.routeTableauDeBord = texte(await nav(page).first().locator('[aria-current="page"]').innerText());

    // 8. Mobile : volets en dialogues modaux, Escape ferme et rend le focus au bouton.
    // Contexte mobile neuf, qui reprend la session (cookie) et le stockage local de la page bureau.
    const contexteMobile = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, storageState: await page.context().storageState() });
    const mobile = await contexteMobile.newPage();
    mobile.setDefaultTimeout(8000);
    await mobile.goto(base, { waitUntil: 'networkidle' });
    await mobile.locator('[aria-controls="left-navigation-sidebar"]').waitFor();
    await mobile.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    obs.mobileInitial = { menu: await etatVolet(mobile, 'left-navigation-sidebar'), agents: await etatVolet(mobile, 'right-agents-sidebar') };
    await mobile.locator('[aria-controls="left-navigation-sidebar"]').click();
    await mobile.locator('#left-navigation-sidebar-mobile').waitFor();
    obs.mobileMenuOuvert = await etatVolet(mobile, 'left-navigation-sidebar');
    await mobile.keyboard.press('Escape');
    await mobile.locator('#left-navigation-sidebar-mobile').waitFor({ state: 'detached' });
    obs.mobileMenuEscape = await etatVolet(mobile, 'left-navigation-sidebar');
    await mobile.locator('[aria-controls="right-agents-sidebar"]').click();
    await mobile.locator('#right-agents-sidebar-mobile').waitFor();
    obs.mobileAgentsOuvert = await etatVolet(mobile, 'right-agents-sidebar');
    await mobile.keyboard.press('Escape');
    await mobile.locator('#right-agents-sidebar-mobile').waitFor({ state: 'detached' });
    obs.mobileAgentsEscape = await etatVolet(mobile, 'right-agents-sidebar');
    // Choisir une entrée dans le menu mobile ferme le menu.
    await mobile.locator('[aria-controls="left-navigation-sidebar"]').click();
    await mobile.locator('#left-navigation-sidebar-mobile').getByRole('button', { name: 'Kanban', exact: true }).click();
    await mobile.locator('#left-navigation-sidebar-mobile').waitFor({ state: 'detached' });
    obs.mobileNavigation = texte(await mobile.getByRole('main').getByRole('heading', { level: 1 }).innerText());
    await contexteMobile.close();

    // 9. Déconnexion : retour au formulaire.
    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await page.locator('#login-email').waitFor();
    obs.deconnexion = texte(await page.getByRole('status').innerText());

    return obs;
  },

  // Parcours critiques, écrits en clair, vérifiés sur l'original ET sur la refonte.
  attentes: {
    connexionRefusee: (v) => (v.message === 'Identifiants invalides.' && v.toujoursSurConnexion && v.motDePasseVide && v.menuAbsent) || 'un mauvais mot de passe doit être refusé avec « Identifiants invalides. », sans ouvrir l\'application',
    connexionReussie: (v) => (v.formulaireDisparu && v.deconnexionPresente) || 'le bon mot de passe ouvre l\'application avec un bouton « Se déconnecter »',
    menuLibelles: LIBELLES,
    sectionParDefaut: 'Assistant IA / Orchestrateur',
    bureauInitial: (v) => (v.menu.boutonExpanded === 'true' && !v.menu.panneauInert && v.agents.boutonExpanded === 'true' && !v.agents.panneauInert) || 'en bureau, les deux volets sont ouverts au départ',
    bureauMenuFerme: (v) => (v.menu.boutonExpanded === 'false' && v.menu.panneauInert && v.menu.panneauAriaHidden === 'true' && v.agents.boutonExpanded === 'true') || 'le menu gauche se rétracte (inert, aria-hidden) sans toucher au volet des agents',
    bureauAgentsFerme: (v) => (v.agents.boutonExpanded === 'false' && v.agents.panneauInert && v.menu.boutonExpanded === 'false') || 'le volet des agents se rétracte indépendamment',
    bureauRouverts: (v) => (v.menu.boutonExpanded === 'true' && !v.menu.panneauInert && v.agents.boutonExpanded === 'true' && !v.agents.panneauInert) || 'les deux volets se rouvrent',
    agents: (v) => (v.cases === 9 && v.cochees === 3 && /3\/9/.test(v.compteur)) || '9 agents, 3 cochés par défaut, compteur (3/9)',
    agentsToutAutoriser: (v) => (v.cochees === 9 && /9\/9/.test(v.compteur)) || '« Tout autoriser » coche les 9 agents',
    agentsToutDecocher: (v) => (v.cochees === 0 && /0\/9/.test(v.compteur)) || '« Tout décocher » décoche tout',
    agentsUnCoche: (v) => /1\/9/.test(v) || 'cocher un agent met le compteur à 1/9',
    messageVide: 'Veuillez saisir une demande avant d’envoyer un message.',
    envoi: (v) => (v.champVide && v.titreFil === 'Comparer trois devis de chaises ergonomiques'.slice(0, 42) && JSON.stringify(v.roles) === '["user","system"]' && v.agentsEligibles === 1 && v.agentsExclus === 8 && v.statutReponse === 'unavailable' && v.reponseAffichee) || 'une demande est enregistrée localement et l\'orchestrateur répond « indisponible » (aucune IA simulée)',
    nouvelleConversation: (v) => (v.version === 1 && v.nombreFils === 2 && v.actifEstNouveau && v.titreNouveau === 'Conversation 2' && v.messagesNouveau === 0 && v.focusSurChamp && v.selecteurFils === 2) || 'nouvelle conversation vide, active, focus dans le champ, 2 fils au sélecteur',
    persistance: (v) => (v.nombreFils === 2 && v.memeFilActif && v.ancienFilConserve && v.options === 2) || 'les conversations survivent au rechargement (localStorage dept_achat.conversations.v1)',
    changementDeFil: true,
    effacement: (v) => (v.nombreFils === 1 && v.messages === 0 && v.selecteur === 0) || '« Effacer l\'historique local » remet un seul fil vide',
    navigation: (v) => {
      for (const l of LIBELLES) {
        const r = v[l];
        if (!r || r.courant !== l || r.filAriane !== l) return `« ${l} » doit devenir la section courante (menu et fil d'Ariane)`;
        if (MODULES.includes(l) && !(r.titre === l && r.moduleADevelopper && r.aucuneDonnee && r.boutonAssistant === 1 && r.boutonAgents === 0)) return `« ${l} » doit afficher « Module à développer » et « Aucune donnée métier connectée »`;
      }
      const t = v['Tableau de bord'];
      if (!(t.nonConnecte && t.demonstration && t.surveillance && t.surveillanceNonConnectee && t.journal && t.lignesJournal > 0)) return 'le tableau de bord distingue « Démonstration » (journal) et « Non connecté » (surveillance)';
      if (JSON.stringify(t.fenetreTemporelle) !== '["3 mois","6 mois","12 mois"]') return 'fenêtre temporelle 3 / 6 / 12 mois';
      if (t.boutonAgents !== 0) return 'le volet des agents n\'existe que sur l\'Assistant IA';
      return true;
    },
    retourAssistant: 'Assistant IA / Orchestrateur',
    routeTableauDeBord: 'Tableau de bord',
    mobileInitial: (v) => (v.menu.boutonExpanded === 'false' && !v.menu.dialogueOuvert && v.agents.boutonExpanded === 'false' && !v.agents.dialogueOuvert) || 'en mobile, les deux volets sont fermés au départ',
    mobileMenuOuvert: (v) => (v.dialogueOuvert && v.dialogueModal === 'true' && v.focusDansDialogue && v.boutonExpanded === 'true') || 'le menu mobile s\'ouvre en dialogue modal et prend le focus',
    mobileMenuEscape: (v) => (!v.dialogueOuvert && v.focusSurBouton && v.boutonExpanded === 'false') || 'Escape ferme le menu mobile et rend le focus au bouton',
    mobileAgentsOuvert: (v) => (v.dialogueOuvert && v.dialogueModal === 'true' && v.focusDansDialogue) || 'le volet des agents mobile s\'ouvre en dialogue modal et prend le focus',
    mobileAgentsEscape: (v) => (!v.dialogueOuvert && v.focusSurBouton) || 'Escape ferme le volet des agents et rend le focus au bouton',
    mobileNavigation: 'Kanban',
    deconnexion: 'Vous êtes déconnecté.',
  },

  // Captures (outils/captures.cjs) : la page publique d'abord, puis les pages protégées.
  pagesSansConnexion: ['/'],
  // Première route = page mesurée par Lighthouse et capture principale (le cockpit).
  pages: ['/tableau-de-bord', '/'],

  // États interactifs capturés par outils/interactions.cjs, en mobile et en bureau (connecté).
  etats: [
    { nom: 'menu-mobile-ouvert', async action(page) {
      await page.locator('[aria-controls="left-navigation-sidebar"]').click();
    } },
    { nom: 'volet-agents-ferme', async action(page) {
      const b = page.locator('[aria-controls="right-agents-sidebar"]');
      if ((await b.getAttribute('aria-expanded')) === 'true') await b.click();
    } },
    { nom: 'orchestrateur-indisponible', async action(page) {
      const champ = page.locator('#orchestrator-message-input');
      if (!(await champ.isVisible())) await page.keyboard.press('Escape');
      await champ.fill('Préparer un appel d’offres pour du mobilier');
      await champ.press('Enter');
      await page.waitForTimeout(800);
    } },
    { nom: 'message-vide-refuse', async action(page) {
      const champ = page.locator('#orchestrator-message-input');
      if (!(await champ.isVisible())) await page.keyboard.press('Escape');
      await champ.press('Enter');
    } },
    { nom: 'module-a-developper', async action(page) {
      const b = page.locator('[aria-controls="left-navigation-sidebar"]');
      if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
      await page.getByRole('navigation', { name: 'Menu principal Dept achat' }).getByRole('button', { name: 'Fournisseurs & Sourcing', exact: true }).last().click();
    } },
  ],
};
