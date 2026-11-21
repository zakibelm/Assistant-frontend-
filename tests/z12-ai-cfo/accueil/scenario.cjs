// Page d'accueil publique de Z12 AI CFO Suite (public/landing.html), sans connexion ni API.
// Mesurée seule avec les outils de l'atelier sous le nom « z12-ai-cfo/accueil » (résultats dans
// references/z12-ai-cfo/accueil/), l'URL pointant sur la racine d'un serveur statique du build :
//   node outils/logique.cjs z12-ai-cfo/accueil --url-avant http://127.0.0.1:PORT/landing.html --url-apres …
//   node outils/captures.cjs z12-ai-cfo/accueil avant --url http://127.0.0.1:PORT/
// Les mêmes observations sont reprises par tests/z12-ai-cfo/scenario.cjs (parcours complet avec le serveur).
//
// Sélecteurs stables seulement : routes des liens (href), ancres, rôles ARIA, nom accessible des
// questions de la FAQ (textes d'origine), élément <video> et <h1>. Aucune classe, aucun id décoratif.

const normaliser = (t) => (t || '').replace(/\s+/g, ' ').trim();

// Observations de la page d'accueil (page déjà chargée sur /landing.html).
async function observerAccueil(page) {
  const base = new URL('/', page.url()).href;
  const accueil = new URL('landing.html', base).href;
  await page.waitForLoadState('load');
  const obs = await page.evaluate(() => {
    const liens = [...document.querySelectorAll('a[href]')];
    const routes = liens.map((a) => a.getAttribute('href'))
      .filter((h) => /^\/[^#]/.test(h) && !/\.[a-z0-9]+$/i.test(h.split(/[?#]/)[0]));
    const ancres = liens.map((a) => a.getAttribute('href')).filter((h) => /^#./.test(h));
    const v = document.querySelector('video');
    const h1 = document.querySelector('h1');
    return {
      routesApplication: [...new Set(routes)].sort(),
      liensConnexion: routes.filter((h) => h === '/login').length,
      liensInscription: routes.filter((h) => h === '/register').length,
      ancresCassees: [...new Set(ancres)].filter((h) => !document.getElementById(decodeURIComponent(h.slice(1)))),
      video: v ? {
        muette: v.muted || v.hasAttribute('muted'), enLigne: v.playsInline || v.hasAttribute('playsinline'),
        // Le fichier peut être réencodé (versions légères) : on vérifie qu'un poster et une source existent.
        poster: !!(v.getAttribute('poster') || ''),
        source: [...v.querySelectorAll('source')].map((s) => s.getAttribute('src') || '').concat(v.getAttribute('src') || '').some((s) => /\.mp4($|\?)/.test(s)),
      } : null,
      titre: h1 ? (h1.getAttribute('aria-label') || h1.textContent) : null,
    };
  });
  obs.titre = normaliser(obs.titre);

  // FAQ : une question fermée, puis ouverte d'un geste.
  const question = page.getByRole('button', { name: /Mes données sont-elles vraiment privées/ });
  const reponse = page.getByText(/Tous vos documents sont chiffrés/).first();
  // Lisible = affichée ET non rognée par un conteneur fermé (hauteur nulle, overflow masqué).
  const lisible = () => reponse.evaluate((el) => {
    if (!el.getClientRects().length) return false;
    for (let a = el; a; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (/hidden|clip/.test(cs.overflow + cs.overflowY) && a.getBoundingClientRect().height < 8) return false;
    }
    return true;
  }).catch(() => false);
  await question.scrollIntoViewIfNeeded();
  const avant = await lisible();
  await question.click();
  await page.waitForTimeout(500);
  obs.faq = { avant, apres: await lisible() };

  // Les liens d'entrée mènent bien à la connexion et à l'inscription.
  for (const [cle, route] of [['versConnexion', '/login'], ['versInscription', '/register']]) {
    await page.goto(accueil, { waitUntil: 'load' });
    const lien = page.locator(`a[href="${route}"]:visible`).first();
    await lien.scrollIntoViewIfNeeded();
    await Promise.all([page.waitForURL((u) => u.pathname === route, { timeout: 10000 }).catch(() => {}), lien.click()]);
    obs[cle] = new URL(page.url()).pathname;
  }
  await page.goto(accueil, { waitUntil: 'load' });
  return obs;
}

const ATTENTES_ACCUEIL = {
  routesApplication: ['/login', '/register'],
  liensConnexion: (v) => v >= 2 || 'au moins deux accès à la connexion (navigation et fin de page)',
  liensInscription: (v) => v >= 2 || 'au moins deux appels à s\'inscrire (premier écran et fin de page)',
  ancresCassees: [],
  video: (v) => (v && v.muette && v.enLigne && v.poster && v.source) || 'vidéo d\'ouverture muette, en ligne (playsinline), avec poster et une source MP4',
  titre: 'L\'intelligence artificielle au service du CFO.',
  faq: (v) => (v && v.avant === false && v.apres === true) || 'une réponse de la FAQ, fermée au départ, s\'ouvre d\'un geste',
  versConnexion: '/login',
  versInscription: '/register',
};

module.exports = {
  description: 'Page d\'accueil publique : liens vers la connexion et l\'inscription, ancres internes, vidéo d\'ouverture, titre, FAQ',
  pages: ['/landing.html'],
  async scenario(page) { return observerAccueil(page); },
  etats: [
    { nom: 'faq-ouverte', async action(page) {
      const q = page.getByRole('button', { name: /Mes données sont-elles vraiment privées/ });
      await q.scrollIntoViewIfNeeded(); await q.click(); await page.waitForTimeout(600);
    } },
    { nom: 'tarifs', async action(page) {
      await page.evaluate(() => document.getElementById('pricing')?.scrollIntoView());
      await page.waitForTimeout(1200);
    } },
  ],
  attentes: ATTENTES_ACCUEIL,
  observerAccueil,
  ATTENTES_ACCUEIL,
};
