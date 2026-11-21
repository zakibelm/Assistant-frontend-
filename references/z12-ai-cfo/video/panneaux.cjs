#!/usr/bin/env node
// Panneaux graphiques de la vidéo présentée par Zak, aux jetons du produit (cabinet de nuit) :
// à droite des plans où Zak parle (840×1080) et carte de fin (1920×1080). Rendus en PNG par Playwright.
// Usage : node references/z12-ai-cfo/video/panneaux.cjs --demo <dossier de la démo> --sortie <dossier>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const DEMO = opt('demo', path.resolve(__dirname, '..', '..', '..', '.publication', 'z12-ai-cfo', 'livree'));
const SORTIE = opt('sortie', path.join(__dirname, 'panneaux'));
const A = path.join(DEMO, 'assets');
const f = (m) => 'file://' + path.join(A, fs.readdirSync(A).find((x) => x.startsWith(m)));

const CSS = `
@font-face{font-family:N;src:url(${f('newsreader')}) format('woff2');font-weight:200 800}
@font-face{font-family:G;src:url(${f('hanken')}) format('woff2');font-weight:100 900}
@font-face{font-family:M;src:url(${f('ibm-plex-mono-400')}) format('woff2')}
html,body{margin:0;background:#0c0f0e;color:#ecebe6;font-family:G,sans-serif}
.p{box-sizing:border-box;height:1080px;padding:0 90px;display:flex;flex-direction:column;justify-content:center;
  background:radial-gradient(900px 600px at 80% 20%,rgba(63,212,154,.10),transparent 60%),#0c0f0e;border-left:1px solid rgba(236,235,230,.12)}
.logo{width:110px;margin-bottom:46px}
.e{font-family:M,monospace;font-size:22px;color:#3fd49a;margin-bottom:18px}
h1{font-family:N,serif;font-weight:400;font-size:76px;line-height:1.04;margin:0}
h1 em{color:#3fd49a}
p{font-size:30px;line-height:1.45;color:#b9c2bd;margin:28px 0 0}
ul{list-style:none;padding:0;margin:40px 0 0;border-top:1px solid rgba(236,235,230,.16)}
li{padding:22px 0;border-bottom:1px solid rgba(236,235,230,.16);font-size:30px;line-height:1.3;display:grid;grid-template-columns:64px 1fr}
li span{font-family:M,monospace;color:#3fd49a;font-size:22px;padding-top:6px}
.btn{display:inline-block;margin-top:44px;padding:26px 40px;background:#3fd49a;color:#04170f;font-weight:700;font-size:34px;border-radius:10px}
.fin{width:1920px;align-items:flex-start;padding:0 200px;border:0}
.fin h1{font-size:112px}
.tag{display:inline-flex;align-items:center;gap:14px;padding:14px 22px;background:rgba(12,15,14,.92);border:1px solid rgba(63,212,154,.5);border-radius:10px}
.tag b{font-family:M,monospace;font-weight:400;color:#3fd49a;font-size:20px}.tag span{font-family:N,serif;font-size:30px;color:#fff}
body.t{background:transparent}
.fin .pied{position:absolute;left:200px;bottom:80px;font-family:M,monospace;font-size:20px;color:#7e8a84}
`;
const logo = `<img class="logo" src="${f('logo-z12')}">`;
const PANNEAUX = {
  intro: [840, `${logo}<div class="e">Fondateur · Z12</div><h1>Zakaria<br>Belmeddah</h1><p>Z12 AI CFO Suite :<br>votre bureau CPA, au travail.</p>`],
  demande: [840, `${logo}<div class="e">Démonstration</div><h1>Une vraie <em>demande</em></h1><p>La question d'un dirigeant de PME,<br>traitée par le cabinet.</p>`],
  voici: [840, `${logo}<div class="e">La solution</div><h1>Z12 AI<br><em>CFO Suite</em></h1><p>Neuf spécialistes IA,<br>un orchestrateur.</p>`],
  gains: [840, `<div class="e">Pour votre cabinet</div><h1>Ce que vous <em>y gagnez</em></h1><ul>
    <li><span>01</span><div>Plusieurs expertises sur une seule demande</div></li>
    <li><span>02</span><div>Une réponse prête à décider</div></li>
    <li><span>03</span><div>La conformité Loi 25 sous les yeux</div></li></ul>`],
  cta: [840, `${logo}<div class="e">Avec vos propres dossiers</div><h1>Réservez votre <em>démo personnalisée</em></h1><div class="btn">Réserver ma démo →</div>`],
  fin: [1920, `<div class="p fin">${logo}<div class="e">Z12 AI CFO Suite</div><h1>Anticipez. Analysez.<br><em>Décidez.</em></h1><div class="btn">Réservez votre démo</div><div class="pied">Démonstration — les données affichées dans l'application sont simulées</div></div>`],
};

const CHAPITRES = ['Studio', 'Tableau de bord', 'Documents', 'Pipeline RAG', 'Gouvernance', 'Équipe', 'Paramètres', 'Sandbox IA', 'Rapprochement bancaire', 'Demande en direct', 'Réponses et synthèse'];
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch();
  for (const [nom, [largeur, corps]] of Object.entries(PANNEAUX)) {
    const page = await nav.newPage({ viewport: { width: largeur, height: 1080 } });
    const html = nom === 'fin' ? corps : `<div class="p">${corps}</div>`;
    // Page écrite dans un fichier : une page sans origine (setContent) ne charge pas les polices ni le logo en file://.
    const fichier = path.join(SORTIE, `_${nom}.html`);
    fs.writeFileSync(fichier, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
    await page.goto('file://' + fichier);
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SORTIE, `${nom}.png`) });
    await page.close(); fs.rmSync(fichier);
  }
  // Étiquettes de chapitre (PNG transparent), posées sur l'interface au montage.
  for (const [i, nom] of CHAPITRES.entries()) {
    const page = await nav.newPage({ viewport: { width: 700, height: 90 } });
    const fichier = path.join(SORTIE, `_tag${i}.html`);
    fs.writeFileSync(fichier, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${CSS}</style></head><body class="t"><div class="tag"><b>${String(i + 1).padStart(2, '0')}</b><span>${nom}</span></div></body></html>`);
    await page.goto('file://' + fichier); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
    await page.locator('.tag').screenshot({ path: path.join(SORTIE, `tag-${String(i + 1).padStart(2, '0')}.png`), omitBackground: true });
    await page.close(); fs.rmSync(fichier);
  }
  await nav.close();
  console.log('Panneaux :', Object.keys(PANNEAUX).join(', '));
})().catch((e) => { console.error(e); process.exit(1); });
