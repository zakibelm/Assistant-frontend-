#!/usr/bin/env node
// Porte de qualité « rendu startup » : ce que Lighthouse, axe et le test de logique ne voient pas.
// Usage : node outils/qualite.cjs <nom> [apres|avant|<id de variante>] [--url URL] [--sans-critique]
//   apres (défaut) = sorties/<nom> ; avant = entrees/<nom> ; un id (a, b, a2…) = bac-a-sable/<nom>/<id>.
//
// 1. MESURES sur le rendu réel, premier écran en bureau (1440×900) et mobile (390×844), après chargement
//    et fin des animations : part de pixels colorés, familles de teintes, part d'aplats unis, rapport
//    titre / texte, police du titre ; et, pendant le chargement, présence de mouvement (animations CSS /
//    Web Animations, tweens GSAP).
// 2. CRITIQUE notée (references/<nom>/qualite-critique-<cible>.json), écrite d'après le retour de l'agent
//    critique-qualite : { "notes": { hierarchie, couleur, typographie, mouvement, ergonomie, memorable }
//    (1 à 5), "raisons": {…}, "corrections": [...] }. --sans-critique ne mesure que le rendu (pour l'audit
//    de l'existant, qui n'a pas à passer la porte).
// Règles et seuils : outils/qualite-regles.cjs. Écrit references/<nom>/qualite-<cible>.json.
// Code de sortie : 0 si tout passe, 2 sinon (1 en cas d'erreur d'usage).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierReferences, arreter, servir, attendrePret, connecter } = require('./commun.cjs');
const { evaluerMesures, evaluerCritique, SEUILS } = require('./qualite-regles.cjs');

// Analyse des pixels d'une capture, dans le navigateur (canvas) : pas de dépendance de décodage PNG.
async function analyserPixels(navigateur, png) {
  const page = await navigateur.newPage();
  try {
    return await page.evaluate(async (b64) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
      const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const lch = (r8, g8, b8) => {
        const [r, g, b] = [lin(r8), lin(g8), lin(b8)];
        const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
        const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
        const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
        const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
        let H = (Math.atan2(B, A) * 180) / Math.PI; if (H < 0) H += 360;
        return { C: Math.hypot(A, B), H };
      };
      const FAM = [[20, 'rouge'], [50, 'orange'], [85, 'jaune'], [130, 'vert-jaune'], [170, 'vert'], [205, 'sarcelle'], [245, 'cyan-bleu'], [275, 'bleu'], [305, 'indigo-violet'], [340, 'magenta'], [360, 'rouge']];
      const pas = 3; let total = 0; let colores = 0; const fam = {};
      for (let y = 0; y < height; y += pas) for (let x = 0; x < width; x += pas) {
        const i = (y * width + x) * 4; total++;
        const { C, H } = lch(data[i], data[i + 1], data[i + 2]);
        if (C > 0.05) { colores++; const f = FAM.find(([max]) => H < max)[1]; fam[f] = (fam[f] || 0) + 1; }
      }
      // Bandes de 16 px : une bande est « vide » si presque tous ses pixels ont la même couleur.
      let bandes = 0; let vides = 0;
      for (let y0 = 0; y0 < height; y0 += 16) {
        bandes++; const vus = new Map(); let n = 0;
        for (let y = y0; y < Math.min(height, y0 + 16); y += 4) for (let x = 0; x < width; x += 4) {
          const i = (y * width + x) * 4; const k = `${data[i] >> 3},${data[i + 1] >> 3},${data[i + 2] >> 3}`;
          vus.set(k, (vus.get(k) || 0) + 1); n++;
        }
        if (Math.max(...vus.values()) / n > 0.97) vides++;
      }
      return {
        partCouleur: colores / total,
        repartition: Object.fromEntries(Object.entries(fam).map(([k, v]) => [k, Math.round((v / total) * 1000) / 1000])),
        partVide: vides / bandes,
      };
    }, png.toString('base64'));
  } finally { await page.close(); }
}

async function mesurer(navigateur, url, taille) {
  const contexte = await navigateur.newContext({ viewport: TAILLES[taille], deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const page = await contexte.newPage();
  // Mouvement : compte les animations dès le chargement (avant qu'elles ne finissent).
  await page.addInitScript(() => {
    window.__vie = { max: 0 };
    const relever = () => {
      let n = 0;
      try { n += document.getAnimations().length; } catch { /* navigateur ancien */ }
      try { if (window.gsap?.globalTimeline) n += window.gsap.globalTimeline.getChildren(true, true, false).length; } catch { /* */ }
      window.__vie.max = Math.max(window.__vie.max, n);
    };
    const t = setInterval(relever, 50); setTimeout(() => clearInterval(t), 3000);
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const vie = await page.evaluate(() => window.__vie?.max || 0);
  await attendrePret(page);
  const titre = await page.evaluate(() => {
    const h1 = [...document.querySelectorAll('h1')].find((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight; });
    const p = [...document.querySelectorAll('p, li, td')].find((e) => e.textContent.trim().length > 40 && e.getBoundingClientRect().height > 0) || document.body;
    if (!h1) return null;
    const cs = getComputedStyle(h1); const corps = parseFloat(getComputedStyle(p).fontSize);
    return { taille: parseFloat(cs.fontSize), corps, rapport: parseFloat(cs.fontSize) / corps, police: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), graisse: cs.fontWeight };
  });
  const png = await page.screenshot({ fullPage: false });
  await contexte.close();
  const px = await analyserPixels(navigateur, png);
  const famillesTeintes = Object.entries(px.repartition).filter(([, v]) => v >= 0.008).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return { ...px, famillesTeintes, titre, vie };
}

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, cibleArg = 'apres'] = pos;
  if (!nom) arreter('usage : node outils/qualite.cjs <nom> [apres|avant|<id de variante>] [--url URL] [--sans-critique]');
  const dossier = cibleArg === 'apres' ? path.join(RACINE, 'sorties', nom)
    : cibleArg === 'avant' ? path.join(RACINE, 'entrees', nom) : path.join(RACINE, 'bac-a-sable', nom, cibleArg);
  if (!opts.url && !fs.existsSync(dossier)) arreter(`${path.relative(RACINE, dossier)} introuvable`);
  const refs = dossierReferences(nom);
  const serveur = opts.url ? { url: opts.url, fermer: async () => {} } : await servir(dossier);
  const navigateur = await chromium.launch();
  const rapport = { nom, cible: cibleArg, date: new Date().toISOString(), seuils: SEUILS, tailles: {} };
  try {
    await connecter(navigateur, nom, serveur.url);
    for (const taille of ['bureau', 'mobile']) rapport.tailles[taille] = await mesurer(navigateur, serveur.url, taille);
  } finally { await navigateur.close(); await serveur.fermer(); }
  rapport.mouvement = { vivant: Object.values(rapport.tailles).some((t) => t.vie > 0), animations: Math.max(...Object.values(rapport.tailles).map((t) => t.vie)) };

  const fichierCritique = path.join(refs, `qualite-critique-${cibleArg}.json`);
  let critique = null;
  if (fs.existsSync(fichierCritique)) { try { critique = JSON.parse(fs.readFileSync(fichierCritique, 'utf8')); } catch (e) { arreter(`${path.relative(RACINE, fichierCritique)} illisible : ${e.message}`); } }
  rapport.critique = critique;
  rapport.echecs = [...evaluerMesures(rapport), ...(opts['sans-critique'] ? [] : evaluerCritique(critique))];
  rapport.passe = rapport.echecs.length === 0;
  fs.writeFileSync(path.join(refs, `qualite-${cibleArg}.json`), JSON.stringify(rapport, null, 2));

  for (const [taille, t] of Object.entries(rapport.tailles)) {
    console.log(`${taille.padEnd(7)} couleur ${(t.partCouleur * 100).toFixed(1)} % · teintes ${t.famillesTeintes.join(' + ') || '—'} · aplats ${Math.round(t.partVide * 100)} % · titre ${t.titre ? `${t.titre.police} ${t.titre.taille}px (×${t.titre.rapport.toFixed(1)})` : '—'}`);
  }
  console.log(`mouvement au chargement : ${rapport.mouvement.vivant ? `oui (${rapport.mouvement.animations} animation(s))` : 'aucun'}`);
  if (critique?.notes) console.log(`critique : ${Object.entries(critique.notes).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
  rapport.echecs.forEach((e) => console.log(`✗ ${e}`));
  console.log(rapport.passe ? '✓ qualité de rendu : passe' : '✗ qualité de rendu : refusée');
  console.log(`Rapport : references/${nom}/qualite-${cibleArg}.json`);
  process.exit(rapport.passe ? 0 : 2);
})().catch((e) => { console.error(`Erreur : ${e.message}`); process.exit(1); });
