// Rejoue les constats de la revue du code sur entrees/demo dans Chromium.
const path = require('path');
const R = '/home/user/Assistant-frontend-';
const { chromium } = require(R + '/node_modules/playwright');
const { servir } = require(R + '/outils/commun.cjs');
const OUT = path.join(__dirname, 'preuves');
require('fs').mkdirSync(OUT, { recursive: true });
const lum = (hex) => { const c = hex.match(/\d+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round((x + 0.05) / (y + 0.05) * 100) / 100; };
(async () => {
  const s = await servir(R + '/entrees/demo');
  const nav = await chromium.launch();
  const res = {};
  // Mobile
  const m = await nav.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await m.goto(s.url, { waitUntil: 'networkidle' });
  res.mobile = await m.evaluate(() => {
    const r = (sel) => [...document.querySelectorAll(sel)].map((e) => { const b = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }; });
    return {
      scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth,
      liensNav: r('.links a'), boutons: r('button'), champs: r('input, textarea'),
      touchAction: getComputedStyle(document.querySelector('.btn')).touchAction,
      cartes: r('.pricing .card'),
    };
  });
  await m.screenshot({ path: path.join(OUT, 'mobile-debordement.png'), fullPage: true });
  await m.close();
  // Bureau
  const d = await nav.newPage({ viewport: { width: 1440, height: 900 } });
  d.on('dialog', (x) => { res.dialogue = (res.dialogue || []).concat(x.message()); x.accept(); });
  await d.goto(s.url, { waitUntil: 'networkidle' });
  res.bureau = await d.evaluate(() => ({
    labels: document.querySelectorAll('label').length,
    nomsAccessibles: [...document.querySelectorAll('input, textarea')].map((e) => ({ name: e.name, aria: e.getAttribute('aria-label'), placeholder: e.placeholder, autocomplete: e.getAttribute('autocomplete') })),
    statut: { role: document.getElementById('form-status').getAttribute('role'), live: document.getElementById('form-status').getAttribute('aria-live') },
    reperes: { main: !!document.querySelector('main'), nav: !!document.querySelector('nav'), header: !!document.querySelector('header'), footer: !!document.querySelector('footer'), lienEvitement: !!document.querySelector('a[href^="#"]:not([href="#"])') && document.querySelector('a').getAttribute('href') },
    titres: [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName),
    emojis: [...document.querySelectorAll('.logo, .icon, .badge')].map((e) => ({ t: e.textContent.trim(), ariaHidden: e.getAttribute('aria-hidden') })),
    couleurs: {
      cardP: getComputedStyle(document.querySelector('.card p')).color,
      footer: getComputedStyle(document.querySelector('.footer')).color,
      heroP: getComputedStyle(document.querySelector('.hero p')).color,
      body: getComputedStyle(document.body).backgroundColor,
    },
    focusVisibleRegles: [...document.styleSheets].flatMap((ss) => [...ss.cssRules]).filter((r) => /focus/.test(r.selectorText || '')).length,
    transitionsBtn: getComputedStyle(document.querySelector('.btn')).transitionProperty + ' ' + getComputedStyle(document.querySelector('.btn')).transitionDuration,
    activeRegles: [...document.styleSheets].flatMap((ss) => [...ss.cssRules]).filter((r) => /:active/.test(r.selectorText || '')).length,
    reducedMotion: [...document.styleSheets].flatMap((ss) => [...ss.cssRules]).filter((r) => r.media && /reduced-motion/.test(r.media.mediaText)).length,
  }));
  // Focus : Tab jusqu'au premier bouton, capture
  for (let i = 0; i < 5; i++) await d.keyboard.press('Tab');
  res.focus5 = await d.evaluate(() => { const e = document.activeElement; const c = getComputedStyle(e); return { el: e.tagName + ' ' + e.textContent.trim(), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor }; });
  await d.locator('.hero').screenshot({ path: path.join(OUT, 'bureau-focus-bouton.png') });
  // Formulaire invalide : où va le focus ?
  await d.locator('#contact-form button[type=submit]').click();
  res.apresRefus = await d.evaluate(() => ({ actif: document.activeElement.tagName + (document.activeElement.name ? '[' + document.activeElement.name + ']' : ''), ariaInvalid: [...document.querySelectorAll('[aria-invalid]')].length, statut: document.getElementById('form-status').textContent }));
  await d.locator('.contact').screenshot({ path: path.join(OUT, 'bureau-refus.png') });
  // « Voir la démo » : même alerte que l'essai
  await d.locator('.btn-outline').click();
  await d.close();
  // Mouvement réduit : la pulsation tourne toujours
  const rm = await nav.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await rm.goto(s.url, { waitUntil: 'networkidle' });
  res.reduit = await rm.evaluate(() => document.getAnimations().map((a) => ({ nom: a.animationName, etat: a.playState, iterations: a.effect.getTiming().iterations })));
  await rm.close();
  await nav.close(); await s.fermer();
  const c = res.bureau.couleurs;
  res.contrastes = { 'card p sur blanc': ratio(c.cardP, 'rgb(255,255,255)'), 'footer sur #f5f5f5': ratio(c.footer, c.body), 'hero p sur #667eea (début du dégradé)': ratio(c.heroP, 'rgb(102,126,234)'), 'hero p sur #764ba2 (fin)': ratio(c.heroP, 'rgb(118,75,162)'), 'blanc sur bouton #667eea': ratio('rgb(255,255,255)', 'rgb(102,126,234)') };
  console.log(JSON.stringify(res, null, 1));
})();
