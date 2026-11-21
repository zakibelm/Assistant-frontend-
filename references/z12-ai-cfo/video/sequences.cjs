#!/usr/bin/env node
// Séquences d'interface pour la vidéo présentée par Zak (montage.cjs les assemble avec les plans parlés).
// Trois séquences muettes, 1920×1080, sans légende (c'est le présentateur qui commente) :
//   accueil.mp4     page d'accueil : tour, façade, essai « Subventions disponibles 2026 »
//   menu.mp4        application : Studio, Tableau de bord, Documents, Gouvernance, Équipe
//   traitement.mp4  une vraie question, dispatch, travail en parallèle, synthèse exécutive
// Usage : node references/z12-ai-cfo/video/sequences.cjs --demo <dossier de la démo> [--sortie dossier]
// La démo est ouverte avec ?video (rythme d'un vrai traitement). Capture : screencast CDP, JPEG 92.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const DEMO = opt('demo', path.resolve(__dirname, '..', '..', '..', '.publication', 'z12-ai-cfo', 'livree'));
const SORTIE = opt('sortie', path.join(__dirname, 'sequences'));
const L = 1920, H = 1080;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon' };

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
  const srv = await servir(); const base = `http://127.0.0.1:${srv.address().port}`;
  const nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await nav.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: 1, colorScheme: 'dark' });
  await ctx.addInitScript(() => { try { localStorage.setItem('z12-dark', '1'); } catch {} });
  // Le ruban « Démo » reste visible : honnête sur la nature des données affichées.
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  let images = null; let dossier = null;
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    if (images) { const f = path.join(dossier, `${String(images.length).padStart(6, '0')}.jpg`); fs.writeFileSync(f, Buffer.from(data, 'base64')); images.push({ f, t: metadata.timestamp }); }
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const defiler = async (px, duree) => {
    const debut = Date.now(); let fait = 0;
    while (Math.abs(fait) < Math.abs(px)) {
      const cible = px * Math.min(1, (Date.now() - debut + 40) / duree); const pas = cible - fait;
      if (Math.abs(pas) >= 1) { await page.mouse.wheel(0, pas); fait += pas; }
      await pause(30); if (Date.now() - debut > duree + 400) break;
    }
  };
  const menu = (nom) => page.getByRole('button', { name: nom, exact: true }).first().click();

  async function sequence(nom, actions) {
    dossier = fs.mkdtempSync(path.join(os.tmpdir(), `z12-seq-${nom}-`)); images = [];
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: L, maxHeight: H });
    await actions();
    const tFin = Date.now() / 1000; await cdp.send('Page.stopScreencast'); await pause(200);
    const im = images; images = null;
    const lignes = ['ffconcat version 1.0'];
    im.forEach((x, i) => lignes.push(`file '${x.f}'`, `duration ${(i < im.length - 1 ? Math.max(0.001, im[i + 1].t - x.t) : Math.max(0.5, tFin - x.t)).toFixed(4)}`));
    lignes.push(`file '${im[im.length - 1].f}'`);
    fs.writeFileSync(path.join(dossier, 'liste.txt'), lignes.join('\n'));
    const out = path.join(SORTIE, `${nom}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dossier, 'liste.txt'),
      '-vf', `scale=${L}:${H},fps=30,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', out]);
    fs.rmSync(dossier, { recursive: true, force: true });
    const d = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString().trim();
    console.log(`${nom}.mp4 · ${(+d).toFixed(1)} s`);
  }

  // Accueil
  await page.goto(`${base}/landing.html`, { waitUntil: 'networkidle' }); await pause(800);
  await sequence('accueil', async () => {
    await pause(3500);
    await defiler(1700, 6000); await pause(800);
    const demande = page.locator('button.demande[data-demande="subventions"]');
    const y = await demande.evaluate((el) => el.getBoundingClientRect().top);
    await defiler(y - (H - 150), 900); await pause(900);
    await demande.click(); await pause(8000);
  });

  // Menu de l'application
  await page.goto(`${base}/index.html?video`, { waitUntil: 'networkidle' }); await pause(800);
  await sequence('menu', async () => {
    await pause(3200);
    for (const [nom, ms] of [['Tableau de bord', 4200], ['Documents', 3600], ['Gouvernance', 4200], ['Équipe', 4400]]) {
      await menu(nom); await pause(ms);
    }
  });

  // Traitement
  await menu('Studio'); await pause(900);
  await sequence('traitement', async () => {
    await pause(800);
    const champ = page.locator('textarea').first(); await champ.click();
    await champ.pressSequentially('Notre PME manufacturière veut automatiser sa ligne de production en 2026 : quelles subventions et crédits d\'impôt viser, et quel effet sur notre trésorerie ?', { delay: 24 });
    await pause(500); await champ.press('Enter');
    await page.waitForFunction(() => /URGENT/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
    await pause(1500); await page.mouse.move(L / 2, H / 2);
    for (let i = 0; i < 3; i++) { await defiler(380, 1200); await pause(600); }
    await pause(2500);
  });

  await nav.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
