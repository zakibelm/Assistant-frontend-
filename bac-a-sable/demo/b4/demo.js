// TaskFlow B4 « Le fil » — chorégraphie (GSAP 3.13 : ScrollTrigger, SplitText, Flip, CustomEase ; Lenis).
// N'appelle aucune fonction métier (app.js). Sans JavaScript, sans GSAP ou en mouvement réduit,
// la page montre l'état final : la semaine remplie, les mots reconnus, la synthèse.
(function () {
  'use strict';

  var racine = document.documentElement;
  var tableau = document.getElementById('tableau');
  var btnRejouer = document.getElementById('rejouer');
  var btnDeplier = document.getElementById('deplier');
  var synthese = document.getElementById('synthese');
  var totalEl = document.getElementById('total');
  var totalMot = document.getElementById('total-mot');
  var jours = Array.prototype.slice.call(document.querySelectorAll('.jour'));
  var taches = Array.prototype.slice.call(document.querySelectorAll('.tache'));
  var messages = Array.prototype.slice.call(document.querySelectorAll('.msg[data-msg]'));
  var ecranLarge = window.matchMedia('(min-width: 960px)');

  // Une entrée par message qui porte une tâche : le message, sa carte, son emplacement, ses mots.
  var fils = [];
  messages.forEach(function (m) {
    var id = m.dataset.msg;
    var carte = document.querySelector('.tache[data-msg="' + id + '"]');
    if (!carte) return;
    fils.push({
      msg: m, carte: carte,
      slot: m.querySelector('.msg-slot'),
      liste: carte.parentNode,
      mots: Array.prototype.slice.call(m.querySelectorAll('.mot')),
      etat: 'range', tl: null, vol: null,
    });
  });
  var NB = fils.length;

  // ---------- Compteurs (avec ou sans animation) ----------
  function construireRoues() {
    jours.forEach(function (j) {
      var c = j.querySelector('.compte');
      if (c.querySelector('.roue')) return;
      var v = Number(c.dataset.valeur) || 0;
      c.innerHTML = '<span class="vh">' + v + '</span><span class="roue" aria-hidden="true"><span>0</span><span>1</span><span>2</span><span>3</span></span>';
    });
  }
  function rouler(j, v, anime) {
    var c = j.querySelector('.compte');
    c.dataset.valeur = String(v);
    var vh = c.querySelector('.vh');
    var roue = c.querySelector('.roue');
    if (vh) vh.textContent = v;
    j.classList.toggle('vide', v === 0);
    if (!roue) { c.textContent = v; return; }
    if (window.gsap && anime) window.gsap.to(roue, { yPercent: -25 * v, duration: 0.55, ease: 'back.out(2.2)' });
    else if (window.gsap) window.gsap.set(roue, { yPercent: -25 * v });
    else roue.style.transform = 'translateY(' + (-25 * v) + '%)';
  }
  function texteSynthese(n, p) {
    if (n === 0) return 'Aucune tâche pour l\'instant : faites défiler le fil.';
    if (n === NB) return n + ' tâches, ' + p + ' personnes, rien d\'oublié.';
    return n + (n > 1 ? ' tâches, ' : ' tâche, ') + p + (p > 1 ? ' personnes…' : ' personne…');
  }
  function majCompteurs(anime) {
    var n = 0; var qui = {};
    jours.forEach(function (j) {
      var cartes = j.querySelectorAll('.jour-liste .tache');
      n += cartes.length;
      Array.prototype.forEach.call(cartes, function (c) { qui[c.dataset.qui] = true; });
      rouler(j, cartes.length, anime);
    });
    var p = Object.keys(qui).length;
    var avant = totalEl.textContent;
    totalEl.textContent = n;
    totalMot.textContent = n > 1 ? 'tâches' : 'tâche';
    var t = texteSynthese(n, p);
    if (synthese.textContent !== t) synthese.textContent = t;
    if (anime && window.gsap && avant !== String(n)) {
      window.gsap.fromTo(totalEl, { scale: 1.35 }, { scale: 1, duration: 0.45, ease: 'back.out(3)', transformOrigin: '50% 60%' });
      window.gsap.fromTo(synthese, { y: 6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.4, ease: 'power2.out' });
    }
  }

  // ---------- Bandeau mobile : déplier / replier ----------
  function bandeau() { return !ecranLarge.matches && !tableau.classList.contains('ouvert'); }
  var reduitMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  btnDeplier.addEventListener('click', function () {
    var g = window.gsap; var F = window.Flip;
    var ouvrir = !tableau.classList.contains('ouvert');
    var etat = (g && F && !reduitMQ.matches) ? F.getState(tableau.querySelectorAll('.tache')) : null;
    tableau.classList.toggle('ouvert', ouvrir);
    btnDeplier.setAttribute('aria-expanded', String(ouvrir));
    if (etat) {
      // Les points deviennent des cartes (et l'inverse) : même élément, déplacé par Flip.
      F.from(etat, { duration: 0.5, ease: 'power3.out', scale: true, stagger: 0.03, nested: true });
      if (ouvrir) g.from('#semaine .jour-tete, #synthese', { y: 10, opacity: 0.4, duration: 0.35, stagger: 0.03, ease: 'power2.out' });
    }
  });

  // ---------- Retour du formulaire et du choix de formule (observe, ne touche pas à app.js) ----------
  var statut = document.getElementById('form-status');
  new MutationObserver(function () {
    var t = statut.textContent.trim();
    if (!t) return;
    var erreur = /Merci de remplir/.test(t);
    statut.classList.toggle('erreur', erreur);
    statut.classList.toggle('succes', !erreur);
    Array.prototype.forEach.call(document.querySelectorAll('#contact-form .champ'), function (c) {
      var champ = c.querySelector('input, textarea');
      c.classList.toggle('manque', erreur && champ && !champ.value && champ.name !== 'nom');
    });
    if (!window.gsap || reduitMQ.matches) return;
    if (erreur) window.gsap.fromTo(statut, { x: 0 }, { keyframes: { x: [-9, 8, -6, 4, -2, 0] }, duration: 0.42, ease: 'none' });
    else window.gsap.fromTo(statut, { y: 12, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
  }).observe(statut, { childList: true, characterData: true, subtree: true });
  document.getElementById('contact-form').addEventListener('input', function (e) {
    var c = e.target.closest('.champ'); if (c && e.target.value) c.classList.remove('manque');
  });
  var notee = document.getElementById('formule-notee');
  var NOMS = { free: 'Gratuit', pro: 'Pro', team: 'Équipe' };
  Array.prototype.forEach.call(document.querySelectorAll('[onclick^="choosePlan"]'), function (b) {
    b.addEventListener('click', function () {
      var code = (b.getAttribute('onclick').match(/'(\w+)'/) || [])[1];
      notee.textContent = 'Formule ' + (NOMS[code] || '') + ' retenue.';
      if (window.gsap && !reduitMQ.matches) window.gsap.fromTo(notee, { y: 8, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' });
    });
  });

  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger || !window.Flip || !window.SplitText) {
    racine.classList.remove('fil-attente');
    btnRejouer.addEventListener('click', function () { majCompteurs(false); });
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase);
  CustomEase.create('fil', '0.22, 1, 0.36, 1');
  CustomEase.create('envol', '0.6, 0, 0.15, 1');
  construireRoues();

  var commandeRejouer = null;
  btnRejouer.addEventListener('click', function () { if (commandeRejouer) commandeRejouer(); });

  // ---------- La signature : un message se décompose, sa carte s'envole vers le bon jour ----------
  function finir(f) {
    if (f.tl) { var tl = f.tl; f.tl = null; tl.progress(1); tl.kill(); }
    if (f.vol) { var v = f.vol; f.vol = null; v.progress(1); v.kill(); }
  }
  function poserLatente(f) {
    f.slot.appendChild(f.carte);
    f.carte.classList.add('latente');
    gsap.set(f.carte, { clearProps: 'transform,opacity,visibility' });
    gsap.set(f.carte, { scale: 0.97, transformOrigin: '0 50%' });
    f.mots.forEach(function (w) { w.classList.remove('reconnu'); gsap.set(w, { clearProps: 'transform' }); });
    f.msg.classList.remove('lu', 'range');
    f.etat = 'attente';
  }
  function poserRangee(f) {
    f.liste.appendChild(f.carte);
    f.carte.classList.remove('latente');
    gsap.set(f.carte, { clearProps: 'transform,opacity,visibility' });
    f.mots.forEach(function (w) { w.classList.add('reconnu'); });
    f.msg.classList.add('lu', 'range');
    f.etat = 'range';
  }

  function arriver(f) {
    var j = f.carte.closest('.jour');
    if (j) gsap.fromTo(j.querySelector('.jour-flash'), { opacity: 0 }, { opacity: 1, duration: 0.22, yoyo: true, repeat: 1, ease: 'power1.out' });
    majCompteurs(true);
  }

  function voler(f) {
    f.carte.classList.remove('latente');
    f.msg.classList.add('range');
    if (bandeau()) {
      // Bandeau replié : la carte (un double) vole jusqu'au jour et devient un point.
      var r0 = f.carte.getBoundingClientRect();
      // Message hors de l'écran (rejeu en bas du fil) : la carte part du haut de la zone visible.
      var hors = r0.bottom < 70 || r0.top > window.innerHeight - 120;
      var r = hors ? { left: r0.left, top: window.innerHeight * 0.3, width: r0.width, height: r0.height } : r0;
      var double = f.carte.cloneNode(true);
      double.setAttribute('aria-hidden', 'true');
      double.className = 'tache tache-double';
      double.style.cssText = 'position:fixed;margin:0;z-index:60;pointer-events:none;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;';
      document.body.appendChild(double);
      f.liste.appendChild(f.carte);
      gsap.set(f.carte, { clearProps: 'transform' });
      var cible = f.carte.closest('.jour').getBoundingClientRect();
      var tl = gsap.timeline({ onComplete: function () { double.remove(); arriver(f); } });
      if (hors) tl.fromTo(double, { opacity: 0.35 }, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0);
      tl.to(double, {
        x: cible.left + cible.width / 2 - (r.left + r.width / 2),
        y: cible.top + cible.height / 2 - (r.top + r.height / 2),
        scale: 0.22, rotation: -4, duration: 0.8, ease: 'envol',
      }, 0)
        .to(double, { opacity: 0, duration: 0.2 }, 0.62)
        .fromTo(f.carte, { scale: 0 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' }, 0.66);
      tl.eventCallback('onInterrupt', function () { double.remove(); });
      return tl;
    }
    var etat = Flip.getState(f.carte);
    f.liste.appendChild(f.carte);
    return Flip.from(etat, {
      duration: 0.85, ease: 'envol', scale: true, zIndex: 60,
      onComplete: function () { gsap.set(f.carte, { clearProps: 'transform' }); arriver(f); },
    });
  }

  function envol(f, delai, rapide) {
    if (f.etat === 'range') return;
    finir(f);
    f.etat = 'range';
    var tags = Array.prototype.slice.call(f.carte.querySelectorAll('.tag'));
    var tl = gsap.timeline({ delay: delai || 0 });
    f.tl = tl;
    tl.add(function () { f.msg.classList.add('lu'); }, 0);
    // 1. Les mots reconnus se surlignent en brique, un par un, et se soulèvent.
    f.mots.forEach(function (w, k) { tl.add(function () { w.classList.add('reconnu'); }, 0.05 + k * 0.16); });
    tl.fromTo(f.mots, { y: 0 }, { y: -4, duration: 0.2, stagger: 0.16, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.05);
    // 2. Ils se détachent : chaque étiquette de la carte part de son mot.
    tl.add(function () {
      f.carte.classList.remove('latente');
      tags.forEach(function (tag) {
        var type = tag.classList.contains('tag-jour') ? 'jour' : 'qui';
        var mot = f.mots.filter(function (w) { return w.dataset.type === type; })[0];
        if (!mot) return;
        var a = mot.getBoundingClientRect(); var b = tag.getBoundingClientRect();
        gsap.fromTo(tag, { x: a.left - b.left, y: a.top - b.top, scale: 1.08 }, { x: 0, y: 0, scale: 1, duration: rapide ? 0.4 : 0.55, ease: 'fil' });
      });
    }, rapide ? 0.3 : 0.4);
    tl.to(f.carte, { scale: 1, duration: 0.3, ease: 'back.out(2)' }, rapide ? 0.3 : 0.4);
    // 3. La carte s'envole vers son jour.
    tl.add(function () { f.vol = voler(f); }, rapide ? 0.75 : 1.05);
  }

  function retour(f) {
    if (f.etat !== 'range') return;
    finir(f);
    if (bandeau() || reduitMQ.matches) { poserLatente(f); majCompteurs(false); return; }
    var etat = Flip.getState(f.carte);
    poserLatente(f);
    f.vol = Flip.from(etat, { duration: 0.55, ease: 'fil', scale: true, zIndex: 60 });
    majCompteurs(true);
  }

  // ---------- Contextes : ordinateur / mobile / mouvement réduit ----------
  var lenis = null;
  var mm = gsap.matchMedia();
  mm.add({
    normal: '(prefers-reduced-motion: no-preference)',
    reduit: '(prefers-reduced-motion: reduce)',
    ordi: '(min-width: 960px)',
  }, function (ctx) {
    var c = ctx.conditions;

    if (c.reduit) {
      // État final direct : la semaine est remplie, tout est lisible, les actions marchent.
      racine.classList.remove('fil-attente');
      document.body.classList.remove('fil-anime');
      fils.forEach(function (f) { finir(f); poserRangee(f); });
      majCompteurs(false);
      commandeRejouer = function () {
        fils.forEach(function (f) { finir(f); poserRangee(f); });
        majCompteurs(false);
        gsap.fromTo(tableau, { opacity: 0.7 }, { opacity: 1, duration: 0.2 });
      };
      return function () { commandeRejouer = null; };
    }

    document.body.classList.add('fil-anime');

    // ----- Lenis : défilement fluide, ordinateur seulement -----
    var raf = null;
    if (c.ordi && window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      raf = function (t) { lenis.raf(t * 1000); };
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }
    function surLiens(e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || !lenis || a.getAttribute('href').length < 2) return;
      var cible = document.querySelector(a.getAttribute('href'));
      if (!cible) return;
      e.preventDefault();
      lenis.scrollTo(cible, { offset: cible.id === 'accueil' || cible.id === 'contenu' ? -9999 : -80, duration: 1.1 });
      if (a.classList.contains('evitement')) cible.focus({ preventScroll: true });
    }
    document.addEventListener('click', surLiens);

    // ----- État de départ du fil : chaque carte attend dans son message -----
    fils.forEach(function (f) { finir(f); poserLatente(f); });
    majCompteurs(false);
    racine.classList.remove('fil-attente');

    // ----- Ouverture : le titre se compose, puis le fil et la semaine entrent -----
    var debut = gsap.timeline({ defaults: { ease: 'fil' } });
    var finOuverture = performance.now() + 1100;
    var splitTitre = SplitText.create('.titre', {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: function (self) { return gsap.from(self.lines, { yPercent: 110, duration: 1.05, stagger: 0.1, ease: 'fil' }); },
    });
    var splitChapo = SplitText.create('.chapo', {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: function (self) { return gsap.from(self.lines, { yPercent: 100, duration: 0.85, stagger: 0.05, ease: 'fil', delay: 0.35 }); },
    });
    debut
      .from('.barre-int', { y: -16, opacity: 0, duration: 0.7 }, 0)
      .from('.surtitre', { y: 12, opacity: 0, duration: 0.6 }, 0.05)
      .from('.actions > *', { y: 20, opacity: 0, duration: 0.7, stagger: 0.08 }, 0.55)
      .from('.fil-tete', { y: 16, opacity: 0, duration: 0.6 }, 0.7);
    if (c.ordi) {
      debut.from(tableau, { x: 40, opacity: 0, duration: 0.9 }, 0.35)
        .from('.jour', { x: 16, opacity: 0, duration: 0.6, stagger: 0.06 }, 0.6);
    } else {
      debut.from(tableau, { yPercent: 100, duration: 0.8, ease: 'power3.out' }, 0.5);
    }

    // ----- Chaque message arrive comme dans une messagerie, puis se décompose -----
    var declencheurs = [];
    messages.concat([document.querySelector('.msg-outil')]).forEach(function (m) {
      var bulle = m.querySelector('.bulle'); var av = m.querySelector('.av');
      gsap.from(bulle, { y: 28, scale: 0.97, opacity: 0.35, transformOrigin: '0 0', duration: 0.6, ease: 'fil', scrollTrigger: { trigger: m, start: 'top 92%', once: true } });
      gsap.from(av, { scale: 0.6, opacity: 0.35, duration: 0.5, ease: 'back.out(2.5)', scrollTrigger: { trigger: m, start: 'top 92%', once: true } });
    });
    fils.forEach(function (f) {
      declencheurs.push(ScrollTrigger.create({
        trigger: f.msg, start: c.ordi ? 'top 58%' : 'top 62%',
        onEnter: function () { envol(f, Math.max(0, (finOuverture - performance.now()) / 1000)); },
        onLeaveBack: function () { retour(f); },
      }));
    });
    // Le message sans tâche : « lu », mais rien n'est rangé.
    var sans = document.querySelector('.msg-sans');
    declencheurs.push(ScrollTrigger.create({
      trigger: sans, start: c.ordi ? 'top 58%' : 'top 62%',
      onEnter: function () { sans.classList.add('lu'); gsap.fromTo(sans.querySelector('.trace-neutre'), { x: -10 }, { x: 0, duration: 0.5, ease: 'fil' }); },
      onLeaveBack: function () { sans.classList.remove('lu'); },
    }));
    // Le bilan de l'outil se pose quand on y arrive.
    var bilan = document.querySelector('.bilan');
    var splitBilan = SplitText.create(bilan, {
      type: 'words', autoSplit: true,
      onSplit: function (self) { return gsap.from(self.words, { y: 14, opacity: 0.35, duration: 0.5, stagger: 0.05, ease: 'fil', scrollTrigger: { trigger: bilan, start: 'top 85%', once: true } }); },
    });

    // ----- Rejouer : la semaine se vide, puis tout le fil se range à nouveau -----
    var rejeu = null;
    commandeRejouer = function () {
      if (rejeu) { rejeu.kill(); rejeu = null; }
      fils.forEach(function (f) { finir(f); poserLatente(f); });
      majCompteurs(true);
      gsap.fromTo(btnRejouer.querySelector('svg'), { rotation: 0 }, { rotation: -360, duration: 0.7, ease: 'power3.inOut', transformOrigin: '50% 50%' });
      rejeu = gsap.timeline({ onComplete: function () { rejeu = null; } });
      fils.forEach(function (f, k) { rejeu.add(function () { envol(f, 0, true); }, 0.25 + k * 0.42); });
    };

    // ----- Les sections suivantes se révèlent depuis un état visible -----
    var splitsH2 = [];
    gsap.utils.toArray('.titre-section').forEach(function (h) {
      splitsH2.push(SplitText.create(h, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: function (self) { return gsap.from(self.lines, { yPercent: 105, duration: 0.9, stagger: 0.08, ease: 'fil', scrollTrigger: { trigger: h, start: 'top 85%', once: true } }); },
      }));
    });
    gsap.utils.toArray('.fonction').forEach(function (li) {
      gsap.fromTo(li.querySelector('.fonction-trait'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 55%', scrub: 0.6 } });
      gsap.from(li.querySelector('.fonction-num'), { x: -24, opacity: 0.35, duration: 0.7, ease: 'fil', scrollTrigger: { trigger: li, start: 'top 85%', once: true } });
      gsap.from(li.querySelectorAll('h3, p'), { y: 22, opacity: 0.35, duration: 0.7, stagger: 0.08, ease: 'fil', scrollTrigger: { trigger: li, start: 'top 85%', once: true } });
    });
    // Tarifs : les lignes montent l'une après l'autre, les prix comptent, la barre Pro se trace.
    var tarifs = gsap.timeline({ scrollTrigger: { trigger: '.liste-tarifs', start: 'top 80%', once: true } });
    tarifs.from('.tarif', { y: 40, opacity: 0.35, duration: 0.8, stagger: 0.1, ease: 'fil' })
      .fromTo('.tarif-barre', { scaleY: 0 }, { scaleY: 1, duration: 0.6, ease: 'fil' }, 0.35);
    gsap.utils.toArray('.montant').forEach(function (m) {
      var fin = Number(m.dataset.valeur) || 0; var o = { v: 0 };
      tarifs.fromTo(o, { v: 0 }, { v: fin, duration: 1.1, ease: 'power3.out', snap: { v: 1 }, onUpdate: function () { m.textContent = o.v; } }, 0.2);
    });
    gsap.from('.contact-intro, #contact-form .champ, #contact-form .btn', { y: 22, opacity: 0.35, duration: 0.7, stagger: 0.06, ease: 'fil', scrollTrigger: { trigger: '.contact', start: 'top 75%', once: true } });
    gsap.from('.pied-marque', { xPercent: -14, ease: 'none', scrollTrigger: { trigger: '.pied', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    return function () {
      // Changement de contexte (rotation, réglage du mouvement) : état propre, semaine remplie.
      if (lenis) { lenis.destroy(); lenis = null; }
      if (raf) gsap.ticker.remove(raf);
      document.removeEventListener('click', surLiens);
      if (rejeu) rejeu.kill();
      splitTitre.revert(); splitChapo.revert(); splitBilan.revert(); splitsH2.forEach(function (s) { s.revert(); });
      fils.forEach(function (f) { finir(f); poserRangee(f); });
      majCompteurs(false);
      document.body.classList.remove('fil-anime');
      commandeRejouer = null;
    };
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
