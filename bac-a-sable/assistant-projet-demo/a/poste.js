/* Le poste : couche de mouvement et de confort autour de render().
   Ne touche à aucune donnée ni à aucun gestionnaire de la démo : elle lit le DOM avant render(),
   puis anime la différence après (GSAP + Flip), restaure le focus et branche deux aides d'interface
   (questions fréquentes de l'assistant, visite guidée qui se déplie). */
(function () {
  'use strict';
  var g = window.gsap;
  var aFlip = !!(g && window.Flip);
  if (g) {
    try { g.registerPlugin(window.Flip, window.ScrollTrigger); } catch (e) { /* plugin absent : on se passe de lui */ }
  }
  var mqReduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduit = function () { return mqReduit.matches; };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var EASE = 'power3.out';

  // Mouvement réduit : les défilements « smooth » de la démo deviennent instantanés.
  var scrollOrigine = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (o) {
    if (reduit() && o && typeof o === 'object') o = Object.assign({}, o, { behavior: 'auto' });
    return scrollOrigine.call(this, o);
  };

  /* ---------------------------------------------------------------- focus : retrouver l'élément équivalent */
  var CLES = ['data-q', 'data-item', 'data-undo', 'data-later', 'data-go', 'data-note', 'data-rate', 'data-n', 'data-validate',
    'data-tab', 'data-owner', 'data-cycle', 'data-reassign', 'data-due', 'data-say', 'data-act', 'data-fill', 'data-savenote', 'data-del', 'data-addt'];
  function decrire(el) {
    if (!el || el === document.body || !el.isConnected) return null;
    var zone = el.closest('#nav') ? '#nav' : el.closest('#tour') ? '#tour' : el.closest('#main') ? '#main' : null;
    if (!zone) return null;
    var d = { zone: zone, id: el.id || null, attrs: {} };
    CLES.forEach(function (k) { if (el.hasAttribute(k)) d.attrs[k] = el.getAttribute(k); });
    return d;
  }
  var sel = function (k, v) { return '[' + k + '="' + CSS.escape(v) + '"]'; };
  function retrouver(d) {
    if (d.id) { var parId = document.getElementById(d.id); if (parId) return parId; }
    var a = d.attrs, z = $(d.zone) || document, c;
    var tout = Object.keys(a).map(function (k) { return sel(k, a[k]); }).join('');
    if (tout && (c = $(tout, z))) return c;
    var item = a['data-item'] || a['data-undo'] || a['data-later'];
    if (item) {
      // Carte réglée : « Annuler » ; carte rouverte : son action principale ; sinon la carte elle-même.
      c = $(sel('data-undo', item), z) || $('.btn.primary' + sel('data-item', item), z) || $(sel('data-item', item), z);
      if (c) return c;
      var carte = document.getElementById('card-' + item);
      if (carte) { carte.setAttribute('tabindex', '-1'); return carte; }
      return $('#file [data-q]') || $('#file');
    }
    if (a['data-go']) return $('#nav ' + sel('data-go', a['data-go'])) || $('#nav [aria-current="page"]');
    if (a['data-act'] || a['data-say'] || a['data-fill']) return $('#chatq');
    if (a['data-note']) return $(sel('data-note', a['data-note'])) || $('#np');
    return null;
  }

  /* ---------------------------------------------------------------- état avant render() */
  var premier = true;
  function avant() {
    var main = $('#main');
    if (!main) return null;
    var racine = main.querySelector('[data-vue]');
    var els = $$('[data-flip-id]', main);
    var rects = {};
    els.forEach(function (e) {
      rects[e.getAttribute('data-flip-id')] = {
        r: e.getBoundingClientRect(),
        regle: e.classList.contains('resolved'),
        texte: e.textContent,
        clone: e.classList.contains('card') ? e.cloneNode(true) : null,
      };
    });
    var tally = $('.tally', main);
    return {
      vue: racine ? racine.getAttribute('data-vue') : null,
      rects: rects,
      etat: aFlip && els.length ? window.Flip.getState(els) : null,
      msgs: $$('#log .msg', main).length,
      tally: tally ? Number(tally.getAttribute('data-n')) : null,
      focus: decrire(document.activeElement),
    };
  }

  /* ---------------------------------------------------------------- fantômes : ce qui part s'efface sur place */
  function fantome(info) {
    var calque = $('#poste-fantomes');
    if (!calque || !info.clone) return null;
    var c = info.clone;
    [c].concat($$('*', c)).forEach(function (n) {
      n.removeAttribute('id');
      Array.prototype.slice.call(n.attributes).forEach(function (at) { if (/^data-(?!sev)/.test(at.name)) n.removeAttribute(at.name); });
      if (/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) n.setAttribute('tabindex', '-1');
    });
    c.classList.remove('vient-de-changer', 'spot');
    c.style.cssText = 'left:' + (info.r.left + window.scrollX) + 'px;top:' + (info.r.top + window.scrollY) + 'px;width:' + info.r.width + 'px;height:' + info.r.height + 'px;';
    calque.appendChild(c);
    return c;
  }
  function souligner(el) {
    el.classList.remove('vient-de-changer');
    void el.offsetWidth;
    el.classList.add('vient-de-changer');
    setTimeout(function () { el.classList.remove('vient-de-changer'); }, 1600);
  }

  /* ---------------------------------------------------------------- la carte qui se replie (ou se rouvre) */
  function replier(el, info, bascule) {
    var r = el.getBoundingClientRect();
    var corps = $('.body', el);
    if (!r.height || !corps) return;
    var s = info.r.height / r.height;
    var dy = info.r.top - r.top;
    var tl = g.timeline({ defaults: { overwrite: 'auto' } });
    if (bascule) {
      var f = fantome(info);
      if (f) tl.to(f, { opacity: 0, duration: 0.18, ease: 'power1.out', onComplete: function () { f.remove(); } }, 0);
      tl.fromTo(corps.children, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.24, ease: EASE, stagger: 0.04, clearProps: 'opacity,transform' }, 0.12);
      var coche = $('.ok-mark', el);
      if (coche) tl.fromTo(coche, { scale: 0.3, rotation: -20 }, { scale: 1, rotation: 0, duration: 0.42, ease: 'back.out(2.4)', clearProps: 'transform' }, 0.14);
    }
    tl.fromTo(el, { y: dy, scaleY: s }, {
      y: 0, scaleY: 1, duration: 0.4, ease: 'power3.inOut', clearProps: 'transform',
      onUpdate: function () { var k = g.getProperty(el, 'scaleY') || 1; g.set(corps, { scaleY: 1 / k }); },
      onComplete: function () { g.set(corps, { clearProps: 'transform' }); },
    }, 0);
  }

  /* ---------------------------------------------------------------- entrée d'un écran */
  var declencheurs = [];
  function nettoyerDeclencheurs() { declencheurs.forEach(function (t) { t.kill(); }); declencheurs = []; }
  function reveler(selecteur, options) {
    if (!window.ScrollTrigger) return;
    var cibles = $$(selecteur);
    if (!cibles.length) return;
    declencheurs = declencheurs.concat(window.ScrollTrigger.batch(cibles, {
      start: 'top 92%', once: true,
      onEnter: function (lot) {
        g.from(lot, Object.assign({ y: 16, opacity: 0.4, duration: 0.5, ease: EASE, stagger: 0.06, clearProps: 'opacity,transform' }, options || {}));
        lot.forEach(function (el) {
          $$('.track .fill', el).forEach(function (f) { g.from(f, { scaleX: 0, duration: 0.9, ease: 'power2.out', delay: 0.15 }); });
        });
      },
    }));
  }
  function entree(vue, initiale) {
    nettoyerDeclencheurs();
    var main = $('#main');
    var racine = main && main.firstElementChild;
    if (!racine) return;
    var tl = g.timeline({ defaults: { ease: EASE, clearProps: 'opacity,transform' } });
    if (initiale) {
      tl.from($$('.demo-band .band-in > *'), { y: -6, opacity: 0.35, duration: 0.35, stagger: 0.04 }, 0);
      tl.from($$('#nav > *'), { x: -8, opacity: 0.35, duration: 0.35, stagger: 0.025 }, 0.05);
    }
    if (vue === 'today') {
      tl.from($$('#hero > *'), { y: 10, opacity: 0.35, duration: 0.45, stagger: 0.06 }, initiale ? 0.1 : 0);
      tl.from($$('#file .section-h, #file .card, #file .empty'), { y: 12, opacity: 0.35, duration: 0.45, stagger: 0.05 }, initiale ? 0.22 : 0.08);
      tl.from('.assist', { x: 14, opacity: 0.35, duration: 0.5 }, initiale ? 0.3 : 0.1);
      reveler('#pulse .pcard');
    } else if (vue && vue.indexOf('p-') === 0) {
      tl.from($$('.phead > *, .ptabs'), { y: 10, opacity: 0.35, duration: 0.4, stagger: 0.05 }, 0);
      tl.from('#chat', { x: 14, opacity: 0.35, duration: 0.45 }, 0.08);
      tl.from($$('#log .msg'), { y: 8, opacity: 0.35, duration: 0.35, stagger: 0.05 }, 0.18);
      reveler('#main .group, #pdocs');
    } else {
      tl.from(racine.children.length > 1 ? Array.prototype.slice.call(racine.children, 0, 6) : racine, { y: 10, opacity: 0.35, duration: 0.4, stagger: 0.05 }, 0);
      reveler('#main .panel, #main .stat, #main .lesson');
    }
  }

  /* ---------------------------------------------------------------- après render() */
  function apres(av) {
    var main = $('#main');
    if (!main) return;
    tour();
    // 1. Focus : si render() l'a fait tomber sur <body>, il revient sur l'élément équivalent.
    if (av && av.focus && (document.activeElement === document.body || !document.activeElement)) {
      var cible = retrouver(av.focus);
      if (cible && cible.focus) cible.focus({ preventScroll: true });
    }
    var racine = main.querySelector('[data-vue]');
    var vue = racine ? racine.getAttribute('data-vue') : null;
    var debut = premier; premier = false;
    if (!g) return;
    if (debut || !av || av.vue !== vue) {
      if (reduit()) { g.fromTo(main, { opacity: 0.6 }, { opacity: 1, duration: 0.16, clearProps: 'opacity' }); return; }
      entree(vue, debut);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      return;
    }
    // 2. Même écran : on anime la différence.
    var maintenant = $$('[data-flip-id]', main);
    var bouges = [], changes = [], entres = [];
    maintenant.forEach(function (el) {
      var id = el.getAttribute('data-flip-id');
      var p = av.rects[id];
      if (!p) { entres.push(el); return; }
      var r = el.getBoundingClientRect();
      var regle = el.classList.contains('resolved');
      if (el.classList.contains('card') && (p.regle !== regle || Math.abs(p.r.height - r.height) > 2)) changes.push([el, p, p.regle !== regle]);
      else bouges.push(el);
      if (el.classList.contains('pcard') && p.texte !== el.textContent) souligner(el);
    });
    var partis = Object.keys(av.rects).filter(function (id) { return !maintenant.some(function (el) { return el.getAttribute('data-flip-id') === id; }); });
    var tally = $('.tally', main);
    var n = tally ? Number(tally.getAttribute('data-n')) : null;

    if (reduit()) {
      // Mouvement réduit : l'état final tout de suite, avec un fondu court sur ce qui a changé.
      changes.map(function (c) { return c[0]; }).concat(entres).forEach(function (el) {
        g.fromTo(el, { opacity: 0.4 }, { opacity: 1, duration: 0.16, clearProps: 'opacity' });
      });
      if (tally && n !== av.tally) g.fromTo(tally, { opacity: 0.4 }, { opacity: 1, duration: 0.16, clearProps: 'opacity' });
      return;
    }
    partis.forEach(function (id) {
      var f = fantome(av.rects[id]);
      if (f) g.to(f, { opacity: 0, y: -6, duration: 0.22, ease: 'power1.out', onComplete: function () { f.remove(); } });
    });
    if (aFlip && av.etat && bouges.length) {
      window.Flip.from(av.etat, { targets: bouges, duration: 0.4, ease: 'power3.inOut', simple: true, prune: true, stagger: 0.015 });
    }
    changes.forEach(function (c) { replier(c[0], c[1], c[2]); });
    entres.forEach(function (el, i) {
      g.from(el, { opacity: 0, y: 14, duration: 0.42, delay: 0.2 + i * 0.05, ease: EASE, clearProps: 'opacity,transform' });
      if (el.classList.contains('card')) setTimeout(function () { if (el.isConnected) souligner(el); }, 260 + i * 50);
    });
    // 3. Le compteur de l'en-tête roule vers sa nouvelle valeur.
    if (tally && av.tally !== null && n !== av.tally) {
      var chiffre = $('.tally-n', tally);
      g.fromTo(chiffre, { yPercent: n < av.tally ? -110 : 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: 'back.out(1.8)', delay: 0.1, clearProps: 'opacity,transform' });
      g.fromTo(tally, { scale: 1.12 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.6)', delay: 0.1, clearProps: 'transform' });
    }
    // 4. Les réponses de l'assistant arrivent dans le fil.
    var msgs = $$('#log .msg', main);
    if (msgs.length > av.msgs) {
      g.from(msgs.slice(av.msgs), { y: 10, opacity: 0, duration: 0.32, ease: EASE, stagger: 0.06, clearProps: 'opacity,transform' });
    }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }

  /* ---------------------------------------------------------------- visite guidée : la place qu'elle prend */
  function tour() {
    var t = $('#tour');
    if (!t) return;
    document.documentElement.style.setProperty('--tour-h', Math.ceil(t.getBoundingClientRect().height) + 'px');
  }
  var api = { avant: avant, apres: apres, tour: tour, tourOuvert: false };
  window.Poste = api;

  document.addEventListener('click', function (e) {
    // Questions fréquentes de l'assistant (accueil) : remplissent le champ puis l'envoient, comme si on l'avait tapé.
    var q = e.target.closest('[data-fill]');
    if (q) {
      var champ = $('#askq'), form = $('#askform');
      if (champ && form) { champ.value = q.getAttribute('data-fill'); form.requestSubmit ? form.requestSubmit() : form.submit(); }
      return;
    }
    // Visite guidée : le titre déplie ou replie l'explication, sans rien recouvrir.
    var plie = e.target.closest('[data-tour-plie]');
    if (plie) {
      api.tourOuvert = !api.tourOuvert;
      var box = plie.closest('.box');
      if (box) box.toggleAttribute('data-ouvert', api.tourOuvert);
      plie.setAttribute('aria-expanded', String(api.tourOuvert));
      window.dispatchEvent(new Event('resize')); // la démo recalcule la place réservée en bas de page
      tour();
      var plus = $('#tour-more');
      if (api.tourOuvert && plus && g && !reduit()) g.from(plus, { opacity: 0, y: 6, duration: 0.25, ease: EASE, clearProps: 'opacity,transform' });
    }
  });
  window.addEventListener('resize', tour);

  /* ---------------------------------------------------------------- défilement fluide sur ordinateur seulement */
  if (g && window.Lenis) {
    var mm = g.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1100px) and (pointer: fine)', function () {
      var Lenis = window.Lenis;
      var lenis = new Lenis({ lerp: 0.12, prevent: function (n) { return !!(n.closest && n.closest('.log, .tour, select, textarea')); } });
      if (window.ScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
      var tic = function (t) { lenis.raf(t * 1000); };
      g.ticker.add(tic);
      g.ticker.lagSmoothing(0);
      return function () { g.ticker.remove(tic); lenis.destroy(); };
    });
  }
})();
