#!/usr/bin/env node
// Page de décision du bac à sable : l'original et les variantes proposées, EN DIRECT (iframes
// cliquables) en mobile, tablette et bureau, avec la recommandation et les questions à trancher.
// Usage : node outils/apercu.cjs <nom> [--sans-captures]
//
// Entrées (écrites par l'agent pendant l'audit) :
//   bac-a-sable/<nom>/<id>/index.html     une variante par dossier (copie de l'entrée restylée)
//   bac-a-sable/<nom>/propositions.json   voir le format ci-dessous
// Sorties :
//   references/<nom>/apercu.html                  la page de décision (à ouvrir dans le navigateur)
//   references/<nom>/apercu-<id>-<taille>.png     captures de chaque variante (pour le rapport)
//
// Format de propositions.json :
// {
//   "recommandation": "Variante A, parce que …",              // une à trois phrases
//   "variantes": [
//     { "id": "a", "titre": "Papier et brique", "resume": "palette, typo, ton, effet en une phrase",
//       "recommandee": true },
//     { "id": "b", "titre": "Encre bleue", "resume": "…" }
//   ],
//   "questions": [
//     { "question": "Puis-je réécrire les textes creux du hero ?",
//       "options": [ { "id": "A", "texte": "Oui, à partir des faits de la page" },
//                    { "id": "B", "texte": "Non, garder les textes" } ],
//       "recommandation": "A", "pourquoi": "…" }
//   ]
// }
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { RACINE, TAILLES, lireArguments, dossierReferences, arreter, servir, capturerTailles, afficherBilan } = require('./commun.cjs');

const echapper = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

(async () => {
  const { pos, opts } = lireArguments();
  const [nom] = pos;
  if (!nom) arreter('usage : node outils/apercu.cjs <nom> [--sans-captures]');

  const bac = path.join(RACINE, 'bac-a-sable', nom);
  const fichierProps = path.join(bac, 'propositions.json');
  if (!fs.existsSync(fichierProps)) arreter(`bac-a-sable/${nom}/propositions.json introuvable.`);
  let props;
  try { props = JSON.parse(fs.readFileSync(fichierProps, 'utf8')); } catch (e) { arreter(`propositions.json illisible : ${e.message}`); }
  const variantes = props.variantes || [];
  if (!variantes.length) arreter('propositions.json ne contient aucune variante.');
  for (const v of variantes) {
    if (!fs.existsSync(path.join(bac, v.id, 'index.html'))) arreter(`bac-a-sable/${nom}/${v.id}/index.html introuvable.`);
  }
  if (!fs.existsSync(path.join(RACINE, 'entrees', nom, 'index.html'))) {
    console.log(`Note : entrees/${nom}/index.html absent (interface avec build ?) : la colonne « Original » affichera la capture « avant ».`);
  }

  const refs = dossierReferences(nom);

  // Captures et contrôle de chaque variante.
  let probleme = false;
  if (!opts['sans-captures']) {
    const navigateur = await chromium.launch();
    for (const v of variantes) {
      const { url, fermer } = await servir(path.join(bac, v.id));
      console.log(`Variante ${v.id} : ${v.titre}`);
      const tailles = await capturerTailles(navigateur, url, refs, `apercu-${v.id}`);
      if (afficherBilan(tailles)) probleme = true;
      await fermer();
    }
    await navigateur.close();
  }

  // Colonnes : original + variantes (recommandée en premier).
  const triees = [...variantes].sort((a, b) => (b.recommandee ? 1 : 0) - (a.recommandee ? 1 : 0));
  const origineHtml = fs.existsSync(path.join(RACINE, 'entrees', nom, 'index.html'));
  const colonnes = [
    { id: 'original', titre: 'Original', resume: 'L\'interface telle que déposée.', src: origineHtml ? `../../entrees/${nom}/index.html` : null, image: 'avant' },
    ...triees.map((v) => ({ ...v, src: `../../bac-a-sable/${nom}/${v.id}/index.html`, image: `apercu-${v.id}` })),
  ];

  const NOMS = { mobile: 'Mobile', tablette: 'Tablette', bureau: 'Bureau' };
  const onglets = Object.keys(TAILLES).map((t) =>
    `<button role="tab" id="o-${t}" data-taille="${t}" aria-selected="${t === 'mobile'}">${NOMS[t]} <span class="dims">${TAILLES[t].width} px</span></button>`).join('');

  const cartes = colonnes.map((c) => `
    <article class="colonne${c.recommandee ? ' recommandee' : ''}">
      <header>
        <h3>${c.id === 'original' ? 'Original' : `Variante ${echapper(c.id.toUpperCase())} · ${echapper(c.titre)}`}</h3>
        ${c.recommandee ? '<p class="badge">Recommandée</p>' : ''}
        <p class="resume">${echapper(c.resume)}</p>
      </header>
      <div class="ecran" data-src="${c.src ? echapper(c.src) : ''}" data-image="${echapper(c.image)}"></div>
      <p class="liens">${c.src ? `<a href="${echapper(c.src)}" target="_blank" rel="noopener">Ouvrir en grand</a> · ` : ''}<a class="lien-capture" href="#" data-image="${echapper(c.image)}" target="_blank" rel="noopener">Capture pleine page</a></p>
    </article>`).join('');

  const questions = (props.questions || []).map((q, i) => `
    <li>
      <p class="q">${echapper(q.question)}</p>
      <ul class="options">${(q.options || []).map((o) => `
        <li${o.id === q.recommandation ? ' class="choisie"' : ''}><span class="lettre">${i + 1}${echapper(o.id)}</span> ${echapper(o.texte)}${o.id === q.recommandation ? ' <strong>← recommandé</strong>' : ''}</li>`).join('')}
      </ul>
      ${q.pourquoi ? `<p class="pourquoi">Pourquoi : ${echapper(q.pourquoi)}</p>` : ''}
    </li>`).join('');

  const variantesIds = triees.map((v) => v.id.toUpperCase()).join(' ou ');
  const recoVariante = triees.find((v) => v.recommandee);
  const exemple = (props.questions || []).map((q, i) => {
    const autre = (q.options || []).find((o) => o.id !== q.recommandation);
    return autre ? `${i + 1}${autre.id}` : null;
  }).filter(Boolean).slice(0, 2).join(' ');

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Aperçu · ${echapper(nom)}</title>
<style>
:root{--fond:#f6f5f2;--surface:#fff;--texte:#1c1b19;--second:#5b5852;--filet:rgba(28,27,25,.12);--accent:#1c1b19;--reco:#1f6f43}
@media (prefers-color-scheme:dark){:root{--fond:#161615;--surface:#1f1f1d;--texte:#ecebe7;--second:#a9a69f;--filet:rgba(236,235,231,.14);--accent:#ecebe7;--reco:#6cc497}}
*{box-sizing:border-box}
body{margin:0;background:var(--fond);color:var(--texte);font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1600px;margin:0 auto;padding:32px 16px 64px}
h1{font-size:28px;font-weight:600;margin:0 0 4px;letter-spacing:-.01em}
h2{font-size:20px;font-weight:600;margin:40px 0 12px}
h3{font-size:16px;font-weight:600;margin:0}
.sous{color:var(--second);margin:0 0 24px;max-width:70ch}
.reco{background:var(--surface);border:1px solid var(--filet);border-left:3px solid var(--reco);padding:16px 20px;max-width:80ch;margin:0 0 32px}
.reco p{margin:0}
.reco .titre{font-weight:600;margin-bottom:4px}
[role=tablist]{display:flex;gap:4px;border-bottom:1px solid var(--filet);margin-bottom:16px;flex-wrap:wrap}
[role=tab]{font:inherit;background:none;border:0;border-bottom:2px solid transparent;color:var(--second);padding:8px 12px;cursor:pointer}
[role=tab][aria-selected=true]{color:var(--texte);border-bottom-color:var(--accent)}
[role=tab]:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dims{font-size:13px;color:var(--second)}
.grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px;align-items:start}
.colonne header{min-height:84px}
.badge{display:inline-block;margin:4px 0 0;font-size:13px;color:var(--reco);border:1px solid currentColor;padding:0 8px}
.resume{color:var(--second);font-size:14px;margin:4px 0 12px}
.colonne.recommandee .ecran{outline:2px solid var(--reco);outline-offset:4px}
.ecran{position:relative;background:var(--surface);border:1px solid var(--filet);overflow:hidden}
.ecran iframe{position:absolute;top:0;left:0;border:0;transform-origin:0 0;background:#fff}
.ecran img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.liens{font-size:14px;margin:8px 0 0}
a{color:inherit}
ol.questions{padding-left:0;list-style:none;max-width:80ch;margin:0}
ol.questions>li{background:var(--surface);border:1px solid var(--filet);padding:16px 20px;margin-bottom:12px}
.q{font-weight:600;margin:0 0 8px}
.options{list-style:none;padding:0;margin:0}
.options li{padding:4px 0}
.options li.choisie{color:var(--reco)}
.lettre{display:inline-block;min-width:2.5em;font-variant-numeric:tabular-nums;color:var(--second)}
.choisie .lettre{color:inherit}
.pourquoi{color:var(--second);font-size:14px;margin:8px 0 0}
pre{background:var(--surface);border:1px solid var(--filet);padding:12px 16px;overflow-x:auto;font-size:14px;max-width:80ch}
.note{color:var(--second);font-size:14px}
</style>
</head>
<body>
<main>
<h1>${echapper(nom)} : propositions à valider</h1>
<p class="sous">Bac à sable : les variantes ci-dessous sont des pages réelles et cliquables, construites à partir de l'original. Rien n'est encore modifié dans <code>sorties/</code>. Faites défiler et cliquez dans chaque écran.</p>

<div class="reco"><p class="titre">Recommandation de l'agent</p><p>${echapper(props.recommandation || (recoVariante ? `Variante ${recoVariante.id.toUpperCase()}.` : ''))}</p></div>

<div role="tablist" aria-label="Taille d'écran">${onglets}</div>
<div class="grille">${cartes}</div>
<p class="note">Si un écran reste vide (page ouverte depuis le disque dans un navigateur qui bloque les cadres locaux), lancez <code>node outils/serveur.cjs ${echapper(nom)}</code> et ouvrez l'adresse affichée.</p>

${questions ? `<h2>Décisions à prendre</h2><ol class="questions">${questions}</ol>` : ''}

<h2>Pour valider</h2>
<pre>/refonte ${echapper(nom)} valide${exemple ? `
    → j'applique la variante recommandée et toutes les recommandations

/refonte ${echapper(nom)} valide ${variantesIds.length > 1 ? (triees.find((v) => !v.recommandee)?.id.toUpperCase() || '') + ' ' : ''}${exemple}
    → autre variante et/ou autres options (numéro de question + lettre)` : `
    → j'applique la variante recommandée`}

/refonte ${echapper(nom)} valide + vos remarques libres
    → ex. « valide, mais garde le titre actuel »</pre>
</main>
<script>
var TAILLES = ${JSON.stringify(TAILLES)};
var taille = 'mobile';
function rendre() {
  document.querySelectorAll('.ecran').forEach(function (e) {
    var t = TAILLES[taille], largeur = e.clientWidth || 300;
    var echelle = Math.min(1, largeur / t.width);
    e.style.height = Math.round(t.height * echelle) + 'px';
    var src = e.getAttribute('data-src');
    if (!src) {
      e.innerHTML = '<img alt="Capture de l\\'original, ' + taille + '" src="' + e.getAttribute('data-image') + '-' + taille + '.png">';
      return;
    }
    var f = e.querySelector('iframe');
    if (!f) { f = document.createElement('iframe'); f.src = src; f.title = 'Aperçu en direct'; f.loading = 'lazy'; e.appendChild(f); }
    f.style.width = t.width + 'px'; f.style.height = t.height + 'px';
    f.style.transform = 'scale(' + echelle + ')';
  });
  document.querySelectorAll('.lien-capture').forEach(function (a) { a.href = a.getAttribute('data-image') + '-' + taille + '.png'; });
}
var onglets = Array.prototype.slice.call(document.querySelectorAll('[role=tab]'));
function choisir(o) {
  onglets.forEach(function (x) { x.setAttribute('aria-selected', x === o); x.tabIndex = x === o ? 0 : -1; });
  taille = o.getAttribute('data-taille'); rendre();
}
onglets.forEach(function (o, i) {
  o.addEventListener('click', function () { choisir(o); });
  o.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var n = onglets[(i + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length]; choisir(n); n.focus();
  });
});
window.addEventListener('resize', rendre);
choisir(onglets[0]);
</script>
</body>
</html>
`;

  const fichier = path.join(refs, 'apercu.html');
  fs.writeFileSync(fichier, html);
  console.log(`Page de décision : ${path.relative(RACINE, fichier)}`);
  console.log(`Pour la voir en direct : node outils/serveur.cjs ${nom}`);
  process.exit(probleme ? 2 : 0);
})().catch((e) => arreter(e.message));
