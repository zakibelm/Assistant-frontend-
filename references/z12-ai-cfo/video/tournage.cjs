#!/usr/bin/env node
// Vidéo de présentation de Z12 AI CFO Suite (version livrée, données simulées), tournée par Playwright.
// Parcours : carte d'ouverture → page d'accueil (façade, équipe, orchestration, Loi 25, tarifs) →
// application (Studio, menu, tableau de bord, documents, pipeline, gouvernance, équipe, paramètres,
// thèmes) → scène de traitement d'une vraie demande (dispatch, travail en parallèle, synthèse) →
// ce que le cabinet y gagne → carte de fin.
//
// Prérequis : la démo construite dans .publication/z12-ai-cfo/livree/ (copie de démonstration de
// sorties/z12-ai-cfo : /api simulée dans le navigateur, aucun appel réseau).
// Usage : node references/z12-ai-cfo/video/tournage.cjs [--demo dossier] [--narration fichier] [--sortie chemin.mp4]
// L'application est ouverte avec ?video : la démo simule alors le rythme d'un vrai traitement (routage,
// spécialistes, synthèse) au lieu de répondre instantanément.
//
// Capture : screencast CDP en JPEG qualité 92 (bien plus net que l'enregistrement vidéo de Playwright),
// puis ffmpeg assemble les images à leur horodatage réel et encode en H.264 30 i/s.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const RACINE = path.resolve(__dirname, '..', '..', '..');
const argD = process.argv.indexOf('--demo');
const DEMO = argD > 0 ? path.resolve(process.argv[argD + 1]) : path.join(RACINE, '.publication', 'z12-ai-cfo', 'livree');
const arg = process.argv.indexOf('--sortie');
const SORTIE = arg > 0 ? path.resolve(process.argv[arg + 1]) : path.join(__dirname, 'presentation-z12.mp4');
const L = 1920, H = 1080;
// Narration : voix « Benoit » (HeyGen, français du Québec), générée d'un seul tenant puis découpée par scène
// d'après ses horodatages (narration-segments.json). Fichier : narration.mp3 (ou --narration chemin).
const argN = process.argv.indexOf('--narration');
const NARRATION = argN > 0 ? path.resolve(process.argv[argN + 1]) : path.join(__dirname, 'narration.mp3');

if (!fs.existsSync(path.join(DEMO, 'index.html'))) { console.error(`Démo introuvable : ${DEMO}`); process.exit(1); }
const police = (motif) => fs.readdirSync(path.join(DEMO, 'assets')).find((f) => f.startsWith(motif) && f.endsWith('.woff2'));
const LOGO = fs.readdirSync(path.join(DEMO, 'assets')).find((f) => f.startsWith('logo-z12'));

// ---------- Cartes plein écran (ouverture, bénéfices, fin), aux jetons du produit ----------
function carte({ surtitre = '', titre, texte = '', liste = [], pied = '' }) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@font-face{font-family:N;src:url(/assets/${police('newsreader')}) format('woff2');font-weight:200 800;font-style:normal}
@font-face{font-family:G;src:url(/assets/${police('hanken')}) format('woff2');font-weight:100 900}
@font-face{font-family:M;src:url(/assets/${police('ibm-plex-mono-400')}) format('woff2')}
html,body{margin:0;height:100%;background:#0c0f0e;color:#ecebe6;font-family:G,sans-serif}
.c{height:100%;display:flex;flex-direction:column;justify-content:center;padding:0 180px;box-sizing:border-box;
  background:radial-gradient(1200px 700px at 78% 30%,rgba(63,212,154,.10),transparent 60%)}
.logo{width:120px;opacity:0;animation:e .9s .1s forwards}
.s{font-family:M,monospace;font-size:22px;color:#3fd49a;margin:40px 0 18px;opacity:0;animation:e .9s .3s forwards}
h1{font-family:N,serif;font-weight:400;font-size:104px;line-height:1.02;margin:0;max-width:1400px;opacity:0;animation:e 1s .45s forwards}
h1 em{color:#3fd49a}
p{font-size:34px;line-height:1.45;color:#b9c2bd;max-width:1250px;margin:34px 0 0;opacity:0;animation:e 1s .7s forwards}
ul{list-style:none;padding:0;margin:48px 0 0;max-width:1450px;border-top:1px solid rgba(236,235,230,.16)}
li{display:grid;grid-template-columns:90px 1fr;gap:24px;padding:22px 0;border-bottom:1px solid rgba(236,235,230,.16);
  font-size:32px;line-height:1.35;opacity:0;animation:e .8s forwards}
li b{font-family:N,serif;font-weight:500;color:#fff}
li span{font-family:M,monospace;color:#3fd49a;font-size:24px;padding-top:6px}
.pied{position:absolute;left:180px;bottom:70px;font-family:M,monospace;font-size:20px;color:#7e8a84}
@keyframes e{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
</style></head><body><div class="c">
<img class="logo" src="/assets/${LOGO}" alt="">
${surtitre ? `<div class="s">${surtitre}</div>` : ''}<h1>${titre}</h1>${texte ? `<p>${texte}</p>` : ''}
${liste.length ? `<ul>${liste.map((l, i) => `<li style="animation-delay:${0.9 + i * 0.55}s"><span>${String(i + 1).padStart(2, '0')}</span><div>${l}</div></li>`).join('')}</ul>` : ''}
</div>${pied ? `<div class="pied">${pied}</div>` : ''}</body></html>`;
}
const CARTES = {
  ouverture: carte({
    surtitre: 'Présentation · Z12 AI CFO Suite',
    titre: 'Votre bureau CPA,<br><em>au travail.</em>',
    texte: 'Neuf spécialistes IA coordonnés par un orchestrateur, pour les cabinets comptables et les PME du Québec.',
    pied: 'Démonstration — données simulées dans le navigateur',
  }),
  gains: carte({
    surtitre: 'Ce que le cabinet y gagne',
    titre: 'Une question, <em>toute l\'équipe.</em>',
    liste: [
      '<b>Plusieurs expertises sur une seule demande.</b> L\'orchestrateur choisit les bons spécialistes et les fait travailler ensemble, en parallèle ou en séquence.',
      '<b>Une réponse prête à décider.</b> Synthèse exécutive priorisée (urgent, prioritaire, normal), chaque partie signée par son spécialiste.',
      '<b>Un suivi de bout en bout.</b> Documents, pipeline RAG, tableau de bord et dossiers clients au même endroit.',
      '<b>La conformité sous les yeux.</b> Gouvernance Loi 25 et cadres canadiens suivis dans l\'outil, budget de consommation visible.',
    ],
    pied: 'Démonstration — les chiffres et réponses affichés sont des exemples',
  }),
  fin: carte({
    surtitre: 'Z12 AI CFO Suite',
    titre: 'Anticipez. Analysez.<br><em>Décidez.</em>',
    texte: 'Demandez votre accès et confiez votre première question au cabinet.',
    pied: 'Démonstration — données simulées',
  }),
};

// ---------- Légendes incrustées sur les pages de l'interface ----------
const LEGENDE = `(() => {
  const css = '#lg{position:fixed;left:48px;bottom:48px;z-index:2147483647;max-width:820px;padding:26px 32px 28px;'
    + 'background:rgba(12,15,14,.9);border-left:4px solid #3fd49a;color:#ecebe6;box-shadow:0 18px 50px rgba(0,0,0,.35);'
    + 'opacity:0;transform:translateY(14px);transition:opacity .45s cubic-bezier(.22,1,.36,1),transform .45s cubic-bezier(.22,1,.36,1);pointer-events:none}'
    + '#lg.v{opacity:1;transform:none}#lg .e{font:500 17px/1.2 "IBM Plex Mono",monospace;color:#3fd49a;margin-bottom:10px}'
    + '#lg .t{font:400 38px/1.15 "Newsreader",Georgia,serif;margin:0 0 8px}#lg .x{font:400 22px/1.45 "Hanken Grotesk",system-ui,sans-serif;color:#c3ccc7}';
  window.__legende = (etape, titre, texte) => {
    let el = document.getElementById('lg');
    if (!el) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
      el = document.createElement('div'); el.id = 'lg'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
    el.style.bottom = document.querySelector('textarea') ? '150px' : '48px';
    el.classList.remove('v');
    setTimeout(() => { el.innerHTML = (etape ? '<div class="e">' + etape + '</div>' : '') + '<div class="t">' + titre + '</div>' + (texte ? '<div class="x">' + texte + '</div>' : '');
      el.classList.add('v'); }, el.innerHTML ? 380 : 0);
  };
  window.__cacher = () => { const el = document.getElementById('lg'); if (el) el.classList.remove('v'); };
})();`;

// ---------- Serveur statique de la démo + cartes ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.png': 'image/png', '.ico': 'image/x-icon' };
function servir() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u.startsWith('/__carte/')) { r.setHeader('content-type', TYPES['.html']); return r.end(CARTES[u.slice(9)] || ''); }
      let p = path.join(DEMO, u); if (p.endsWith('/')) p += 'index.html';
      if (!fs.existsSync(p)) { r.statusCode = 404; return r.end(); }
      const taille = fs.statSync(p).size; const plage = q.headers.range && /bytes=(\d+)-(\d*)/.exec(q.headers.range);
      r.setHeader('content-type', TYPES[path.extname(p)] || 'application/octet-stream'); r.setHeader('accept-ranges', 'bytes');
      if (plage) { const d = +plage[1], f = plage[2] ? +plage[2] : taille - 1; r.statusCode = 206; r.setHeader('content-range', `bytes ${d}-${f}/${taille}`); r.setHeader('content-length', f - d + 1); return fs.createReadStream(p, { start: d, end: f }).pipe(r); }
      r.setHeader('content-length', taille); fs.createReadStream(p).pipe(r);
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const srv = await servir();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await nav.newContext({ viewport: { width: L, height: H }, deviceScaleFactor: 1, colorScheme: 'dark' });
  await ctx.addInitScript(() => { try { localStorage.setItem('z12-dark', '1'); } catch {} });
  await ctx.addInitScript(LEGENDE);
  const page = await ctx.newPage();
  const legende = (e, t, x) => page.evaluate(([a, b, c]) => window.__legende && window.__legende(a, b, c), [e, t, x]).catch(() => {});
  const cacher = () => page.evaluate(() => window.__cacher && window.__cacher()).catch(() => {});
  // Défilement réglé sur l'horloge : sur une page lourde, chaque cran prend plus de temps ; on envoie alors
  // de plus grands crans pour finir dans la durée prévue, au lieu de prendre du retard sur la narration.
  const defiler = async (px, duree) => {
    const debut = Date.now(); let fait = 0;
    while (Math.abs(fait) < Math.abs(px)) {
      const cible = px * Math.min(1, (Date.now() - debut + 40) / duree);
      const pas = cible - fait; if (Math.abs(pas) >= 1) { await page.mouse.wheel(0, pas); fait += pas; }
      await pause(30);
      if (Date.now() - debut > duree + 400) { if (Math.abs(px - fait) >= 1) await page.mouse.wheel(0, px - fait); break; }
    }
  };
  const vers = async (sel, duree = 2200) => {
    const y = await page.evaluate((s) => { const el = document.querySelector(s); return el ? el.getBoundingClientRect().top : 0; }, sel);
    await defiler(y, duree);
  };
  const menu = async (nom) => { await page.getByRole('button', { name: nom, exact: true }).first().click(); await pause(900); };

  // Capture : screencast CDP.
  const dossierImages = fs.mkdtempSync(path.join(os.tmpdir(), 'z12-video-'));
  const images = [];
  const cdp = await ctx.newCDPSession(page);
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const f = path.join(dossierImages, `${String(images.length).padStart(6, '0')}.jpg`);
    fs.writeFileSync(f, Buffer.from(data, 'base64')); images.push({ f, t: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  const demarrer = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: L, maxHeight: H, everyNthFrame: 1 });

  // Chaque scène dure au moins le temps de sa phrase de narration (narration-segments.json), plus une respiration.
  const SEGMENTS = JSON.parse(fs.readFileSync(path.join(__dirname, 'narration-segments.json'), 'utf8'));
  const reperes = [];
  const scene = async (k, actions, minimum = 0) => {
    const t0 = Date.now(); reperes.push({ k, t: t0 / 1000 });
    await actions();
    const voulu = Math.max(minimum, (SEGMENTS[k].fin - SEGMENTS[k].debut) * 1000 + 650);
    const reste = voulu - (Date.now() - t0); if (reste > 0) await pause(reste);
  };

  // Ouverture
  await page.goto(`${base}/__carte/ouverture`); await page.evaluate(() => document.fonts.ready);
  await demarrer(); await pause(400);
  await scene(0, async () => {});

  // Page d'accueil
  await page.goto(`${base}/landing.html`, { waitUntil: 'networkidle' }); await pause(700);
  await scene(1, async () => { await legende('Page d\'accueil', 'Une entrée en matière immersive', 'La tour du cabinet, la nuit, dans les couleurs du produit.'); });
  await scene(2, async () => {
    await legende('Page d\'accueil', 'La façade s\'éclaire', 'Au défilement, la vidéo se range dans la façade : chaque fenêtre est un spécialiste.');
    await defiler(1700, 5600);
  });
  await scene(3, async () => {
    await legende('Essai en direct', 'Une demande, et le cabinet s\'organise', 'On choisit « Subventions disponibles 2026 » : les fenêtres retenues s\'allument.');
    const demande = page.locator('button.demande[data-demande="subventions"]');
    if (await demande.count()) {
      // Cadre : le bouton en bas de l'écran, la façade au-dessus, pour voir les fenêtres s'allumer.
      const y = await demande.evaluate((el) => el.getBoundingClientRect().top);
      await defiler(y - (H - 150), 900); await pause(700); await demande.click().catch(() => {});
    }
  }, 9000);
  await scene(4, async () => { await legende('Page d\'accueil', 'Neuf spécialistes, un registre', 'Fiscalité, trésorerie, audit, subventions, conformité, investissement…'); await vers('#agents', 2600); });
  await scene(5, async () => { await legende('Page d\'accueil', 'Du document brut à la décision', 'La chronologie d\'un traitement, phase par phase.'); await vers('#orchestration', 1600); await defiler(2200, 3000); });
  await scene(6, async () => { await legende('Page d\'accueil', 'Souverain, auditable, québécois', 'La Loi 25 et les cadres canadiens au cœur du produit.'); await vers('#pledge', 2400); });
  await scene(7, async () => { await legende('Page d\'accueil', 'Des formules claires', 'Et un seul geste pour commencer.'); await vers('#pricing', 1800); await pause(600); await vers('#cta', 1800); });

  // Application
  await page.goto(`${base}/index.html?video`, { waitUntil: 'networkidle' }); await pause(300);
  await scene(8, async () => { await legende('Application', 'Le Studio', 'Le banc des spécialistes en haut, la conversation au centre, le plan de travail à droite.'); });
  const ecrans = [
    [9, 'Tableau de bord', 'Tableau de bord', 'Les chiffres clés du cabinet et l\'activité des agents sur 30 jours.'],
    [10, 'Documents', 'Documents', 'Les pièces des clients, indexées pour la recherche documentaire (RAG).'],
    [11, 'Pipeline RAG', 'Pipeline RAG', 'Bronze → Silver → Gold → Ready : chaque document suit son traitement.'],
    [12, 'Gouvernance', 'Gouvernance & conformité', 'Loi 25, protection des renseignements personnels, cadres canadiens.'],
    [13, 'Équipe', 'L\'équipe', 'Neuf spécialistes, leurs rôles, leurs titres et leurs modèles.'],
    [14, 'Paramètres', 'Paramètres', 'Choix des modèles, budget de consommation, invitations.'],
  ];
  for (const [k, bouton, titre, texte] of ecrans) {
    await scene(k, async () => {
      await page.getByRole('button', { name: bouton, exact: true }).first().click(); await legende('Menu', titre, texte);
      await pause(900); await defiler(420, 1100); await pause(300); await defiler(-420, 500);
    }, 3300);
  }
  await scene(15, async () => {
    await legende('Deux ambiances', 'Le grand livre, le cabinet de nuit', 'Thème clair ou sombre, retenu d\'une visite à l\'autre.');
    const bascule = page.getByRole('button', { name: /Thème/ }).first();
    await bascule.click().catch(() => {}); await pause(2000); await bascule.click().catch(() => {});
  }, 5200);

  // Scène de traitement
  await menu('Studio');
  const champ = page.locator('textarea').first();
  await scene(16, async () => {
    await legende('Traitement en direct', 'Une vraie question de PME', 'Un dirigeant décrit son projet, comme il l\'écrirait à son CPA.');
    await champ.click();
    await champ.pressSequentially('Notre PME manufacturière veut automatiser sa ligne de production en 2026 : quelles subventions et crédits d\'impôt viser, et quel effet sur notre trésorerie ?', { delay: 26 });
  });
  await scene(17, async () => {
    await champ.press('Enter');
    await legende('1 · Orchestration et dispatch', 'L\'orchestrateur choisit les spécialistes', 'Subventions, fiscalité et trésorerie quittent le banc pour travailler en parallèle.');
  });
  await scene(18, async () => {
    await legende('2 · Travail en parallèle', 'Chacun répond dans son domaine', 'Programmes d\'aide, effet fiscal, financement relais.');
  });
  await scene(19, async () => {
    await page.waitForFunction(() => /URGENT/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
    await legende('3 · Synthèse exécutive', 'Une réponse prête à décider', 'Actions classées urgent, prioritaire, normal ; chaque partie est signée.');
    await page.mouse.move(L / 2, H / 2);
    for (let i = 0; i < 3; i++) { await defiler(380, 1200); await pause(500); }
  });
  await cacher(); await pause(500);

  // Bénéfices et fin
  await page.goto(`${base}/__carte/gains`);
  await scene(20, async () => {}, 10500);
  await page.goto(`${base}/__carte/fin`);
  await scene(21, async () => {}, 8500);

  const tFin = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  await pause(300);
  await nav.close(); srv.close();

  // Assemblage : chaque image dure jusqu'à la suivante (horodatage réel), puis encodage H.264 30 i/s.
  if (images.length < 10) { console.error('Trop peu d\'images capturées.'); process.exit(1); }
  const lignes = ['ffconcat version 1.0'];
  images.forEach((im, i) => {
    const d = i < images.length - 1 ? Math.max(0.001, images[i + 1].t - im.t) : Math.max(0.5, tFin - im.t);
    lignes.push(`file '${im.f}'`, `duration ${d.toFixed(4)}`);
  });
  lignes.push(`file '${images[images.length - 1].f}'`);
  const liste = path.join(dossierImages, 'liste.txt');
  fs.writeFileSync(liste, lignes.join('\n'));
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  const muette = path.join(dossierImages, 'muette.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', liste,
    '-vf', `scale=${L}:${H}:force_original_aspect_ratio=decrease,pad=${L}:${H}:(ow-iw)/2:(oh-ih)/2:color=0x0c0f0e,fps=30,format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-movflags', '+faststart', muette], { stdio: 'inherit' });
  // Narration : chaque segment de narration.wav est posé au début de sa scène (+0,35 s).
  const t0 = images[0].t;
  reperes.forEach(({ k, t }, i) => console.log(`  scène ${k} à ${(t - t0).toFixed(1)} s, dure ${((reperes[i + 1] ? reperes[i + 1].t : tFin) - t).toFixed(1)} s, voix ${(SEGMENTS[k].fin - SEGMENTS[k].debut).toFixed(1)} s`));
  const filtres = []; const etiquettes = [];
  reperes.forEach(({ k, t }, i) => {
    const sg = SEGMENTS[k]; const delai = Math.max(0, Math.round((t - t0 + 0.35) * 1000));
    filtres.push(`[1:a]atrim=start=${Math.max(0, sg.debut - 0.12).toFixed(3)}:end=${(sg.fin + 0.25).toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.04,afade=t=out:st=${(sg.fin - sg.debut + 0.2).toFixed(3)}:d=0.15,adelay=${delai}|${delai}[s${i}]`);
    etiquettes.push(`[s${i}]`);
  });
  filtres.push(`${etiquettes.join('')}amix=inputs=${etiquettes.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', muette, '-i', NARRATION, '-filter_complex', filtres.join(';'),
    '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', '-movflags', '+faststart', SORTIE], { stdio: 'inherit' });
  fs.rmSync(muette, { force: true });
  fs.rmSync(dossierImages, { recursive: true, force: true });
  const duree = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SORTIE]).toString().trim();
  console.log(`Vidéo : ${path.relative(RACINE, SORTIE)} · ${Math.round(+duree)} s · ${(fs.statSync(SORTIE).size / 1048576).toFixed(1)} Mo · ${images.length} images`);
})().catch((e) => { console.error(e); process.exit(1); });
