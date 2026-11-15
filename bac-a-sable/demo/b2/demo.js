// Démonstration de la répartition (variante B2). Indépendant de app.js : n'appelle aucune fonction métier.
(function () {
  document.documentElement.classList.add('js');

  var atelier = document.querySelector('.atelier');
  var seul = document.getElementById('mode-seul');
  var equipe = document.getElementById('mode-equipe');
  var conseil = document.getElementById('conseil');
  var noms = { C: 'Camille', M: 'Malik', I: 'Inès' };

  function regler(enEquipe) {
    atelier.classList.toggle('equipe', enEquipe);
    seul.setAttribute('aria-pressed', String(!enEquipe));
    equipe.setAttribute('aria-pressed', String(enEquipe));
    conseil.textContent = enEquipe ? 'Équipe, 49 € par mois' : 'Pro, 19 € par mois';
    [].forEach.call(atelier.querySelectorAll('.fiche'), function (f) {
      f.querySelector('.qui-texte').textContent = enEquipe ? noms[f.querySelector('.qui-equipe').textContent] : 'Vous';
    });
    [].forEach.call(document.querySelectorAll('.tarif'), function (t) {
      var vise = t.getAttribute('data-formule') === (enEquipe ? 'team' : 'pro');
      if (vise) t.setAttribute('data-conseil', ''); else t.removeAttribute('data-conseil');
    });
  }
  if (atelier && seul && equipe) {
    seul.addEventListener('click', function () { regler(false); });
    equipe.addEventListener('click', function () { regler(true); });
    regler(false);
  }

  // Les chapitres se révèlent à la lecture : seuls les blocs hors de l'écran partent atténués (jamais invisibles).
  if (!('IntersectionObserver' in window)) return;
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.remove('attente'); obs.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  [].forEach.call(document.querySelectorAll('.entree'), function (b, i) {
    if (b.getBoundingClientRect().top > window.innerHeight) {
      b.classList.add('attente');
      b.style.transitionDelay = (i % 3) * 80 + 'ms';
      obs.observe(b);
    }
  });
})();
