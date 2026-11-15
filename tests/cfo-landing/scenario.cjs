// Scénario de non-régression de la logique de entrees/cfo-landing (landing Z12 AI CFO Suite).
// Sélecteurs stables seulement : ids utilisés par le script (#carNext, #carPrev, #carStage, #carDots,
// #carName, #carTitle, #carDomain, #faqGrid, #heroVideo, #loader), routes (href), attributs data-*.
// Les classes « open » (FAQ) et « on » (points du carrousel) sont posées par le script : ce sont des
// états de la logique, pas de la mise en forme.
const nomFichier = (src) => (src || '').split('/').pop();

module.exports = {
  description: 'landing cfo : cibles des liens (/login, /register, ancres), carrousel des 9 spécialistes, FAQ, chiffres et prix',

  async scenario(page) {
    const obs = {};

    // 0. Le chargeur d'entrée (GSAP) doit disparaître : sinon la page reste bloquée.
    await page.waitForSelector('#loader', { state: 'detached', timeout: 20000 });
    obs.chargeurRetire = true;

    // 1. Liens : routes du compte et toutes les cibles d'action.
    obs.liensLogin = await page.locator('a[href="/login"]').count();
    obs.liensRegister = await page.locator('a[href="/register"]').count();
    obs.navLogin = await page.getAttribute('#navLogin', 'href');
    obs.navInscription = await page.getAttribute('#navCtaApp', 'href');
    obs.ctaHero = await page.getAttribute('#ctaMag', 'href');
    obs.ciblesLiens = await page.locator('a[href]').evaluateAll((els) =>
      [...new Set(els.map((e) => e.getAttribute('href')))].sort());
    obs.ancresValides = await page.evaluate(() =>
      [...new Set([...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')))]
        .filter((h) => h.length > 1)
        .map((h) => `${h}:${!!document.getElementById(h.slice(1))}`).sort());

    // 2. Équipe : nombre de membres, noms, photos.
    obs.cartesEquipe = await page.locator('#carStage > *').count();
    obs.pointsEquipe = await page.locator('#carDots > *').count();
    obs.nomsEquipe = await page.locator('#carDots > *').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    obs.photosEquipe = await page.locator('#carStage img').evaluateAll((els) => els.map((e) => e.getAttribute('src').split('/').pop()));

    // 3. Carrousel : point 1, suivant ×2, précédent, clic sur une carte, clavier, bouclage.
    const etat = async () => page.evaluate(() => ({
      nom: document.getElementById('carName').textContent.trim(),
      titre: document.getElementById('carTitle').textContent.trim(),
      domaine: document.getElementById('carDomain').textContent.trim(),
      index: [...document.getElementById('carDots').children].findIndex((d) => d.classList.contains('on')),
    }));
    obs.carrousel = [];
    await page.locator('#carDots > *').nth(0).click();
    obs.carrousel.push(['point 1', await etat()]);
    await page.click('#carNext');
    obs.carrousel.push(['suivant', await etat()]);
    await page.click('#carNext');
    obs.carrousel.push(['suivant', await etat()]);
    await page.click('#carPrev');
    obs.carrousel.push(['précédent', await etat()]);
    await page.locator('#carStage > *').nth(5).evaluate((c) => c.click());
    obs.carrousel.push(['carte 6', await etat()]);
    await page.keyboard.press('ArrowRight');
    obs.carrousel.push(['flèche droite', await etat()]);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    obs.carrousel.push(['flèche gauche ×2', await etat()]);
    await page.locator('#carDots > *').nth(0).click();
    await page.click('#carPrev');
    obs.carrousel.push(['précédent depuis 1 (bouclage)', await etat()]);

    // 4. FAQ : ouverture exclusive, refermeture.
    const faq = page.locator('#faqGrid button');
    obs.questionsFaq = await faq.evaluateAll((els) => els.map((e) => e.textContent.trim()));
    const ouvertes = () => page.locator('#faqGrid button').evaluateAll((els) => els.map((e) => e.parentElement.classList.contains('open')));
    await faq.nth(0).click();
    obs.faqApresQ1 = await ouvertes();
    await faq.nth(2).click();
    obs.faqApresQ3 = await ouvertes();
    await faq.nth(2).click();
    obs.faqApresQ3Bis = await ouvertes();

    // 5. Textes chiffrés et prix (hors compteurs animés : [data-to], #wfTimer, #loader).
    obs.compteurs = await page.locator('[data-to]').evaluateAll((els) => els.map((e) => `${e.dataset.to}/${e.dataset.decimals || 0}`));
    obs.chiffres = await page.evaluate(() => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.parentElement.closest('script,style,svg,[data-to],#wfTimer,#loader') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
      });
      let t = ''; let n;
      while ((n = w.nextNode())) t += n.textContent;
      t = t.replace(/\s+/g, ' ');
      const prix = [...t.matchAll(/\$\s*(\d+)\s*\/\s*(14 jours|mois)/g)].map((m) => `$${m[1]}/${m[2]}`);
      const nombres = [...new Set([...t.matchAll(/\d+(?:[.,]\d+)?\s?(?:M\$|%|s\b|jours|mois|pages|dims|docs|ans)?/g)].map((m) => m[0].trim()))].sort();
      return { prix, surMesure: t.includes('Sur mesure'), nombres };
    });

    // 6. Médias.
    obs.videoHero = nomFichier(await page.locator('#heroVideo source').getAttribute('src'));

    return obs;
  },

  // Comportements attendus, vérifiés sur l'original ET sur la refonte.
  attentes: {
    // Les routes du compte sont toujours là : 3 accès à /login, 3 à /register, dont la nav et l'appel du hero.
    liensLogin: 3,
    liensRegister: 3,
    navLogin: '/login',
    navInscription: '/register',
    ctaHero: '/register',
    // Aucune ancre ne pointe dans le vide.
    ancresValides: (v) => (v.length > 0 && v.every((x) => x.endsWith(':true'))) || 'une ancre pointe vers une section absente',
    // Les 9 spécialistes, dans l'ordre, avec leurs photos.
    cartesEquipe: 9,
    pointsEquipe: 9,
    nomsEquipe: ['Sophie Mercier', 'Alexandre Bouchard', 'Natalie Chen', 'Isabelle Roy', 'Marc Tremblay',
      'Sarah Blackwell', 'Jean-François Lebel', 'Émilie Côté', 'Patrick Gagnon'],
    photosEquipe: (v) => (v.length === 9 && v.every((f, i) => f === `team-member-${i + 1}.jpg`)) || 'photos team-member-1 à 9 attendues, dans l\'ordre',
    // Carrousel : suivant avance, précédent recule, une carte cliquée devient active, le clavier navigue,
    // et « précédent » depuis le premier revient au dernier.
    carrousel: (c) => {
      const i = Object.fromEntries(c.map(([etape, e]) => [etape, e.index]));
      const attendu = { 'point 1': 0, 'suivant': 2, 'précédent': 1, 'carte 6': 5, 'flèche droite': 6, 'flèche gauche ×2': 4, 'précédent depuis 1 (bouclage)': 8 };
      const faux = Object.entries(attendu).filter(([k, v]) => i[k] !== v).map(([k, v]) => `${k} → ${i[k]} au lieu de ${v}`);
      return faux.length === 0 || `navigation du carrousel incorrecte : ${faux.join(', ')}`;
    },
    // FAQ : une seule question ouverte à la fois, et un second clic referme.
    faqApresQ1: [true, false, false, false, false],
    faqApresQ3: [false, false, true, false, false],
    faqApresQ3Bis: [false, false, false, false, false],
    // Les chiffres clés et les prix ne bougent pas.
    compteurs: ['9/0', '38/0', '27/0', '99.8/1'],
    chiffres: (c) => (JSON.stringify(c.prix) === JSON.stringify(['$0/14 jours', '$349/mois']) && c.surMesure) || 'prix attendus : $0/14 jours, $349/mois et « Sur mesure »',
    // La vidéo du hero est conservée.
    videoHero: 'hero-video.mp4',
  },
};
