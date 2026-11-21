#!/usr/bin/env node
// Séquences d'interface de la vidéo complète présentée par Zakaria Belmeddah : une par page du menu,
// puis une demande simulée (dispatch) et ses résultats. Chaque séquence dure au moins le temps de sa
// réplique (--durees : JSON { id: secondes }), plus une marge.
// Usage : node sequences-complet.cjs --demo <démo ?video> --durees durees.json --sortie <dossier>
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const DEMO = opt('demo'); const SORTIE = opt('sortie'); const DUREES = JSON.parse(fs.readFileSync(opt('durees'), 'utf8'));
const L = 1920, H = 1080; const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon' };
const RELEVE = 'date,description,montant\n2026-05-02,Paiement client Boreal,12500.00\n2026-05-05,Loyer mai,-3200.00\n2026-05-09,Hydro-Quebec,-412.37\n2026-05-12,Depot client Levis,8740.00\n2026-05-20,Frais bancaires,-24.95\n';
const GL = 'date,description,montant\n2026-05-01,Facture 4521 Atelier Boreal,12500.00\n2026-05-05,Loyer mai,-3200.00\n2026-05-08,Hydro-Quebec mai,-412.37\n2026-05-12,Facture 4518 Constructions Levis,8740.00\n2026-05-28,Fournitures bureau,-186.20\n';

function servir() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      let p = path.join(DEMO, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
      if (!fs.existsSync(p)) { r.statusCode = 404; return r.end(); }
      const taille = fs.statSync(p).size; const plage = q.headers.range && /bytes=(\d+)-(\d*)/.exec(q.headers.range);
      r.setHeader('content-type', TYPES[path.extname(p)] || 'application/octet-stream'); r.setHeader('accept-ranges', 'bytes');
      if (plage) { const d = +plage[1], f = plage[2] ? +plage[2] : taille - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${d}-${f}/${taille}`); r.setHeader('content-length', f - d + 1); return fs.createReadStream(p, { start: d, end: f }).pipe(r); }
      r.setHeader('content-length', taille); fs.createReadStream(p).pipe(r);
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'z12-csv-'));
  fs.writeFileSync(path.join(tmp, 'releve-desjardins-mai.csv'), RELEVE); fs.writeFileSync(path.join(tmp, 'grand-livre-mai.csv'), GL);
  const srv = await servir(); const base = `http://127.0.0.1:${srv.address().port}`;
  const nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await nav.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: 1, colorScheme: 'dark' });
  await ctx.addInitScript(() => { try { localStorage.setItem('z12-dark', '1'); localStorage.removeItem('z12-sandbox-history'); } catch {} });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  let images = null; let dossier = null;
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    if (images) { const f = path.join(dossier, `${String(images.length).padStart(6, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(data, 'base64')); images.push({ f, t: metadata.timestamp }); }
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const defiler = async (px, duree, x = L / 2 + 200, y = H / 2) => {
    await page.mouse.move(x, y); const debut = Date.now(); let fait = 0;
    while (Math.abs(fait) < Math.abs(px)) {
      const cible = px * Math.min(1, (Date.now() - debut + 40) / duree); const pas = cible - fait;
      if (Math.abs(pas) >= 1) { await page.mouse.wheel(0, pas); fait += pas; }
      await pause(30); if (Date.now() - debut > duree + 400) break;
    }
  };
  const menu = async (nom) => { await page.getByRole('button', { name: nom, exact: true }).first().click(); await pause(700); };
  const bouton = (nom) => page.getByRole('button', { name: nom }).or(page.getByRole('tab', { name: nom })).first();

  async function sequence(id, actions, marge = 1.2) {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), `z12-${id}-`)); images = [];
    const t0 = Date.now();
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: L, maxHeight: H });
    await actions();
    const reste = ((DUREES[id] || 0) + marge) * 1000 - (Date.now() - t0); if (reste > 0) await pause(reste);
    const tFin = Date.now() / 1000; await cdp.send('Page.stopScreencast'); await pause(200);
    const im = images; images = null;
    const lignes = ['ffconcat version 1.0'];
    im.forEach((x, i) => lignes.push(`file '${x.f}'`, `duration ${(i < im.length - 1 ? Math.max(0.001, im[i + 1].t - x.t) : Math.max(0.5, tFin - x.t)).toFixed(4)}`));
    lignes.push(`file '${im[im.length - 1].f}'`);
    fs.writeFileSync(path.join(dossier, 'liste.txt'), lignes.join('\n'));
    const out = path.join(SORTIE, `${id}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dossier, 'liste.txt'),
      '-vf', `scale=${L}:${H},fps=30,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', out]);
    fs.rmSync(dossier, { recursive: true, force: true });
    console.log(`${id}.mp4 · ${(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString()).toFixed(1)} s (voix ${DUREES[id] || '—'} s)`);
  }

  // Page d'accueil, brièvement.
  await page.goto(`${base}/landing.html`, { waitUntil: 'networkidle' }); await pause(800);
  await sequence('c01-accueil', async () => { await pause(2500); await defiler(700, 2500); });

  await page.goto(`${base}/index.html?video`, { waitUntil: 'networkidle' }); await pause(1200);
  await sequence('c02-studio', async () => {
    await pause(2500); await page.mouse.move(700, 130); await pause(2500);                     // banc
    await page.mouse.move(960, 520); await pause(3000);                                          // orchestrateur
    await page.mouse.move(1800, 300); await pause(3500);                                         // panneau de droite
    for (const t of ['Sources', 'Coût', 'Workflow']) { await bouton(new RegExp('^' + t)).click().catch(() => {}); await pause(900); }
    await page.mouse.move(960, 1040); await pause(1500);                                         // zone de saisie
  });
  await menu('Tableau de bord');
  await sequence('c03-tableau', async () => { await pause(4000); await defiler(600, 3000); await pause(3500); await defiler(600, 2500); await pause(2000); });
  await menu('Documents');
  await sequence('c04-documents', async () => { await pause(4000); await defiler(500, 2500); await pause(2500); });
  await menu('Pipeline RAG');
  await sequence('c05-pipeline', async () => { await pause(4500); await defiler(500, 2500); await pause(1500); });
  await menu('Gouvernance');
  await sequence('c06-gouvernance', async () => { await pause(4500); await defiler(600, 3000); await pause(2500); });
  await menu('Équipe');
  await sequence('c07-equipe', async () => {
    await pause(3000);
    for (const n of ['Sophie Mercier', 'Natalie Chen', 'Isabelle Roy', 'Patrick Gagnon']) { await page.getByText(n, { exact: true }).first().click().catch(() => {}); await pause(1900); }
  });
  await menu('Paramètres');
  await sequence('c08-parametres', async () => {
    await pause(2500);
    for (const t of ['Budgets', 'Modèles des agents']) { await bouton(t).click().catch(() => {}); await pause(3200); }
  });
  await menu('Sandbox IA');
  await sequence('c09-sandbox', async () => { await pause(1200); await page.getByText('Ratios financiers PME').first().click(); await pause(5500); });
  await menu('Rapprochement');
  await sequence('c10-rapprochement', async () => {
    await pause(1200); const f = page.locator('input[type=file]');
    await f.nth(0).setInputFiles(path.join(tmp, 'releve-desjardins-mai.csv')); await pause(1000);
    await f.nth(1).setInputFiles(path.join(tmp, 'grand-livre-mai.csv')); await pause(1000);
    await page.getByRole('button', { name: /Lancer le Rapprochement/ }).click(); await pause(4200);
    await defiler(400, 2000); await pause(1000);
  });

  // Demande simulée et résultats.
  await menu('Studio'); await pause(600);
  await sequence('c12-demande', async () => {
    const champ = page.locator('textarea').first(); await champ.click();
    await champ.pressSequentially('Notre PME manufacturière veut automatiser sa ligne de production en 2026 : quelles subventions et crédits d\'impôt viser, et quel effet sur notre trésorerie ?', { delay: 22 });
    await pause(400); await champ.press('Enter');
  }, 0.4);
  await sequence('c13-resultats', async () => {
    await page.waitForFunction(() => /URGENT/.test(document.body.innerText), null, { timeout: 40000 }).catch(() => {});
    await pause(1800);
    // Les réponses de chaque spécialiste, dépliées une à une sous la synthèse.
    const reponses = page.locator('details > summary');
    const n = await reponses.count();
    for (let i = 0; i < n; i++) {
      await reponses.nth(i).scrollIntoViewIfNeeded().catch(() => {}); await pause(500);
      await reponses.nth(i).click().catch(() => {}); await pause(1200); await defiler(260, 900); await pause(1500);
    }
    for (const t of ['Sources', 'Coût', 'Workflow']) { await bouton(new RegExp('^' + t)).click().catch(() => {}); await pause(1400); }
  });

  await nav.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
})().catch((e) => { console.error(e); process.exit(1); });
