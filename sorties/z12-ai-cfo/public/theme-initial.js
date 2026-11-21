// Thème initial, appliqué avant les feuilles de style (script classique, même origine : CSP script-src 'self').
// Même règle que l'application (src/atelier/theme.ts) : ?theme=dark|light, sinon le choix mémorisé
// sous « z12-dark » ; sans choix, aucun attribut n'est posé et la préférence du système s'applique en CSS.
(function () {
  try {
    var sombre = null;
    var force = new URLSearchParams(location.search).get('theme');
    if (force === 'dark' || force === 'light') sombre = force === 'dark';
    else {
      var v = localStorage.getItem('z12-dark');
      if (v !== null) sombre = JSON.parse(v) !== false;
    }
    if (sombre === null) return;
    document.documentElement.setAttribute('data-theme', sombre ? 'dark' : 'light');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', sombre ? '#0c0f0e' : '#f4f1ea');
  } catch (e) { /* stockage indisponible : la préférence du système s'applique */ }
})();
