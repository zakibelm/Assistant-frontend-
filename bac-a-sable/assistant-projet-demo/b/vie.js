/* Variante B « La file » : mouvement, gestes et tiroirs. Présentation seulement.
   Ce script ne lit ni ne modifie l'état de la démo : il observe ce que render() vient d'écrire dans #main,
   anime le passage de l'avant à l'après (FLIP), et, au doigt, déclenche les boutons existants avec click().
   Sans GSAP (réseau coupé), la démo marche à l'identique, sans animation. */
(() => {
  const doc = document, racine = doc.documentElement, corps = doc.body;
  const main = doc.getElementById('main');
  const tour = doc.getElementById('tour');
  const reduitMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const tactileMQ = matchMedia('(pointer: coarse)');
  const reduit = () => reduitMQ.matches;
  const avecGsap = typeof window.gsap !== 'undefined';
  if (avecGsap) gsap.config({ nullTargetWarn: false });
  if (avecGsap) gsap.registerPlugin(...[window.Flip, window.Draggable, window.InertiaPlugin, window.ScrollTrigger].filter(Boolean));

  /* ---------------------------------------------------------------- visite guidée : sa hauteur réservée en variable CSS */
  // Barre ouverte : sa hauteur est réservée ; bouton « Visite guidée » seul : rien (il se pose au-dessus des tiroirs).
  const majTour = () => { const box = tour.querySelector('.box'); racine.style.setProperty('--tour-h', `${box ? Math.ceil(tour.getBoundingClientRect().height) : 0}px`); };
  new ResizeObserver(majTour).observe(tour);
  new MutationObserver(majTour).observe(tour, { childList: true });
  majTour();
  // Sur téléphone, le titre de l'étape déplie le détail (le gestionnaire de la visite écoute le paragraphe).
  tour.addEventListener('click', (e) => { if (e.target.closest('h4')) tour.querySelector('.box p')?.click(); });

  /* ---------------------------------------------------------------- vue courante */
  const vueCourante = () => (main.querySelector('.jour') ? 'today' : main.querySelector('#chat') ? 'projet'
    : main.querySelector('#lessons') ? 'lecons' : main.querySelector('#settings') ? 'parametres' : 'nouveau');

  /* ---------------------------------------------------------------- avant chaque geste : où étaient les éléments */
  let avant = null;
  function capturer(e) {
    const rects = new Map();
    main.querySelectorAll('[data-flip-id]').forEach((el) => rects.set(el.dataset.flipId, { r: el.getBoundingClientRect(), el, pile: el.dataset.pile }));
    avant = {
      t: performance.now(), rects, vue: vueCourante(), cible: e.target,
      compteur: [...main.querySelectorAll('.compteur-n')].map((n) => n.dataset.n),
      phrase: main.querySelector('#hero .headline')?.textContent || null,
      msgs: main.querySelectorAll('#log .msg').length,
      utilisateur: main.querySelectorAll('#log .msg.user').length,
      focusDansMain: main.contains(doc.activeElement),
      flip: avecGsap && window.Flip ? Flip.getState(main.querySelectorAll('.layout [data-flip-id], .pcard')) : null,
    };
  }
  ['click', 'change', 'submit'].forEach((t) => doc.addEventListener(t, capturer, true));

  /* ---------------------------------------------------------------- après chaque rendu */
  let derniereVue = null, triggers = [], nbMsgs = 0;
  // GSAP insère parfois un élément de mesure temporaire (sans classe) : ce n'est pas un rendu.
  const estRendu = (recs) => recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.className || n.id)));
  new MutationObserver((recs) => { if (estRendu(recs)) apresRendu(); }).observe(main, { childList: true });

  function apresRendu() {
    const vue = vueCourante();
    const changeVue = derniereVue !== vue;
    const frais = !!avant && performance.now() - avant.t < 600;
    corps.dataset.vue = vue;
    if (vue !== 'today') delete corps.dataset.feuille;
    synchroniserTiroirs(vue, changeVue, frais);
    preparerGeste();
    // La navigation garde l'onglet courant visible (défilement horizontal de la barre seulement).
    const nav = doc.getElementById('nav'), actif = nav?.querySelector('[aria-current="page"]');
    if (actif && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: actif.offsetLeft - nav.clientWidth / 2 + actif.offsetWidth / 2, behavior: reduit() ? 'auto' : 'smooth' });
    if (avecGsap) {
      if (changeVue) entree(vue, derniereVue === null);
      else if (frais && vue === 'today') transitionJour();
      else if (frais && avant.flip) transitionGenerique();
      if (vue === 'projet') messagesArrives(changeVue);
    }
    restaurerFocus(frais);
    nbMsgs = main.querySelectorAll('#log .msg').length;
    derniereVue = vue;
    if (frais) avant = null;
  }

  /* ---------------------------------------------------------------- entrée d'une vue (courte, depuis un état visible) */
  function entree(vue, premiere) {
    triggers.forEach((t) => t.kill()); triggers = [];
    if (reduit()) { gsap.fromTo(main, { opacity: .6 }, { opacity: 1, duration: .15, clearProps: 'opacity' }); return; }
    const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: .5, clearProps: 'transform,opacity' } });
    const q = (s) => [...main.querySelectorAll(s)];
    if (vue === 'today') {
      tl.fromTo(q('.puces .pcard'), { y: 10, opacity: .35 }, { y: 0, opacity: 1, stagger: .05, duration: .4 }, 0)
        .fromTo(q('#hero > *'), { y: 14, opacity: .35 }, { y: 0, opacity: 1, stagger: .06 }, .06)
        .fromTo(q('.pile-tete'), { opacity: .35 }, { opacity: 1, duration: .35 }, .18)
        .fromTo(q('.pile-fond span'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: -.06, duration: .55 }, .3)
        .fromTo(q('.card[data-pile="dessus"], .pile-vide'), { y: 28, scale: .97, opacity: .35 }, { y: 0, scale: 1, opacity: 1, duration: .65, ease: 'back.out(1.4)' }, .22)
        .fromTo(q('.file-h, .card[data-pile="file"], .regle-h, .regle-vide, .card.resolved'), { y: 12, opacity: .35 }, { y: 0, opacity: 1, stagger: .05, duration: .4 }, .42);
      if (premiere) {
        const fills = q('.pcard .fill');
        tl.fromTo(fills, { scaleX: 0 }, { scaleX: 1, duration: .8, stagger: .08, ease: 'power2.out', clearProps: 'transform' }, .2);
      }
    } else if (vue === 'projet') {
      tl.fromTo(q('.phead > *, .ptabs'), { y: 14, opacity: .35 }, { y: 0, opacity: 1, stagger: .05 }, 0)
        .fromTo(q('#chat'), { y: 48, opacity: .35 }, { y: 0, opacity: 1, duration: .6, ease: 'back.out(1.2)' }, .1);
      reveler('.group, .pdocs, .notifs');
    } else if (vue === 'lecons') {
      tl.fromTo(q('.lessons-head > *'), { y: 14, opacity: .35 }, { y: 0, opacity: 1, stagger: .06 }, 0);
      reveler('.panel, .lesson');
      const fills = q('.stat .fill');
      tl.fromTo(fills, { scaleX: 0 }, { scaleX: 1, stagger: .08, duration: .7, ease: 'power2.out', clearProps: 'transform' }, .2);
    } else if (vue === 'parametres') {
      tl.fromTo(q('.settings > *:nth-child(-n+3)'), { y: 14, opacity: .35 }, { y: 0, opacity: 1, stagger: .05 }, 0);
      reveler('.settings > .panel, .settings-actions');
    } else {
      tl.fromTo(q('main > .hero > *, .review-head, .questions'), { y: 14, opacity: .35 }, { y: 0, opacity: 1, stagger: .06 }, 0);
      reveler('.review-grid > .panel, .pgroup');
    }
  }
  // Sections dévoilées à leur arrivée : seules celles sous la ligne de flottaison partent d'un léger décalage (opacité 0,4).
  function reveler(sel) {
    if (!window.ScrollTrigger) return;
    const bas = innerHeight * .92;
    const cibles = [...main.querySelectorAll(sel)].filter((el) => el.getBoundingClientRect().top > bas);
    if (!cibles.length) return;
    gsap.set(cibles, { y: 24, opacity: .4 });
    triggers.push(...ScrollTrigger.batch(cibles, {
      start: 'top 94%', once: true,
      onEnter: (lot) => gsap.to(lot, { y: 0, opacity: 1, stagger: .07, duration: .55, ease: 'power3.out', clearProps: 'transform,opacity' }),
    }));
  }

  /* ---------------------------------------------------------------- l'animation signature : la décision se range */
  function transitionJour() {
    const anciens = avant.rects;
    const els = [...main.querySelectorAll('.jour [data-flip-id]')];
    const vus = new Set();
    if (reduit()) { // même état final, sans déplacement : un fondu court sur ce qui a changé
      const changes = els.filter((el) => { const a = anciens.get(el.dataset.flipId); return !a || a.pile !== el.dataset.pile; });
      if (changes.length) gsap.fromTo(changes, { opacity: .4 }, { opacity: 1, duration: .15, clearProps: 'opacity' });
      return;
    }
    const tl = gsap.timeline();
    for (const el of els) {
      const id = el.dataset.flipId; vus.add(id);
      const a = anciens.get(id); const r = el.getBoundingClientRect();
      if (!a) { // une conséquence calculée par l'outil arrive
        if (el.dataset.pile === 'dessus') {
          tl.fromTo(el, { y: 64, scale: .94, opacity: .2 }, { y: 0, scale: 1, opacity: 1, duration: .75, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }, .2);
          surligner(el, 380);
        } else if (el.classList.contains('pcard')) {
          continue;
        } else {
          tl.fromTo(el, { y: 20, opacity: .2 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out', clearProps: 'transform,opacity' }, .24);
          if (el.matches('.card')) surligner(el, 300);
        }
        continue;
      }
      const dx = a.r.left - r.left, dy = a.r.top - r.top;
      if (el.dataset.pile === 'regle' && a.pile !== 'regle') {
        // La carte réglée part sur le côté, rétrécit et se range dans « Réglé aujourd'hui ».
        const s = Math.max(.5, Math.min(3, a.r.width / Math.max(1, r.width)));
        gsap.set(el, { transformOrigin: '0 0', x: dx, y: dy, scale: s, zIndex: 6 });
        tl.to(el, { keyframes: [
          { x: dx + 26, y: dy - 8, rotation: 3, duration: .16, ease: 'power2.out' },
          { x: 0, y: 0, scale: 1, rotation: 0, duration: .56, ease: 'power3.inOut' },
        ], clearProps: 'transform,zIndex' }, 0);
        surligner(el, 520, 'regle');
      } else if (el.dataset.pile === 'dessus' && a.pile !== 'dessus') {
        // La suivante monte dans la pile, avec un ressort.
        gsap.set(el, { transformOrigin: '50% 0' });
        tl.fromTo(el, { x: dx, y: dy, scale: Math.min(1, a.r.width / Math.max(1, r.width)) * .97, opacity: .7 },
          { x: 0, y: 0, scale: 1, opacity: 1, duration: .8, ease: 'elastic.out(1, .75)', clearProps: 'transform,opacity' }, .14);
      } else if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        tl.fromTo(el, { x: dx, y: dy }, { x: 0, y: 0, duration: .45, ease: 'power3.out', clearProps: 'transform' }, .06);
      }
    }
    // Ce qui quitte la pile (masqué, ou devenu sans objet) s'efface : copie sans id ni data-*, jamais lue par la démo.
    for (const [id, a] of anciens) if (!vus.has(id) && a.el.matches('.card') && visible(a.r)) fantome(a, tl);
    // Le fond de la pile se recompose, le compteur roule, la phrase du jour se remet à jour.
    tl.fromTo(main.querySelectorAll('.pile-fond span'), { y: 14, opacity: .3 }, { y: 0, opacity: 1, stagger: -.05, duration: .5, ease: 'power3.out', clearProps: 'transform,opacity' }, .22);
    main.querySelectorAll('.compteur-n').forEach((n, i) => {
      const ancien = avant.compteur[i];
      if (ancien != null && ancien !== n.dataset.n) {
        tl.fromTo(n, { yPercent: Number(n.dataset.n) < Number(ancien) ? -100 : 100, opacity: .2 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'power3.out', clearProps: 'transform,opacity' }, .18);
      }
    });
    const phrase = main.querySelector('#hero .headline');
    if (phrase && avant.phrase !== phrase.textContent) tl.fromTo(phrase, { opacity: .3, y: 6 }, { opacity: 1, y: 0, duration: .4, ease: 'power2.out', clearProps: 'transform,opacity' }, .1);
    const vide = main.querySelector('.pile-vide');
    if (vide && !anciens.has('pile-vide')) tl.fromTo(vide, { scale: .92, opacity: .2 }, { scale: 1, opacity: 1, duration: .55, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }, .3);
  }
  const visible = (r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  function surligner(el, delai, sorte) {
    setTimeout(() => { el.classList.remove('arrive'); void el.offsetWidth; el.classList.add('arrive'); setTimeout(() => el.classList.remove('arrive'), 1400); }, delai);
    if (sorte === 'regle') return;
  }
  function fantome(a, tl) {
    const c = a.el.cloneNode(true);
    [c, ...c.querySelectorAll('*')].forEach((n) => {
      n.removeAttribute('id');
      [...n.attributes].forEach((at) => { if (at.name.startsWith('data-') && !['data-sev', 'data-pile'].includes(at.name)) n.removeAttribute(at.name); });
    });
    c.classList.add('fantome'); c.setAttribute('aria-hidden', 'true'); c.inert = true;
    Object.assign(c.style, { position: 'fixed', left: `${a.r.left}px`, top: `${a.r.top}px`, width: `${a.r.width}px`, margin: '0', zIndex: '15' });
    corps.appendChild(c);
    tl.to(c, { x: -28, y: 10, scale: .96, opacity: 0, duration: .36, ease: 'power2.in', onComplete: () => c.remove() }, 0);
  }

  /* ---------------------------------------------------------------- les autres vues : Flip autour du rendu */
  function transitionGenerique() {
    const cibles = main.querySelectorAll('.layout [data-flip-id]');
    if (!cibles.length || !window.Flip) return;
    if (reduit()) return;
    Flip.from(avant.flip, {
      targets: cibles, duration: .42, ease: 'power3.out', scale: true, simple: true, prune: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: .3, y: 12 }, { opacity: 1, y: 0, duration: .35, clearProps: 'transform,opacity' }),
    });
    const panneau = main.querySelector('#note-panel');
    if (panneau && !avant.rects.has('note')) gsap.fromTo(panneau, { y: -8, opacity: .3 }, { y: 0, opacity: 1, duration: .35, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
  // Les réponses de l'assistant arrivent (y compris celles écrites après la minuterie de la démo).
  function messagesArrives(changeVue) {
    const msgs = [...main.querySelectorAll('#log .msg')];
    const debut = changeVue ? msgs.length : nbMsgs;
    const nouveaux = msgs.slice(Math.min(debut, msgs.length));
    if (!nouveaux.length) return;
    if (reduit()) { gsap.fromTo(nouveaux, { opacity: .4 }, { opacity: 1, duration: .15, clearProps: 'opacity' }); return; }
    gsap.fromTo(nouveaux, { y: 12, opacity: .2, scale: .98 }, { y: 0, opacity: 1, scale: 1, duration: .4, stagger: .08, ease: 'power3.out', clearProps: 'transform,opacity' });
  }

  /* ---------------------------------------------------------------- le geste : glisser la carte du dessus (téléphone) */
  let drag = null, carteSuivie = null;
  const RESOUT = ['take', 'unblock', 'start', 'done', 'ack'];
  function boutonDroite(carte) {
    return carte.querySelector('[data-q="take"]') || [...carte.querySelectorAll('.acts [data-q]')].find((b) => RESOUT.includes(b.dataset.q)) || null;
  }
  function preparerGeste() {
    if (drag) { drag.kill(); drag = null; }
    if (carteSuivie && window.InertiaPlugin) { InertiaPlugin.untrack(carteSuivie); carteSuivie = null; }
    const carte = main.querySelector('.card[data-pile="dessus"]');
    if (!carte) return;
    const droite = boutonDroite(carte);
    const etiquette = carte.querySelector('.geste-droite');
    if (etiquette) etiquette.textContent = droite ? `${droite.textContent.trim()} →` : 'Utilisez les boutons';
    if (!avecGsap || !window.Draggable || !window.InertiaPlugin || reduit() || !tactileMQ.matches) return;
    const gauche = carte.querySelector('[data-later]');
    const hd = carte.querySelector('.geste-droite'), hg = carte.querySelector('.geste-gauche');
    const fond = main.querySelector('.pile-fond span');
    carteSuivie = carte;
    InertiaPlugin.track(carte, 'x');
    const seuil = () => Math.min(130, carte.offsetWidth * .3);
    drag = Draggable.create(carte, {
      type: 'x', minimumMovement: 8, dragClickables: false, zIndexBoost: false, allowContextMenu: true,
      onDrag() {
        const p = gsap.utils.clamp(-1, 1, this.x / seuil());
        gsap.set(carte, { rotation: p * 5 });
        gsap.set(hd, { opacity: Math.max(0, p) }); gsap.set(hg, { opacity: Math.max(0, -p) });
        if (fond) gsap.set(fond, { y: Math.abs(p) * 8, opacity: 1 });
      },
      onDragEnd() {
        const v = InertiaPlugin.getVelocity(carte, 'x');
        const vise = this.x + v * .2;
        const largeur = carte.offsetWidth;
        const bouton = vise > seuil() ? droite : vise < -seuil() ? gauche : null;
        if (fond) gsap.to(fond, { y: 0, duration: .4, ease: 'power3.out', clearProps: 'transform' });
        if (!bouton) { // sous le seuil (ou pas d'action à droite) : retour élastique
          gsap.to(carte, { x: 0, rotation: 0, duration: .7, ease: 'elastic.out(1, .45)' });
          gsap.to([hd, hg], { opacity: 0, duration: .2 });
          return;
        }
        const sens = Math.sign(vise);
        gsap.to(carte, { x: sens * largeur * 1.15, rotation: sens * 9, duration: Math.max(.14, .3 - Math.abs(v) / 8000), ease: 'power2.in', onComplete: () => bouton.click() });
      },
    })[0];
  }

  /* ---------------------------------------------------------------- tiroirs de l'assistant */
  function synchroniserTiroirs(vue, changeVue, frais) {
    const feuille = main.querySelector('#feuille');
    if (feuille) {
      const ouverte = corps.dataset.feuille === 'ouverte';
      feuille.inert = !ouverte;
      main.querySelector('.ouvrir-feuille')?.setAttribute('aria-expanded', String(ouverte));
    }
    if (vue === 'projet') {
      const user = main.querySelectorAll('#log .msg.user').length;
      // Une conversation commence (question, carte « Demander à l'assistant ») : le tiroir s'ouvre de lui-même.
      if ((changeVue && user > 0) || (!changeVue && frais && user > avant.utilisateur)) corps.dataset.chat = 'ouvert';
      if (changeVue && user === 0) delete corps.dataset.chat;
      const ouvert = corps.dataset.chat === 'ouvert';
      main.querySelector('.chat-poignee')?.setAttribute('aria-expanded', String(ouvert));
      const corpsChat = main.querySelector('.chat-corps');
      if (corpsChat) corpsChat.inert = !ouvert && matchMedia('(max-width: 1099px)').matches;
    }
  }
  function ouvrirFeuille(ouvrir) {
    if (ouvrir) corps.dataset.feuille = 'ouverte'; else delete corps.dataset.feuille;
    synchroniserTiroirs(vueCourante(), false, false);
    if (ouvrir) setTimeout(() => main.querySelector('#askq')?.focus({ preventScroll: true }), 60);
    else main.querySelector('.ouvrir-feuille')?.focus({ preventScroll: true });
  }
  doc.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.ouvrir-feuille')) ouvrirFeuille(true);
    else if (b.matches('.fermer-feuille')) ouvrirFeuille(false);
    else if (b.dataset.question) { const q = main.querySelector('#askq'); q.value = b.dataset.question; main.querySelector('#askform').requestSubmit(); }
    else if (b.matches('.chat-poignee')) {
      if (corps.dataset.chat === 'ouvert') delete corps.dataset.chat; else corps.dataset.chat = 'ouvert';
      synchroniserTiroirs('projet', false, false);
      if (corps.dataset.chat === 'ouvert') setTimeout(() => main.querySelector('#chatq')?.focus({ preventScroll: true }), 80);
    }
  });
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (corps.dataset.feuille === 'ouverte') ouvrirFeuille(false);
    else if (corps.dataset.chat === 'ouvert' && matchMedia('(max-width: 1099px)').matches) { delete corps.dataset.chat; synchroniserTiroirs('projet', false, false); main.querySelector('.chat-poignee')?.focus(); }
  });
  // Toucher le voile ferme la feuille.
  doc.addEventListener('pointerdown', (e) => {
    if (corps.dataset.feuille === 'ouverte' && !e.target.closest('#feuille, .ouvrir-feuille, #tour, .demo-band')) ouvrirFeuille(false);
  });

  /* ---------------------------------------------------------------- clavier : après un rendu, le focus ne retombe pas en haut de page */
  function restaurerFocus(frais) {
    if (!frais || !avant.focusDansMain) return;
    if (doc.activeElement && doc.activeElement !== corps && main.contains(doc.activeElement)) return;
    const c = avant.cible instanceof Element ? avant.cible.closest('button, input, select, textarea') : null;
    let suite = null;
    if (c) {
      const item = c.dataset.item || c.dataset.undo || c.dataset.later;
      if (item && main.querySelector('.jour')) {
        const carte = [...main.querySelectorAll('.jour .card')].find((x) => x.dataset.flipId === item);
        suite = carte?.querySelector('[data-undo]') || carte?.querySelector('.resolve input, .resolve select')
          || main.querySelector('.card[data-pile="dessus"] .acts .btn') || main.querySelector('.ouvrir-feuille');
      } else if (c.id && doc.getElementById(c.id)) suite = doc.getElementById(c.id);
      else {
        const attr = ['note', 'rate', 'validate', 'cycle', 'owner', 'tab', 'savenote'].find((k) => c.dataset[k] !== undefined);
        if (attr) suite = main.querySelector(`[data-${attr}="${CSS.escape(c.dataset[attr])}"]${attr === 'rate' ? `[data-n="${c.dataset.n}"]` : ''}`);
      }
    }
    (suite || main).focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------- défilement fluide sur ordinateur (jamais en mouvement réduit) */
  if (avecGsap) {
    const mm = gsap.matchMedia();
    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduitMq: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 900px) and (pointer: fine)' }, (ctx) => {
      const { normal, ordi } = ctx.conditions;
      if (!(normal && ordi) || typeof window.Lenis === 'undefined') return undefined;
      const lenis = new Lenis({ lerp: .12, prevent: (n) => !!n.closest?.('#log, .feuille, .tscroll') });
      if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
      const raf = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      return () => { gsap.ticker.remove(raf); lenis.destroy(); };
    });
  }

  // Premier rendu : déjà fait par la démo avant ce script.
  apresRendu();
})();
