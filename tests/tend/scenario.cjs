// Scénario de non-régression de la logique métier de Tend (build Vite minifié, application à routes en hash).
// L'application calcule tout d'après l'heure (flux du jour, horloge, « Good morning ») : on fige l'horloge
// à lundi 23 novembre 2026, 10 h 30, puis on recharge. Les données sont alors déterministes (graine fixe).
// Sélecteurs stables seulement : ids (#btn-theme, #finder, #finder-q, #modal, #clock-time), attributs de
// données lus par le script (data-route, data-view, data-lane, data-lane-n, data-step, data-key, data-act,
// data-stat, data-count), name des champs, rôles ARIA (role="status", role="option"). Jamais de classes.
const HEURE = '2026-11-23T10:30:00';
const ROUTES = ['today', 'inbox', 'patients', 'schedule', 'campaigns', 'reports', 'settings'];

// Avance l'horloge figée, puis laisse au navigateur un court temps réel (requestIdleCallback, rendu).
async function avancer(page, ms) { await page.clock.runFor(ms); await page.waitForTimeout(150); }

// L'état est enregistré en différé : on attend qu'il soit écrit (jusqu'à 10 relevés).
async function etatStocke(page, predicat = () => true) {
  let s = null;
  for (let i = 0; i < 10; i++) {
    s = await page.evaluate(() => { const v = localStorage.getItem('tend:v1'); return v ? JSON.parse(v) : null; });
    if (s && predicat(s)) return s;
    await avancer(page, 500);
  }
  return s;
}

async function statut(page, id, attendu) {
  const s = await etatStocke(page, (e) => !attendu || (e.appointments.find((a) => a.id === id) || {}).status === attendu);
  return s ? (s.appointments.find((a) => a.id === id) || {}).status : null;
}

const toast = (page) => page.evaluate(() => (document.querySelector('[role="status"][aria-live] span:nth-child(2)') || document.querySelector('[role="status"][aria-live]')).textContent.trim());
const voie = (page, cle) => page.evaluate((k) => { const c = document.querySelector(`[data-key="${k}"]`); return c ? c.closest('[data-lane]').dataset.lane : 'absent'; }, cle);
const compteurs = (page) => page.$$eval('[data-lane-n]', (e) => Object.fromEntries(e.map((x) => [x.dataset.laneN, Number(x.textContent.trim())])));

module.exports = {
  description: 'Tend : navigation entre les 7 vues, thème clair/sombre, flux patients (appeler, terminer, annuler), recherche ⌘K, rappels WhatsApp, nouveau rendez-vous (refusé puis accepté)',

  // Écran de départ et vues capturées par les outils (captures, accessibilité, interactions).
  pages: ['/#/today', '/#/inbox', '/#/patients', '/#/schedule', '/#/campaigns', '/#/reports', '/#/settings'],

  async scenario(page) {
    const obs = {};
    // Horloge figée, état local vidé, écran de départ #/today.
    await page.clock.install({ time: new Date(HEURE) });
    await page.evaluate(() => { localStorage.clear(); location.hash = '#/today'; });
    await page.reload({ waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    await avancer(page, 3000);

    // 1. Tableau du jour à 10 h 30.
    obs.horloge = (await page.textContent('#clock-time')).trim();
    obs.voies = await compteurs(page);
    obs.indicateurs = await page.$$eval('[data-stat]', (e) => Object.fromEntries(e.map((x) => [x.dataset.stat, x.querySelector('[data-count]').dataset.count])));
    obs.actionsEnTete = await page.$$eval('[data-view="today"] [data-act]', (e) => [...new Set(e.map((x) => x.dataset.act))].sort());

    // 2. « Finish » d'un patient en consultation : il passe en « vu », un toast propose d'annuler.
    obs.finishAvant = await voie(page, 'a4780');
    await page.click('[data-step="a4780"]');
    await avancer(page, 1500);
    obs.finishApres = { voie: await voie(page, 'a4780'), statut: await statut(page, 'a4780', 'done'), toast: await toast(page), voies: await compteurs(page) };
    // Annuler remet le patient en consultation.
    await page.click('[role="status"] button');
    await avancer(page, 1500);
    obs.annulation = { voie: await voie(page, 'a4780'), statut: await statut(page, 'a4780', 'in-consult') };

    // 3. « Call in » d'un patient en salle d'attente : il passe en consultation.
    await page.click('[data-step="a4796"]');
    await avancer(page, 1500);
    obs.appel = { voie: await voie(page, 'a4796'), statut: await statut(page, 'a4796', 'in-consult'), toast: await toast(page) };

    // 4. Rappels WhatsApp de demain.
    await page.click('[data-act="remind-all"]');
    await avancer(page, 1200);
    obs.rappels = await toast(page);

    // 5. Nouveau rendez-vous : refusé sans heure, refusé sur un conflit, accepté sur un créneau libre.
    await page.click('[data-act="new-appt"]');
    await avancer(page, 1200);
    obs.champsRendezVous = await page.$$eval('#modal [name]', (e) => e.map((x) => x.name).sort());
    await page.fill('#modal [name="time"]', '');
    await page.click('#modal button[type="submit"]');
    await avancer(page, 800);
    const texteModal = () => page.$eval('#modal', (d) => d.textContent.replace(/\s+/g, ' '));
    obs.rdvSansHeure = { ouvert: await page.evaluate(() => document.getElementById('modal').open), message: (await texteModal()).includes('Time is required.') };
    await page.fill('#modal [name="time"]', '14:00');
    await page.click('#modal button[type="submit"]');
    await avancer(page, 800);
    obs.rdvConflit = { ouvert: await page.evaluate(() => document.getElementById('modal').open), message: /already has .* Pick another time\./.test(await texteModal()) };
    const avantNb = ((await etatStocke(page)) || { appointments: [] }).appointments.length;
    await page.fill('#modal [name="time"]', '07:05');
    await page.fill('#modal [name="reason"]', 'Contrôle scénario');
    await page.click('#modal button[type="submit"]');
    await avancer(page, 2000);
    const apres = await etatStocke(page, (e) => e.appointments.some((a) => a.reason === 'Contrôle scénario'));
    const cree = apres.appointments.find((a) => a.reason === 'Contrôle scénario');
    obs.rdvAccepte = {
      ouvert: await page.evaluate(() => document.getElementById('modal').open),
      ajoutes: apres.appointments.length - (avantNb || apres.appointments.length - 1),
      cree: cree ? { patientId: cree.patientId, staffId: cree.staffId, mins: cree.mins, type: cree.type } : null,
      toast: await toast(page),
    };

    // 6. Thème : clair → sombre, mémorisé, libellé du bouton mis à jour.
    obs.themeAvant = await page.getAttribute('html', 'data-theme');
    await page.click('#btn-theme');
    await avancer(page, 800);
    obs.themeApres = { theme: await page.getAttribute('html', 'data-theme'), memorise: await page.evaluate(() => localStorage.getItem('tend:theme')), libelle: await page.getAttribute('#btn-theme', 'aria-label') };

    // 7. Recherche ⌘K (Ctrl+K) : ouverture, résultats, Entrée ouvre le dossier patient.
    await page.keyboard.press('Control+k');
    await avancer(page, 500);
    obs.rechercheOuverte = await page.evaluate(() => document.getElementById('finder').open);
    await page.fill('#finder-q', 'Noah');
    await avancer(page, 500);
    obs.rechercheResultats = await page.$$eval('#finder-list [role="option"]', (e) => e.slice(0, 3).map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
    await page.keyboard.press('Enter');
    await avancer(page, 1000);
    obs.rechercheEntree = { hash: new URL(page.url()).hash, fermee: !(await page.evaluate(() => document.getElementById('finder').open)) };

    // 8. Navigation : chaque lien de la barre latérale ouvre sa vue, met à jour l'URL, le titre et aria-current.
    obs.navigation = {};
    for (const r of [...ROUTES.slice(1), 'today']) {
      await page.click(`nav a[data-route="${r}"]`);
      // Les vues sont des modules chargés à la demande : on attend que la vue soit affichée (jusqu'à 6 s).
      for (let i = 0; i < 12; i++) {
        await avancer(page, 500);
        if (await page.evaluate((r) => !document.querySelector(`[data-view="${r}"]`).hidden, r)) break;
      }
      obs.navigation[r] = await page.evaluate((r) => ({
        hash: location.hash,
        vueVisible: !document.querySelector(`[data-view="${r}"]`).hidden,
        autresMasquees: [...document.querySelectorAll('[data-view]')].filter((v) => v.dataset.view !== r).every((v) => v.hidden),
        courant: document.querySelector(`nav a[data-route="${r}"]`).getAttribute('aria-current'),
        titre: document.title,
      }), r);
    }
    return obs;
  },

  // États à capturer pour la relecture (outils/interactions.cjs).
  etats: [
    { nom: 'recherche-ouverte', async action(page) { await page.click('#btn-find'); await page.fill('#finder-q', 'Noah'); await page.waitForTimeout(400); } },
    { nom: 'nouveau-rdv', async action(page) { await page.click('[data-act="new-appt"]'); await page.waitForTimeout(600); } },
    { nom: 'theme-sombre', async action(page) { await page.click('#btn-theme'); await page.waitForTimeout(600); } },
  ],

  // Parcours critiques, vérifiés sur l'original ET sur la refonte.
  attentes: {
    horloge: '10:30 AM',
    // Le flux du jour se répartit en quatre colonnes non vides à 10 h 30.
    voies: (v) => (v.upcoming > 0 && v.arrived > 0 && v['in-consult'] > 0 && v.done > 0) || 'les quatre colonnes du flux doivent être peuplées',
    indicateurs: (v) => ['total', 'waiting', 'unread', 'ns'].every((k) => k in v) || 'quatre indicateurs attendus',
    actionsEnTete: ['new-appt', 'remind-all'],
    finishAvant: 'in-consult',
    finishApres: (v, o) => (v.voie === 'done' && v.statut === 'done' && /seen$/.test(v.toast) && v.voies['in-consult'] === o.voies['in-consult'] - 1 && v.voies.done === o.voies.done + 1)
      || '« Finish » doit passer le patient en « vu », décrémenter « en consultation » et l’annoncer',
    annulation: { voie: 'in-consult', statut: 'in-consult' },
    appel: (v) => (v.voie === 'in-consult' && v.statut === 'in-consult' && /is with/.test(v.toast)) || '« Call in » doit passer le patient en consultation',
    rappels: (v) => /^Sending \d+ WhatsApp reminders/.test(v) || 'les rappels doivent partir et être annoncés',
    champsRendezVous: ['date', 'notify', 'patient', 'reason', 'source', 'staff', 'time', 'type'],
    rdvSansHeure: { ouvert: true, message: true },
    rdvConflit: { ouvert: true, message: true },
    rdvAccepte: (v) => (!v.ouvert && v.ajoutes === 1 && !!v.cree && !!v.cree.patientId && /booked/.test(v.toast)) || 'un rendez-vous valide doit être créé et la fenêtre fermée',
    themeAvant: 'light',
    themeApres: { theme: 'dark', memorise: '"dark"', libelle: 'Switch to light theme' },
    rechercheOuverte: true,
    rechercheResultats: (v) => (v.length === 3 && v.every((t) => /Noah/.test(t))) || 'la recherche « Noah » doit lister des patients nommés Noah',
    rechercheEntree: { hash: '#/patients/noah-bennett', fermee: true },
    navigation: (v) => Object.entries(v).every(([r, x]) => x.hash === `#/${r}` && x.vueVisible && x.autresMasquees && x.courant === 'page' && x.titre.endsWith('· Tend'))
      || 'chaque lien doit ouvrir sa vue seule, avec URL, titre et aria-current',
  },
};
