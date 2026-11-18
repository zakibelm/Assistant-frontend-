// Rejoue les constats de la revue du code dans le navigateur (Dept achat, original).
const { chromium } = require('../../../node_modules/playwright');
const sc = require('../../../tests/dept-achat/scenario.cjs');
const BASE = 'http://127.0.0.1:4310/'; const P = process.argv[2];
const out = {};
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000);
  await p.goto(BASE, { waitUntil: 'networkidle' }); await sc.connexion(p); await p.waitForTimeout(1200);
  // C1 : focus du champ de message (outline none) — styles avec et sans focus.
  const ta = p.locator('#orchestrator-message-input');
  const st = () => ta.evaluate((e) => { const c = getComputedStyle(e); const f = e.closest('form'); const cf = getComputedStyle(f); return [c.outlineStyle, c.outlineWidth, c.boxShadow, cf.boxShadow, cf.borderColor, cf.outlineStyle].join(' | '); });
  const sans = await st(); await p.keyboard.press('Tab'); await ta.focus(); const avec = await st();
  out.C1_focusChamp = { sans, avec, identique: sans === avec };
  await p.locator('form').last().screenshot({ path: `${P}/c1-champ-focus.png` });
  // C2 : cibles tactiles (mobile).
  const m = await b.newContext({ viewport: { width: 390, height: 844 }, storageState: await ctx.storageState(), hasTouch: true, isMobile: true });
  const mp = await m.newPage(); await mp.goto(BASE, { waitUntil: 'networkidle' }); await mp.waitForTimeout(1200);
  out.C2_ciblesMobile = await mp.evaluate(() => [...document.querySelectorAll('button, select, textarea, input, a')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return { el: (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 30), l: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.h < 44 || x.l < 44));
  // C3 : barre d'outils mobile tronquée (max-h-36) : « Nouvelle conversation » hors de vue.
  out.C3_nouvelleConvMobile = await mp.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Nouvelle conversation/.test(x.textContent)); const r = b.getBoundingClientRect(); const z = b.closest('div.overflow-y-auto') || b.parentElement.parentElement.parentElement; const rz = z.getBoundingClientRect(); return { boutonHaut: Math.round(r.top), boutonBas: Math.round(r.bottom), conteneurBas: Math.round(rz.bottom), masque: r.top >= rz.bottom - 4 }; });
  // C4 : fil d'Ariane mobile illisible.
  out.C4_filArianeMobile = await mp.evaluate(() => { const s = document.querySelector('nav[aria-label="Fil d’Ariane"] [aria-current="page"]'); const r = s.getBoundingClientRect(); return { texte: s.textContent, largeurVisible: Math.round(r.width), largeurTexte: s.scrollWidth }; });
  await mp.screenshot({ path: `${P}/c3-c4-orchestrateur-mobile.png` });
  await m.close();
  // C5 : passage bureau → mobile : les deux volets s'ouvrent en dialogues modaux superposés.
  await p.setViewportSize({ width: 800, height: 900 }); await p.waitForTimeout(800);
  out.C5_redimensionnement = await p.evaluate(() => ({ menuDialogue: !!document.getElementById('left-navigation-sidebar-mobile'), agentsDialogue: !!document.getElementById('right-agents-sidebar-mobile') }));
  await p.screenshot({ path: `${P}/c5-redimensionnement-800.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  out.C5_unEscape = await p.evaluate(() => ({ menuDialogue: !!document.getElementById('left-navigation-sidebar-mobile'), agentsDialogue: !!document.getElementById('right-agents-sidebar-mobile') }));
  await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(600);
  const bm = p.locator('[aria-controls="left-navigation-sidebar"]'); if ((await bm.getAttribute('aria-expanded')) !== 'true') await bm.click();
  const ba = p.locator('[aria-controls="right-agents-sidebar"]'); if ((await ba.getAttribute('aria-expanded')) !== 'true') await ba.click();
  await p.waitForTimeout(500);
  // C6 : section non reflétée dans l'URL : recharger Kanban ramène à l'Assistant IA.
  await p.getByRole('navigation', { name: 'Menu principal Dept achat' }).getByRole('button', { name: 'Kanban', exact: true }).click();
  const urlKanban = p.url(); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800);
  out.C6_url = { urlSurKanban: urlKanban, apresRechargement: (await p.locator('nav[aria-label="Menu principal Dept achat"] [aria-current="page"]').first().textContent()).trim() };
  // C7 : plus de h1 dès qu'une conversation contient un message.
  await ta.fill('Test titre'); await ta.press('Enter'); await p.waitForTimeout(800);
  out.C7_h1ApresMessage = await p.locator('h1').count();
  // C8 : la réponse de l'orchestrateur n'est pas annoncée (aucune région live autour du fil).
  out.C8_regionLive = await p.evaluate(() => document.querySelectorAll('[aria-live], [role="log"], [role="status"]').length);
  // C9 : « Effacer l'historique local » sans confirmation.
  let dialogue = false; p.once('dialog', (d) => { dialogue = true; d.dismiss(); });
  await p.getByRole('button', { name: /effacer l.historique local/i }).click(); await p.waitForTimeout(300);
  out.C9_effacement = { confirmation: dialogue, messagesRestants: await p.evaluate(() => JSON.parse(localStorage.getItem('dept_achat.conversations.v1')).threads[0].messages.length) };
  // C10 : compteurs du tableau de bord : valeur au repos 0,00 $ puis animation 1,5 s.
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, storageState: await ctx.storageState() });
  const cp = await c.newPage();
  const lectures = [];
  cp.on('response', async (r) => { if (r.url().includes('/api/finance')) { for (const t of [30, 300, 900]) { await cp.waitForTimeout(t === 30 ? 30 : t - (t === 300 ? 30 : 300)); lectures.push({ ms: t, kpi: await cp.evaluate(() => { const h = [...document.querySelectorAll('p')].find((x) => x.textContent === 'Budgets & entrées'); return h ? h.parentElement.innerText.split('\n')[1] : null; }).catch(() => null) }); } } });
  await cp.goto(BASE + 'tableau-de-bord'); await cp.waitForTimeout(2500);
  out.C10_compteurs = lectures;
  // C11 : chevauchement mini-courbe / montant des KPI à 1440.
  out.C11_kpi = await cp.evaluate(() => [...document.querySelectorAll('svg.h-9.w-24')].map((s) => { const r = s.getBoundingClientRect(); const m = s.previousElementSibling || s.parentElement.firstElementChild; const rm = m.getBoundingClientRect(); return { montantDroite: Math.round(rm.right), courbeGauche: Math.round(r.left), chevauche: rm.right > r.left }; }));
  await cp.locator('main').screenshot({ path: `${P}/c11-kpi-bureau.png`, clip: undefined }).catch(() => {});
  await cp.screenshot({ path: `${P}/c11-kpi-bureau.png`, clip: { x: 280, y: 180, width: 1160, height: 200 } });
  // C12 : étiquette « Démonstration » une seule fois ; cartes KPI sans marqueur.
  out.C12_demo = await cp.evaluate(() => ({ occurrences: (document.body.innerText.match(/Démonstration/g) || []).length }));
  // C13 : décimales au point dans la répartition.
  out.C13_decimales = await cp.evaluate(() => (document.body.innerText.match(/\(\d+\.\d%\)|\d+\.\d %/g) || []).slice(0, 4));
  // C14 : boucle infinie de la lueur du panneau sombre.
  out.C14_boucles = await cp.evaluate(() => document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations === Infinity).map((a) => a.animationName));
  // C15 : animation de largeur des volets (mise en page) : mesure du nombre de largeurs différentes du <main> pendant la fermeture.
  await cp.goto(BASE, { waitUntil: 'networkidle' }); await cp.waitForTimeout(1000);
  await cp.locator('[aria-controls="left-navigation-sidebar"]').click();
  const largeurs = []; for (let i = 0; i < 12; i++) { largeurs.push(await cp.evaluate(() => Math.round(document.querySelector('main').getBoundingClientRect().width))); await cp.waitForTimeout(30); }
  out.C15_largeurMainPendantFermeture = [...new Set(largeurs)];
  // C16 : fil d'Ariane tronqué en bureau 1440 avec les deux volets.
  await cp.locator('[aria-controls="left-navigation-sidebar"]').click(); await cp.waitForTimeout(600);
  out.C16_filArianeBureau = await cp.evaluate(() => { const s = document.querySelector('nav[aria-label="Fil d’Ariane"] [aria-current="page"]'); return { visible: Math.round(s.getBoundingClientRect().width), texte: s.scrollWidth }; });
  await b.close();
  console.log(JSON.stringify(out, null, 1));
})();
