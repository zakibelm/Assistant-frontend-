#!/usr/bin/env node
// Garde-fou de confidentialité : un travail client (branche travaux/<nom>) ne se pousse jamais sur un
// dépôt PUBLIC. Les branches d'un dépôt public sont publiques : la séparation par branche organise, elle
// ne protège pas.
//
// Usage : node outils/depot.cjs verifier-prive [--distant origin]
//   Lit l'URL du dépôt distant, demande sa visibilité à l'API GitHub (sans jeton : un dépôt privé y
//   répond 404) et sort :
//     0 : dépôt privé (ou introuvable sans authentification) → on peut pousser un travail ;
//     2 : dépôt PUBLIC → ne pas pousser : garder la branche en local ou utiliser un dépôt privé ;
//     3 : visibilité impossible à vérifier (réseau, hôte inconnu) → ne pas pousser sans accord écrit.
// La démo `demo` (solution, branche principale) n'est pas concernée : elle est publique par nature.
const { execSync } = require('child_process');
const https = require('https');
const { lireArguments, arreter } = require('./commun.cjs');

// « git@github.com:moi/depot.git », « https://github.com/moi/depot(.git) », proxy local
// « http://…/git/moi/depot » → { proprietaire, depot } ; null si ce n'est pas GitHub reconnaissable.
function lireDistant(url) {
  const m = /github\.com[:/]+([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec(url) || /\/git\/([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/.exec(url);
  return m ? { proprietaire: m[1], depot: m[2] } : null;
}

function visibilite({ proprietaire, depot }) {
  return new Promise((ok) => {
    const req = https.get({ host: 'api.github.com', path: `/repos/${encodeURIComponent(proprietaire)}/${encodeURIComponent(depot)}`, headers: { 'User-Agent': 'atelier-frontend', Accept: 'application/vnd.github+json' }, timeout: 10000 }, (res) => {
      let corps = '';
      res.on('data', (d) => { corps += d; });
      res.on('end', () => {
        if (res.statusCode === 404) return ok('prive');
        if (res.statusCode !== 200) return ok('inconnu');
        try { ok(JSON.parse(corps).private === false ? 'public' : 'prive'); } catch { ok('inconnu'); }
      });
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => ok('inconnu'));
  });
}

if (require.main === module) {
  (async () => {
    const { pos, opts } = lireArguments();
    if (pos[0] !== 'verifier-prive') arreter('usage : node outils/depot.cjs verifier-prive [--distant origin]');
    const distant = typeof opts.distant === 'string' ? opts.distant : 'origin';
    let url;
    try { url = execSync(`git remote get-url ${distant}`, { encoding: 'utf8' }).trim(); } catch { arreter(`dépôt distant « ${distant} » introuvable.`); }
    const d = lireDistant(url);
    if (!d) { console.log(`? ${url} : hôte non reconnu, visibilité impossible à vérifier. Ne poussez pas un travail client sans accord écrit.`); process.exit(3); }
    const v = await visibilite(d);
    if (v === 'public') { console.log(`✗ ${d.proprietaire}/${d.depot} est PUBLIC : ne poussez pas de travail client (travaux/<nom>). Gardez la branche en local, ou utilisez un dépôt privé.`); process.exit(2); }
    if (v === 'inconnu') { console.log(`? ${d.proprietaire}/${d.depot} : visibilité impossible à vérifier (réseau). Ne poussez pas un travail client sans accord écrit.`); process.exit(3); }
    console.log(`✓ ${d.proprietaire}/${d.depot} : dépôt privé (ou non visible sans authentification) ; un travail peut y être poussé.`);
  })();
}

module.exports = { lireDistant };
