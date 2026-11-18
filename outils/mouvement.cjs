#!/usr/bin/env node
// Revue du mouvement : rejoue l'animation signature d'une variante et l'inspecte avant, pendant, après.
// Usage : node outils/mouvement.cjs <nom> <id>
//
// Lit bac-a-sable/<nom>/<id>/signature.cjs (ou sorties/<nom>/signature.cjs avec <id> = sortie) :
//   module.exports = {
//     nom: 'La semaine se range',                 // nom court de l'animation signature
//     declencheur: 'toucher « Trier ma semaine »', // le geste, tel qu'on le dit à l'utilisateur
//     role: 'montrer que …',                       // ce que l'animation explique
//     etatFinal: 'les tâches sont classées …',     // ce qui reste à l'écran
//     cible: '#apercu',                            // zone à filmer (sélecteur CSS)
//     chemin: 'tableau-de-bord',                   // facultatif : route à ouvrir (application à plusieurs écrans)
//     duree: 1200,                                 // durée approximative (ms)
//     async jouer(page) { await page.locator('#trier').click(); },   // déclenche (tap en mobile)
//     async lireEtat(page) { return { … }; },      // l'information visible à la fin (comparée en mouvement réduit)
//   };
//
// En mobile (tactile) et en bureau, mesure :
//   - réponse au geste : durée de traitement de l'événement (Event Timing) ; viser < 100 ms ;
//   - fluidité : intervalles entre images pendant l'animation (p95 et part > 34 ms, soit < 30 i/s) ;
//   - stabilité : décalages de mise en page (CLS) pendant l'animation ; viser < 0,02 ;
//   - images avant / pendant (25 %, 50 %, 75 %) / après de la zone cible ;
//   - mouvement réduit : le même geste donne la même information finale (lireEtat), sans erreur.
// Écrit references/<nom>/mouvement-<id>.json et references/<nom>/mouvement/<id>-*.png.
// Les mesures de fluidité en navigateur sans écran sont indicatives : à confirmer sur un vrai téléphone.
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');
const { RACINE, TAILLES, lireArguments, arreter, servir, attendrePret } = require('./commun.cjs');

const SEUILS = { reponseMs: 100, cls: 0.02, p95Ms: 34 };

async function instrumenter(page) {
  await page.evaluate(() => {
    window.__mv = { cls: 0, evenements: [], frames: [] };
    // Comme le CLS standard : les décalages qui suivent un geste (hadRecentInput, < 500 ms) sont exclus.
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__mv.cls += e.value; })).observe({ type: 'layout-shift', buffered: false });
    try {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => {
        if (['pointerdown', 'pointerup', 'click', 'touchstart', 'keydown', 'mousedown'].includes(e.name)) window.__mv.evenements.push({ nom: e.name, duree: e.duration, traitement: e.processingEnd - e.processingStart, attente: e.processingStart - e.startTime });
      })).observe({ type: 'event', durationThreshold: 16, buffered: false });
    } catch { /* Event Timing indisponible */ }
    let precedent = performance.now();
    const boucle = (t) => { window.__mv.frames.push(t - precedent); precedent = t; if (window.__mv.frames.length < 2000) requestAnimationFrame(boucle); };
    requestAnimationFrame(boucle);
  });
}

async function jouerUneFois(navigateur, url, sig, dossier, prefixe, options) {
  const contexte = await navigateur.newContext(options);
  const page = await contexte.newPage();
  page.setDefaultTimeout(8000);
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(new URL(sig.chemin || '', url).href, { waitUntil: 'networkidle', timeout: 30000 }); // chargement (CDN, polices) : 30 s ; recherche d'éléments : 8 s
  await attendrePret(page);
  const cible = page.locator(sig.cible || 'body').first();
  await cible.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {});
  await page.waitForTimeout(300);
  const filmer = async (suffixe) => cible.screenshot({ path: path.join(dossier, `${prefixe}-${suffixe}.png`) }).catch(() => page.screenshot({ path: path.join(dossier, `${prefixe}-${suffixe}.png`) }));
  await filmer('1-avant');
  await instrumenter(page);
  const duree = sig.duree || 1000;
  const t0 = Date.now();
  const jeu = sig.jouer(page).catch((e) => erreurs.push(`geste : ${e.message.split('\n')[0]}`));
  for (const [i, part] of [[2, 0.25], [3, 0.5], [4, 0.75]]) {
    const attente = t0 + duree * part - Date.now();
    if (attente > 0) await page.waitForTimeout(attente);
    await filmer(`${i}-pendant-${Math.round(part * 100)}`);
  }
  await jeu;
  await attendrePret(page, Math.max(4000, duree * 2));
  await filmer('5-apres');
  const m = await page.evaluate(() => window.__mv);
  const frames = (m?.frames || []).slice(1, Math.max(2, Math.round(duree / 16)));
  const tri = [...frames].sort((a, b) => a - b);
  const etat = sig.lireEtat ? await sig.lireEtat(page).catch((e) => ({ erreur: e.message })) : null;
  await contexte.close();
  const reponse = m?.evenements?.length ? Math.round(Math.max(...m.evenements.map((e) => e.traitement + e.attente))) : null;
  return {
    reponseMs: reponse,
    cls: Math.round((m?.cls || 0) * 1000) / 1000,
    images: frames.length,
    p95Ms: tri.length ? Math.round(tri[Math.floor(tri.length * 0.95)]) : null,
    partSaccadee: frames.length ? Math.round(frames.filter((f) => f > 34).length / frames.length * 100) : null,
    etat, erreurs,
  };
}

(async () => {
  const { pos } = lireArguments();
  const [nom, id] = pos;
  if (!nom || !id) arreter('usage : node outils/mouvement.cjs <nom> <id|sortie>');
  const dossierSource = id === 'sortie' ? path.join(RACINE, 'sorties', nom) : path.join(RACINE, 'bac-a-sable', nom, id);
  const fichierSig = path.join(dossierSource, 'signature.cjs');
  if (!fs.existsSync(fichierSig)) arreter(`${path.relative(RACINE, fichierSig)} introuvable : décrivez l'animation signature (format en tête de outils/mouvement.cjs).`);
  const sig = require(fichierSig);
  const dossier = path.join(RACINE, 'references', nom, 'mouvement');
  fs.mkdirSync(dossier, { recursive: true });

  const s = await servir(dossierSource);
  const navigateur = await chromium.launch();
  const mobile = { ...devices['Pixel 7'], viewport: TAILLES.mobile };
  const res = {
    nom, id, date: new Date().toISOString(),
    signature: { nom: sig.nom, declencheur: sig.declencheur, role: sig.role, etatFinal: sig.etatFinal },
    mobile: await jouerUneFois(navigateur, s.url, sig, dossier, `${id}-mobile`, mobile),
    bureau: await jouerUneFois(navigateur, s.url, sig, dossier, `${id}-bureau`, { viewport: TAILLES.bureau }),
    reduit: await jouerUneFois(navigateur, s.url, sig, dossier, `${id}-reduit`, { ...mobile, reducedMotion: 'reduce' }),
  };
  await navigateur.close();
  await s.fermer();
  const memeInfo = JSON.stringify(res.mobile.etat) === JSON.stringify(res.reduit.etat);
  const mesure = (cle, ok) => (['mobile', 'bureau'].some((k) => res[k][cle] == null) ? null : ['mobile', 'bureau'].every((k) => ok(res[k][cle])));
  res.verdict = {
    reponse: mesure('reponseMs', (v) => v <= SEUILS.reponseMs),
    stabilite: ['mobile', 'bureau', 'reduit'].every((k) => res[k].cls <= SEUILS.cls),
    fluidite: mesure('p95Ms', (v) => v <= SEUILS.p95Ms),
    mouvementReduit: memeInfo && !res.reduit.erreurs.length,
    sansErreur: !res.mobile.erreurs.length && !res.bureau.erreurs.length,
  };
  fs.writeFileSync(path.join(RACINE, 'references', nom, `mouvement-${id}.json`), JSON.stringify(res, null, 2));

  console.log(`Signature ${id} : « ${sig.nom} » — geste : ${sig.declencheur}`);
  for (const k of ['mobile', 'bureau', 'reduit']) {
    const r = res[k];
    console.log(`  ${k.padEnd(7)} réponse ${r.reponseMs ?? '—'} ms · CLS ${r.cls} · p95 ${r.p95Ms ?? '—'} ms (${r.partSaccadee ?? '—'} % d'images lentes)${r.erreurs.length ? ` · ERREURS : ${r.erreurs.join(' ; ')}` : ''}`);
  }
  const v = res.verdict;
  const l = (ok, t) => console.log(`${ok === null ? '– non mesuré :' : ok ? '✓' : '✗'} ${t}`);
  l(v.reponse, `réponse au geste ≤ ${SEUILS.reponseMs} ms`);
  l(v.stabilite, `aucun décalage de mise en page (CLS ≤ ${SEUILS.cls})`);
  l(v.fluidite, `fluidité : p95 des images ≤ ${SEUILS.p95Ms} ms (indicatif sans écran)`);
  l(v.mouvementReduit, `mouvement réduit : même information finale${memeInfo ? '' : ` (normal ${JSON.stringify(res.mobile.etat)} ≠ réduit ${JSON.stringify(res.reduit.etat)})`}`);
  l(v.sansErreur, 'aucune erreur pendant le geste');
  console.log(`Images : references/${nom}/mouvement/${id}-{mobile,bureau,reduit}-{1-avant,2…4-pendant,5-apres}.png`);
  // Une réponse non mesurée n'est pas un échec (geste sans événement d'entrée, ex. défilement), mais elle est signalée.
  process.exit(v.reponse !== false && v.stabilite && v.mouvementReduit && v.sansErreur ? 0 : 2);
})().catch((e) => arreter(e.message));
