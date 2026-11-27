#!/usr/bin/env node
// Page de décision du bac à sable : l'original et les variantes proposées, EN DIRECT (iframes
// cliquables) en mobile, tablette et bureau, avec la recommandation et les questions à trancher.
// Usage : node outils/apercu.cjs <nom> [--sans-captures] [--historique]
// Refuse de s'exécuter sans direction validée pour ce tour (approbations/<nom>-direction.json, point de
// validation 1) ; --historique régénère la page d'un tour antérieur à ce point, avec un bandeau qui le dit.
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
  // Garde-fou : les variantes ne se construisent qu'après la validation de la direction (point 1).
  const verif = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'approbation.cjs'), 'verifier-direction', nom], { cwd: RACINE, encoding: 'utf8' });
  let validee = null;
  try { validee = JSON.parse(fs.readFileSync(path.join(RACINE, 'approbations', `${nom}-direction.json`), 'utf8')); } catch { /* aucune */ }
  const historique = !!opts.historique;
  if (verif.status !== 0 && !historique) arreter(`${verif.stdout.trim()}\n  Les variantes ne se présentent qu'après la validation de la direction (outils/directions.cjs, puis /refonte ${nom} direction …).\n  Pour régénérer la page d'un tour antérieur à ce point de validation : --historique.`);
  if (validee && props.tour != null && validee.tour !== props.tour && !historique) arreter(`propositions.json est du tour ${props.tour}, la direction validée du tour ${validee.tour}.`);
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
    ...triees.map((v) => {
      // Variante avec build (atelier.json) : l'aperçu en direct montre son dossier produit.
      let dist = '';
      try { dist = `${JSON.parse(fs.readFileSync(path.join(bac, v.id, 'atelier.json'), 'utf8')).dist || 'dist'}/`; } catch { /* page statique */ }
      return { ...v, src: `../../bac-a-sable/${nom}/${v.id}/${dist}index.html`, image: `apercu-${v.id}` };
    }),
  ];

  const NOMS = { mobile: 'Mobile', tablette: 'Tablette', bureau: 'Bureau' };
  const onglets = Object.keys(TAILLES).map((t) =>
    `<button role="tab" id="o-${t}" data-taille="${t}" aria-selected="${t === 'mobile'}">${NOMS[t]} <span class="dims">${TAILLES[t].width} px</span></button>`).join('');

  // Porte de qualité (outils/qualite.cjs) : mesures et critique notée de chaque variante, si elles existent.
  const noteQualite = (id) => {
    let q = null;
    try { q = JSON.parse(fs.readFileSync(path.join(refs, `qualite-${id === 'original' ? 'avant' : id}.json`), 'utf8')); } catch { return ''; }
    const b = q.tailles?.bureau; const notes = q.critique?.notes;
    return `<p class="sig"><strong>Qualité ${q.passe ? '✓' : '✗'}</strong> couleur ${b ? (b.partCouleur * 100).toFixed(1) : '—'} % · ${echapper((b?.famillesTeintes || []).join(' + ') || '—')}${notes ? ` · ${Object.entries(notes).map(([k, v]) => `${echapper(k)} ${v}/5`).join(' · ')}` : ''}</p>`;
  };
  const cartes = colonnes.map((c) => `
    <article class="colonne${c.recommandee ? ' recommandee' : ''}">
      <header>
        <h3>${c.id === 'original' ? 'Original' : `Variante ${echapper(c.id.toUpperCase())} · ${echapper(c.titre)}`}</h3>
        ${c.recommandee ? '<p class="badge">Recommandée</p>' : ''}
        <p class="resume">${echapper(c.concept || c.resume)}</p>
        ${c.signature ? `<p class="sig"><strong>Signature</strong> ${echapper(c.signature)}</p>` : ''}
        ${c.geste ? `<p class="sig"><strong>À essayer</strong> ${echapper(c.geste)}</p>` : ''}
        ${noteQualite(c.id)}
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

  // Ce qui distingue les variantes, sans parler de couleur (axes déclarés + revue des silhouettes).
  const AXES = { composition: 'Composition', hierarchie: 'Hiérarchie', preuve: 'Place de la preuve', premiereInteraction: 'Premier geste' };
  const avecAxes = triees.filter((v) => v.axes);
  const silh = (() => { try { return JSON.parse(fs.readFileSync(path.join(refs, 'silhouettes.json'), 'utf8')); } catch { return null; } })();
  const blocDifferences = avecAxes.length >= 2 ? `<h2>Ce qui les distingue, sans parler de couleur</h2>
    <div class="defile"><table><thead><tr><th></th>${avecAxes.map((v) => `<th scope="col">${echapper(v.id.toUpperCase())} · ${echapper(v.titre)}</th>`).join('')}</tr></thead><tbody>
    ${avecAxes.some((v) => v.premierEcran) ? `<tr><th scope="row">Premier écran</th>${avecAxes.map((v) => `<td>${v.premierEcran ? ['comprendre', 'voir', 'faire'].filter((k) => v.premierEcran[k]).map((k) => `<strong>${k === 'faire' ? 'Faire' : k === 'voir' ? 'Voir' : 'Comprendre'}</strong> : ${echapper(v.premierEcran[k])}`).join('<br>') : '—'}</td>`).join('')}</tr>` : ''}
    ${Object.entries(AXES).map(([k, lib]) => `<tr><th scope="row">${lib}</th>${avecAxes.map((v) => `<td>${echapper(v.axes[k] || '—')}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    ${silh ? `<p class="note">Revue des silhouettes en niveaux de gris : ${silh.paires.map((p) => `${echapper(p.a.toUpperCase())}/${echapper(p.b.toUpperCase())} ${p.axes.mobile.distincts}/4 axes distincts en mobile, ${p.axes.bureau.distincts}/4 en bureau${p.tropProches ? ' (trop proches)' : ''}`).join(' ; ')}. <a href="silhouettes.html">Voir les silhouettes</a></p>` : ''}` : '';

  // Animations signature : séquence avant / pendant / après, et mesures.
  const blocMouvement = triees.some((v) => fs.existsSync(path.join(refs, `mouvement-${v.id}.json`))) ? `<h2>Animations signature, image par image (mobile)</h2>${triees.map((v) => {
    let m = null; try { m = JSON.parse(fs.readFileSync(path.join(refs, `mouvement-${v.id}.json`), 'utf8')); } catch { return ''; }
    const im = ['1-avant', '2-pendant-25', '3-pendant-50', '4-pendant-75', '5-apres'];
    const ok = (b) => (b === null ? '–' : b ? '✓' : '✗');
    return `<figure class="film"><figcaption><strong>${echapper(v.id.toUpperCase())} · ${echapper(m.signature.nom)}</strong> — geste : ${echapper(m.signature.declencheur)} · rôle : ${echapper(m.signature.role)} · état final : ${echapper(m.signature.etatFinal)}</figcaption>
      <div class="images">${im.map((n) => `<img src="mouvement/${echapper(v.id)}-mobile-${n}.png" alt="${echapper(v.id)}, ${n.replace(/^\d-/, '')}" loading="lazy">`).join('')}</div>
      <p class="note">${ok(m.verdict.reponse)} réponse au geste ${m.mobile.reponseMs ?? '—'} ms · ${ok(m.verdict.stabilite)} CLS ${m.mobile.cls} · ${ok(m.verdict.fluidite)} p95 ${m.mobile.p95Ms ?? '—'} ms (indicatif) · ${ok(m.verdict.mouvementReduit)} mouvement réduit : même information</p></figure>`;
  }).join('')}` : '';

  // Références : principe repris, où, apport.
  const avecRefs = triees.filter((v) => (v.references || []).length || v.degrade);
  const blocReferences = avecRefs.length ? `<h2>Références et choix</h2>${avecRefs.map((v) => `<h3>${echapper(v.id.toUpperCase())} · ${echapper(v.titre)}</h3><ul class="refs">${(v.references || []).map((r) => `<li><strong>${echapper(r.source)}</strong> — principe : ${echapper(r.principe)} · où : ${echapper(r.ou)} · apport : ${echapper(r.apport)}</li>`).join('')}${v.degrade ? `<li><strong>Dégradé</strong> — rôle : ${echapper(v.degrade.role)} · où : ${echapper(v.degrade.ou)}${v.degrade.versionAplats ? ` · version en aplats : variante ${echapper(v.degrade.versionAplats.toUpperCase())}` : ''}</li>` : ''}</ul>`).join('')}` : '';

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
.colonne header{min-height:120px}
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
.sig{font-size:14px;margin:2px 0}
.defile{overflow-x:auto}
table{border-collapse:collapse;background:var(--surface);border:1px solid var(--filet);min-width:640px}
th,td{text-align:left;vertical-align:top;padding:8px 12px;border-bottom:1px solid var(--filet);font-size:14px}
h3{margin:16px 0 4px}
.refs{max-width:90ch;padding-left:20px;font-size:14px}
.film{margin:0 0 24px;background:var(--surface);border:1px solid var(--filet);padding:12px}
.film figcaption{font-size:14px;margin-bottom:8px}
.images{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.images img{width:100%;border:1px solid var(--filet)}
@media (max-width:640px){.images{grid-template-columns:repeat(3,minmax(0,1fr))}}
</style>
</head>
<body>
<main>
<h1>${echapper(nom)} : propositions à valider</h1>
<p class="sous">Bac à sable : les variantes ci-dessous sont des pages réelles et cliquables, construites à partir de l'original. Rien n'est encore modifié dans <code>sorties/</code>. Faites défiler et cliquez dans chaque écran.</p>

${historique ? '<p class="note" style="border:1px solid var(--filet);padding:8px 12px;max-width:80ch">Tour antérieur au point de validation de la direction : ces variantes ont été construites sans direction validée au préalable.</p>' : (validee ? `<p class="note">Direction validée : ${echapper(validee.choix)} « ${echapper(validee.direction.titre)} » le ${echapper(validee.date.slice(0, 10))}${validee.ajustements ? ` ; ajustements : ${echapper(validee.ajustements)}` : ''}.</p>` : '')}
<div class="reco"><p class="titre">Recommandation de l'agent</p><p>${echapper(props.recommandation || (recoVariante ? `Variante ${recoVariante.id.toUpperCase()}.` : ''))}</p></div>

<div role="tablist" aria-label="Taille d'écran">${onglets}</div>
<div class="grille">${cartes}</div>
<p class="note">Si un écran reste vide (page ouverte depuis le disque dans un navigateur qui bloque les cadres locaux), lancez <code>node outils/serveur.cjs ${echapper(nom)}</code> et ouvrez l'adresse affichée.</p>

${blocDifferences}
${blocMouvement}
${blocReferences}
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
