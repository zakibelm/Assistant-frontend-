#!/usr/bin/env node
// Génère references/<nom>/comparaison.html : avant/après avec curseur pour chaque taille,
// notes Lighthouse, contrôle console/débordement et résultat du test de logique.
// Usage : node outils/comparaison.cjs <nom>
// Page autonome (aucune dépendance) : s'ouvre directement dans le navigateur.
const fs = require('fs');
const path = require('path');
const { RACINE, TAILLES, lireArguments, arreter } = require('./commun.cjs');

const lire = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const { pos } = lireArguments();
const [nom] = pos;
if (!nom) arreter('usage : node outils/comparaison.cjs <nom>');
const refs = path.join(RACINE, 'references', nom);
if (!fs.existsSync(refs)) arreter(`references/${nom}/ introuvable : lancez d'abord outils/captures.cjs.`);

const existe = (f) => fs.existsSync(path.join(refs, f));
const lhAvant = lire(path.join(refs, 'lighthouse-avant.json'));
const lhApres = lire(path.join(refs, 'lighthouse-apres.json'));
const ctrlAvant = lire(path.join(refs, 'avant-controle.json'));
const ctrlApres = lire(path.join(refs, 'apres-controle.json'));
const logAvant = lire(path.join(RACINE, 'tests', nom, 'resultat-avant.json'));
const logApres = lire(path.join(RACINE, 'tests', nom, 'resultat-apres.json'));

// --- Curseurs avant/après
const NOMS = { mobile: 'Mobile', tablette: 'Tablette', bureau: 'Bureau' };
const panneaux = Object.keys(TAILLES).map((t) => {
  const av = existe(`avant-${t}.png`); const ap = existe(`apres-${t}.png`);
  const { width, height } = TAILLES[t];
  let corps;
  if (av && ap) {
    corps = `<div class="curseur" style="--largeur:${width}px">
      <img src="apres-${t}.png" alt="Après, ${NOMS[t].toLowerCase()}">
      <div class="avant"><img src="avant-${t}.png" alt="Avant, ${NOMS[t].toLowerCase()}"></div>
      <span class="etiquette g">Avant</span><span class="etiquette d">Après</span>
      <input type="range" min="0" max="100" value="50" aria-label="Position du curseur avant/après, ${NOMS[t].toLowerCase()}">
      <span class="poignee" aria-hidden="true"></span>
    </div>`;
  } else if (av || ap) {
    const f = av ? `avant-${t}.png` : `apres-${t}.png`;
    corps = `<p class="note">${av ? 'Seule la capture « avant » existe pour l\'instant.' : 'Seule la capture « après » existe.'}</p>
      <div class="seule" style="--largeur:${width}px"><img src="${f}" alt="${av ? 'Avant' : 'Après'}, ${NOMS[t].toLowerCase()}"></div>`;
  } else corps = '<p class="note">Aucune capture.</p>';
  return `<section class="panneau" id="p-${t}" role="tabpanel" aria-labelledby="o-${t}"${t === 'bureau' ? '' : ' hidden'}>
    <p class="dims">${width} × ${height}</p>${corps}</section>`;
}).join('\n');

const onglets = Object.keys(TAILLES).map((t) =>
  `<button role="tab" id="o-${t}" aria-controls="p-${t}" aria-selected="${t === 'bureau'}">${NOMS[t]}</button>`).join('');

// --- Tableau Lighthouse
const LIB = { performance: 'Performance', accessibilite: 'Accessibilité', bonnesPratiques: 'Bonnes pratiques', seo: 'SEO' };
function tableauLighthouse() {
  if (!lhAvant && !lhApres) return '<p class="note">Lighthouse pas encore lancé (<code>node outils/lighthouse.cjs ' + echapper(nom) + ' avant</code>).</p>';
  const lignes = [];
  for (const app of ['mobile', 'bureau']) {
    for (const [cle, lib] of Object.entries(LIB)) {
      const a = lhAvant?.appareils?.[app]?.notes?.[cle]; const b = lhApres?.appareils?.[app]?.notes?.[cle];
      const delta = a != null && b != null ? b - a : null;
      const classe = delta == null ? '' : delta > 0 ? 'mieux' : delta < 0 ? 'moins' : '';
      lignes.push(`<tr><th scope="row">${app === 'mobile' ? 'Mobile' : 'Bureau'} · ${lib}</th><td>${a ?? '—'}</td><td>${b ?? '—'}</td><td class="${classe}">${delta == null ? '' : (delta > 0 ? '+' : '') + delta}</td></tr>`);
    }
  }
  return `<table><thead><tr><th scope="col">Note</th><th scope="col">Avant</th><th scope="col">Après</th><th scope="col">Écart</th></tr></thead><tbody>${lignes.join('')}</tbody></table>`;
}

// --- Contrôles
function resumeControle(c) {
  if (!c) return '—';
  return Object.entries(c.tailles).map(([t, r]) => {
    const pb = [];
    if (r.debordementHorizontal) pb.push(`débordement (${r.largeurContenu} px)`);
    if (r.console.length) pb.push(`${r.console.length} message(s) console`);
    return `${NOMS[t]} : ${pb.length ? '<span class="moins">' + pb.join(', ') + '</span>' : '<span class="mieux">propre</span>'}`;
  }).join('<br>');
}
let logique = '<span class="note">Pas de scénario lancé.</span>';
if (logAvant && !logApres) logique = 'Référence enregistrée, sortie pas encore testée.';
if (logAvant && logApres) {
  const identique = JSON.stringify([logAvant.observations, logAvant.dialogues]) === JSON.stringify([logApres.observations, logApres.dialogues]) && !logApres.erreurs.length;
  logique = identique ? '<span class="mieux">Identique avant et après</span>' : '<span class="moins">Différente : voir tests/' + echapper(nom) + '/resultat-*.json</span>';
}

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Avant / après · ${echapper(nom)}</title>
<style>
:root{--fond:#f6f5f2;--surface:#fff;--texte:#1c1b19;--second:#5b5852;--filet:rgba(28,27,25,.12);--mieux:#1f6f43;--moins:#a3361b;--accent:#1c1b19}
@media (prefers-color-scheme:dark){:root{--fond:#161615;--surface:#1f1f1d;--texte:#ecebe7;--second:#a9a69f;--filet:rgba(236,235,231,.14);--mieux:#6cc497;--moins:#f08a6c;--accent:#ecebe7}}
*{box-sizing:border-box}
body{margin:0;background:var(--fond);color:var(--texte);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1200px;margin:0 auto;padding:32px 16px 64px}
h1{font-size:28px;font-weight:600;margin:0 0 4px;letter-spacing:-.01em}
h2{font-size:18px;font-weight:600;margin:40px 0 12px}
.sous{color:var(--second);margin:0 0 24px}
[role=tablist]{display:flex;gap:4px;border-bottom:1px solid var(--filet);margin-bottom:16px}
[role=tab]{font:inherit;background:none;border:0;border-bottom:2px solid transparent;color:var(--second);padding:8px 12px;cursor:pointer}
[role=tab][aria-selected=true]{color:var(--texte);border-bottom-color:var(--accent)}
[role=tab]:focus-visible,input[type=range]:focus-visible+.poignee{outline:2px solid var(--accent);outline-offset:2px}
.dims,.note{color:var(--second);font-size:14px;margin:0 0 12px}
.curseur,.seule{position:relative;width:min(100%,var(--largeur));margin:0 auto;border:1px solid var(--filet);background:var(--surface);overflow:hidden;--pos:50%}
.curseur img,.seule img{display:block;width:100%;height:auto}
.curseur .avant{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--pos)) 0 0)}
.curseur input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.poignee{position:absolute;top:0;bottom:0;left:var(--pos);width:2px;margin-left:-1px;background:var(--accent);pointer-events:none}
.etiquette{position:absolute;top:12px;background:var(--surface);color:var(--texte);border:1px solid var(--filet);font-size:13px;padding:2px 8px;pointer-events:none}
.etiquette.g{left:12px}.etiquette.d{right:12px}
table{border-collapse:collapse;width:100%;max-width:640px;background:var(--surface);border:1px solid var(--filet)}
th,td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--filet);font-variant-numeric:tabular-nums}
thead th{font-size:13px;color:var(--second);font-weight:500}
tbody th{font-weight:400}
.mieux{color:var(--mieux)}.moins{color:var(--moins)}
dl{display:grid;grid-template-columns:max-content 1fr;gap:8px 24px;margin:0;background:var(--surface);border:1px solid var(--filet);padding:16px;max-width:640px}
dt{color:var(--second)}dd{margin:0}
code{font-size:14px}
</style>
</head>
<body>
<main>
<h1>${echapper(nom)} : avant / après</h1>
<p class="sous">Faites glisser le curseur sur l'image. Page générée le ${new Date().toLocaleString('fr-FR')}.</p>
<div role="tablist" aria-label="Taille d'écran">${onglets}</div>
${panneaux}
<h2>Notes Lighthouse</h2>
${tableauLighthouse()}
<h2>Contrôles</h2>
<dl>
<dt>Avant</dt><dd>${resumeControle(ctrlAvant)}</dd>
<dt>Après</dt><dd>${resumeControle(ctrlApres)}</dd>
<dt>Logique métier</dt><dd>${logique}</dd>
</dl>
</main>
<script>
document.querySelectorAll('.curseur').forEach(function (c) {
  var r = c.querySelector('input');
  r.addEventListener('input', function () { c.style.setProperty('--pos', r.value + '%'); });
});
var onglets = Array.prototype.slice.call(document.querySelectorAll('[role=tab]'));
onglets.forEach(function (o, i) {
  o.addEventListener('click', function () { choisir(o); });
  o.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var n = onglets[(i + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length];
    choisir(n); n.focus();
  });
});
function choisir(o) {
  onglets.forEach(function (x) {
    var actif = x === o;
    x.setAttribute('aria-selected', actif);
    x.tabIndex = actif ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !actif;
  });
}
choisir(document.querySelector('[aria-selected=true]'));
</script>
</body>
</html>
`;

const fichier = path.join(refs, 'comparaison.html');
fs.writeFileSync(fichier, html);
console.log(`Page : ${path.relative(RACINE, fichier)}`);
