// TaskFlow B3 — chorégraphie (GSAP 3.13 : ScrollTrigger, SplitText, Flip, CustomEase ; Lenis).
// N'appelle aucune fonction métier (app.js). Sans JavaScript ou sans GSAP, la page reste complète :
// la démonstration « Seul / En équipe » fonctionne alors sans animation.
(function () {
  'use strict';

  var ch1 = document.getElementById('ch1');
  var btnSeul = document.getElementById('vue-seul');
  var btnEquipe = document.getElementById('vue-equipe');
  var fiches = Array.prototype.slice.call(document.querySelectorAll('.fiche'));
  var listePile = document.querySelector('.liste-pile');
  var listes = {};
  Array.prototype.forEach.call(document.querySelectorAll('.colonne'), function (c) { listes[c.dataset.qui] = c.querySelector('.liste'); });
  var comptes = Array.prototype.slice.call(document.querySelectorAll('.colonne .compte'));
  var comptePile = document.querySelector('.compte-pile');
  var legende = document.getElementById('legende');
  // On atténue les en-têtes de colonnes (pas les colonnes elles-mêmes : sur ordinateur, les fiches y vivent déjà).
  var colonnes = Array.prototype.slice.call(document.querySelectorAll('.tete-col'));
  var pileTitre = document.querySelector('.pile-titre');
  var ROTATIONS = [-4, 3, -2.5, 4.5, -3, 2];
  var TEXTES = { seul: 'Une seule pile : tout repose sur vous.', equipe: 'Trois colonnes : chacun voit ce qui lui revient.' };
  var vue = 'seul';

  // ---------- Cœur sans animation (marche même sans GSAP) ----------
  function placer(equipe) {
    fiches.forEach(function (f) { (equipe ? listes[f.dataset.qui] : listePile).appendChild(f); });
  }
  function marquer(equipe, instantane) {
    var nv = equipe ? 'equipe' : 'seul';
    if (nv === vue && !instantane) return;
    vue = nv;
    ch1.dataset.vue = nv;
    btnSeul.setAttribute('aria-pressed', String(!equipe));
    btnEquipe.setAttribute('aria-pressed', String(equipe));
    legende.textContent = TEXTES[nv];
    var g = window.gsap;
    comptes.forEach(function (c) {
      var cible = equipe ? Number(c.dataset.compte) : 0;
      if (g && !instantane) {
        var o = { v: Number(c.textContent) || 0 };
        g.to(o, { v: cible, duration: 0.6, ease: 'power2.out', snap: { v: 1 }, onUpdate: function () { c.textContent = o.v; } });
      } else c.textContent = cible;
    });
    if (comptePile) {
      var finPile = equipe ? 0 : 6;
      if (g && !instantane) {
        var op = { v: Number(comptePile.textContent) || 0 };
        g.to(op, { v: finPile, duration: 0.7, ease: 'power2.inOut', snap: { v: 1 }, onUpdate: function () { comptePile.textContent = op.v; } });
      } else comptePile.textContent = finPile;
    }
  }

  var gsap = window.gsap;
  if (!gsap || !window.ScrollTrigger || !window.Flip || !window.SplitText) {
    btnSeul.addEventListener('click', function () { placer(false); marquer(false, true); });
    btnEquipe.addEventListener('click', function () { placer(true); marquer(true, true); });
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase);
  CustomEase.create('recit', '0.22, 1, 0.36, 1');
  CustomEase.create('distribue', '0.65, 0, 0.2, 1');

  var lenis = null;
  var commande = null; // fonction (equipe:boolean) => void, définie par le contexte actif

  btnSeul.addEventListener('click', function () { if (commande) commande(false); });
  btnEquipe.addEventListener('click', function () { if (commande) commande(true); });

  // ---------- Barre : jauge de lecture et chapitre courant ----------
  var jauge = document.querySelector('.jauge');
  var setJauge = gsap.quickSetter(jauge, 'scaleX');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { setJauge(s.progress); } });

  var nav = document.querySelector('.chapitres');
  var curseur = document.querySelector('.curseur-chap');
  var liens = Array.prototype.slice.call(nav.querySelectorAll('a'));
  function activer(id) {
    var lien = null;
    liens.forEach(function (a) { var ok = a.dataset.chap === id; a.classList.toggle('actif', ok); if (ok) lien = a; });
    if (!lien) { gsap.to(curseur, { scaleX: 0, duration: 0.4, ease: 'recit' }); return; }
    gsap.to(curseur, { x: lien.offsetLeft + 8, scaleX: (lien.offsetWidth - 16) / 100, duration: 0.6, ease: 'recit' });
  }
  ['ch1', 'fonctionnalites', 'tarifs', 'contact'].forEach(function (id) {
    var el = document.getElementById(id);
    ScrollTrigger.create({
      trigger: el, start: 'top 45%', end: 'bottom 45%',
      onToggle: function (s) { if (s.isActive) activer(id); },
    });
  });
  ScrollTrigger.create({ trigger: '#accueil', start: 'top top', end: 'bottom 45%', onToggle: function (s) { if (s.isActive) activer(null); } });

  // ---------- Pro : bordure qui court (dimensions réelles) ----------
  var pro = document.querySelector('.carte-pro');
  var rectBordure = pro && pro.querySelector('.bordure rect');
  function tailleBordure() {
    if (!rectBordure) return;
    rectBordure.setAttribute('width', Math.max(0, pro.offsetWidth - 2));
    rectBordure.setAttribute('height', Math.max(0, pro.offsetHeight - 2));
  }
  tailleBordure();
  if (window.ResizeObserver && pro) new ResizeObserver(tailleBordure).observe(pro);

  // ---------- Formulaire : retour animé (observe #form-status, ne touche pas à sendForm) ----------
  var statut = document.getElementById('form-status');
  var reduitMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  new MutationObserver(function () {
    var t = statut.textContent.trim();
    if (!t) return;
    var erreur = /Merci de remplir/.test(t);
    statut.classList.toggle('erreur', erreur);
    statut.classList.toggle('succes', !erreur);
    if (reduitMQ.matches) return;
    if (erreur) {
      gsap.fromTo(statut, { x: 0 }, { keyframes: { x: [-10, 9, -7, 5, -2, 0] }, duration: 0.45, ease: 'none' });
      Array.prototype.forEach.call(document.querySelectorAll('#contact-form .champ'), function (c) {
        var champ = c.querySelector('input, textarea');
        if (champ && !champ.value && champ.name !== 'nom') c.classList.add('manque');
      });
    } else {
      gsap.fromTo(statut, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'recit' });
    }
  }).observe(statut, { childList: true, characterData: true, subtree: true });
  // Le champ signalé redevient normal dès qu'on le remplit.
  document.getElementById('contact-form').addEventListener('input', function (e) {
    var c = e.target.closest('.champ'); if (c && e.target.value) c.classList.remove('manque');
  });

  // ---------- Contextes : ordinateur / mobile / mouvement réduit ----------
  var mm = gsap.matchMedia();
  mm.add({
    normal: '(prefers-reduced-motion: no-preference)',
    reduit: '(prefers-reduced-motion: reduce)',
    ordi: '(min-width: 900px)',
  }, function (ctx) {
    var c = ctx.conditions;

    if (c.reduit) {
      // État final direct : tout est lisible, toutes les actions marchent, rien ne se déplace.
      placer(vue === 'equipe');
      gsap.set(fiches, { rotation: 0 });
      gsap.set(colonnes, { opacity: 1 });
      gsap.set(pileTitre, { opacity: vue === 'equipe' ? 0 : 1 });
      commande = function (equipe) { placer(equipe); marquer(equipe, true); gsap.set(pileTitre, { opacity: equipe ? 0 : 1 }); };
      return function () { commande = null; };
    }

    // ----- Lenis : défilement fluide, ordinateur seulement -----
    var raf = null;
    if (c.ordi && window.Lenis) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      raf = function (t) { lenis.raf(t * 1000); };
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }
    function allerA(y, duree) {
      var proxy = { y: window.scrollY };
      return gsap.to(proxy, {
        y: y, duration: duree || 1.1, ease: 'distribue',
        onUpdate: function () { if (lenis) lenis.scrollTo(proxy.y, { immediate: true }); else window.scrollTo(0, proxy.y); },
      });
    }
    function surLiens(e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      var cible = document.querySelector(a.getAttribute('href'));
      if (!cible) return;
      e.preventDefault();
      var y = cible.getBoundingClientRect().top + window.scrollY - (cible.id === 'contenu' ? 0 : 64);
      allerA(Math.max(0, y), 1.2);
      if (a.classList.contains('evitement')) cible.focus({ preventScroll: true });
    }
    if (lenis) document.addEventListener('click', surLiens);

    // ----- Ouverture : le titre se compose, puis le reste suit -----
    var debut = gsap.timeline({ defaults: { ease: 'recit' } });
    var splitTitre = SplitText.create('.geant', {
      type: 'lines', mask: 'lines', linesClass: 'ligne-titre', autoSplit: true,
      onSplit: function (self) {
        return debut.from(self.lines, { yPercent: 108, duration: 1.15, stagger: 0.12 }, 0);
      },
    });
    var splitChapo = SplitText.create('.chapo', {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: function (self) { return gsap.from(self.lines, { yPercent: 100, duration: 0.9, stagger: 0.06, ease: 'recit', delay: 0.45 }); },
    });
    debut
      .from('.ouverture .actions > *', { y: 26, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.6)
      .from('.sommaire li', { y: 22, opacity: 0, duration: 0.8, stagger: 0.07 }, 0.75)
      .from('.defiler', { opacity: 0, duration: 0.6 }, 1.1)
      .from('.barre-int', { y: -20, opacity: 0, duration: 0.8 }, 0.1);
    // Le titre glisse plus lentement que la page : la profondeur vient de la typographie.
    gsap.to('.geant', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.ouverture', start: 'top top', end: 'bottom top', scrub: true } });

    // ----- Titres des chapitres : lignes masquées à l'arrivée -----
    var splitsH2 = [];
    gsap.utils.toArray('main h2').forEach(function (h) {
      splitsH2.push(SplitText.create(h, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.lines, { yPercent: 105, duration: 0.95, stagger: 0.1, ease: 'recit', scrollTrigger: { trigger: h, start: 'top 82%', once: true } });
        },
      }));
    });
    gsap.utils.toArray('.num-chap').forEach(function (n) {
      gsap.from(n, { x: -28, opacity: 0.35, duration: 0.8, ease: 'recit', scrollTrigger: { trigger: n, start: 'top 85%', once: true } });
    });
    gsap.utils.toArray('.ch1-texte > p:not(.num-chap), .bascule, .contact-intro').forEach(function (el) {
      gsap.from(el, { y: 24, opacity: 0.35, duration: 0.8, ease: 'recit', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    // ----- Chapitre 01 : la pile se distribue (la signature) -----
    function poserPile() {
      placer(false);
      fiches.forEach(function (f, i) { gsap.set(f, { rotation: ROTATIONS[i] }); });
      gsap.set(colonnes, { opacity: 0.62 }); // estompé mais lisible (≈ 4,5:1)
      gsap.set(pileTitre, { opacity: 1 });
    }
    function distribuer(equipe, duree) {
      var etat = Flip.getState(fiches);
      placer(equipe);
      fiches.forEach(function (f, i) { gsap.set(f, { rotation: equipe ? 0 : ROTATIONS[i] }); });
      marquer(equipe);
      var tl = gsap.timeline();
      tl.add(Flip.from(etat, { duration: duree, ease: 'distribue', stagger: { each: 0.06, from: equipe ? 'start' : 'end' }, zIndex: 3 }), 0)
        .to(colonnes, { opacity: equipe ? 1 : 0.62, duration: duree * 0.7, ease: 'power2.out' }, 0)
        .to(pileTitre, { opacity: equipe ? 0 : 1, duration: duree * 0.4 }, equipe ? 0 : duree * 0.5);
      return tl;
    }

    var stCh1 = null;
    if (c.ordi) {
      // Ordinateur : la section s'épingle et le défilement distribue la pile (scrub).
      poserPile();
      var etat = Flip.getState(fiches);
      placer(true);
      gsap.set(fiches, { rotation: 0 });
      var scrubTl = gsap.timeline({ paused: true });
      scrubTl.add(Flip.from(etat, { duration: 1, ease: 'distribue', stagger: 0.07, zIndex: 3 }), 0)
        .fromTo(colonnes, { opacity: 0.62 }, { opacity: 1, duration: 0.7, ease: 'none' }, 0.1)
        .fromTo(pileTitre, { opacity: 1 }, { opacity: 0, duration: 0.3, ease: 'none' }, 0)
        .from('.scene', { scale: 0.96, duration: 0.4, ease: 'power2.out' }, 0);
      stCh1 = ScrollTrigger.create({
        trigger: ch1, start: 'top top', end: '+=140%', pin: true, scrub: 0.7, animation: scrubTl,
        onUpdate: function (s) { marquer(s.progress > 0.55); },
      });
      commande = function (equipe) {
        // Le bouton fait le même trajet que le défilement : on va au bout (ou au début) de l'épinglage.
        allerA(equipe ? stCh1.end - 2 : stCh1.start + 2, 1.2);
      };
    } else {
      // Mobile : pas d'épinglage ; le toucher distribue la pile, et le bouton s'annonce quand la scène arrive.
      poserPile();
      var enCours = null;
      commande = function (equipe) {
        if ((equipe ? 'equipe' : 'seul') === vue && !enCours) return;
        if (enCours) enCours.progress(1);
        enCours = distribuer(equipe, 0.95);
        enCours.eventCallback('onComplete', function () { enCours = null; });
      };
      gsap.from('.scene', { y: 40, opacity: 0.35, duration: 0.9, ease: 'recit', scrollTrigger: { trigger: '.scene', start: 'top 88%', once: true } });
      ScrollTrigger.create({
        trigger: '.scene', start: 'top 60%', once: true,
        onEnter: function () { if (vue === 'seul') gsap.fromTo(btnEquipe, { scale: 1 }, { scale: 1.08, duration: 0.35, ease: 'power2.out', yoyo: true, repeat: 3 }); },
      });
    }
    // La pile « respire » tant qu'on ne l'a pas distribuée.
    var respire = gsap.to('.liste-pile', { y: -6, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
    ScrollTrigger.create({ trigger: '#scene', start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? respire.play() : respire.pause(); } });

    // ----- Chapitre 02 : les fonctionnalités défilent (horizontal sur ordinateur) -----
    var piste = document.querySelector('.piste');
    var cartes = gsap.utils.toArray('.carte-f');
    var horizontal = null;
    if (c.ordi) {
      var decalage = function () { return -(piste.scrollWidth - window.innerWidth); };
      horizontal = gsap.to(piste, {
        x: decalage, ease: 'none',
        scrollTrigger: { trigger: '#fonctionnalites', start: 'top top', end: function () { return '+=' + (piste.scrollWidth - window.innerWidth); }, pin: true, scrub: 0.8, invalidateOnRefresh: true },
      });
      cartes.forEach(function (carte, i) {
        if (i === 0) return;
        gsap.from(carte, { rotation: 3, y: 50, duration: 1, ease: 'none', scrollTrigger: { trigger: carte, containerAnimation: horizontal, start: 'left right', end: 'left 45%', scrub: true } });
      });
    } else {
      cartes.forEach(function (carte) {
        gsap.from(carte, { y: 60, rotation: 2, opacity: 0.35, duration: 0.9, ease: 'recit', scrollTrigger: { trigger: carte, start: 'top 88%', once: true } });
      });
    }
    function declencheur(carte) {
      var base = { trigger: carte, toggleActions: 'play none none reset' };
      if (horizontal) { base.containerAnimation = horizontal; base.start = 'left 60%'; } else base.start = 'top 85%';
      return base;
    }
    // Rapide : la coche se trace d'un trait sec.
    var rapide = document.querySelector('.carte-rapide');
    gsap.timeline({ scrollTrigger: declencheur(rapide) })
      .fromTo(rapide.querySelector('.illu-coche'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.42, ease: 'power4.out' })
      .fromTo(rapide.querySelector('.illu-cadre'), { scale: 0.9, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: 'back.out(3)' }, 0);
    // Sécurisé : l'anse du cadenas se referme.
    var securise = document.querySelector('.carte-securise');
    gsap.timeline({ scrollTrigger: declencheur(securise) })
      .fromTo(securise.querySelector('.illu-anse'), { y: -22 }, { y: 0, duration: 0.55, ease: 'back.out(3.2)' })
      .fromTo(securise.querySelectorAll('.illu-corps, .illu-trou, .illu-trait'), { x: 0 }, { keyframes: { x: [-3, 3, -2, 0] }, duration: 0.3, ease: 'none' }, 0.45);
    // IA : l'horloge tourne pendant que la carte est visible, 24 heures sur 24.
    var ia = document.querySelector('.carte-ia');
    var minutes = gsap.to(ia.querySelector('.illu-aiguille-m'), { rotation: 360, svgOrigin: '100 100', duration: 2.4, ease: 'none', repeat: -1, paused: true });
    var heures = gsap.to(ia.querySelector('.illu-aiguille-h'), { rotation: 360, svgOrigin: '100 100', duration: 28.8, ease: 'none', repeat: -1, paused: true });
    var stIa = declencheur(ia);
    delete stIa.toggleActions;
    stIa.end = horizontal ? 'right left' : 'bottom top';
    stIa.onToggle = function (s) { if (s.isActive) { minutes.play(); heures.play(); } else { minutes.pause(); heures.pause(); } };
    ScrollTrigger.create(stIa);

    // ----- Ruban : sa vitesse suit celle du défilement -----
    var ruban = gsap.to('.ruban-piste', { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });
    var skew = gsap.quickTo('.ruban-piste', 'skewX', { duration: 0.4, ease: 'power3' });
    ScrollTrigger.create({
      trigger: '.ruban', start: 'top bottom', end: 'bottom top',
      onToggle: function (s) { s.isActive ? ruban.play() : ruban.pause(); },
      onUpdate: function (s) {
        var v = s.getVelocity();
        var sens = s.direction;
        gsap.to(ruban, { timeScale: sens * Math.min(1 + Math.abs(v) / 250, 7), duration: 0.25, overwrite: true, onComplete: function () { gsap.to(ruban, { timeScale: sens, duration: 1.2, ease: 'power2.out' }); } });
        skew(gsap.utils.clamp(-8, 8, v / -220));
      },
      onLeave: function () { skew(0); }, onLeaveBack: function () { skew(0); },
    });

    // ----- Chapitre 03 : les tarifs s'ouvrent en éventail, les prix comptent -----
    var cartesT = gsap.utils.toArray('.carte-t');
    var montants = gsap.utils.toArray('.montant');
    var tarifs = gsap.timeline({ scrollTrigger: { trigger: '.tarifs', start: 'top 82%', once: true } });
    tarifs.from(cartesT, {
      y: 110, rotation: function (i) { return [-9, 0, 9][i] || 0; }, opacity: 0, duration: 1.05, ease: 'recit', stagger: 0.09,
      transformOrigin: '50% 100%', clearProps: 'transform',
    });
    montants.forEach(function (m) {
      var fin = Number(m.dataset.valeur) || 0;
      var o = { v: 0 };
      tarifs.fromTo(o, { v: 0 }, { v: fin, duration: 1.1, ease: 'power3.out', snap: { v: 1 }, onUpdate: function () { m.textContent = o.v; } }, 0.25);
    });

    // ----- Pied : la marque glisse à l'arrivée -----
    gsap.from('.pied-marque', { xPercent: -12, ease: 'none', scrollTrigger: { trigger: '.pied', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    return function () {
      // Changement de contexte (rotation de l'écran, réglage du mouvement) : on revient à un état propre.
      if (lenis) { lenis.destroy(); lenis = null; }
      if (raf) gsap.ticker.remove(raf);
      document.removeEventListener('click', surLiens);
      splitTitre.revert(); splitChapo.revert(); splitsH2.forEach(function (s) { s.revert(); });
      placer(vue === 'equipe');
      commande = null;
    };
  });

  // Une police qui arrive tard ou une ressource qui change la hauteur : on recalcule les déclencheurs.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
