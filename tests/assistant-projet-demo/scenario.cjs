// Scénario de non-régression de la logique métier de entrees/assistant-projet-demo (démo d'Assistant Projet,
// fichier HTML autonome : données d'exemple, point du jour, actions, notes, leçons, recherche, paramètres).
//
// Sélecteurs stables seulement :
//   - ids lus par le script (#asuser, #restart, #nav, #main, #hero, #askform, #chatform, #chatq, #log, #toast,
//     #note-panel, #nt, #np, #nr, #note-err, #synth, #lessons, #pdocs, #pdoc-q, #pdoc-go, #doc-open, #doc-name,
//     #doc-content, #doc-add, #settings, #or-key, #save-settings, #k-q, #k-go, #intake, #useex, #prepare,
//     #plan, #create, #tour-close, #tour-next) et ids produits par la logique (card-<id du point>, row-<id de tâche>) ;
//   - attributs data-* lus par le gestionnaire d'événements (data-go, data-q, data-item, data-undo, data-later,
//     data-act, data-note, data-rate, data-n, data-savenote, data-validate, data-reassign, data-due, data-tab) ;
//   - textes produits par la logique (résumés, toasts, messages d'erreur, réponses préparées).
// Jamais de classes ni de balises de mise en forme (une refonte peut changer <table> en liste).
//
// La démo n'a qu'une URL : toutes les vues (Aujourd'hui, projets, leçons, nouveau projet, paramètres)
// sont des états du script, sans route. `pages` ne contient donc que « / » ; les vues sont dans `etats`.

const net = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function texte(page, sel) { return net(await page.locator(sel).first().innerText()); }
async function toast(page) { return net(await page.locator('#toast').textContent()); }
async function aller(page, vue) { await page.locator(`#nav [data-go="${vue}"]`).click(); }
async function masquerVisite(page) { if (await page.locator('#tour-close').count()) await page.locator('#tour-close').click(); }
// Identifiants des points du jour affichés (ids produits par brief()), sans le numéro de tâche
// (il dépend du compteur uid, qui continue après « Recommencer la démo »).
async function points(page) {
  return page.locator('[id^="card-"]').evaluateAll((els) => els.map((e) => e.id.replace(/^card-/, '').replace(/:t\d+$/, ':tâche')));
}
async function phraseDuJour(page) {
  const t = net(await page.locator('#hero').innerText());
  return (t.match(/(\d+ points? à traiter aujourd'hui, \d+ à surveiller\.|Rien d'urgent\.[^.]*\.|Vous avez traité tous les points du jour\.|Rien ne demande votre attention aujourd'hui\.)/) || [null])[0];
}
module.exports = {
  description: "Démo Assistant Projet : point du jour et résolution (je m'en occupe, nouvelle date, réassignation, plus tard, annuler), "
    + "voir comme et droits de validation, note / évaluation / validation, leçons apprises, assistant (réponses préparées), "
    + "recherche dans les documents du projet et la base métier, ajout de document, contrôle de la clé « sk-or- », "
    + "nouveau projet depuis un brief, recommencer la démo",

  async scenario(page) {
    const obs = {};
    await masquerVisite(page);

    // ---------------------------------------------------------------- 1. Point du jour initial
    obs.salutation = net(await page.locator('#hero h1').innerText());
    obs.phraseInitiale = await phraseDuJour(page);
    obs.pointsInitiaux = await points(page);
    obs.navInitiale = await page.locator('#nav [data-go]').evaluateAll((els) => els.map((e) => e.dataset.go));

    // ---------------------------------------------------------------- 2. « Je m'en occupe » puis « Annuler »
    const bloque = page.locator('[id^="card-blocked"]');
    await bloque.locator('[data-q="take"]').click();
    obs.prendreResume = net(await bloque.innerText()).includes("Vous reprenez « Configurer le nom de domaine et le SSL », passée En cours.");
    obs.prendreAnnulable = await bloque.locator('[data-undo]').count();
    obs.prendrePhrase = await phraseDuJour(page);
    obs.prendrePoints = await points(page);
    await bloque.locator('[data-undo]').click();
    obs.annulerToast = await toast(page);
    obs.annulerPoints = await points(page);
    obs.annulerBoutonPrendre = await bloque.locator('[data-q="take"]').count();

    // ---------------------------------------------------------------- 3. Nouvelle date puis « Annuler »
    await bloque.locator('[data-q="date"]').click();
    const champDate = bloque.locator('[data-due]');
    obs.dateMin = await champDate.getAttribute('min');
    await champDate.fill('2026-11-09');
    await bloque.locator('[data-q="setdate"]').click();
    obs.dateResume = net(await bloque.innerText()).includes("Échéance de « Configurer le nom de domaine et le SSL » passée au 09/11. L'écart avec le plan de référence reste visible.");
    obs.datePoints = await points(page);
    await bloque.locator('[data-undo]').click();

    // ---------------------------------------------------------------- 4. Réassignation depuis la carte « Surcharge »
    const surcharge = page.locator('[id="card-load:Sami"]');
    await surcharge.locator('[data-q="open"]').click();
    const listes = surcharge.locator('select[data-reassign]');
    obs.reassignNombre = await listes.count();
    obs.reassignOptions = await listes.first().locator('option').evaluateAll((os) => os.map((o) => o.value));
    await listes.nth(1).selectOption('Zaki');
    obs.reassignResume = net(await surcharge.innerText()).includes('« Intégrer le formulaire de contact » est confiée à Zaki.');
    obs.reassignPoints = await points(page);
    await surcharge.locator('[data-undo]').click();

    // ---------------------------------------------------------------- 5. « Plus tard » et « Tout réafficher »
    await page.locator('[id^="card-deliv"] [data-later]').click();
    obs.plusTardToast = await toast(page);
    obs.plusTardPoints = await points(page);
    await page.locator('#unhide').click();
    obs.reafficherPoints = await points(page);

    // ---------------------------------------------------------------- 6. Voir comme Sami : droits
    await page.locator('#asuser').selectOption('Sami');
    obs.voirCommeToast = await toast(page);
    obs.voirCommeSalutation = net(await page.locator('#hero h1').innerText());
    obs.voirCommeBoutonsBloque = await page.locator('[id^="card-blocked"] [data-q]').evaluateAll((bs) => bs.map((b) => b.dataset.q));
    await aller(page, 'crm');
    obs.samiValidation = await page.locator('input[data-validate]').evaluateAll((is) => is.map((i) => ({ coche: i.checked, desactive: i.disabled })));
    // Une note qu'il ne peut pas modifier (tâche d'Inès) : champs en lecture seule, pas de bouton d'enregistrement.
    await page.locator('[id^="row-"]').filter({ hasText: "Inventorier les champs de l'ancien CRM" }).locator('[data-note]').click();
    obs.samiNoteLectureSeule = { type: await page.locator('#nt').isDisabled(), bouton: await page.locator('#note-panel [data-savenote]').count() };
    await page.locator('#note-panel [data-note]').click();
    await aller(page, 'parametres');
    obs.samiParametres = { enregistrer: await page.locator('#save-settings').isDisabled(), cle: await page.locator('#or-key').isDisabled() };
    obs.samiParametresLectureSeule = (await texte(page, '#settings')).includes('Lecture seule : seul un chef de projet peut modifier ces paramètres.');
    await page.locator('#asuser').selectOption('Zaki');

    // ---------------------------------------------------------------- 7. Validation par le chef de projet
    await aller(page, 'crm');
    obs.zakiValidation = await page.locator('input[data-validate]').evaluateAll((is) => is.map((i) => ({ coche: i.checked, desactive: i.disabled })));
    await page.locator('[id^="row-"]').filter({ hasText: 'Exporter les contacts' }).locator('input[data-validate]').check();
    obs.validerToast = await toast(page);

    // ---------------------------------------------------------------- 8. Note : refus, ajout, validation trop tôt, évaluation, validation
    await aller(page, 'site');
    await page.locator('[id^="row-"]').filter({ hasText: 'Rédiger les textes des pages services' }).locator('[data-note]').click();
    obs.notePanneau = await page.locator('#note-panel').count();
    obs.noteTypes = await page.locator('#nt option').evaluateAll((os) => os.map((o) => o.value));
    await page.locator('#np').fill('abc');
    await page.locator('#note-panel [data-savenote]').click();
    obs.noteRefus = net(await page.locator('#note-err').textContent());
    await page.locator('#nt').selectOption('information_manquante');
    await page.locator('#np').fill("Les tarifs des services n'étaient pas arrêtés par la direction.");
    await page.locator('#nr').fill('Liste des informations demandée au cadrage.');
    await page.locator('#note-panel [data-savenote]').click();
    obs.noteAjoutToast = await toast(page);
    const caseNote = page.locator('#note-panel input[data-validate]');
    await caseNote.click();
    obs.validationTropTotToast = await toast(page);
    obs.validationTropTotCoche = await caseNote.isChecked();
    await page.locator('#note-panel [data-rate][data-n="4"]').click();
    obs.evaluationToast = await toast(page);
    await page.locator('#note-panel input[data-validate]').click();
    obs.validationToast = await toast(page);
    obs.noteResume = (await texte(page, '#note-panel')).match(/Note de \S+ · [^·]+ · [^·]+?(?= Enregistrer| Ajouter|$)/)?.[0] || null;

    // ---------------------------------------------------------------- 9. Leçons apprises
    await aller(page, 'lessons');
    const lecons0 = await texte(page, '#lessons');
    obs.leconsNotesValidees = Number((lecons0.match(/Notes validées (\d+)/) || [])[1]);
    await page.locator('#synth').click();
    await page.waitForFunction(() => /poids \d/.test(document.querySelector('#lessons')?.innerText || ''), null, { timeout: 5000 });
    const lecons = await texte(page, '#lessons');
    obs.lecons = [...lecons.matchAll(/poids ([\d.]+)\/5 ([^]+?) Problème type/g)].map((m) => `${m[2]} · ${m[1]}`);
    obs.leconFaiblePoids = lecons.includes('(leçon de faible poids, à confirmer)');

    // ---------------------------------------------------------------- 10. Recherche dans les documents du projet, ajout de document
    await aller(page, 'site');
    await page.locator('[data-tab="docs"]').click();
    await page.locator('#pdoc-q').fill('qui détient les accès au domaine ?');
    await page.locator('#pdoc-go').click();
    obs.rechercheProjet = [...(await texte(page, '#pdocs')).matchAll(/rag-client\/[\w./-]+\.md · pertinence [\d.]+/g)].map((m) => m[0]);
    await page.locator('#doc-open').click();
    await page.locator('#doc-name').fill('');
    await page.locator('#doc-add').click();
    obs.docRefus = net(await page.locator('#doc-err').textContent());
    await page.locator('#doc-name').fill('Compte rendu du 5 novembre');
    await page.locator('#doc-content').fill('Le client a transmis les accès au registrar le 5 novembre.');
    await page.locator('#doc-add').click();
    obs.docAjoutToast = await toast(page);
    await page.locator('[data-tab="tasks"]').click();

    // ---------------------------------------------------------------- 11. Assistant (réponses préparées)
    await page.locator('#chatq').fill('Qui détient les accès au domaine ?');
    await page.locator('#chatform').evaluate((f) => f.requestSubmit());
    await page.waitForFunction(() => { const l = document.querySelector('#log'); return l && /source :/.test(l.innerText) && !/Je réfléchis/.test(l.innerText); });
    obs.chatSource = ((await texte(page, '#log')).match(/\(source : [^)]+\)/) || [null])[0];
    await page.locator('[data-say="Qu\'est-ce qui bloque ?"]').click();
    await page.waitForFunction(() => /Bloqué : /.test(document.querySelector('#log')?.innerText || '') && !/Je réfléchis/.test(document.querySelector('#log').innerText));
    obs.chatBloque = ((await texte(page, '#log')).match(/Bloqué : [^\n]+?\)/) || [null])[0];

    // Depuis le point du jour : « Ou demander à l'assistant » puis une option proposée.
    await aller(page, 'today');
    await page.locator('[id^="card-blocked"] [data-act]').click();
    await page.waitForSelector('#log [data-act="postpone"]');
    obs.assistantVue = await page.locator('#nav [aria-current="page"]').getAttribute('data-go');
    await page.locator('#log [data-act="postpone"]').click();
    await page.waitForFunction(() => /✓ Échéance : 06\/11/.test(document.querySelector('#log')?.innerText || ''));
    obs.assistantFait = ((await texte(page, '#log')).match(/✓ Échéance : [^\n]+?\)/) || [null])[0];

    // ---------------------------------------------------------------- 12. Base métier et clé OpenRouter (Paramètres)
    await aller(page, 'parametres');
    await page.locator('#k-q').fill('quand escalader au PMO');
    await page.locator('#k-go').click();
    obs.rechercheMetier = [...(await texte(page, '#settings')).matchAll(/rag-metier\/[\w./-]+\.md · pertinence [\d.]+/g)].map((m) => m[0]);
    await page.locator('#or-key').fill('abc123');
    await page.locator('#save-settings').click();
    obs.cleRefusee = (await texte(page, '#settings')).includes('Une clé OpenRouter commence par « sk-or- » (à créer sur openrouter.ai/keys).');
    obs.cleChampVide = await page.locator('#or-key').inputValue();
    await page.locator('#or-key').fill('sk-or-v1-demo-0000000000wxyz');
    await page.locator('#save-settings').click();
    const reglages = await texte(page, '#settings');
    obs.cleAcceptee = reglages.includes('Paramètres enregistrés') && reglages.includes('se termine par …wxyz');
    await page.locator('#test-conn').click();
    obs.testConnexion = (await texte(page, '#settings')).includes('Démo : test simulé avec anthropic/claude-opus-5.5.');

    // ---------------------------------------------------------------- 13. Nouveau projet depuis un brief
    await aller(page, 'new');
    obs.preparerDesactive = await page.locator('#prepare').isDisabled();
    await page.locator('#useex').click();
    obs.preparerActif = !(await page.locator('#prepare').isDisabled());
    await page.locator('#prepare').click();
    await page.waitForSelector('#plan', { timeout: 5000 });
    obs.planResume = ((await texte(page, '#plan')).match(/Plan \d+ tâches[^A-Z]*?responsable/) || [null])[0];
    obs.planNom = await page.locator('#dname').inputValue();
    obs.planQuestions = await page.locator('#questions li').evaluateAll((ls) => ls.map((l) => l.textContent.trim()));
    obs.planBoutonCreer = net(await page.locator('#create').innerText());
    await page.locator('#create').click();
    obs.creationToast = await toast(page);
    obs.creationNav = await page.locator('#nav [data-go]').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    obs.creationTaches = await page.locator('[id^="row-"]').count();

    // ---------------------------------------------------------------- 14. Recommencer la démo
    await page.locator('#restart').click();
    obs.recommencerUtilisateur = await page.locator('#asuser').inputValue();
    obs.recommencerNav = await page.locator('#nav [data-go]').evaluateAll((els) => els.map((e) => e.dataset.go));
    obs.recommencerPoints = await points(page);
    obs.recommencerVisite = await page.locator('#tour-next').count();
    await aller(page, 'crm');
    obs.recommencerNoteSami = (await page.locator('[id^="row-"]').filter({ hasText: 'Exporter les contacts' }).locator('input[data-validate]').isChecked());

    return obs;
  },

  // Parcours critiques, écrits en clair, vérifiés sur l'original ET sur la refonte.
  attentes: {
    salutation: 'Bonjour Zaki.',
    phraseInitiale: "1 point à traiter aujourd'hui, 2 à surveiller.",
    pointsInitiaux: ['blocked:tâche', 'load:Sami', 'deliv:siteSite en ligne'],
    prendreResume: (v) => v === true || "« Je m'en occupe » doit régler la carte avec le résumé de la logique",
    prendreAnnulable: 1,
    prendrePhrase: (v) => v === 'Vous avez traité tous les points du jour.' || /0 point/.test(v || '') || /Rien d'urgent/.test(v || '') || 'après « Je m\'en occupe », plus aucun point urgent ouvert',
    prendrePoints: (v) => v.includes('load:Zaki') || 'reprendre la tâche doit faire apparaître la surcharge de Zaki (4 tâches)',
    annulerToast: 'Annulé.',
    annulerPoints: ['blocked:tâche', 'load:Sami', 'deliv:siteSite en ligne'],
    annulerBoutonPrendre: 1,
    dateMin: '2026-11-02',
    dateResume: (v) => v === true || 'la nouvelle date doit être appliquée avec le résumé de la logique',
    datePoints: ['blocked:tâche', 'load:Sami', 'deliv:siteSite en ligne'], // une tâche bloquée reste « Bloqué » (pas de glissement) : la carte réglée reste affichée
    reassignNombre: 4,
    reassignOptions: ['', 'Zaki', 'Sami', 'Léa', 'Inès'],
    reassignResume: (v) => v === true || 'la réassignation doit régler la carte « Surcharge »',
    reassignPoints: (v) => v.includes('load:Zaki') || 'confier une tâche à Zaki doit faire apparaître sa surcharge (4 tâches)',
    plusTardToast: "Masqué jusqu'à demain.",
    plusTardPoints: (v) => !v.some((x) => x.startsWith('deliv:')) || '« Plus tard » doit masquer la carte',
    reafficherPoints: (v) => v.some((x) => x.startsWith('deliv:')) || '« Tout réafficher » doit faire revenir la carte',
    voirCommeToast: 'Vous voyez l\'outil comme Sami.',
    voirCommeSalutation: 'Bonjour Sami.',
    voirCommeBoutonsBloque: (v) => !v.includes('take') && !v.includes('nudge') || 'Sami, responsable de la tâche, ne peut ni la reprendre ni se relancer',
    samiValidation: (v) => (v.length > 0 && v.every((x) => x.desactive)) || 'la validation est réservée au chef de projet : toutes les cases désactivées pour Sami',
    samiNoteLectureSeule: { type: true, bouton: 0 },
    samiParametres: { enregistrer: true, cle: true },
    samiParametresLectureSeule: true,
    zakiValidation: (v) => (v.length === 2 && v.every((x) => !x.desactive) && v.filter((x) => x.coche).length === 1) || 'Zaki, chef de projet : 2 cases actives sur le CRM, 1 note déjà validée',
    validerToast: 'Note validée : elle comptera dans les leçons apprises.',
    notePanneau: 1,
    noteTypes: ['dependance_externe', 'sous_estimation', 'information_manquante', 'changement_perimetre', 'surcharge', 'probleme_technique', 'autre'],
    noteRefus: "Décrivez le problème en quelques mots (5 caractères minimum) dans « Problème : que s'est-il passé ? ».",
    noteAjoutToast: 'Note ajoutée. Étape suivante : évaluez-la de 1 à 5 avec les étoiles.',
    validationTropTotToast: 'Donnez d\'abord une évaluation de 1 à 5 avec les étoiles, puis cochez « Validé ».',
    validationTropTotCoche: false,
    evaluationToast: 'Évaluée 4/5.',
    validationToast: 'Note validée : elle comptera dans les leçons apprises.',
    leconsNotesValidees: 4,
    lecons: (v) => v.length === 4 || 'quatre leçons attendues (une par type de problème validé)',
    leconFaiblePoids: true,
    rechercheProjet: (v) => (v.length > 0 && v[0].startsWith('rag-client/lancement-du-site-web/')) || 'la recherche reste dans le dossier du projet',
    docRefus: 'Donnez un nom au document.',
    docAjoutToast: (v) => /^Document ajouté : rag-client\/lancement-du-site-web\/compte-rendu-du-5-novembre\.md/.test(v) || 'document ajouté au dossier du projet',
    chatSource: (v) => /rag-client\/lancement-du-site-web\//.test(v || '') || 'la réponse cite un document du projet',
    chatBloque: (v) => /Configurer le nom de domaine et le SSL/.test(v || '') || "« Qu'est-ce qui bloque ? » cite la tâche bloquée",
    assistantVue: 'site',
    assistantFait: '✓ Échéance : 06/11 (prévu 04/11)',
    rechercheMetier: (v) => (v.length > 0 && v.every((x) => x.startsWith('rag-metier/'))) || 'la recherche métier cite rag-metier/',
    cleRefusee: true,
    cleChampVide: '',
    cleAcceptee: true,
    testConnexion: true,
    preparerDesactive: true,
    preparerActif: true,
    planNom: 'Déménagement des bureaux',
    planBoutonCreer: 'Créer le projet et figer le plan (10 tâches)',
    creationToast: 'Projet créé : 10 tâches, plan de référence figé.',
    creationNav: (v) => v.some((x) => x.includes('Déménagement des bureaux')) || 'le nouveau projet apparaît dans la navigation',
    creationTaches: 10,
    recommencerUtilisateur: 'Zaki',
    recommencerNav: ['today', 'site', 'crm', 'lessons', 'new', 'parametres'],
    recommencerPoints: ['blocked:tâche', 'load:Sami', 'deliv:siteSite en ligne'],
    recommencerVisite: 1,
    recommencerNoteSami: false,
    dialogues: (d) => d.length === 0 || 'aucune boîte de dialogue attendue',
  },

  // La démo n'a qu'une URL (vues internes au script).
  pages: ['/'],

  // États à capturer (outils/interactions.cjs), en mobile et en bureau.
  etats: [
    { nom: 'point-resolu', async action(page) {
      await masquerVisite(page);
      await page.locator('[id^="card-blocked"] [data-q="take"]').click();
      await page.locator('[id^="card-blocked"]').scrollIntoViewIfNeeded();
    } },
    { nom: 'nouvelle-date', async action(page) {
      await masquerVisite(page);
      await page.locator('[id^="card-blocked"] [data-q="date"]').click();
      await page.locator('[id^="card-blocked"] [data-due]').scrollIntoViewIfNeeded();
    } },
    { nom: 'reequilibrage', async action(page) {
      await masquerVisite(page);
      await page.locator('[id="card-load:Sami"] [data-q="open"]').click();
      await page.locator('[id="card-load:Sami"]').scrollIntoViewIfNeeded();
    } },
    { nom: 'projet-assistant', async action(page) {
      await masquerVisite(page);
      await page.locator('[id^="card-blocked"] [data-act]').click();
      await page.waitForSelector('#log [data-act="postpone"]');
    } },
    { nom: 'panneau-note', async action(page) {
      await masquerVisite(page);
      await page.locator('#nav [data-go="crm"]').click();
      await page.locator('[id^="row-"]').filter({ hasText: 'Exporter les contacts' }).locator('[data-note]').click();
      await page.locator('#note-panel').scrollIntoViewIfNeeded();
    } },
    { nom: 'voir-comme-sami', async action(page) {
      await masquerVisite(page);
      await page.locator('#asuser').selectOption('Sami');
      await page.locator('#nav [data-go="crm"]').click();
    } },
    { nom: 'lecons', async action(page) {
      await masquerVisite(page);
      await page.locator('#nav [data-go="lessons"]').click();
      await page.locator('#synth').click();
      await page.waitForFunction(() => /poids \d/.test(document.querySelector('#lessons')?.innerText || ''));
    } },
    { nom: 'nouveau-projet-plan', async action(page) {
      await masquerVisite(page);
      await page.locator('#nav [data-go="new"]').click();
      await page.locator('#useex').click();
      await page.locator('#prepare').click();
      await page.waitForSelector('#plan');
    } },
    { nom: 'cle-refusee', async action(page) {
      await masquerVisite(page);
      await page.locator('#nav [data-go="parametres"]').click();
      await page.locator('#or-key').fill('abc123');
      await page.locator('#save-settings').click();
      await page.locator('#save-settings').scrollIntoViewIfNeeded();
    } },
  ],
};
