/* TaskFlow A4 « La phrase » — démonstration et chorégraphie.
   N'appelle aucune fonction métier (app.js) : l'analyseur ci-dessous est une démonstration locale.
   Moteur : GSAP 3.13 (ScrollTrigger, SplitText, Flip, CustomEase) + Lenis sur ordinateur.
   Règles (skill motion-site) : seuls transform et opacity sont animés ; mouvement réduit = état final direct. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduitMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  var estReduit = function () { return reduitMQ.matches || !window.gsap; };

  /* ------------------------------------------------------------------ */
  /* Analyseur de démonstration : jours, « demain », @prénom, #projet   */
  /* ------------------------------------------------------------------ */
  var JOURS = {
    lundi: 'Lundi', mardi: 'Mardi', mercredi: 'Mercredi', jeudi: 'Jeudi', vendredi: 'Vendredi', samedi: 'Samedi', dimanche: 'Dimanche',
    "aujourd'hui": "Aujourd'hui", 'aujourd’hui': "Aujourd'hui", demain: 'Demain', 'après-demain': 'Après-demain', 'apres-demain': 'Après-demain',
  };
  var LIAISONS = /^(pour|avec|à|a|par|de|du|le|la|les|et|chez)$/i;
  var RE_PERSONNE = /^@([\p{L}][\p{L}'’-]*)/u;
  var RE_PROJET = /^#([\p{L}\d][\p{L}\d-]*)/u;
  var cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };

  function analyser(texte) {
    var r = { morceaux: [], titre: [], date: null, personne: null, projet: null };
    texte.split(/(\s+)/).forEach(function (m) {
      if (!m) return;
      if (/^\s+$/.test(m)) { r.morceaux.push({ espace: m }); return; }
      var n = m.toLowerCase().replace(/[.,;:!?]+$/, ''), o = { texte: m, type: 'titre' }, t;
      if (!r.date && JOURS[n]) { o.type = 'date'; r.date = JOURS[n]; }
      else if (!r.personne && (t = m.match(RE_PERSONNE))) { o.type = 'personne'; r.personne = cap(t[1]); }
      else if (!r.projet && (t = m.match(RE_PROJET))) { o.type = 'projet'; r.projet = t[1]; }
      if (o.type === 'titre') r.titre.push(o);
      r.morceaux.push(o);
    });
    // Les mots de liaison laissés en fin de titre (« … pour ») ne font pas partie du titre.
    while (r.titre.length && LIAISONS.test(r.titre[r.titre.length - 1].texte)) r.titre.pop().type = 'liaison';
    r.titre.forEach(function (o, i) { o.i = i; });
    r.titreTexte = cap(r.titre.map(function (o) { return o.texte; }).join(' '));
    return r;
  }

  /* ------------------------------------------------------------------ */
  /* Le champ et son miroir : ce que TaskFlow comprend est surligné     */
  /* ------------------------------------------------------------------ */
  var demo = $('#demo'), form = $('#phrase-form'), ta = $('#phrase'), miroir = $('#miroir');
  var carte = $('#carte'), carteTitre = $('#carte-titre'), aide = $('#phrase-aide'), annonce = $('#annonce');
  var tags = { date: $('#tag-date'), personne: $('#tag-personne'), projet: $('#tag-projet') };
  var semaine = $('#semaine'), compteur = $('#semaine-n');
  var VIDES = { date: 'Jour', personne: 'Personne', projet: 'Projet' };
  var aideTexte = aide.innerHTML;

  function rendreMiroir(r) {
    miroir.textContent = '';
    r.morceaux.forEach(function (o) {
      if (o.espace) { miroir.appendChild(document.createTextNode(o.espace)); return; }
      var s = document.createElement('span');
      s.className = 'mot' + (o.type === 'date' || o.type === 'personne' || o.type === 'projet' ? ' compris' : '');
      s.textContent = o.texte;
      if (o.type === 'titre') s.dataset.flipId = 'w' + o.i;
      else if (o.type !== 'liaison') s.dataset.flipId = o.type;
      s.dataset.type = o.type;
      miroir.appendChild(s);
    });
    miroir.appendChild(document.createTextNode('​'));
    miroir.scrollTop = ta.scrollTop;
  }
  function synchroniser() {
    if (/\n/.test(ta.value)) ta.value = ta.value.replace(/\s*\n\s*/g, ' ');
    if (course) terminerCourse();
    miroir.classList.remove('decompose');
    var r = analyser(ta.value);
    rendreMiroir(r);
    apercu(r);
  }
  // Aperçu en direct : la carte montre, en pointillés, ce que TaskFlow comprend déjà de la phrase en cours.
  function apercu(r) {
    carte.classList.remove('pleine');
    carte.classList.toggle('en-apercu', !!r.titreTexte || !!r.date || !!r.personne || !!r.projet);
    carteTitre.innerHTML = '';
    var t = document.createElement('span');
    t.className = r.titreTexte ? 'apercu-texte' : 'vide-texte';
    t.textContent = r.titreTexte || 'Le titre de la tâche';
    carteTitre.appendChild(t);
    ['date', 'personne', 'projet'].forEach(function (k) {
      var tag = tags[k], txt = $('.tag-texte', tag), val = r[k];
      tag.classList.remove('compris', 'absent');
      tag.classList.toggle('apercu', !!val);
      txt.textContent = val ? (k === 'projet' ? '#' + val : val) : VIDES[k];
      delete txt.dataset.flipId;
      if (k === 'personne') $('.tag-av', tag).textContent = val ? val.charAt(0) : '?';
    });
  }
  ta.addEventListener('input', synchroniser);
  ta.addEventListener('scroll', function () { miroir.scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); lancer(ta.value, null); }
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); lancer(ta.value, null); });
  $$('.suggestion', demo).forEach(function (b) {
    b.addEventListener('click', function () { ta.value = b.dataset.phrase; lancer(b.dataset.phrase, b); });
  });
  /* ------------------------------------------------------------------ */
  /* Carte et semaine                                                   */
  /* ------------------------------------------------------------------ */
  function remplirCarte(r) {
    carteTitre.textContent = '';
    r.titre.forEach(function (o, i) {
      if (i) carteTitre.appendChild(document.createTextNode(' '));
      var w = document.createElement('span');
      w.className = 'w'; w.dataset.flipId = 'w' + i; w.textContent = i ? o.texte : cap(o.texte);
      carteTitre.appendChild(w);
    });
    if (!r.titre.length) carteTitre.innerHTML = '<span class="w">Sans titre</span>';
    ['date', 'personne', 'projet'].forEach(function (k) {
      var tag = tags[k], txt = $('.tag-texte', tag), val = r[k];
      tag.classList.remove('apercu');
      tag.classList.toggle('compris', !!val);
      tag.classList.toggle('absent', !val);
      txt.textContent = val ? (k === 'projet' ? '#' + val : val) : (k === 'date' ? 'Sans date' : k === 'personne' ? 'Vous' : 'Sans projet');
      if (val) txt.dataset.flipId = k; else delete txt.dataset.flipId;
      if (k === 'personne') $('.tag-av', tag).textContent = (val || 'Vous').charAt(0);
    });
    carte.classList.remove('en-apercu');
    carte.classList.add('pleine');
  }
  function viderCarte() {
    carteTitre.innerHTML = '<span class="vide-texte">Le titre de la tâche</span>';
    ['date', 'personne', 'projet'].forEach(function (k) {
      var tag = tags[k], txt = $('.tag-texte', tag);
      tag.classList.remove('compris', 'absent', 'apercu');
      txt.textContent = VIDES[k]; delete txt.dataset.flipId;
      if (k === 'personne') $('.tag-av', tag).textContent = '?';
    });
    carte.classList.remove('pleine', 'en-apercu');
  }

  var ordreAjouts = [];
  function prochaineLigne() {
    var libre = $('.ligne.libre', semaine);
    if (libre) return libre;
    return ordreAjouts.shift(); // semaine pleine : la plus ancienne tâche ajoutée laisse sa place
  }
  function remplirLigne(li, r) {
    $$('[data-derniere]', semaine).forEach(function (l) { l.removeAttribute('data-derniere'); });
    li.className = 'ligne ajoutee';
    li.textContent = '';
    var personne = r.personne || 'Vous';
    var flash = document.createElement('span'); flash.className = 'flash'; flash.setAttribute('aria-hidden', 'true');
    var jour = document.createElement('span'); jour.className = 'jour'; jour.textContent = r.date || 'À planifier';
    var titre = document.createElement('span'); titre.className = 'ligne-titre'; titre.textContent = r.titreTexte || 'Sans titre';
    var av = document.createElement('span'); av.className = 'av'; av.title = personne; av.textContent = personne.charAt(0);
    li.append(flash, jour, titre, av);
    li.dataset.derniere = '';
    li.dataset.titre = r.titreTexte || 'Sans titre';
    li.dataset.date = r.date || 'À planifier';
    li.dataset.personne = personne;
    ordreAjouts.push(li);
    return { li: li, flash: flash, jour: jour, titre: titre, av: av };
  }
  function compter() { return $$('.ligne:not(.libre)', semaine).length; }
  function majCompteur(anime) {
    var n = compter();
    if (String(n) === compteur.textContent) return;
    compteur.textContent = n;
    if (anime) gsap.fromTo(compteur, { yPercent: -60, opacity: 0.2 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
  }
  function annoncer(r) {
    var bouts = ['Ajoutée à Cette semaine : ' + (r.titreTexte || 'Sans titre')];
    bouts.push(r.date ? r.date.toLowerCase() : 'sans date');
    bouts.push('pour ' + (r.personne || 'vous'));
    if (r.projet) bouts.push('projet ' + r.projet);
    annonce.textContent = bouts.join(', ') + '.';
  }

  /* ------------------------------------------------------------------ */
  /* La signature : la phrase se décompose, la carte se construit,      */
  /* puis se range dans « Cette semaine », et le champ se vide.         */
  /* ------------------------------------------------------------------ */
  var course = null; // { tl, anims[], fantomes[], fin() }
  synchroniser();
  if (window.gsap) {
    gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase);
    CustomEase.create('pose', 'M0,0 C0.2,0 0.1,1.1 0.44,1.03 0.66,0.99 0.8,1 1,1');
  }

  function terminerCourse() {
    if (!course) return;
    var c = course; course = null;
    c.tl.kill(); c.anims.forEach(function (a) { a.kill(); });
    c.fantomes.forEach(function (f) { f.remove(); });
    c.fin();
  }

  function refuser() {
    aide.textContent = "Écrivez d'abord une tâche, ou touchez un exemple.";
    if (!estReduit()) gsap.fromTo('.champ-phrase', { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
    ta.focus();
  }

  function lancer(texte, bouton) {
    terminerCourse();
    var r = analyser(texte.trim());
    if (!r.titre.length && !r.date && !r.personne && !r.projet) { refuser(); return; }
    aide.innerHTML = aideTexte;
    $$('.suggestion', demo).forEach(function (b) { b.classList.toggle('jouee', b === bouton); });
    rendreMiroir(r);
    var ligne = prochaineLigne();
    var vientDuClavier = !bouton;

    // État final commun (mouvement réduit, ou fin anticipée d'une animation).
    var rangee = false;
    function fin() {
      if (!rangee) { remplirLigne(ligne, r); rangee = true; }
      $$('#demo .ligne, #demo .ligne > *, #carte, #carte *').forEach(function (el) { if (window.gsap) gsap.set(el, { clearProps: 'opacity,transform' }); });
      viderCarte();
      ta.value = ''; miroir.classList.remove('decompose'); miroir.textContent = '';
      $$('.suggestion', demo).forEach(function (b) { b.classList.remove('jouee'); });
      majCompteur(false);
      annoncer(r);
      if (vientDuClavier) ta.focus({ preventScroll: true });
    }

    if (estReduit()) { fin(); return; }

    miroir.classList.add('decompose');
    var c = { tl: gsap.timeline(), anims: [], fantomes: [], fin: fin };
    course = c;
    var compris = $$('.mot.compris', miroir);

    // 1. Réponse immédiate : ce que TaskFlow a compris se soulève dans la phrase.
    c.tl.fromTo(compris, { y: 0 }, { y: -5, duration: 0.18, ease: 'power2.out', stagger: 0.06 }, 0)
      .to(compris, { y: 0, duration: 0.3, ease: 'power2.inOut', stagger: 0.06 }, 0.2)
      .to(carteTitre, { opacity: 0, duration: 0.15 }, 0.1);

    // 2. Flip : chaque mot quitte la phrase pour sa place dans la carte.
    c.tl.add(function () {
      var etat = Flip.getState($$('.mot[data-flip-id]', miroir));
      remplirCarte(r);
      gsap.set(carteTitre, { opacity: 1 });
      var cibles = $$('[data-flip-id]', carte);
      gsap.set($$('.mot', miroir), { opacity: 0 });
      var f = Flip.from(etat, { targets: cibles, duration: 0.8, ease: 'pose', stagger: 0.035, scale: true });
      c.anims.push(f);
      ['date', 'personne', 'projet'].forEach(function (k, i) {
        var tag = tags[k];
        c.anims.push(gsap.fromTo($('.tag-fond', tag), { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, delay: 0.35 + i * 0.07, ease: 'back.out(2.2)' }));
        if (!r[k]) c.anims.push(gsap.fromTo($('.tag-texte', tag), { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.45 }));
      });
      c.anims.push(gsap.fromTo($('.tag-av', tags.personne), { scale: 0 }, { scale: 1, duration: 0.4, delay: 0.6, ease: 'back.out(2.6)' }));
    }, 0.32);

    // 3. La carte se range : titre, jour et personne volent vers leur ligne de la semaine.
    c.tl.add(function () {
      var dest = remplirLigne(ligne, r); rangee = true;
      var paires = [[carteTitre, dest.titre], [tags.date, dest.jour], [tags.personne, dest.av]];
      gsap.set([dest.jour, dest.titre, dest.av], { opacity: 0 });
      paires.forEach(function (p, i) {
        var src = p[0], cible = p[1], a = src.getBoundingClientRect(), b = cible.getBoundingClientRect();
        var g = src.cloneNode(true);
        g.removeAttribute('id'); g.setAttribute('aria-hidden', 'true'); g.classList.add('fantome');
        $$('[data-flip-id]', g).forEach(function (n) { n.removeAttribute('data-flip-id'); });
        g.style.left = a.left + 'px'; g.style.top = a.top + 'px'; g.style.width = a.width + 'px';
        if (src === carteTitre) { g.style.whiteSpace = 'nowrap'; g.style.overflow = 'visible'; g.style.height = 'auto'; g.style.width = 'auto'; }
        document.body.appendChild(g); c.fantomes.push(g);
        gsap.set(src, { opacity: 0 });
        var fs = function (el) { return parseFloat(getComputedStyle(el).fontSize); };
        var echelle = src === carteTitre ? fs(cible) / fs(carteTitre) : Math.min(1, b.height / a.height);
        var demiLigne = src === carteTitre ? fs(carteTitre) * 0.65 : a.height / 2;
        c.anims.push(gsap.to(g, { x: src === tags.personne ? b.left + b.width / 2 - (a.left + a.width / 2 * echelle) : b.left - a.left, y: b.top + b.height / 2 - (a.top + demiLigne * echelle), scale: echelle, duration: 0.62, delay: i * 0.05, ease: 'power3.inOut' }));
        c.anims.push(gsap.to(g, { opacity: 0, duration: 0.22, delay: 0.46 + i * 0.05, onComplete: function () { g.remove(); } }));
        c.anims.push(gsap.fromTo(cible, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: 0.3, delay: 0.46 + i * 0.05, ease: 'power2.out' }));
      });
      c.anims.push(gsap.fromTo(dest.flash, { opacity: 0.9 }, { opacity: 0, duration: 0.9, delay: 0.55, ease: 'power2.out' }));
      c.anims.push(gsap.fromTo(ligne, { scale: 1 }, { scale: 1.025, duration: 0.16, delay: 0.5, yoyo: true, repeat: 1, ease: 'power2.out' }));
      gsap.set(tags.projet, { opacity: 0 });
      c.anims.push(gsap.to(carte, { scale: 0.98, duration: 0.3, yoyo: true, repeat: 1, ease: 'power2.inOut' }));
    }, 1.5);

    // 4. Le champ et la carte redeviennent vides, prêts pour une autre phrase.
    c.tl.add(function () {
      majCompteur(true);
      viderCarte();
      ta.value = ''; miroir.textContent = ''; miroir.classList.remove('decompose');
      $$('.suggestion', demo).forEach(function (b) { b.classList.remove('jouee'); });
      annoncer(r);
      if (vientDuClavier) ta.focus({ preventScroll: true });
      var morceaux = [carteTitre, tags.date, tags.personne, tags.projet];
      gsap.set(morceaux, { opacity: 0 });
      c.anims.push(gsap.to(morceaux, { opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power1.out', onComplete: function () {
        gsap.set(morceaux, { clearProps: 'opacity' });
        if (course === c) course = null;
      } }));
    }, 2.25);
  }

  /* ------------------------------------------------------------------ */
  /* Chorégraphies : entrée, défilement, détails                        */
  /* ------------------------------------------------------------------ */
  if (!window.gsap) return;
  var mm = gsap.matchMedia();

  function demarrer() {
    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', large: '(min-width: 900px)' }, function (ctx) {
      var c = ctx.conditions;
      if (c.reduit) { $$('.etape').forEach(function (e) { e.classList.add('active'); }); return; }

      // Entrée : le titre se compose, puis la phrase, puis la carte et la semaine.
      var split = SplitText.create('.hero h1', { type: 'words,chars', mask: 'words' });
      var intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro.from('.logo-marque i', { scaleX: 0, duration: 0.6, stagger: 0.08 }, 0)
        .from(split.chars, { yPercent: 115, duration: 0.8, stagger: 0.014 }, 0.05)
        .from('.chapo', { y: 16, opacity: 0.2, duration: 0.6 }, '-=0.55')
        .from('.demo', { y: 40, opacity: 0.2, duration: 0.8, ease: 'expo.out' }, '-=0.45')
        .from('.suggestion', { y: 12, opacity: 0.2, duration: 0.5, stagger: 0.06 }, '-=0.5')
        .from('.carte, .semaine-tete, .ligne', { y: 14, opacity: 0.2, duration: 0.5, stagger: 0.045 }, '-=0.45')
        .from('.actions .btn, .mention', { y: 12, opacity: 0.2, duration: 0.45, stagger: 0.06 }, '-=0.4')
        // Lecture : la phrase d'exemple montre ce qu'elle a compris, mot après mot.
        .add(function () {
          var compris = $$('.mot.compris', miroir);
          if (compris.length && !course) gsap.fromTo(compris, { y: 0 }, { y: -4, duration: 0.2, yoyo: true, repeat: 1, stagger: 0.12, ease: 'power2.out' });
        }, '-=0.2');

      // Navigation : se cache en descendant, revient en remontant.
      var nav = $('#nav');
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) { nav.classList.toggle('cachee', s.direction === 1 && s.scroll() > 240); } });

      // « Comment ça marche », au ralenti : épinglé et lié au défilement sur ordinateur, lié au défilement partout.
      var etapes = $$('.etape');
      var activer = function (p) { var i = p < 0.36 ? 0 : p < 0.66 ? 1 : 2; etapes.forEach(function (e, k) { e.classList.toggle('active', k <= i); }); };
      var lettres = SplitText.create('#scene-phrase .sp-mot:not(.sp-tag)', { type: 'chars' });
      var recit = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: c.large
        ? { trigger: '.comment', start: 'top top', end: '+=170%', pin: true, scrub: 0.7, onUpdate: function (s) { activer(s.progress); } }
        : { trigger: '.comment', start: 'top 60%', end: 'bottom 85%', scrub: 0.7, onUpdate: function (s) { activer(s.progress); } } });
      recit.from(lettres.chars, { opacity: 0.25, duration: 0.1, stagger: 0.04 })
        .from('.sp-tag', { opacity: 0.25, duration: 0.4, stagger: 0.12 })
        .from('.sp-trait', { scaleX: 0, duration: 0.5, stagger: 0.18, ease: 'power2.out' }, '+=0.1')
        .from('.leg', { y: 12, opacity: 0, duration: 0.4, stagger: 0.18, ease: 'back.out(2)' }, '<')
        .from('#mini', { y: -56, rotation: -4, opacity: 0, duration: 1, ease: 'back.out(1.3)' }, '+=0.2')
        .from('.col-cible', { scale: 0.96, duration: 0.4, ease: 'power2.out' }, '-=0.3');
      recit.fromTo('#progression', { scaleX: 0 }, { scaleX: 1, duration: recit.duration() }, 0);

      // Sections : chaque bloc arrive de bas en haut, depuis un état visible.
      ScrollTrigger.batch('[data-revele]', {
        start: 'top 90%', once: true,
        onEnter: function (lot) { gsap.fromTo(lot, { y: 40, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.85, ease: 'expo.out', stagger: 0.09 }); },
      });

      // Illustrations des fonctions, jouées à l'arrivée.
      var illus = gsap.timeline({ scrollTrigger: { trigger: '.features .cards', start: 'top 80%', once: true } });
      illus.fromTo('.ir-ligne', { x: -24, opacity: 0.2 }, { x: 0, opacity: 1, duration: 0.5, stagger: 0.15, ease: 'power3.out' })
        .fromTo('.ir-case path', { strokeDashoffset: 16 }, { strokeDashoffset: 0, duration: 0.4, stagger: 0.2, ease: 'power2.out' }, '-=0.2')
        .fromTo('.illu-securise .anse', { y: -9 }, { y: 0, duration: 0.7, ease: 'bounce.out' }, 0.15)
        .fromTo('.ia-tag', { scale: 0.3, opacity: 0.2 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2.6)' }, 0.3)
        .fromTo('.ia-h', { y: 8, opacity: 0.2 }, { y: 0, opacity: 1, duration: 0.4 }, '-=0.2');

      // Tarifs : les prix comptent jusqu'à leur valeur (déjà écrite dans le HTML).
      $$('.montant').forEach(function (m) {
        var v = parseInt(m.dataset.valeur, 10), o = { v: 0 };
        if (!v) return;
        gsap.fromTo(o, { v: 0 }, { v: v, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: m, start: 'top 92%', once: true },
          onUpdate: function () { m.textContent = Math.round(o.v); }, onComplete: function () { m.textContent = v; } });
      });

      // Ruban de phrases : défile en continu, suit la vitesse et le sens du défilement.
      var ruban = gsap.to('#ruban', { xPercent: -50, duration: 36, ease: 'none', repeat: -1 });
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (s) {
        var v = Math.min(5, 1 + Math.abs(s.getVelocity()) / 400), sens = s.direction === 1 ? 1 : -1;
        gsap.to(ruban, { timeScale: sens * v, duration: 0.2, overwrite: true, onComplete: function () { gsap.to(ruban, { timeScale: sens, duration: 1.2 }); } });
      } });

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
      var carteTarif = b.closest('.tarif'), msg = $('.choisie', carteTarif);
      msg.textContent = 'Formule choisie ✓';
      if (!estReduit()) { gsap.fromTo(carteTarif, { scale: 0.98 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.45)' }); gsap.fromTo(msg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 }); }
    });
  });

  // Formulaire : le message de app.js est mis en scène (secousse si refusé, entrée douce si envoyé).
  var statut = $('#form-status'), contact = $('#contact-form');
  new MutationObserver(function () {
    var t = statut.textContent;
    if (!t) return;
    var refuse = /Merci de remplir/.test(t);
    statut.classList.toggle('erreur', refuse);
    $$('.champ', contact).forEach(function (ch) {
      var el = $('input, textarea', ch);
      ch.classList.toggle('manquant', refuse && (el.name === 'email' || el.name === 'message') && !el.value);
    });
    if (estReduit()) return;
    gsap.fromTo(statut, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' });
    if (refuse) gsap.fromTo(contact, { x: -10 }, { x: 0, duration: 0.7, ease: 'elastic.out(1, 0.25)' });
  }).observe(statut, { childList: true, characterData: true, subtree: true });
  $$('.champ input, .champ textarea', contact).forEach(function (el) { el.addEventListener('input', function () { el.parentElement.classList.remove('manquant'); }); });

  // Démarre après le chargement des polices (SplitText découpe sur les bonnes largeurs).
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(demarrer);
})();
