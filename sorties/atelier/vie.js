// Couche de mouvement de l'Atelier « Le tableau d'état » (GSAP 3.13 + Flip + ScrollTrigger, copies locales dans vendor/).
// Ne touche à aucune logique : elle réagit aux points d'accroche que atelier.js appelle (window.atelierVie).
// Règles : seulement transform et opacity ; tout le contenu reste visible sans JavaScript ;
// mouvement réduit (gsap.matchMedia) : état final direct, mêmes informations, mêmes actions.
(function () {
  var g = window.gsap;
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var refs = {}; var respiration = [];
  if (g) { g.registerPlugin(window.Flip, window.ScrollTrigger); if (window.Draggable) { g.registerPlugin(window.Draggable); } }
  var Flip = window.Flip;
  function anime() { return g && !reduit; }

  // Entrée d'un message ou d'une carte, révélée quand elle arrive dans le fil (ScrollTrigger, scroller = fil).
  function entree(node) {
    if (!anime() || !node.classList || !node.classList.contains('at-msg')) return;
    g.from(node, { y: 18, opacity: 0.35, scale: 0.985, duration: 0.55, ease: 'power3.out', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: node, scroller: refs.msgs, start: 'top bottom', once: true } });
  }
  function eclat(node) {
    if (!node) return;
    var e = document.createElement('span'); e.className = 'at-eclat'; e.setAttribute('aria-hidden', 'true'); node.appendChild(e);
    if (!anime()) { e.remove(); return; }
    g.fromTo(e, { opacity: 1 }, { opacity: 0, duration: 1.4, ease: 'power2.out', onComplete: function () { e.remove(); } });
    g.fromTo(node, { scale: 0.975 }, { scale: 1, duration: 0.6, ease: 'back.out(2.2)', clearProps: 'transform' });
  }
  function deplacer(el, cible, opts) {
    if (!el || !cible) return;
    if (!anime() || !Flip || !el.isConnected) { cible.appendChild(el); return; }
    var etat = Flip.getState(el); cible.appendChild(el);
    Flip.from(etat, Object.assign({ duration: 0.5, ease: 'power3.inOut' }, opts || {}));
  }

  var V = window.atelierVie = {
    monte: function (root, r) {
      refs = r; refs.root = root;
      var msgs = r.msgs;
      new MutationObserver(function (liste) {
        var nouveaux = [];
        liste.forEach(function (mu) { if (mu.target === msgs) Array.prototype.forEach.call(mu.addedNodes, function (n) { if (n.classList && n.classList.contains('at-msg')) nouveaux.push(n); }); });
        // Un fil redessiné d'un coup (changement de projet) : une seule cascade, sans un ScrollTrigger par message.
        if (nouveaux.length > 2) { if (anime()) g.from(nouveaux.slice(-4), { y: 12, opacity: 0.35, duration: 0.45, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' }); }
        else nouveaux.forEach(entree);
      }).observe(msgs, { childList: true, subtree: true });
      // Lampe du projet ouvert : un seul élément, déplacé par Flip.
      refs.lampe = document.createElement('span'); refs.lampe.className = 'at-lampe'; refs.lampe.setAttribute('aria-hidden', 'true');
      if (!g) return;
      var mm = g.matchMedia();
      mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', mobile: '(max-width: 900px)' }, function (ctx) {
        reduit = ctx.conditions.reduit;
        if (reduit) return;
        var court = ctx.conditions.mobile;
        var tiroirs = [];
        if (court && window.Draggable) {
          // Le tiroir se referme d'un glissement vers la gauche (Draggable), ou par le voile, Échap, Fermer.
          var tir = root.querySelector('.at-projets');
          if (tir) tiroirs = window.Draggable.create(tir, { type: 'x', bounds: { minX: -window.innerWidth, maxX: 0 }, edgeResistance: 0.85, minimumMovement: 8, allowNativeTouchScrolling: true, zIndexBoost: false,
            onRelease: function () {
              var d = this;
              if (d.x < -tir.offsetWidth * 0.28) g.to(tir, { x: -tir.offsetWidth, duration: 0.22, ease: 'power2.in', onComplete: function () { var v = root.querySelector('.at-voile'); if (v) v.click(); g.set(tir, { clearProps: 'transform' }); } });
              else g.to(tir, { x: 0, duration: 0.3, ease: 'power3.out', clearProps: 'transform' });
            } });
        }
        // Entrée orchestrée : la lumière s'allume, l'en-tête se pose, les postes arrivent en décalé, la frise se trace.
        var tl = g.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.fond .lueur', { scale: 0.7, duration: 1.1, stagger: 0.08 }, 0)
          .from('.fond .trame', { opacity: 0, duration: 0.9 }, 0)
          .from('header.entete', { y: -14, opacity: 0.35, duration: 0.5 }, 0.05)
          .from('main > h1, main > .sub', { y: 10, opacity: 0.35, duration: 0.5, stagger: 0.06 }, 0.12)
          .from(root.children, { y: court ? 16 : 30, opacity: 0.35, scale: 0.985, duration: 0.7, stagger: 0.09, clearProps: 'transform,opacity' }, 0.18)
          .from(r.frise.querySelectorAll('.at-point'), { scale: 0.3, opacity: 0.35, duration: 0.4, stagger: 0.05, ease: 'back.out(3)' }, 0.45)
          .from(r.barre ? [r.barre] : [], { y: -20, opacity: 0.35, duration: 0.5 }, 0.3);
        // Le fond respire (transform seulement), suspendu quand l'onglet est caché.
        respiration = [
          g.to('.fond .l1', { x: '7vw', y: '5vh', scale: 1.12, duration: 22, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
          g.to('.fond .l2', { x: '-6vw', y: '-4vh', scale: 1.18, duration: 27, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
          g.to('.fond .l3', { x: '-10vw', y: '6vh', duration: 31, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
          g.to(r.repere, { scale: 1.18, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })
        ];
        return function () { respiration.forEach(function (t) { t.kill(); }); respiration = []; tiroirs.forEach(function (d) { d.kill(); }); };
      });
      document.addEventListener('visibilitychange', function () { respiration.forEach(function (t) { document.hidden ? t.pause() : t.resume(); }); });
    },
    carte: function (nb, avant) {
      if (avant && (avant.getAttribute('data-ton') !== nb.getAttribute('data-ton') || avant.getAttribute('data-phase') !== nb.getAttribute('data-phase'))) eclat(nb);
    },
    avantFrise: function () { if (refs.repere && refs.repere.isConnected && anime() && Flip) refs.etatRepere = Flip.getState(refs.repere); },
    apresFrise: function () {
      // Signature : l'étape roule comme un afficheur à palettes, le repère glisse sur le rail.
      if (anime()) g.from('.at-etat-etape, .at-etat-ligne', { yPercent: 60, opacity: 0.35, duration: 0.55, stagger: 0.07, ease: 'power3.out', clearProps: 'transform,opacity' });
      if (refs.etatRepere) { Flip.from(refs.etatRepere, { duration: 0.7, ease: 'power3.inOut' }); refs.etatRepere = null; }
      var pts = refs.frise ? refs.frise.querySelectorAll('[data-etat="fait"] .at-point, [data-etat="courant"] .at-point') : [];
      if (anime() && pts.length) g.fromTo(pts, { scale: 0.6 }, { scale: 1, duration: 0.45, stagger: 0.04, ease: 'back.out(3)', clearProps: 'transform' });
    },
    onglet: function (bouton, scene) {
      var indic = document.querySelector('.at-indic');
      if (indic && bouton) deplacer(indic, bouton, { duration: 0.4, ease: 'power3.out' });
      if (anime() && scene && scene.firstChild) g.from(scene.firstChild, { opacity: 0.35, y: 10, duration: 0.4, ease: 'power2.out', clearProps: 'transform,opacity' });
    },
    vue: function (bouton, v) {
      var indic = document.querySelector('.at-vue-indic');
      if (indic) { if (bouton) deplacer(indic, bouton, { duration: 0.35, ease: 'power3.out' }); else if (indic.parentNode && indic.parentNode.classList.contains('at-vue')) indic.parentNode.parentNode.appendChild(indic); }
      if (!anime() || !refs.root || !window.matchMedia('(max-width: 900px)').matches) return;
      // Les feuilles et le tiroir glissent depuis leur bord ; le voile se pose.
      var feuille = refs.root.querySelector(v === 'ecrire' ? '.at-compo' : v === 'apercu' ? '.at-tiroir' : v === 'projets' ? '.at-projets' : null);
      if (feuille) {
        var depuis = v === 'projets' ? { xPercent: -100 } : v === 'apercu' ? { xPercent: 100 } : { yPercent: 100 };
        g.fromTo(feuille, depuis, { xPercent: 0, yPercent: 0, duration: 0.42, ease: 'power3.out', clearProps: 'transform' });
        var enfants = v === 'projets' ? feuille.querySelectorAll('.at-projet, .at-nav-copie a') : [];
        if (enfants.length) g.from(enfants, { x: -16, opacity: 0.35, duration: 0.35, stagger: 0.04, delay: 0.12, ease: 'power2.out', clearProps: 'transform,opacity' });
        var voile = refs.root.querySelector('.at-voile'); if (voile) g.fromTo(voile, { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: 'opacity' });
      }
      if (v === 'fil') {
        var main = refs.root.querySelector('.at-fil'); if (main) g.fromTo(main, { scale: 0.97 }, { scale: 1, duration: 0.4, ease: 'power3.out', clearProps: 'transform' });
      }
    },
    prototype: function (f) { if (anime() && f) g.fromTo(f, { opacity: 0.35, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity' }); },
    choix: function (bouton) { if (anime()) g.fromTo(bouton, { scale: 0.92 }, { scale: 1, duration: 0.4, ease: 'back.out(3)', clearProps: 'transform' }); },
    avantPanneaux: function () { if (anime() && Flip && refs.root) refs.etatPanneaux = Flip.getState(refs.root.children); },
    panneaux: function () { if (refs.etatPanneaux) { Flip.from(refs.etatPanneaux, { duration: 0.45, ease: 'power2.inOut', simple: true }); refs.etatPanneaux = null; } },
    // La lampe glisse jusqu'au projet touché dans le tiroir.
    avantProjet: function () { if (refs.lampe && refs.lampe.isConnected && anime() && Flip) refs.etatLampe = Flip.getState(refs.lampe); },
    projet: function (id) {
      var b = document.querySelector('.at-projet[data-projet="' + id + '"]'); if (!b || !refs.lampe) return;
      b.appendChild(refs.lampe);
      if (refs.etatLampe) { Flip.from(refs.etatLampe, { duration: 0.6, ease: 'power3.inOut' }); refs.etatLampe = null; }
      else if (anime()) g.fromTo(refs.lampe, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'power2.out', clearProps: 'transform' });
    }
  };
  // Rattrape la lampe quand la liste est redessinée (renderSide vide la liste).
  new MutationObserver(function () {
    var cur = document.querySelector('.at-projet[aria-current="true"]');
    if (cur && refs.lampe && refs.lampe.parentNode !== cur && !refs.etatLampe) cur.appendChild(refs.lampe);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
