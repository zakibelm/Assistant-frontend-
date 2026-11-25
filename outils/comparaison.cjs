#!/usr/bin/env node
// Génère references/<nom>/comparaison.html : la décision de livraison et ses preuves, sur une page.
//   - Décision : variante approuvée (empreinte, options), relecture, contrôles de ci.cjs.
//   - Avant / après avec curseur, pour chaque route du scénario et chaque taille.
//   - États interactifs (formulaire refusé, chargement, erreur…) et focus clavier, avant / après.
//   - Notes Lighthouse, contrôles (console, débordement, zoom, mouvement réduit), logique,
//     preuve que les régressions volontaires sont bloquées.
// Usage : node outils/comparaison.cjs <nom>
// Page autonome (aucune dépendance) : s'ouvre directement dans le navigateur.
const fs = require('fs');
const path = require('path');
const { RACINE, TAILLES, lireArguments, arreter, slugRoute, modeDe, sansOriginal } = require('./commun.cjs');

const lire = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const echapper = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const { pos } = lireArguments();
const [nom] = pos;
if (!nom) arreter('usage : node outils/comparaison.cjs <nom>');
const refs = path.join(RACINE, 'references', nom);
if (!fs.existsSync(refs)) arreter(`references/${nom}/ introuvable : lancez d'abord outils/captures.cjs.`);

const existe = (f) => fs.existsSync(path.join(refs, f));
const R = (f) => lire(path.join(refs, f));
const lhAvant = R('lighthouse-avant.json'); const lhApres = R('lighthouse-apres.json');
const ctrlAvant = R('avant-controle.json'); const ctrlApres = R('apres-controle.json');
const intAvant = R('avant-interactions.json'); const intApres = R('apres-interactions.json');
const axeAvant = R('avant-accessibilite.json'); const axeApres = R('apres-accessibilite.json');
const preuve = R('preuve-regressions.json'); const ci = R('ci.json');
const logAvant = lire(path.join(RACINE, 'tests', nom, 'resultat-avant.json'));
const logApres = lire(path.join(RACINE, 'tests', nom, 'resultat-apres.json'));
const approbation = lire(path.join(RACINE, 'approbations', `${nom}.json`));
const decision = lire(path.join(RACINE, 'sorties', nom, 'decision.json'));
let scenario = {};
try { scenario = require(path.join(RACINE, 'tests', nom, 'scenario.cjs')); } catch { /* pas de scénario */ }
const routes = scenario.pages || ['/'];
const NOMS = { mobile: 'Mobile', tablette: 'Tablette', bureau: 'Bureau' };
// Création / inspiration : pas d'original ; la page montre la livraison seule, sans colonne « avant ».
const original = !sansOriginal(nom);

// ---------- Avant / après par route et par taille
const prefixe = (etat, i, route) => (i === 0 ? etat : `${etat}-${slugRoute(route)}`);
const panneaux = []; const ongletsRoutes = [];
routes.forEach((route, i) => {
  ongletsRoutes.push(`<button class="r" data-route="${i}" aria-pressed="${i === 0}">${echapper(route)}</button>`);
  for (const t of Object.keys(TAILLES)) {
    const av = `${prefixe('avant', i, route)}-${t}.png`; const ap = `${prefixe('apres', i, route)}-${t}.png`;
    const { width } = TAILLES[t];
    let corps;
    if (existe(av) && existe(ap)) {
      corps = `<div class="curseur" style="--largeur:${width}px">
        <img src="${ap}" alt="Après, ${echapper(route)}, ${NOMS[t].toLowerCase()}" loading="lazy">
        <div class="avant"><img src="${av}" alt="Avant, ${echapper(route)}, ${NOMS[t].toLowerCase()}" loading="lazy"></div>
        <span class="etiquette g">Avant</span><span class="etiquette d">Après</span>
        <input type="range" min="0" max="100" value="50" aria-label="Curseur avant/après, ${echapper(route)}, ${NOMS[t].toLowerCase()}">
        <span class="poignee" aria-hidden="true"></span></div>`;
    } else if (!original && existe(ap)) {
      corps = `<div class="seule" style="--largeur:${width}px"><img src="${ap}" alt="Livraison, ${echapper(route)}, ${NOMS[t].toLowerCase()}" loading="lazy"></div>`;
    } else if (existe(av) || existe(ap)) {
      const f = existe(av) ? av : ap;
      corps = `<p class="note">Seule la capture « ${existe(av) ? 'avant' : 'après'} » existe.</p><div class="seule" style="--largeur:${width}px"><img src="${f}" alt="" loading="lazy"></div>`;
    } else corps = '<p class="note">Aucune capture.</p>';
    panneaux.push(`<section class="panneau" data-route="${i}" data-taille="${t}" hidden><p class="dims">${echapper(route)} · ${width} × ${TAILLES[t].height}</p>${corps}</section>`);
  }
});
const ongletsTailles = Object.keys(TAILLES).map((t) => `<button class="t" data-taille="${t}" aria-pressed="${t === 'bureau'}">${NOMS[t]}</button>`).join('');

// ---------- Décision
function blocDecision() {
  const lignes = [];
  if (approbation) {
    lignes.push(`<dt>Variante approuvée</dt><dd><strong>${echapper(approbation.variante.id.toUpperCase())}</strong> le ${echapper(approbation.date.slice(0, 10))}${approbation.options.length ? ` · options ${echapper(approbation.options.join(' '))}` : ''} · empreinte <code>${echapper(approbation.variante.empreinte.slice(0, 12))}</code></dd>`);
    if (approbation.texte) lignes.push(`<dt>Validation (mot pour mot)</dt><dd><code>${echapper(approbation.texte)}</code></dd>`);
    if (approbation.exceptions?.length) lignes.push(`<dt>Écarts approuvés</dt><dd>${approbation.exceptions.map((e) => `${echapper(e.observation)} : ${echapper(e.raison)}`).join('<br>')}</dd>`);
    if (approbation.note) lignes.push(`<dt>Note</dt><dd>${echapper(approbation.note)}</dd>`);
  } else lignes.push('<dt>Variante approuvée</dt><dd class="moins">Aucune approbation enregistrée.</dd>');
  if (decision) {
    lignes.push(`<dt>Relecture indépendante</dt><dd class="${decision.relecture.disposition === 'ship' ? 'mieux' : 'moins'}">« ${echapper(decision.relecture.disposition)} » après ${decision.relecture.tours} tour(s)</dd>`);
  } else lignes.push('<dt>Relecture indépendante</dt><dd class="note">Décision pas encore enregistrée.</dd>');
  if (ci) {
    const etapes = Object.entries(ci.etapes).map(([k, v]) => `<span class="${v ? 'mieux' : 'moins'}">${v ? '✓' : '✗'} ${echapper(k)}</span>`).join(' · ');
    lignes.push(`<dt>Contrôles</dt><dd>${etapes}<br><span class="note">commit ${echapper(ci.commit || '?')}, ${echapper(ci.date.slice(0, 16).replace('T', ' '))}</span></dd>`);
  }
  const verdict = decision && decision.livrable && ci?.passe ? '<p class="verdict mieux">Livrable</p>' : '<p class="verdict moins">Pas encore livrable</p>';
  return `${verdict}<dl>${lignes.join('')}</dl>`;
}

// ---------- Lighthouse
const LIB = { performance: 'Performance', accessibilite: 'Accessibilité', bonnesPratiques: 'Bonnes pratiques', seo: 'SEO' };
function tableauLighthouse() {
  if (!lhAvant && !lhApres) return `<p class="note">Lighthouse pas encore lancé (<code>node outils/lighthouse.cjs ${echapper(nom)} ${original ? 'avant' : 'apres'}</code>).</p>`;
  const lignes = [];
  for (const app of ['mobile', 'bureau']) {
    for (const [cle, lib] of Object.entries(LIB)) {
      const a = lhAvant?.appareils?.[app]?.notes?.[cle]; const b = lhApres?.appareils?.[app]?.notes?.[cle];
      const d = a != null && b != null ? b - a : null;
      lignes.push(`<tr><th scope="row">${app === 'mobile' ? 'Mobile' : 'Bureau'} · ${lib}</th><td>${a ?? '—'}</td><td>${b ?? '—'}</td><td class="${d > 0 ? 'mieux' : d < 0 ? 'moins' : ''}">${d == null ? '' : (d > 0 ? '+' : '') + d}</td></tr>`);
    }
  }
  return `<div class="defile"><table><thead><tr><th scope="col">Note</th><th scope="col">Avant</th><th scope="col">Après</th><th scope="col">Écart</th></tr></thead><tbody>${lignes.join('')}</tbody></table></div>`;
}

// Mesures Lighthouse (laboratoire) : plus bas = mieux. Budgets = seuils de outils/seuils.cjs.
const MESURES = [
  ['lcp', 'LCP', 2500, (v) => `${(v / 1000).toFixed(2).replace('.', ',')}\u00a0s`],
  ['cls', 'CLS', 0.1, (v) => String(v).replace('.', ',')],
  ['tbt', 'TBT', 200, (v) => `${v}\u00a0ms`],
  ['poids', 'Poids transféré', 1.6 * 1024 * 1024, (v) => (v >= 1024 * 1024 ? `${(v / 1024 / 1024).toFixed(1).replace('.', ',')}\u00a0Mo` : `${Math.round(v / 1024)}\u00a0Ko`)],
];
function tableauMesures() {
  if (!lhApres?.appareils?.mobile?.mesures) return '<p class="note">Mesures pas encore relevées (relancer <code>node outils/lighthouse.cjs</code>).</p>';
  const lignes = [];
  for (const app of ['mobile', 'bureau']) {
    for (const [cle, lib, budget, f] of MESURES) {
      const a = lhAvant?.appareils?.[app]?.mesures?.[cle]; const b = lhApres?.appareils?.[app]?.mesures?.[cle];
      const classe = b == null ? '' : b > budget ? 'moins' : a != null && b < a ? 'mieux' : '';
      lignes.push(`<tr><th scope="row">${app === 'mobile' ? 'Mobile' : 'Bureau'} · ${lib}</th><td>${a == null ? '—' : f(a)}</td><td class="${classe}">${b == null ? '—' : f(b)}</td><td>≤\u00a0${f(budget)}</td></tr>`);
    }
  }
  return `<div class="defile"><table><thead><tr><th scope="col">Mesure</th><th scope="col">Avant</th><th scope="col">Après</th><th scope="col">Budget</th></tr></thead><tbody>${lignes.join('')}</tbody></table></div>`;
}
function resumeAxe(r) {
  if (!r) return '—';
  const t = r.total;
  const graves = t.critique + t.grave;
  const regles = new Set();
  for (const tailles of Object.values(r.pages)) for (const { violations } of Object.values(tailles)) violations.forEach((v) => regles.add(`${v.impact} · ${v.regle}`));
  const detail = [...regles].slice(0, 6).map(echapper).join('<br>');
  return `<span class="${graves ? 'moins' : regles.size ? '' : 'mieux'}">axe-core ${echapper(r.axe)} : ${t.critique} critique(s), ${t.grave} grave(s), ${t.modere} modérée(s), ${t.mineur} mineure(s)</span>${detail ? `<br><span class="note">${detail}</span>` : ''}`;
}

// ---------- Contrôles
function resumeControle(c) {
  if (!c) return '—';
  const pages = c.pages || { '/': c.tailles };
  const pb = [];
  for (const [route, tailles] of Object.entries(pages)) {
    for (const [t, r] of Object.entries(tailles)) {
      if (r.debordementHorizontal) pb.push(`${Object.keys(pages).length > 1 ? route + ' · ' : ''}${NOMS[t]} : débordement (${r.largeurContenu} px)`);
      if (r.console.length) pb.push(`${Object.keys(pages).length > 1 ? route + ' · ' : ''}${NOMS[t]} : ${r.console.length} message(s) console`);
    }
  }
  return pb.length ? `<span class="moins">${pb.map(echapper).join('<br>')}</span>` : `<span class="mieux">${Object.keys(pages).length} page(s) × 3 tailles : propre</span>`;
}
function resumeInteractions(r) {
  if (!r) return '—';
  const l = [];
  const c = r.clavier;
  l.push(`<span class="${c.sansFocusVisible.length || c.piege ? 'moins' : 'mieux'}">Clavier : ${c.arrets} arrêt(s), ${c.sansFocusVisible.length} sans focus visible${c.piege ? ', piège' : ''}</span>`);
  for (const [z, v] of Object.entries(r.zoom)) l.push(`<span class="${v.debordement ? 'moins' : 'mieux'}">${z.replace('zoom-', 'Zoom ')} % : ${v.debordement ? `débordement (${v.largeurContenu} px)` : 'sans débordement'}</span>`);
  const mr = Object.entries(r.mouvementReduit.pages || { '/': r.mouvementReduit });
  const boucles = mr.reduce((n, [, m]) => n + m.animationsEnBoucle.length + (m.videosEnLecture || 0), 0);
  l.push(`<span class="${boucles ? 'moins' : 'mieux'}">Mouvement réduit : ${boucles ? `${boucles} animation(s) ou vidéo(s) qui continuent` : 'respecté'}</span>`);
  return l.join('<br>');
}
let logique = '<span class="note">Pas de scénario lancé.</span>';
if (!original && logApres) {
  const nb = Object.keys(scenario.attentes || {}).length;
  logique = logApres.erreurs.length ? '<span class="moins">Scénario en erreur : voir tests/' + echapper(nom) + '/resultat-apres.json</span>' : `<span class="mieux">${nb} attente(s) du brief vérifiée(s) sur la livraison (pas d'original à comparer)</span>`;
}
if (logAvant && !logApres) logique = 'Référence enregistrée, sortie pas encore testée.';
if (logAvant && logApres) {
  const identique = JSON.stringify([logAvant.observations, logAvant.dialogues]) === JSON.stringify([logApres.observations, logApres.dialogues]) && !logApres.erreurs.length;
  const nb = Object.keys(scenario.attentes || {}).length;
  logique = identique ? `<span class="mieux">Identique avant et après${nb ? `, ${nb} attente(s) respectée(s)` : ''}</span>` : '<span class="moins">Différente : voir tests/' + echapper(nom) + '/resultat-*.json</span>';
}
const blocPreuve = preuve
  ? `<ul class="liste">${preuve.regressions.map((r) => `<li class="${r.bloquee ? 'mieux' : 'moins'}">${r.bloquee ? '✓ bloquée' : '✗ passée'} · ${echapper(r.description)}${r.cote === 'les-deux' ? ' <span class="note">(injectée dans l\'original ET la refonte)</span>' : ''}</li>`).join('')}</ul>`
  : '<p class="note">Pas de preuve lancée (<code>node outils/preuve-regressions.cjs</code>).</p>';

// ---------- États interactifs
function galerieEtats() {
  const noms = [...new Set([...(intAvant?.etats || []), ...(intApres?.etats || [])].map((e) => e.etat))];
  const focus = [1, 2, 3].filter((n) => existe(`interactions/avant-focus-${n}.png`) || existe(`interactions/apres-focus-${n}.png`));
  if (!noms.length && !focus.length) return '<p class="note">Aucun état capturé (<code>node outils/interactions.cjs</code>).</p>';
  const img = (f, alt) => (existe(f) ? `<img src="${f}" alt="${echapper(alt)}" loading="lazy">` : '<p class="note">—</p>');
  const blocs = noms.map((n) => `<figure class="etat"><figcaption>${echapper(n.replace(/-/g, ' '))}</figcaption>
    <div class="paire"><div><p class="petit">Avant · mobile</p>${img(`interactions/avant-${n}-mobile.png`, `Avant, ${n}`)}</div>
    <div><p class="petit">Après · mobile</p>${img(`interactions/apres-${n}-mobile.png`, `Après, ${n}`)}</div></div></figure>`);
  if (focus.length) {
    blocs.push(`<figure class="etat"><figcaption>Focus clavier (3 premiers arrêts au Tab)</figcaption><div class="paire">
      <div><p class="petit">Avant</p>${focus.map((n) => img(`interactions/avant-focus-${n}.png`, `Avant, focus ${n}`)).join('')}</div>
      <div><p class="petit">Après</p>${focus.map((n) => img(`interactions/apres-focus-${n}.png`, `Après, focus ${n}`)).join('')}</div></div></figure>`);
  }
  return `<div class="etats">${blocs.join('')}</div>`;
}

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Livraison ${echapper(nom)}</title>
<style>
:root{--fond:#f6f5f2;--surface:#fff;--texte:#1c1b19;--second:#5b5852;--filet:rgba(28,27,25,.12);--mieux:#1f6f43;--moins:#a3361b;--accent:#1c1b19}
@media (prefers-color-scheme:dark){:root{--fond:#161615;--surface:#1f1f1d;--texte:#ecebe7;--second:#a9a69f;--filet:rgba(236,235,231,.14);--mieux:#6cc497;--moins:#f08a6c;--accent:#ecebe7}}
*{box-sizing:border-box}
body{margin:0;background:var(--fond);color:var(--texte);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1200px;margin:0 auto;padding:32px 16px 64px}
h1{font-size:28px;font-weight:600;margin:0 0 4px;letter-spacing:-.01em}
h2{font-size:18px;font-weight:600;margin:40px 0 12px}
.sous{color:var(--second);margin:0 0 24px}
.verdict{font-size:20px;font-weight:600;margin:0 0 12px}
.barre{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}
.barre button{font:inherit;font-size:14px;background:none;border:1px solid var(--filet);color:var(--second);padding:4px 12px;cursor:pointer}
.barre button[aria-pressed=true]{color:var(--texte);border-color:var(--accent)}
button:focus-visible,input[type=range]:focus-visible+.poignee{outline:2px solid var(--accent);outline-offset:2px}
.dims,.note,.petit{color:var(--second);font-size:14px;margin:0 0 8px}
.curseur,.seule{position:relative;width:min(100%,var(--largeur));margin:0 auto;border:1px solid var(--filet);background:var(--surface);overflow:hidden;--pos:50%}
.curseur img,.seule img{display:block;width:100%;height:auto}
.curseur .avant{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
.curseur input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.poignee{position:absolute;top:0;bottom:0;left:var(--pos);width:2px;margin-left:-1px;background:var(--accent);pointer-events:none}
.etiquette{position:absolute;top:12px;background:var(--surface);border:1px solid var(--filet);font-size:13px;padding:2px 8px;pointer-events:none}
.etiquette.g{left:12px}.etiquette.d{right:12px}
.defile{overflow-x:auto}
table{border-collapse:collapse;width:100%;max-width:640px;background:var(--surface);border:1px solid var(--filet)}
th,td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--filet);font-variant-numeric:tabular-nums}
thead th{font-size:13px;color:var(--second);font-weight:500}
tbody th{font-weight:400}
.mieux{color:var(--mieux)}.moins{color:var(--moins)}
dl{display:grid;grid-template-columns:max-content 1fr;gap:8px 24px;margin:0;background:var(--surface);border:1px solid var(--filet);padding:16px;max-width:860px}
dt{color:var(--second)}dd{margin:0;min-width:0;overflow-wrap:anywhere}
@media (max-width:560px){dl{grid-template-columns:1fr}dt{margin-top:8px}}
.liste{margin:0;padding-left:20px;max-width:860px}
.etats{display:grid;gap:24px}
.etat{margin:0;background:var(--surface);border:1px solid var(--filet);padding:16px}
.etat figcaption{font-weight:600;margin-bottom:8px;text-transform:none}
.paire{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.paire img{display:block;max-width:100%;max-height:640px;border:1px solid var(--filet);margin-bottom:8px}
code{font-size:14px}
</style>
</head>
<body>
<main>
<h1>${echapper(nom)} : livraison${original ? '' : ` (${modeDe(nom)})`}</h1>
<p class="sous">Page générée le ${new Date().toLocaleString('fr-FR')} par <code>outils/comparaison.cjs</code>.</p>

<h2>Décision</h2>
${blocDecision()}

<h2>${original ? 'Avant / après' : 'La livraison'}</h2>
${routes.length > 1 ? `<div class="barre" role="group" aria-label="Route">${ongletsRoutes.join('')}</div>` : ''}
<div class="barre" role="group" aria-label="Taille d'écran">${ongletsTailles}</div>
${panneaux.join('\n')}

<h2>États interactifs</h2>
${galerieEtats()}

<h2>Notes Lighthouse</h2>
${tableauLighthouse()}

<h2>Mesures de chargement</h2>
${tableauMesures()}

<h2>Contrôles</h2>
<dl>
${original ? `<dt>Pages avant</dt><dd>${resumeControle(ctrlAvant)}</dd>` : ''}
<dt>Pages après</dt><dd>${resumeControle(ctrlApres)}</dd>
${original ? `<dt>Interactions avant</dt><dd>${resumeInteractions(intAvant)}</dd>` : ''}
<dt>Interactions après</dt><dd>${resumeInteractions(intApres)}</dd>
${original ? `<dt>WCAG 2.2 avant</dt><dd>${resumeAxe(axeAvant)}</dd>` : ''}
<dt>WCAG 2.2 après</dt><dd>${resumeAxe(axeApres)}</dd>
<dt>Logique métier</dt><dd>${logique}</dd>
</dl>

<h2>Preuve : les régressions volontaires sont bloquées</h2>
${blocPreuve}
</main>
<script>
document.querySelectorAll('.curseur').forEach(function (c) {
  var r = c.querySelector('input');
  r.addEventListener('input', function () { c.style.setProperty('--pos', r.value + '%'); });
});
var route = '0', taille = 'bureau';
function rendre() {
  document.querySelectorAll('.panneau').forEach(function (p) { p.hidden = !(p.dataset.route === route && p.dataset.taille === taille); });
  document.querySelectorAll('.barre .r').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.route === route); });
  document.querySelectorAll('.barre .t').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.taille === taille); });
}
document.querySelectorAll('.barre .r').forEach(function (b) { b.addEventListener('click', function () { route = b.dataset.route; rendre(); }); });
document.querySelectorAll('.barre .t').forEach(function (b) { b.addEventListener('click', function () { taille = b.dataset.taille; rendre(); }); });
rendre();
</script>
</body>
</html>
`;

const fichier = path.join(refs, 'comparaison.html');
fs.writeFileSync(fichier, html);
console.log(`Page : ${path.relative(RACINE, fichier)}`);
