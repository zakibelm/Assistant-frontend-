#!/usr/bin/env node
// Point de validation 1 : la DIRECTION, avant tout code de variante.
// Usage : node outils/directions.cjs <nom>
//
// Lit bac-a-sable/<nom>/directions.json (écrit par l'agent pendant l'audit) et génère
// references/<nom>/directions.html : pour chaque direction, le concept, la palette en pastilles avec ses
// contrastes CALCULÉS, un spécimen typographique (Google Fonts), un croquis de composition du premier écran
// (mobile et bureau), l'idée d'animation signature, les références, puis les décisions à prendre avec
// l'option recommandée et la manière de valider.
// Bloque (code 2) si un champ manque ou si un contraste de la palette est sous le minimum AA.
//
// Format de directions.json :
// {
//   "tour": 4,
//   "recommandation": "Direction 1, parce que …",
//   "directions": [{
//     "id": "1", "titre": "Le bureau", "recommandee": true,
//     "concept": "une phrase",
//     "palette": { "fond": "#f2f3f5", "surface": "#ffffff", "texte": "#10131a", "texteSecondaire": "#4a5262",
//                  "accent": "#2433d6", "surAccent": "#ffffff" },
//     "typo": { "titres": { "famille": "Bricolage Grotesque", "google": "Bricolage+Grotesque:wght@700", "graisse": 700 },
//               "texte": { "famille": "Figtree", "google": "Figtree:wght@400;600", "graisse": 400 },
//               "echelle": "14 / 16 / 20 / 32 / 64 px" },
//     "ton": "trois adjectifs et une phrase",
//     "composition": {
//       "blocs": { "titre": "Titre", "demo": "Démonstration manipulable", "actions": "Essai gratuit" },
//       "accent": "demo",                                   // bloc mis en avant dans le croquis
//       "bureau": { "colonnes": "5fr 7fr", "zones": ["titre demo", "actions demo"] },
//       "mobile": { "zones": ["titre", "demo", "actions"] }
//     },
//     // Facultatif, pour une application à plusieurs écrans : un croquis par écran, au même format.
//     //   "composition": { "ecrans": [{ "nom": "Tableau de bord", "blocs": {…}, "accent": "…", "bureau": {…}, "mobile": {…} }, …] }
//     "signature": { "idee": "…", "declencheur": "…", "role": "…", "etatFinal": "…" },
//     "references": [{ "source": "…", "principe": "…", "ou": "…", "apport": "…" }]
//   }],
//   // Facultatif : spécimen typographique propre au produit (sinon un texte générique).
//   "specimen": { "titre": "Tableau de bord achats", "texte": "Budget, engagé, réalisé. 0123456789 $", "bouton": "Nouvelle écriture" },
//   // Palette : clés facultatives « panneau » et « surPanneau » (panneau sombre, menu…) → contraste contrôlé aussi.
//   "questions": [{ "question": "…", "options": [{ "id": "A", "texte": "…" }], "recommandation": "A", "pourquoi": "…" }]
// }
const fs = require('fs');
const path = require('path');
const { RACINE, lireArguments, arreter } = require('./commun.cjs');

const echapper = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Contraste WCAG entre deux couleurs #rrggbb.
function luminance(hex) {
  const h = hex.replace('#', '');
  const v = [0, 2, 4].map((i) => parseInt(h.length === 3 ? h[i / 2] + h[i / 2] : h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
function contraste(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 10) / 10;
}
const PAIRES = [
  ['texte', 'fond', 4.5, 'texte sur fond'],
  ['texte', 'surface', 4.5, 'texte sur surface'],
  ['texteSecondaire', 'fond', 4.5, 'texte secondaire sur fond'],
  ['surAccent', 'accent', 4.5, 'texte sur accent (boutons)'],
  ['accent', 'fond', 3, 'accent sur fond (composants)'],
  ['texteSecondaire', 'surface', 4.5, 'texte secondaire sur surface'],
  ['surPanneau', 'panneau', 4.5, 'texte sur panneau sombre'],
  ['accentSurPanneau', 'panneau', 3, 'accent sur panneau sombre'],
];

const { pos } = lireArguments();
const [nom] = pos;
if (!nom) arreter('usage : node outils/directions.cjs <nom>');
const fichier = path.join(RACINE, 'bac-a-sable', nom, 'directions.json');
if (!fs.existsSync(fichier)) arreter(`bac-a-sable/${nom}/directions.json introuvable : l'agent l'écrit pendant l'audit (format en tête de outils/directions.cjs).`);
let d;
try { d = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch (e) { arreter(`directions.json illisible : ${e.message}`); }

const problemes = [];
const dirs = d.directions || [];
if (dirs.length < 2) problemes.push('au moins deux directions sont attendues');
if (!dirs.some((x) => x.recommandee)) problemes.push('aucune direction n\'est marquée « recommandee »');
for (const x of dirs) {
  for (const champ of ['id', 'titre', 'concept', 'palette', 'typo', 'ton', 'composition', 'signature', 'references']) {
    if (!x[champ] || (Array.isArray(x[champ]) && !x[champ].length)) problemes.push(`direction ${x.id || '?'} : champ « ${champ} » manquant`);
  }
  x.contrastes = PAIRES.filter(([a, b]) => x.palette?.[a] && x.palette?.[b]).map(([a, b, min, lib]) => {
    const c = contraste(x.palette[a], x.palette[b]);
    if (c < min) problemes.push(`direction ${x.id} : ${lib} ${c}:1 < ${min}:1`);
    return { lib, valeur: c, min, ok: c >= min };
  });
}
for (const q of d.questions || []) if (!q.recommandation) problemes.push(`question sans option recommandée : « ${q.question} »`);

// ---------- Page
const polices = [...new Set(dirs.flatMap((x) => [x.typo?.titres?.google, x.typo?.texte?.google]).filter(Boolean))];
const lienPolices = polices.length ? `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${polices.map((p) => `family=${p}`).join('&')}&display=swap">` : '';

function croquis(x, format, ecran) {
  const c = ecran || x.composition || {}; const f = c[format] || {}; const blocs = c.blocs || {};
  const zones = f.zones || []; const noms = [...new Set(zones.join(' ').split(/\s+/).filter((n) => n && n !== '.'))];
  const p = x.palette || {};
  return `<div class="croquis ${format}" style="grid-template-columns:${echapper(f.colonnes || '1fr')};grid-template-areas:${zones.map((z) => `'${echapper(z)}'`).join(' ')};background:${echapper(p.fond)};">
    ${noms.map((n) => `<div class="bloc${n === c.accent ? ' accent' : ''}" style="grid-area:${echapper(n)};${n === c.accent ? `background:${echapper(p.accent)};color:${echapper(p.surAccent)};` : `background:${echapper(p.surface)};color:${echapper(p.texte)};`}">${echapper(blocs[n] || n)}</div>`).join('')}
  </div>`;
}

const cartes = dirs.map((x) => {
  const p = x.palette || {}; const t = x.typo || {};
  return `<article class="direction${x.recommandee ? ' reco' : ''}">
  <header><p class="num">Direction ${echapper(x.id)}${x.recommandee ? ' · <strong>recommandée</strong>' : ''}</p><h2>${echapper(x.titre)}</h2><p class="concept">${echapper(x.concept)}</p></header>
  <h3>Palette</h3>
  <div class="pastilles">${Object.entries(p).map(([k, v]) => `<div class="pastille"><span class="couleur" style="background:${echapper(v)}"></span><span>${echapper(k)}</span><code>${echapper(v)}</code></div>`).join('')}</div>
  <ul class="contrastes">${x.contrastes.map((c) => `<li class="${c.ok ? 'ok' : 'ko'}">${c.ok ? '✓' : '✗'} ${echapper(c.lib)} : ${c.valeur}:1 (min. ${c.min}:1)</li>`).join('')}</ul>
  <h3>Typographie</h3>
  <div class="specimen" style="background:${echapper(p.fond)};color:${echapper(p.texte)}">
    <p class="spec-titre" style="font-family:'${echapper(t.titres?.famille)}',sans-serif;font-weight:${echapper(t.titres?.graisse || 700)}">${echapper(d.specimen?.titre || 'Votre semaine, rangée.')}</p>
    <p class="spec-texte" style="font-family:'${echapper(t.texte?.famille)}',sans-serif;font-weight:${echapper(t.texte?.graisse || 400)};color:${echapper(p.texteSecondaire)}">${echapper(d.specimen?.texte || 'Ajoutez, triez et cochez vos tâches, seul ou en équipe. 0123456789 €')}</p>
    <p class="spec-bouton"><span style="background:${echapper(p.accent)};color:${echapper(p.surAccent)};font-family:'${echapper(t.texte?.famille)}',sans-serif">${echapper(d.specimen?.bouton || 'Commencer gratuitement')}</span></p>
  </div>
  <p class="note">${echapper(t.titres?.famille)} pour les titres, ${echapper(t.texte?.famille)} pour le texte · échelle ${echapper(t.echelle)}</p>
  <h3>Ton</h3><p>${echapper(x.ton)}</p>
  ${(x.composition?.ecrans || [null]).map((e) => `<h3>Composition du premier écran${e ? ` : ${echapper(e.nom)}` : ''}</h3>
  <div class="croquis-duo"><figure><figcaption>Mobile</figcaption>${croquis(x, 'mobile', e)}</figure><figure><figcaption>Bureau</figcaption>${croquis(x, 'bureau', e)}</figure></div>`).join('')}
  <h3>Animation signature (idée)</h3>
  <dl><dt>Idée</dt><dd>${echapper(x.signature?.idee)}</dd><dt>Déclencheur</dt><dd>${echapper(x.signature?.declencheur)}</dd><dt>Rôle</dt><dd>${echapper(x.signature?.role)}</dd><dt>État final</dt><dd>${echapper(x.signature?.etatFinal)}</dd></dl>
  <h3>Références</h3>
  <ul class="refs">${(x.references || []).map((r) => `<li><strong>${echapper(r.source)}</strong> — ${echapper(r.principe)} · où : ${echapper(r.ou)} · apport : ${echapper(r.apport)}</li>`).join('')}</ul>
</article>`;
}).join('');

const questions = (d.questions || []).map((q, i) => `<li><p class="q">${echapper(q.question)}</p><ul class="options">${(q.options || []).map((o) => `<li${o.id === q.recommandation ? ' class="choisie"' : ''}><span class="lettre">${i + 1}${echapper(o.id)}</span> ${echapper(o.texte)}${o.id === q.recommandation ? ' <strong>← recommandé</strong>' : ''}</li>`).join('')}</ul>${q.pourquoi ? `<p class="note">Pourquoi : ${echapper(q.pourquoi)}</p>` : ''}</li>`).join('');
const reco = dirs.find((x) => x.recommandee);

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Directions ${echapper(nom)}</title>
${lienPolices}
<style>
:root{--f:#f5f5f3;--s:#fff;--t:#17181b;--d:#55585f;--l:rgba(23,24,27,.12);--ok:#1f6f43;--ko:#a3361b;--a:#17181b}
@media (prefers-color-scheme:dark){:root{--f:#151617;--s:#1e1f21;--t:#ecebe7;--d:#a9a8a3;--l:rgba(236,235,231,.14);--ok:#6cc497;--ko:#f08a6c;--a:#ecebe7}}
*{box-sizing:border-box}body{margin:0;background:var(--f);color:var(--t);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1280px;margin:0 auto;padding:32px max(16px,env(safe-area-inset-left,0px)) 64px}
h1{font-size:28px;margin:0 0 6px;letter-spacing:-.01em}h2{font-size:24px;margin:2px 0 6px}h3{font-size:14px;margin:22px 0 8px;color:var(--d);font-weight:600}
.sous{color:var(--d);max-width:70ch;margin:0 0 20px}
.reco-globale{background:var(--s);border:1px solid var(--l);border-left:3px solid var(--ok);padding:14px 18px;max-width:80ch;margin:0 0 28px}
.grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;align-items:start}
.direction{background:var(--s);border:1px solid var(--l);border-radius:16px;padding:20px;min-width:0}
.direction.reco{outline:2px solid var(--ok);outline-offset:2px}
.num{font-size:14px;color:var(--d);margin:0}.concept{margin:0;font-size:17px}
.pastilles{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.pastille{display:grid;gap:2px;font-size:13px}.pastille code{font-size:12px;color:var(--d)}
.couleur{display:block;height:44px;border-radius:10px;border:1px solid var(--l)}
.contrastes{list-style:none;padding:0;margin:10px 0 0;font-size:13px}.ok{color:var(--ok)}.ko{color:var(--ko)}
.specimen{border-radius:12px;padding:18px;border:1px solid var(--l)}
.spec-titre{font-size:34px;line-height:1.05;margin:0 0 8px;letter-spacing:-.02em}.spec-texte{margin:0 0 14px}
.spec-bouton span{display:inline-block;padding:10px 18px;border-radius:999px;font-weight:600;font-size:15px}
.note{font-size:13px;color:var(--d);margin:8px 0 0}
.croquis-duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:12px;align-items:start}
figure{margin:0}figcaption{font-size:13px;color:var(--d);margin-bottom:4px}
.croquis{display:grid;gap:6px;padding:8px;border-radius:10px;border:1px solid var(--l);min-height:180px}
.croquis.mobile{aspect-ratio:9/16;max-width:100%}.croquis.bureau{aspect-ratio:16/10;max-width:100%}
.bloc{border-radius:6px;font-size:11px;line-height:1.2;padding:6px;display:flex;align-items:center;justify-content:center;text-align:center;border:1px dashed rgba(0,0,0,.18)}
.bloc.accent{border-style:solid;font-weight:600}
dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;margin:0;font-size:14px}dt{color:var(--d)}dd{margin:0}
.refs{padding-left:18px;font-size:14px;margin:0}
h2.section{font-size:20px;margin:40px 0 12px}
ol.questions{list-style:none;padding:0;margin:0;max-width:80ch}ol.questions>li{background:var(--s);border:1px solid var(--l);border-radius:12px;padding:14px 18px;margin-bottom:12px}
.q{font-weight:600;margin:0 0 6px}.options{list-style:none;padding:0;margin:0}.options li{padding:3px 0}.options li.choisie{color:var(--ok)}
.lettre{display:inline-block;min-width:2.4em;color:var(--d)}.choisie .lettre{color:inherit}
pre{background:var(--s);border:1px solid var(--l);border-radius:12px;padding:12px 16px;overflow-x:auto;font-size:14px;max-width:80ch;white-space:pre-wrap}
@media (max-width:520px){.croquis-duo{grid-template-columns:minmax(0,1fr)}}
</style>
</head>
<body>
<main>
<h1>${echapper(nom)} : choisir la direction</h1>
<p class="sous">Point de validation 1 : rien n'est encore codé. Choisissez ou ajustez la direction (concept, couleurs, typographie, composition, animation) ; les deux variantes interactives ne seront construites qu'après votre réponse.</p>
<div class="reco-globale"><strong>Recommandation de l'agent</strong><p style="margin:4px 0 0">${echapper(d.recommandation || (reco ? `Direction ${reco.id}.` : ''))}</p></div>
<div class="grille">${cartes}</div>
${questions ? `<h2 class="section">Décisions à prendre</h2><ol class="questions">${questions}</ol>` : ''}
<h2 class="section">Pour valider</h2>
<pre>/refonte ${echapper(nom)} direction
    → la direction recommandée${reco ? ` (${echapper(reco.id)})` : ''} et toutes les recommandations

/refonte ${echapper(nom)} direction 2
    → une autre direction (et/ou des options : numéro de question + lettre)

/refonte ${echapper(nom)} direction 1 + vos ajustements
    → ex. « direction 1, mais un accent vert et une typo plus sobre »</pre>
</main>
</body>
</html>
`;
const sortie = path.join(RACINE, 'references', nom, 'directions.html');
fs.mkdirSync(path.dirname(sortie), { recursive: true });
fs.writeFileSync(sortie, html);

for (const x of dirs) {
  console.log(`Direction ${x.id}${x.recommandee ? ' (recommandée)' : ''} : ${x.titre}`);
  x.contrastes.forEach((c) => console.log(`  ${c.ok ? '✓' : '✗'} ${c.lib} ${c.valeur}:1`));
}
problemes.forEach((p) => console.log(`✗ ${p}`));
console.log(`Page : references/${nom}/directions.html`);
process.exit(problemes.length ? 2 : 0);
