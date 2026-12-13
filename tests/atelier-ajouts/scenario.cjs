// Fonctions AJOUTÉES par la refonte de l'Atelier (absentes de entrees/atelier, donc hors du scénario de
// non-régression tests/atelier/scenario.cjs, qui reste inchangé et doit rester « identique »).
// Se joue avec outils/logique.cjs sur deux variantes (ou variante et sortie) :
//   node outils/logique.cjs atelier-ajouts --url-avant <variante A> --url-apres <variante B ou sortie> --sans-ecriture
// Vérifie : 1) le bouton « Aperçu navigateur » (désactivé avec sa raison, puis actif) ; 2) la page Démo
// plein écran dans l'onglet nommé « mondev-demo » (bannière Retour + Démo + projet + modèle, iframe
// sandbox="allow-scripts" sans allow-same-origin, un seul onglet, Retour ferme l'onglet) ;
// 3) changer de modèle d'aperçu efface le précédent (iframe neuve, une seule, modèle actif marqué).
const { repondre } = require('../atelier/bouchons.cjs');

module.exports = {
  description: 'Atelier, ajouts de la refonte : Aperçu navigateur (onglet Démo) et effacement du prototype au changement de modèle',
  async scenario(page) {
    const obs = {};
    const lectures = [];
    const posts = [];
    await page.route('**/api/**', async (route) => {
      const req = route.request(); const u = new URL(req.url()); const chemin = u.pathname + u.search;
      if (req.method() === 'POST') posts.push(chemin); else if (!/^\/api\/(turns|credit)$/.test(u.pathname)) lectures.push(chemin);
      const r = repondre('termine', req.method(), chemin, req.postData()) || { status: 404, body: { error: 'not_found' } };
      await route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(r.body) });
    });
    await page.goto(new URL(page.url()).origin + '/?etat=termine#/atelier', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    const plein = page.getByRole('button', { name: 'Aperçu navigateur' });
    const etatPlein = async () => ({ actif: await plein.isEnabled(), raison: await page.locator('#at-plein-raison').textContent() });

    // 1. Sans projet ouvert, puis projet sans page construite : désactivé, raison visible.
    obs.sansProjet = await etatPlein();
    await page.getByRole('button', { name: 'Voir les fichiers' }).click();
    await page.getByRole('button', { name: 'src/factures.js' }).waitFor();
    obs.sansPage = await etatPlein();

    // 2. Projet construit : actif. Aperçu, puis changement de modèle A → B : une seule iframe, neuve à chaque fois.
    await page.getByText('Infolettre hebdomadaire', { exact: true }).first().click();
    await page.getByRole('button', { name: 'index.html' }).waitFor();
    obs.projetConstruit = await etatPlein();
    await page.getByRole('tab', { name: 'Aperçu' }).click();
    await page.waitForFunction(() => { const f = document.querySelector('#app iframe'); return f && f.srcdoc.includes('<h1>Infolettre hebdomadaire</h1>'); });
    const changer = async (nom, marque) => {
      await page.evaluate(() => { const f = document.querySelector('#app iframe'); if (f) f.dataset.ancien = '1'; });
      await page.getByRole('button', { name: nom, exact: true }).click();
      await page.waitForFunction((m) => { const f = document.querySelector('#app iframe'); return f && f.srcdoc.includes(m); }, marque);
      return page.evaluate((n) => ({
        iframes: document.querySelectorAll('#app iframe').length,
        ancienneEffacee: !document.querySelector('#app iframe[data-ancien]'),
        sandbox: document.querySelector('#app iframe').getAttribute('sandbox'),
        actif: [...document.querySelectorAll('#app [aria-pressed="true"]')].map((b) => b.textContent.trim()).filter((t) => t === n),
      }), nom);
    };
    obs.modeleA = await changer('A', 'modèle A');
    obs.modeleB = await changer('B', 'modèle B');

    // 3. Aperçu navigateur : onglet nommé, bannière Démo, iframe isolée, modèle B respecté.
    const [demo] = await Promise.all([page.waitForEvent('popup'), plein.click()]);
    await demo.waitForFunction(() => { const f = document.querySelector('iframe'); return f && f.srcdoc.includes('modèle B'); });
    const lireDemo = () => demo.evaluate(() => ({
      nom: window.name,
      retour: !!document.querySelector('button#retour') && document.querySelector('button#retour').textContent.trim(),
      etiquette: (document.querySelector('.demo') || {}).textContent,
      quoi: document.getElementById('quoi').textContent.replace(/\s+/g, ' ').trim(),
      iframes: document.querySelectorAll('iframe').length,
      sandbox: document.querySelector('iframe').getAttribute('sandbox'),
      modeles: [...document.querySelectorAll('#modeles button')].map((b) => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? ' ✓' : '')),
    }));
    obs.demo = await lireDemo();
    // Changer de modèle dans la Démo : l'ancienne iframe est détruite.
    await demo.evaluate(() => { document.querySelector('iframe').dataset.ancien = '1'; });
    await demo.getByRole('button', { name: 'Principal' }).click();
    await demo.waitForFunction(() => { const f = document.querySelector('iframe'); return f && !f.dataset.ancien && f.srcdoc.includes('<h1>Infolettre hebdomadaire</h1>'); });
    obs.demoPrincipal = (await lireDemo()).quoi;
    // Rouvrir depuis l'Atelier remplace le contenu du même onglet (pas de nouvel onglet).
    await page.getByRole('button', { name: 'Aperçu navigateur' }).click();
    await demo.waitForFunction(() => { const f = document.querySelector('iframe'); return f && f.srcdoc.includes('modèle B'); });
    obs.onglets = page.context().pages().length;
    // Retour ferme l'onglet ouvert par l'Atelier.
    await demo.getByRole('button', { name: '← Retour' }).click();
    await page.waitForTimeout(400);
    obs.retourFerme = demo.isClosed();
    obs.posts = posts;
    obs.lectures = [...new Set(lectures)].sort();
    return obs;
  },
  attentes: {
    sansProjet: { actif: false, raison: 'Ouvre un projet construit pour l’afficher en plein écran.' },
    sansPage: { actif: false, raison: 'Rien n’est encore construit dans ce projet.' },
    projetConstruit: { actif: true, raison: 'S’ouvre dans l’onglet Démo, en plein écran.' },
    modeleA: { iframes: 1, ancienneEffacee: true, sandbox: 'allow-scripts', actif: ['A'] },
    modeleB: { iframes: 1, ancienneEffacee: true, sandbox: 'allow-scripts', actif: ['B'] },
    demo: (d) => (d.nom === 'mondev-demo' && d.retour === '← Retour' && /DÉMO/.test(d.etiquette) && d.quoi === 'Infolettre hebdomadaire · modèle : B'
      && d.iframes === 1 && d.sandbox === 'allow-scripts' && d.modeles.includes('B ✓') && d.modeles.includes('Principal')) || 'page Démo incomplète ou non isolée',
    demoPrincipal: 'Infolettre hebdomadaire · modèle : Principal',
    onglets: 2,
    retourFerme: true,
    posts: [],
  },
};
