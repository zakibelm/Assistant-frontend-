// Mode démonstration du BAC À SABLE (absent de la refonte livrée).
// Sans API réelle (serveur statique de l'aperçu), répond aux appels /api/... avec les bouchons de
// tests/atelier/bouchons.cjs, état choisi par ?etat=… (défaut : en-cours), et ouvre #/atelier si
// aucune route n'est demandée. Avec tests/atelier/serveur.cjs (cookie api=bouchons) ou une vraie API,
// il ne fait rien : les requêtes partent normalement (le scénario de logique les observe).
(function () {
  if (!location.hash) history.replaceState(null, '', location.pathname + location.search + '#/atelier');
  if (/(?:^|;\s*)api=bouchons/.test(document.cookie)) return;
  var B = window.ATELIER_BOUCHONS; if (!B) return;
  var etat = new URLSearchParams(location.search).get('etat') || 'en-cours';
  var origine = window.fetch.bind(window);
  window.fetch = function (entree, options) {
    var url = typeof entree === 'string' ? entree : entree.url;
    var u = new URL(url, location.href);
    if (u.origin !== location.origin || u.pathname.indexOf('/api/') !== 0) return origine(entree, options);
    var r = B.repondre(etat, (options && options.method) || 'GET', u.pathname + u.search, options && options.body) || { status: 404, body: { error: 'not_found' } };
    return new Promise(function (ok) { setTimeout(function () { ok(new Response(JSON.stringify(r.body), { status: r.status, headers: { 'Content-Type': 'application/json' } })); }, 90); });
  };
})();
