/* TaskFlow A3 « Le bureau » — chorégraphie et démonstration.
   N'appelle aucune fonction métier (app.js) : tout ce qui est ici est de la présentation.
   Moteur : GSAP 3.13 (ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, CustomEase) + Lenis.
   Règles (skill motion-site) : seuls transform et opacity sont animés ; mouvement réduit = état final. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  if (!window.gsap) return; // sans le moteur, la page reste complète et utilisable

  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, CustomEase);
  CustomEase.create('pose', 'M0,0 C0.18,0 0.12,1.12 0.42,1.04 0.64,0.98 0.8,1 1,1');
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ */
  /* Champ de points : il réagit au doigt et ondule à chaque tâche posée */
  /* ------------------------------------------------------------------ */
  var champ = (function () {
    var cv = $('#champ'); if (!cv) return { onde: function () {} };
    var ctx = cv.getContext('2d'), points = [], ondes = [], w = 0, h = 0;
    var pointeur = { x: -999, y: -999 }, visible = true, enCours = false;
    function taille() {
      var dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect();
      w = r.width; h = r.height; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var pas = w < 600 ? 20 : 26; points = [];
      for (var y = pas / 2; y < h; y += pas) for (var x = pas / 2; x < w; x += pas) points.push(x, y);
      dessiner();
    }
    function dessiner() {
      var now = performance.now();
      ondes = ondes.filter(function (o) { return now - o.t < 1700; });
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < points.length; i += 2) {
        var x = points[i], y = points[i + 1], dx = 0, dy = 0, a = 0.18;
        var px = x - pointeur.x, py = y - pointeur.y, d = Math.sqrt(px * px + py * py);
        if (d < 150 && d > 0) { var f = 1 - d / 150; dx += px / d * f * 12; dy += py / d * f * 12; a += f * 0.5; }
        for (var j = 0; j < ondes.length; j++) {
          var o = ondes[j], age = now - o.t, rayon = age * 0.5, ox = x - o.x, oy = y - o.y, dd = Math.sqrt(ox * ox + oy * oy) || 1;
          var ecart = Math.abs(dd - rayon);
          if (ecart < 40) { var g = (1 - ecart / 40) * (1 - age / 1700); a += g * 0.75; dx += ox / dd * g * 9; dy += oy / dd * g * 9; }
        }
        ctx.fillStyle = 'rgba(201,208,255,' + Math.min(a, 0.95).toFixed(3) + ')';
        ctx.fillRect(x + dx - 1.2, y + dy - 1.2, 2.4, 2.4);
      }
    }
    function boucle() { dessiner(); if (visible && !reduit) requestAnimationFrame(boucle); else enCours = false; }
    function relancer() { if (!enCours && visible && !reduit) { enCours = true; requestAnimationFrame(boucle); } }
    taille();
    window.addEventListener('resize', function () { taille(); });
    if (!reduit) {
      var hero = $('.hero');
      hero.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); pointeur.x = e.clientX - r.left; pointeur.y = e.clientY - r.top; });
      hero.addEventListener('pointerleave', function () { pointeur.x = pointeur.y = -999; });
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; relancer(); }).observe(hero);
      relancer();
    }
    return {
      onde: function (el) {
        if (reduit || !el) return;
        var r = el.getBoundingClientRect(), c = cv.getBoundingClientRect();
        ondes.push({ x: r.left + r.width / 2 - c.left, y: r.top + r.height / 2 - c.top, t: performance.now() });
        relancer();
      },
    };
  })();

  /* ------------------------------------------------------------------ */
  /* Le bureau : glisser, lancer, trier                                 */
  /* ------------------------------------------------------------------ */
  var bureau = $('#bureau'), vrac = $('#vrac'), vide = $('#vide'), trier = $('#trier');
  var taches = $$('.tache', bureau), couloirs = $$('.couloir', bureau);
  var couloirDe = function (nom) { return $('.couloir[data-couloir="' + nom + '"]', bureau); };
  var flots = new Map();

  function flotter(t) {
    if (reduit || flots.has(t)) return;
    var corps = t.firstElementChild;
    flots.set(t, gsap.to(corps, { y: gsap.utils.random(-5, 5), rotation: gsap.utils.random(-1.2, 1.2), duration: gsap.utils.random(1.8, 2.8), ease: 'sine.inOut', yoyo: true, repeat: -1, delay: gsap.utils.random(0, 1) }));
  }
  function poser(t) { var f = flots.get(t); if (f) { f.kill(); flots.delete(t); } gsap.set(t.firstElementChild, { y: 0, rotation: 0 }); }

  function roulerNombre(el, valeur) {
    var depart = parseInt(el.textContent, 10) || 0;
    if (reduit || depart === valeur) { el.textContent = valeur; return; }
    var o = { v: depart };
    gsap.to(o, { v: valeur, duration: 0.5, ease: 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
  }

  function etat() {
    var enVrac = $$('.tache', vrac).length, ranges = taches.length - enVrac;
    roulerNombre($('#compteur-n'), enVrac ? enVrac : ranges);
    $('#compteur-mot').textContent = enVrac ? 'en vrac' : 'rangées';
    couloirs.forEach(function (c) { roulerNombre($('.couloir-n', c), $$('.tache', c).length); });
    gsap.to('#anneau', { strokeDashoffset: 94.25 * (1 - ranges / taches.length), duration: reduit ? 0 : 0.6, ease: 'power2.out' });
    var aujourdhui = $$('.tache', couloirDe('aujourdhui')).length;
    $('#vide-detail').textContent = aujourdhui + (aujourdhui > 1 ? ' tâches' : ' tâche') + " pour aujourd'hui.";
    if (enVrac) gsap.to(vide, { autoAlpha: 0, duration: reduit ? 0 : 0.2 });
    else {
      gsap.to(vide, { autoAlpha: 1, duration: reduit ? 0 : 0.4, delay: reduit ? 0 : 0.5 });
      gsap.fromTo('#vide path', { strokeDashoffset: 34 }, { strokeDashoffset: 0, duration: reduit ? 0 : 0.5, delay: reduit ? 0 : 0.75, ease: 'power3.out' });
      if (!reduit) gsap.fromTo('#vide svg', { scale: 0.6 }, { scale: 1, duration: 0.6, delay: 0.5, ease: 'back.out(2.4)' });
    }
    trier.textContent = enVrac ? 'Trier ma semaine' : 'Remettre en vrac';
  }

  // Déplace des tâches vers leur nouveau parent avec Flip (seuls transform et opacity bougent).
  function deplacer(liste, options) {
    options = options || {};
    var etatAvant = Flip.getState(taches);
    liste.forEach(function (p) {
      var t = p[0], cible = p[1];
      poser(t);
      if (cible === vrac) {
        t.style.setProperty('--x', gsap.utils.random(2, 40, 1) + '%');
        t.style.setProperty('--y', gsap.utils.random(2, 70, 1) + '%');
        t.style.setProperty('--r', gsap.utils.random(-6, 6, 1) + 'deg');
        vrac.insertBefore(t, vide);
        gsap.set(t, { clearProps: 'transform' });
      } else {
        $('.liste', cible).appendChild(t);
        gsap.set(t, { x: 0, y: 0, rotation: 0 });
      }
    });
    var duree = reduit ? 0 : (options.duree || 0.75), pas = reduit ? 0 : (options.pas || 0);
    Flip.from(etatAvant, {
      duration: duree, ease: options.ease || 'pose', stagger: pas, absolute: false, zIndex: 6, nested: true,
      onComplete: function () {
        taches.forEach(function (t) { var d = Draggable.get(t); if (d) d.update(); });
        liste.forEach(function (p) { if (p[1] === vrac) flotter(p[0]); });
        if (options.fin) options.fin();
      },
    });
    liste.forEach(function (p, i) {
      if (p[1] !== vrac) gsap.delayedCall(duree + i * pas - 0.1, function () { champ.onde(p[0]); });
    });
    etat();
  }

  function eclat(couloir) {
    if (reduit) return;
    gsap.fromTo(couloir, { scale: 1 }, { scale: 1.04, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' });
    gsap.fromTo($('.couloir-tete', couloir), { y: 0 }, { y: -3, duration: 0.18, yoyo: true, repeat: 1 });
  }

  // La signature : « Trier ma semaine » range tout, Aujourd'hui s'éclaire.
  trier.addEventListener('click', function () {
    var enVrac = $$('.tache', vrac);
    if (enVrac.length) {
      var ordre = { aujourdhui: 0, demain: 1, plustard: 2 };
      enVrac.sort(function (a, b) { return ordre[a.dataset.eche] - ordre[b.dataset.eche]; });
      deplacer(enVrac.map(function (t) { return [t, couloirDe(t.dataset.eche)]; }), {
        pas: 0.08, fin: function () { eclat(couloirDe('aujourdhui')); champ.onde(couloirDe('aujourdhui')); },
      });
    } else {
      deplacer(taches.map(function (t) { return [t, vrac]; }), { pas: 0.04, duree: 0.8, ease: 'power3.inOut' });
    }
  });

  // Glisser-lancer : attraper une tâche, la lancer vers une colonne.
  var dessous = null;
  function couloirSous(d) { for (var i = 0; i < couloirs.length; i++) if (d.hitTest(couloirs[i], '28%')) return couloirs[i]; return null; }
  Draggable.create(taches, {
    type: 'x,y', inertia: true, bounds: bureau, zIndexBoost: true, dragClickables: false, minimumMovement: 6,
    onPress: function () { poser(this.target); this.target.classList.add('attrapee'); if (!reduit) gsap.to(this.target.firstElementChild, { scale: 1.05, duration: 0.15, ease: 'power2.out' }); },
    onDrag: function () {
      var c = couloirSous(this);
      if (c !== dessous) { if (dessous) dessous.classList.remove('survolee'); if (c) c.classList.add('survolee'); dessous = c; }
    },
    onRelease: function () {
      this.target.classList.remove('attrapee');
      gsap.to(this.target.firstElementChild, { scale: 1, duration: reduit ? 0 : 0.2 });
    },
    onDragEnd: function () { atterrir(this); },
    onThrowComplete: function () { atterrir(this); },
  });
  function atterrir(d) {
    if (dessous) dessous.classList.remove('survolee');
    var t = d.target, c = couloirSous(d); dessous = null;
    if (d.isThrowing && !c) return; // on attend la fin du lancer
    if (d.tween) d.tween.kill();
    if (c) {
      if (t.parentElement !== $('.liste', c)) deplacer([[t, c]], { duree: 0.5 });
      else gsap.to(t, { x: 0, y: 0, duration: reduit ? 0 : 0.4, ease: 'pose' });
      return;
    }
    if (t.parentElement === vrac) {
      // Reste où on l'a posée, mais jamais hors du plateau de vrac.
      var rv = vrac.getBoundingClientRect(), rt = t.getBoundingClientRect(), dx = 0, dy = 0;
      if (rt.bottom > rv.bottom) dy = rv.bottom - rt.bottom - 4;
      if (rt.top < rv.top) dy = rv.top - rt.top + 4;
      if (dx || dy) gsap.to(t, { y: '+=' + dy, duration: reduit ? 0 : 0.45, ease: 'pose', onComplete: function () { d.update(); } });
      flotter(t);
    } else {
      gsap.to(t, { x: 0, y: 0, duration: reduit ? 0 : 0.45, ease: 'pose' }); // revient dans sa colonne
    }
  }

  // Cocher une tâche : la coche se dessine, quelques éclats partent du bouton.
  $$('.case', bureau).forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.closest('.tache'), faite = t.classList.toggle('faite');
      b.setAttribute('aria-pressed', faite ? 'true' : 'false');
      if (!faite || reduit) return;
      var rb = b.getBoundingClientRect(), rr = bureau.getBoundingClientRect();
      for (var i = 0; i < 7; i++) {
        var e = document.createElement('span'); e.className = 'etincelle';
        e.style.left = (rb.left - rr.left + rb.width / 2 - 3) + 'px'; e.style.top = (rb.top - rr.top + rb.height / 2 - 3) + 'px';
        bureau.appendChild(e);
        var ang = (i / 7) * Math.PI * 2;
        gsap.fromTo(e, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(ang) * 26, y: Math.sin(ang) * 26, scale: 0.2, opacity: 0, duration: 0.55, ease: 'power3.out', onComplete: e.remove.bind(e) });
      }
    });
  });

  /* ------------------------------------------------------------------ */
  /* Chorégraphies : entrée, défilement, détails                        */
  /* ------------------------------------------------------------------ */
  var mm = gsap.matchMedia();

  function demarrer() {
    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', large: '(min-width: 901px)' }, function (ctx) {
      var c = ctx.conditions;
      if (c.reduit) {
        $$('.etape').forEach(function (e) { e.classList.add('active'); });
        gsap.set('#progression', { scaleX: 1 });
        $$('.illu-rapide .saisie').forEach(function (e) { e.style.clipPath = 'none'; });
        return;
      }

      // Entrée : le titre se compose, puis les tâches tombent sur le bureau.
      var split = SplitText.create('.hero h1', { type: 'words,chars', mask: 'words' });
      var intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro.from(split.chars, { yPercent: 115, duration: 0.85, stagger: 0.016 })
        .from('.chapo, .actions .btn, .mention', { y: 20, opacity: 0, duration: 0.6, stagger: 0.07 }, '-=0.55')
        .from('.bureau', { y: 60, rotation: -1.5, opacity: 0, duration: 0.9, ease: 'expo.out' }, '-=0.75')
        .from($$('.tache', vrac), {
          y: -240, opacity: 0, rotation: function () { return gsap.utils.random(-28, 28); }, duration: 0.75, ease: 'pose',
          stagger: { each: 0.08, onComplete: function () { champ.onde(this.targets()[0]); } },
        }, '-=0.45')
        .from('.couloir', { y: 16, opacity: 0, duration: 0.5, stagger: 0.06 }, '-=0.5')
        .from('.bureau-pied > *', { y: 12, opacity: 0, duration: 0.45, stagger: 0.06 }, '-=0.35')
        .add(function () { $$('.tache', vrac).forEach(flotter); });

      // Navigation : se cache en descendant, revient en remontant, devient pleine hors du hero.
      var nav = $('#nav'), hautHero = $('.hero').offsetHeight;
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
        var y = s.scroll();
        nav.classList.toggle('cachee', s.direction === 1 && y > 160);
        nav.classList.toggle('solide', y > hautHero - 72);
      } });

      // Récit « Comment » : épinglé sur grand écran, lié au défilement partout.
      var etapes = $$('.etape');
      var activer = function (p) { var i = p < 0.34 ? 0 : p < 0.67 ? 1 : 2; etapes.forEach(function (e, k) { e.classList.toggle('active', k <= i); }); };
      var recit = gsap.timeline({ scrollTrigger: c.large
        ? { trigger: '.comment', start: 'top top', end: '+=160%', pin: true, scrub: 0.7, onUpdate: function (s) { activer(s.progress); } }
        : { trigger: '.ecran', start: 'top 85%', end: 'bottom 35%', scrub: 0.7, onUpdate: function (s) { activer(s.progress); } } });
      recit.from('.el', { y: 46, opacity: 0, stagger: 0.16, duration: 0.5, ease: 'power3.out' })
        .from('.el-date', { scale: 0.3, opacity: 0, stagger: 0.12, duration: 0.4, ease: 'back.out(2.2)' }, '+=0.15')
        .from('.ecran-equipe .av', { x: 18, opacity: 0, stagger: 0.08, duration: 0.3 }, '+=0.15')
        .from('.el-av', { x: -40, scale: 0.4, opacity: 0, stagger: 0.12, duration: 0.45, ease: 'back.out(2)' }, '<0.1');
      recit.fromTo('#progression', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: recit.duration() }, 0);

      // Sections : chaque carte arrive de bas en haut, depuis un état visible.
      ScrollTrigger.batch('[data-revele]', {
        start: 'top 88%', once: true,
        onEnter: function (lot) { gsap.fromTo(lot, { y: 48, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.1 }); },
      });
      gsap.from('.features h2, .pricing h2', { y: 30, opacity: 0.35, duration: 0.8, ease: 'expo.out', stagger: 0, scrollTrigger: { trigger: '.features', start: 'top 85%', once: true } });

      // Illustrations des fonctionnalités, jouées une fois à l'arrivée.
      var illus = gsap.timeline({ scrollTrigger: { trigger: '.features .cards', start: 'top 75%', once: true } });
      illus.fromTo('.illu-rapide .curseur-texte', { opacity: 1 }, { opacity: 0, duration: 0.25, repeat: 3, yoyo: true })
        .fromTo('.illu-rapide .saisie', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'steps(20)' })
        .to('.illu-rapide .curseur-texte', { opacity: 0, duration: 0.1 })
        .to('.illu-rapide .saisie', { opacity: 0, duration: 0.2 }, '+=0.2')
        .fromTo('.illu-rapide .ajoutee', { opacity: 0, scale: 0.85, y: 8 }, { opacity: 1, scale: 1, y: 0, duration: 0.5, ease: 'back.out(2)' })
        .fromTo('.illu-securise .anse', { y: -8 }, { y: 0, duration: 0.6, ease: 'bounce.out' }, 0.2)
        .fromTo('.illu-ia .aiguille', { rotation: 0 }, { rotation: 360, duration: 1.6, ease: 'power2.inOut' }, 0.3)
        .fromTo('.h24', { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back.out(2)' }, '>-0.2');

      // Tarifs : les prix comptent jusqu'à leur valeur (déjà écrite dans le HTML).
      $$('.montant').forEach(function (m) {
        var v = parseInt(m.dataset.valeur, 10), o = { v: 0 };
        if (!v) return;
        gsap.fromTo(o, { v: 0 }, { v: v, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: m, start: 'top 90%', once: true },
          onUpdate: function () { m.textContent = Math.round(o.v); }, onComplete: function () { m.textContent = v; } });
      });

      // Ruban : défile en continu, accélère avec la vitesse du défilement.
      var ruban = gsap.to('#ruban', { xPercent: -50, duration: 32, ease: 'none', repeat: -1 });
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
        var v = Math.min(6, 1 + Math.abs(s.getVelocity()) / 350);
        gsap.to(ruban, { timeScale: s.direction === 1 ? v : -v, duration: 0.2, overwrite: true, onComplete: function () { gsap.to(ruban, { timeScale: s.direction === 1 ? 1 : -1, duration: 1.2 }); } });
      } });

      // Cartes : légère inclinaison qui suit la souris (ordinateur seulement).
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        $$('.card').forEach(function (carte) {
          gsap.set(carte, { transformPerspective: 900 });
          var rx = gsap.quickTo(carte, 'rotationX', { duration: 0.5, ease: 'power3.out' }), ry = gsap.quickTo(carte, 'rotationY', { duration: 0.5, ease: 'power3.out' });
          carte.addEventListener('pointermove', function (e) { var r = carte.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 7); rx(-((e.clientY - r.top) / r.height - 0.5) * 7); });
          carte.addEventListener('pointerleave', function () { rx(0); ry(0); });
        });
      }

      // Défilement fluide (Lenis) : grand écran à souris, jamais en mouvement réduit.
      if (c.large && window.Lenis && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        var lenis = new Lenis({ lerp: 0.1 });
        lenis.on('scroll', ScrollTrigger.update);
        var tic = function (t) { lenis.raf(t * 1000); };
        gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0);
        $$('a[href^="#"]').forEach(function (a) { a.addEventListener('click', function (e) { var cible = $(a.getAttribute('href')); if (cible) { e.preventDefault(); lenis.scrollTo(cible, { offset: -64 }); } }); });
        return function () { gsap.ticker.remove(tic); lenis.destroy(); };
      }
    });
  }

  // Tarifs : retour visible quand on choisit une formule (en plus de choosePlan, inchangé).
  $$('.choisir').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.choisie').forEach(function (p) { p.textContent = ''; });
      var carte = b.closest('.tarif'), msg = $('.choisie', carte);
      msg.textContent = 'Formule choisie ✓';
      if (!reduit) { gsap.fromTo(carte, { scale: 0.98 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' }); gsap.fromTo(msg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }); }
    });
  });

  // Formulaire : le message de app.js est mis en scène (secousse si refusé, entrée douce si envoyé).
  var statut = $('#form-status'), form = $('#contact-form');
  new MutationObserver(function () {
    var t = statut.textContent;
    if (!t) return;
    var refuse = /Merci de remplir/.test(t);
    statut.classList.toggle('erreur', refuse);
    $$('.champ', form).forEach(function (ch) {
      var el = $('input, textarea', ch);
      ch.classList.toggle('manquant', refuse && (el.name === 'email' || el.name === 'message') && !el.value);
    });
    if (reduit) return;
    gsap.fromTo(statut, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' });
    if (refuse) gsap.fromTo(form, { x: -10 }, { x: 0, duration: 0.7, ease: 'elastic.out(1, 0.25)' });
  }).observe(statut, { childList: true, characterData: true, subtree: true });
  $$('.champ input, .champ textarea', form).forEach(function (el) { el.addEventListener('input', function () { el.parentElement.classList.remove('manquant'); }); });

  // Démarre après le chargement des polices (SplitText découpe sur les bonnes largeurs).
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { demarrer(); etat(); });
})();
