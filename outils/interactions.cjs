#!/usr/bin/env node
// Contrôle des interactions : clavier et focus, zoom (reflow), mouvement réduit, états clés.
// Usage : node outils/interactions.cjs <nom> <avant|apres> [--url URL] [--etiquette a3]
//   --etiquette : nom des fichiers produits à la place de <avant|apres> (contrôle d'une variante du bac à sable
//   sans écraser les fichiers « apres » de la livraison).
//
//   Clavier   : parcourt la page à la touche Tab (bureau) ; pour chaque arrêt, vérifie que le focus
//               est VISIBLE (le contour, l'ombre, la bordure, le fond ou le soulignement change par
//               rapport à l'état sans focus) ; détecte un piège (le focus ne bouge plus).
//   Zoom      : zoom 200 % ≈ fenêtre de 720 px, zoom 400 % ≈ 320 px (WCAG 1.4.10) : aucun débordement.
//   Mouvement : avec prefers-reduced-motion: reduce, plus aucune animation en boucle ni vidéo en lecture.
//   États     : si tests/<nom>/scenario.cjs exporte `etats` (ex. formulaire refusé, FAQ ouverte),
//               chaque état est capturé en mobile et en bureau.
//                 etats: [{ nom: 'formulaire-refuse', async action(page) { … } }]
// Écrit references/<nom>/<etat>-interactions.json et references/<nom>/interactions/<etat>-*.png.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierReferences, arreter, cible, attendrePret, slugRoute, connecter } = require('./commun.cjs');

const MAX_ARRETS = 80;

async function clavier(navigateur, url, dossierImages, etat) {
  const page = await navigateur.newPage({ viewport: TAILLES.bureau });
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }); // chargement (CDN, polices) : 30 s ; recherche d'éléments : 8 s
  await attendrePret(page);
  // Styles de chaque élément focalisable SANS focus, pour comparer ensuite.
  await page.evaluate(() => {
    const props = ['outlineStyle', 'outlineWidth', 'outlineColor', 'boxShadow', 'borderColor', 'backgroundColor', 'textDecorationLine', 'color'];
    window.__atelierStyles = new Map();
    document.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex], video[controls], [contenteditable]').forEach((el) => {
      const cs = getComputedStyle(el);
      window.__atelierStyles.set(el, props.map((p) => cs[p]).join('|'));
    });
    window.__atelierProps = props;
  });
  const arrets = []; const sansFocus = []; let piege = false; let precedent = null; let immobile = 0;
  for (let i = 0; i < MAX_ARRETS; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      if (!el.dataset.atelierId) el.dataset.atelierId = String(document.querySelectorAll('[data-atelier-id]').length + 1);
      const cs = getComputedStyle(el);
      const avec = window.__atelierProps.map((p) => cs[p]).join('|');
      const sans = window.__atelierStyles.get(el);
      const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
      const r = el.getBoundingClientRect();
      const texte = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || el.getAttribute('href') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 50);
      return { id: el.dataset.atelierId, element: `${el.tagName.toLowerCase()} « ${texte} »`, visible: outline || (sans !== undefined && sans !== avec), zone: { x: r.x, y: r.y + window.scrollY, l: r.width, h: r.height } };
    });
    if (!info) { if (arrets.length) break; else continue; }
    if (arrets.some((a) => a.id === info.id) && arrets[0].id === info.id) break; // boucle complète
    if (precedent === info.id) { immobile++; if (immobile >= 3) { piege = true; break; } } else immobile = 0;
    precedent = info.id;
    if (!arrets.some((a) => a.id === info.id)) {
      arrets.push(info);
      if (!info.visible) sansFocus.push(info.element);
      if (arrets.length <= 3) {
        const z = info.zone;
        await page.screenshot({ path: path.join(dossierImages, `${etat}-focus-${arrets.length}.png`),
          clip: { x: Math.max(0, z.x - 24), y: Math.max(0, z.y - 24), width: Math.min(TAILLES.bureau.width, z.l + 48), height: z.h + 48 }, fullPage: true }).catch(() => {});
      }
    }
  }
  await page.close();
  return { arrets: arrets.length, sansFocusVisible: sansFocus, piege, ordre: arrets.slice(0, 15).map((a) => a.element) };
}

async function reflow(navigateur, url, dossierImages, etat) {
  const res = {};
  for (const [nom, viewport] of [['zoom-200', { width: 720, height: 450 }], ['zoom-400', { width: 320, height: 256 }]]) {
    const page = await navigateur.newPage({ viewport });
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }); // chargement (CDN, polices) : 30 s ; recherche d'éléments : 8 s
    await attendrePret(page);
    const m = await page.evaluate(() => ({ contenu: document.documentElement.scrollWidth, ecran: document.documentElement.clientWidth }));
    await page.screenshot({ path: path.join(dossierImages, `${etat}-${nom}.png`), fullPage: true });
    res[nom] = { largeur: viewport.width, debordement: m.contenu > m.ecran, largeurContenu: m.contenu };
    await page.close();
  }
  return res;
}

async function mouvementReduit(navigateur, url, dossierImages, etat) {
  const contexte = await navigateur.newContext({ viewport: TAILLES.mobile, reducedMotion: 'reduce' });
  const page = await contexte.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  // Premier relevé tôt : un indicateur de chargement qui tourne en boucle n'existe que pendant le chargement.
  const releve = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && !Number.isFinite(a.effect?.getComputedTiming().endTime))
    .map((a) => (a.animationName || a.transitionProperty || 'animation') + ' sur ' + (a.effect?.target?.tagName || '?').toLowerCase()));
  await page.waitForTimeout(150);
  const tot = await releve().catch(() => []);
  await page.waitForLoadState('networkidle').catch(() => {});
  await attendrePret(page);
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const infinies = document.getAnimations().filter((a) => a.playState === 'running' && !Number.isFinite(a.effect?.getComputedTiming().endTime))
      .map((a) => (a.animationName || a.transitionProperty || 'animation') + ' sur ' + (a.effect?.target?.tagName || '?').toLowerCase());
    let gsap = 0;
    if (window.gsap?.globalTimeline) gsap = window.gsap.globalTimeline.getChildren(true, true, false).filter((t) => t.isActive()).length;
    const videos = [...document.querySelectorAll('video')].filter((v) => !v.paused).length;
    return { animationsEnBoucle: infinies, tweensGsapActifs: gsap, videosEnLecture: videos };
  });
  r.animationsEnBoucle = [...new Set([...tot, ...r.animationsEnBoucle])];
  await page.screenshot({ path: path.join(dossierImages, `${etat}-mouvement-reduit.png`) });
  await contexte.close();
  return r;
}

async function etats(navigateur, url, dossierImages, etat, liste) {
  const res = [];
  for (const e of liste) {
    for (const taille of ['mobile', 'bureau']) {
      const page = await navigateur.newPage({ viewport: TAILLES[taille] });
      page.setDefaultTimeout(8000);
      page.on('dialog', (d) => d.accept());
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }); // chargement (CDN, polices) : 30 s ; recherche d'éléments : 8 s
        await attendrePret(page);
        await e.action(page);
        await attendrePret(page, 4000);
        const f = path.join(dossierImages, `${etat}-${e.nom}-${taille}.png`);
        await page.screenshot({ path: f });
        res.push({ etat: e.nom, taille, capture: path.relative(RACINE, f) });
      } catch (err) {
        res.push({ etat: e.nom, taille, erreur: err.message.split('\n')[0] });
      }
      await page.close();
    }
  }
  return res;
}

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, etat] = pos;
  if (!nom || !etat) arreter('usage : node outils/interactions.cjs <nom> <avant|apres> [--url URL]');
  const refs = dossierReferences(nom);
  const dossierImages = path.join(refs, 'interactions');
  fs.mkdirSync(dossierImages, { recursive: true });
  let scenario = {};
  try { scenario = require(path.join(RACINE, 'tests', nom, 'scenario.cjs')); } catch { /* pas de scénario */ }

  const { url, fermer } = await cible(nom, etat, opts);
  const etiquette = opts.etiquette && opts.etiquette !== true ? String(opts.etiquette) : etat;
  const navigateur = await chromium.launch();
  await connecter(navigateur, nom, url); // interface protégée : scenario.connexion (sinon rien)
  const rapport = {
    nom, etat, date: new Date().toISOString(),
    clavier: await clavier(navigateur, url, dossierImages, etiquette),
    zoom: await reflow(navigateur, url, dossierImages, etiquette),
    mouvementReduit: { pages: {} },
    etats: scenario.etats ? await etats(navigateur, url, dossierImages, etiquette, scenario.etats) : [],
  };
  for (const [i, route] of (scenario.pages || ['/']).entries()) {
    rapport.mouvementReduit.pages[route] = await mouvementReduit(navigateur, new URL(route.replace(/^\//, ''), url).href, dossierImages, i === 0 ? etiquette : `${etiquette}-${slugRoute(route)}`);
  }
  await navigateur.close();
  await fermer();
  fs.writeFileSync(path.join(refs, `${etiquette}-interactions.json`), JSON.stringify(rapport, null, 2));

  const c = rapport.clavier;
  const ligne = (ok, texte) => console.log(`${ok ? '✓' : '✗'} ${texte}`);
  ligne(!c.sansFocusVisible.length && !c.piege && c.arrets > 0, `clavier : ${c.arrets} arrêt(s) au Tab, ${c.sansFocusVisible.length} sans focus visible${c.piege ? ', PIÈGE À CLAVIER' : ''}`);
  c.sansFocusVisible.slice(0, 8).forEach((e) => console.log(`    focus invisible : ${e}`));
  for (const [z, r] of Object.entries(rapport.zoom)) ligne(!r.debordement, `${z} (${r.largeur} px) : ${r.debordement ? `débordement (${r.largeurContenu} px)` : 'aucun débordement'}`);
  for (const [route, m] of Object.entries(rapport.mouvementReduit.pages)) {
    ligne(!m.animationsEnBoucle.length && !m.videosEnLecture, `mouvement réduit ${route} : ${m.animationsEnBoucle.length} animation(s) en boucle, ${m.tweensGsapActifs} tween(s) GSAP actif(s), ${m.videosEnLecture} vidéo(s) en lecture`);
    m.animationsEnBoucle.slice(0, 5).forEach((a) => console.log(`    en boucle : ${a}`));
  }
  rapport.etats.forEach((e) => ligne(!e.erreur, `état « ${e.etat} » (${e.taille}) : ${e.erreur || e.capture}`));
  console.log(`Rapport : references/${nom}/${etiquette}-interactions.json`);
})().catch((e) => arreter(e.message));
