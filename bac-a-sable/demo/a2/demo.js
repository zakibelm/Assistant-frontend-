// Démonstration du tri (variante A2). Indépendant de app.js : n'appelle aucune fonction métier.
(function () {
  document.documentElement.classList.add('js');

  var demo = document.querySelector('.demo');
  var bouton = document.getElementById('trier');
  var compteur = document.getElementById('demo-compteur');
  var statut = document.getElementById('demo-statut');
  if (demo && bouton) {
    var comptes = { vrac: [5, 0], auj: [0, 2], dem: [0, 2], tard: [0, 1] };
    bouton.addEventListener('click', function () {
      var trie = demo.classList.toggle('trie');
      bouton.textContent = trie ? 'Remettre en vrac' : 'Trier ma semaine';
      compteur.textContent = trie ? '5 triées' : '5 en vrac';
      statut.textContent = trie
        ? 'Rangé par échéance : 2 aujourd’hui, 2 demain, 1 plus tard.'
        : 'Cinq tâches notées au fil de l’eau, sans ordre.';
      Object.keys(comptes).forEach(function (cle) {
        var el = demo.querySelector('[data-compte="' + cle + '"]');
        if (el) el.textContent = comptes[cle][trie ? 1 : 0];
      });
    });
  }

  // Entrées au défilement : seuls les blocs hors de l'écran partent d'un état atténué (jamais invisible).
  if (!('IntersectionObserver' in window)) return;
  var blocs = [].slice.call(document.querySelectorAll('.entree'));
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.remove('attente'); obs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  blocs.forEach(function (b, i) {
    if (b.getBoundingClientRect().top > window.innerHeight) {
      b.classList.add('attente');
      b.style.transitionDelay = (i % 3) * 60 + 'ms';
      obs.observe(b);
    }
  });
})();
