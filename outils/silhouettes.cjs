#!/usr/bin/env node
// Revue de composition : les variantes ont-elles vraiment des silhouettes différentes ?
// Usage : node outils/silhouettes.cjs <nom> [id…] [--chemin route]   (par défaut : les variantes de propositions.json)
//   --chemin : écran à comparer dans une application à plusieurs routes (ex. tableau-de-bord) ; les
//   résultats sont alors écrits sous silhouettes-<route>.* au lieu de silhouettes.*.
//
// Pour l'original et chaque variante, en mobile et en bureau :
//   - capture du PREMIER ÉCRAN en niveaux de gris (la couleur ne compte pas) ;
//   - relevé du DOM : où sont le titre principal, la preuve (zone [data-preuve], sinon le plus grand visuel
//     non décoratif : les éléments aria-hidden sont ignorés) et le premier geste (une démonstration
//     [data-demo] visible prime ; sinon la première action hors navigation) ;
//   - pour chaque paire de variantes, 4 axes :
//       composition    : silhouettes floutées comparées pixel à pixel (corrélation, 0 à 1) ; distincte sous 0,85 ;
//       hiérarchie     : le titre principal change de place ou de taille (écart ≥ 10 points d'écran) ;
//       preuve         : la plus grande preuve visuelle (≥ 5 % de l'écran) change de nature, de place
//                        ou d'emprise (≥ 15 points), ou n'existe que d'un côté ;
//       premier geste  : la première action hors navigation n'est pas la même (texte ou type d'élément).
//     Exigence de l'atelier : au moins 3 axes distincts sur 4, dont la composition, en mobile ET en bureau.
//     Sinon la paire est « trop proche » : retravailler la variante la moins distinctive.
// Écrit references/<nom>/silhouettes.json, references/<nom>/silhouettes/*.png et silhouettes.html.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, arreter, servir, attendrePret } = require('./commun.cjs');

const SEUIL = 0.85;
const AXES = { composition: 'composition', hierarchie: 'hiérarchie', preuve: 'preuve', premierGeste: 'premier geste' };
const echapper = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function releve(page) {
  return page.evaluate(() => {
    const vh = innerHeight; const vw = innerWidth;
    const zone = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x / vw * 100), y: Math.round(r.y / vh * 100), l: Math.round(r.width / vw * 100), h: Math.round(r.height / vh * 100) }; };
    const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && r.top < vh && r.bottom > 0 && s.visibility !== 'hidden' && s.opacity !== '0'; };
    const h1 = document.querySelector('h1');
    const actions = [...document.querySelectorAll('a[href], button, input, select, textarea, [role=button], [tabindex="0"]')].filter(visible);
    // Premier geste : une démonstration manipulable marquée [data-demo] dans le premier écran prime ;
    // sinon, la première action hors navigation.
    const demo = [...document.querySelectorAll('[data-demo]')].find(visible);
    const actionDemo = demo && [...demo.querySelectorAll('button, a[href], input, [role=button], [draggable], [tabindex="0"]')].find(visible);
    const premiere = actionDemo || actions.find((a) => !a.closest('header, nav')) || actions[0];
    // Preuve : la zone marquée [data-preuve] si elle est dans le premier écran ; sinon le plus grand visuel
    // non décoratif (les éléments aria-hidden, fonds et ambiances, ne prouvent rien).
    const marquee = [...document.querySelectorAll('[data-preuve]')].find(visible);
    const visuels = [...document.querySelectorAll('img, video, canvas, svg, [data-preuve], [data-demo]')].filter(visible)
      .filter((el) => !el.closest('[aria-hidden="true"]'))
      .filter((el) => { const r = el.getBoundingClientRect(); return r.width * r.height >= vw * vh * 0.05; })
      .map((el) => ({ el, aire: el.getBoundingClientRect().width * el.getBoundingClientRect().height })).sort((a, b) => b.aire - a.aire);
    const preuve = marquee || visuels[0]?.el;
    const texte = (el) => (el ? (el.getAttribute('aria-label') || el.textContent || el.getAttribute('alt') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 60) : null);
    return {
      titre: h1 ? { texte: texte(h1), zone: zone(h1) } : null,
      premiereAction: premiere ? { texte: (actionDemo ? 'démonstration : ' : '') + texte(premiere), element: premiere.tagName.toLowerCase(), zone: zone(premiere) } : null,
      preuve: preuve ? { element: preuve.tagName.toLowerCase(), zone: zone(preuve), partEcran: Math.round(Math.min(preuve.getBoundingClientRect().height, vh) * Math.min(preuve.getBoundingClientRect().width, vw) / (vw * vh) * 100) } : null,
      actionsVisibles: actions.length,
    };
  });
}

// Compare deux captures : réduites à 48 px de large, floutées, en luminance ; 1 - écart moyen.
async function ressemblance(page, a, b) {
  const data = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  return page.evaluate(async ([ua, ub]) => {
    const charger = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
    const [ia, ib] = await Promise.all([charger(ua), charger(ub)]);
    const L = 48; const H = Math.round(L * ia.height / ia.width);
    const lum = (img) => {
      const c = document.createElement('canvas'); c.width = L; c.height = H;
      const x = c.getContext('2d'); x.filter = 'blur(1px)'; x.drawImage(img, 0, 0, L, H);
      const d = x.getImageData(0, 0, L, H).data; const out = [];
      for (let i = 0; i < d.length; i += 4) out.push((d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255);
      // Normalise le contraste : on compare des formes, pas des valeurs de gris absolues.
      const m = out.reduce((s, v) => s + v, 0) / out.length; const e = Math.sqrt(out.reduce((s, v) => s + (v - m) ** 2, 0) / out.length) || 1;
      return out.map((v) => (v - m) / e);
    };
    const pa = lum(ia); const pb = lum(ib);
    const corr = pa.reduce((s, v, i) => s + v * pb[i], 0) / pa.length; // corrélation de Pearson
    return Math.max(0, Math.min(1, (corr + 1) / 2));
  }, [data(a), data(b)]);
}

(async () => {
  const { pos, opts } = lireArguments();
  const [nom, ...demandes] = pos;
  const chemin = typeof opts.chemin === 'string' ? opts.chemin.replace(/^\/+/, '') : '';
  const suffixe = chemin ? `-${chemin.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}` : '';
  if (!nom) arreter('usage : node outils/silhouettes.cjs <nom> [id…]');
  const bac = path.join(RACINE, 'bac-a-sable', nom);
  let props = {};
  try { props = JSON.parse(fs.readFileSync(path.join(bac, 'propositions.json'), 'utf8')); } catch { /* sans propositions */ }
  const ids = demandes.length ? demandes : (props.variantes || []).map((v) => v.id);
  if (ids.length < 2) arreter('il faut au moins deux variantes à comparer.');
  const dossierImages = path.join(RACINE, 'references', nom, `silhouettes${suffixe}`);
  fs.mkdirSync(dossierImages, { recursive: true });

  const sources = [['original', path.join(RACINE, 'entrees', nom)], ...ids.map((id) => [id, path.join(bac, id)])];
  const navigateur = await chromium.launch();
  const resultat = { nom, date: new Date().toISOString(), seuil: SEUIL, variantes: {}, paires: [] };
  for (const [id, dossier] of sources) {
    // Original sans index.html à la racine (backend, page dans un sous-dossier) : --url-original, sinon ignoré.
    if (id === 'original' && !fs.existsSync(path.join(dossier, 'index.html')) && !fs.existsSync(path.join(dossier, 'atelier.json'))) {
      if (!opts['url-original']) { console.log(`Note : entrees/${nom}/index.html absent : original ignoré (passer --url-original URL).`); continue; }
    }
    const s = id === 'original' && opts['url-original'] ? { url: opts['url-original'], fermer: async () => {} } : await servir(dossier);
    resultat.variantes[id] = {};
    for (const taille of ['mobile', 'bureau']) {
      const page = await navigateur.newPage({ viewport: TAILLES[taille] });
      await page.goto(new URL(chemin, s.url).href, { waitUntil: 'networkidle' });
      await attendrePret(page);
      const r = await releve(page);
      await page.addStyleTag({ content: 'html{filter:grayscale(1)!important}' });
      const f = path.join(dossierImages, `${id}-${taille}.png`);
      await page.screenshot({ path: f });
      resultat.variantes[id][taille] = { ...r, capture: path.relative(RACINE, f) };
      await page.close();
    }
    await s.fermer();
  }
  const calcul = await navigateur.newPage();
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const paire = { a: ids[i], b: ids[j] };
      for (const t of ['mobile', 'bureau']) {
        paire[t] = Math.round(await ressemblance(calcul, path.join(dossierImages, `${ids[i]}-${t}.png`), path.join(dossierImages, `${ids[j]}-${t}.png`)) * 100) / 100;
      }
      paire.axes = {};
      for (const t of ['mobile', 'bureau']) {
        const A = resultat.variantes[ids[i]][t]; const B = resultat.variantes[ids[j]][t];
        const zoneDiff = (za, zb, s) => !za || !zb || Math.abs(za.x - zb.x) >= s || Math.abs(za.y - zb.y) >= s || Math.abs(za.l - zb.l) >= s || Math.abs(za.h - zb.h) >= s;
        const ax = {
          composition: paire[t] <= SEUIL,
          hierarchie: !A.titre || !B.titre ? !!A.titre !== !!B.titre : zoneDiff(A.titre.zone, B.titre.zone, 10),
          preuve: !A.preuve || !B.preuve ? !!A.preuve !== !!B.preuve : (A.preuve.element !== B.preuve.element || zoneDiff(A.preuve.zone, B.preuve.zone, 15)),
          premierGeste: (A.premiereAction?.texte || '') !== (B.premiereAction?.texte || '') || A.premiereAction?.element !== B.premiereAction?.element,
        };
        ax.distincts = Object.values(ax).filter((v) => v === true).length;
        paire.axes[t] = ax;
      }
      paire.tropProches = ['mobile', 'bureau'].some((t) => !paire.axes[t].composition || paire.axes[t].distincts < 3);
      resultat.paires.push(paire);
    }
  }
  await navigateur.close();
  fs.writeFileSync(path.join(RACINE, 'references', nom, `silhouettes${suffixe}.json`), JSON.stringify({ ...resultat, chemin: chemin || '/' }, null, 2));

  // Page de revue
  const decrire = (r) => r ? `${r.texte ? `« ${echapper(r.texte)} » ` : ''}<span class="n">(${r.element || 'h1'} · x ${r.zone.x} %, y ${r.zone.y} %, ${r.zone.l} × ${r.zone.h} %${r.partEcran != null ? `, ${r.partEcran} % de l'écran` : ''})</span>` : '—';
  const cols = sources.map(([id]) => id);
  const ligne = (t, cle) => `<tr><th scope="row">${cle === 'titre' ? 'Titre' : cle === 'premiereAction' ? 'Premier geste' : 'Preuve visuelle'}</th>${cols.map((id) => `<td>${decrire(resultat.variantes[id][t][cle])}</td>`).join('')}</tr>`;
  const bloc = (t) => `<h2>${t === 'mobile' ? 'Mobile 390 px' : 'Bureau 1440 px'} · premier écran</h2>
    <div class="grille">${cols.map((id) => `<figure><figcaption>${id === 'original' ? 'Original' : `Variante ${echapper(id.toUpperCase())}`}</figcaption><img src="silhouettes${suffixe}/${id}-${t}.png" alt="Premier écran en niveaux de gris, ${id}, ${t}"></figure>`).join('')}</div>
    <div class="defile"><table><thead><tr><th></th>${cols.map((id) => `<th scope="col">${id === 'original' ? 'Original' : echapper(id.toUpperCase())}</th>`).join('')}</tr></thead><tbody>${['titre', 'premiereAction', 'preuve'].map((c) => ligne(t, c)).join('')}</tbody></table></div>`;
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Silhouettes ${echapper(nom)}</title>
<style>:root{--f:#f6f5f2;--s:#fff;--t:#1c1b19;--d:#5b5852;--l:rgba(28,27,25,.12);--ok:#1f6f43;--ko:#a3361b}
@media (prefers-color-scheme:dark){:root{--f:#161615;--s:#1f1f1d;--t:#ecebe7;--d:#a9a69f;--l:rgba(236,235,231,.14);--ok:#6cc497;--ko:#f08a6c}}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:16px/1.5 system-ui,sans-serif}main{max-width:1400px;margin:0 auto;padding:32px 16px 64px}
h1{font-size:26px;margin:0 0 8px}h2{font-size:18px;margin:32px 0 12px}.grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}
figure{margin:0}figcaption{font-weight:600;margin-bottom:6px}img{display:block;max-width:100%;border:1px solid var(--l)}.defile{overflow-x:auto;margin-top:12px}
table{border-collapse:collapse;background:var(--s);border:1px solid var(--l);min-width:600px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--l);vertical-align:top;font-size:14px}
.n{color:var(--d)}.ok{color:var(--ok)}.ko{color:var(--ko)}p{max-width:75ch}</style></head><body><main>
<h1>${echapper(nom)} : silhouettes A/B${chemin ? ` · /${echapper(chemin)}` : ''}</h1>
<p>Premier écran en niveaux de gris : sans la couleur, deux concepts distincts doivent rester reconnaissables à leur composition, leur hiérarchie, la place de la preuve et le premier geste.</p>
<ul>${resultat.paires.map((p) => `<li class="${p.tropProches ? 'ko' : 'ok'}"><strong>${echapper(p.a.toUpperCase())} / ${echapper(p.b.toUpperCase())}</strong> : ${['mobile', 'bureau'].map((t) => `${t} ${p.axes[t].distincts}/4 axes distincts (${Object.entries(AXES).map(([k, lib]) => `${p.axes[t][k] ? '≠' : '='} ${lib}`).join(', ')} ; ressemblance ${p[t]})`).join(' · ')}${p.tropProches ? ' — trop proches : retravailler la moins distinctive' : ' — concepts distincts'}</li>`).join('')}</ul>
${bloc('mobile')}${bloc('bureau')}</main></body></html>`;
  fs.writeFileSync(path.join(RACINE, 'references', nom, `silhouettes${suffixe}.html`), html);

  let probleme = false;
  for (const p of resultat.paires) {
    console.log(`${p.tropProches ? '✗' : '✓'} ${p.a} / ${p.b} : ${['mobile', 'bureau'].map((t) => `${t} ${p.axes[t].distincts}/4 axes distincts [${Object.entries(AXES).map(([k, lib]) => `${p.axes[t][k] ? '≠' : '='}${lib}`).join(' ')}] (ressemblance ${p[t]})`).join(' · ')}${p.tropProches ? ' → trop proches' : ''}`);
    if (p.tropProches) probleme = true;
  }
  for (const id of ids) {
    for (const t of ['mobile', 'bureau']) {
      const r = resultat.variantes[id][t];
      console.log(`  ${id} ${t.padEnd(6)} : titre y ${r.titre?.zone.y ?? '—'} % · premier geste « ${r.premiereAction?.texte ?? '—'} » · preuve ${r.preuve ? `${r.preuve.element}, ${r.preuve.partEcran} % de l'écran` : 'aucune'}`);
    }
  }
  console.log(`Page : references/${nom}/silhouettes${suffixe}.html${chemin ? ` (écran /${chemin})` : ''}`);
  process.exit(probleme ? 2 : 0);
})().catch((e) => arreter(e.message));
