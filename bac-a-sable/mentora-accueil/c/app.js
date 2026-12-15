/* Variante C « Le Studio » : GSAP 3.13 (ScrollTrigger, SplitText) + Lenis.
   Règles de l'atelier : transform et opacity seulement, mouvement réduit = état final, rien de caché sans JavaScript. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Pilote une fenêtre de l'application : 1 cas déposé, 2 l'équipe travaille, 3 le coach enseigne, 4 vérification. */
  const etat = (win, n) => {
    win.dataset.etat = n;
    $$('[data-cell]', win).forEach((c) => { c.classList.toggle('on', n === 2); c.classList.toggle('fini', n > 2); });
    $$('[data-tl]', win).forEach((t) => {
      const k = +t.dataset.tl;
      t.classList.toggle('fait', k < n || n === 4);
      t.classList.toggle('cours', k === n && n < 4);
    });
    const m = $('[data-maitrise]', win); if (m) m.textContent = n === 4 ? '3' : '2';
  };

  /* La séance rejouée : une copie de la fenêtre du héros. */
  const appli = $('#appli');
  const vue = $('#seanceVue');
  const copie = appli.cloneNode(true);
  copie.removeAttribute('id');
  copie.removeAttribute('role');
  copie.removeAttribute('aria-label');
  vue.appendChild(copie);
  const pas = $$('#etapes li');
  const marquer = (n) => pas.forEach((li) => li.classList.toggle('on', +li.dataset.pas === n));

  const ok = window.gsap && window.ScrollTrigger && window.SplitText;
  if (!ok) { etat(appli, 4); etat(copie, 4); pas.forEach((li) => li.classList.add('on')); }
  else {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 900px)' }, (ctx) => {
      const { reduit, ordi } = ctx.conditions;

      if (reduit) {
        /* État final, sans déplacement : les deux fenêtres complètes, toutes les étapes visibles. */
        etat(appli, 4); etat(copie, 4); pas.forEach((li) => li.classList.add('on'));
        return () => pas.forEach((li) => li.classList.remove('on'));
      }

      /* Défilement fluide sur ordinateur. */
      let lenis = null;
      const tic = (t) => lenis && lenis.raf(t * 1000);
      if (ordi && window.Lenis) {
        lenis = new Lenis({ lerp: 0.09 });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(tic);
        gsap.ticker.lagSmoothing(0);
      }
      const ancres = $$('a[href^="#"]:not([data-acces])');
      const aller = (e) => {
        const c = document.querySelector(e.currentTarget.getAttribute('href'));
        if (!c || !lenis) return;
        e.preventDefault(); lenis.scrollTo(c, { offset: -90 });
      };
      ancres.forEach((a) => a.addEventListener('click', aller));

      /* 1. Entrée : titre ligne par ligne, puis le reste, puis la fenêtre qui se pose. */
      const titre = SplitText.create('#titre', { type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 0.9, stagger: 0.1, ease: 'expo.out' }) });
      gsap.from('[data-entree]', { y: 14, opacity: 0, duration: 0.8, stagger: 0.07, delay: 0.2, ease: 'power3.out' });
      gsap.from('.entete', { y: -20, opacity: 0, duration: 0.7, ease: 'power3.out' });
      gsap.from('.scene3d', { y: 60, opacity: 0, duration: 1.2, delay: 0.35, ease: 'expo.out' });

      /* 2. Signature : la fenêtre est inclinée et se redresse pendant qu'on fait défiler (liée au défilement). */
      gsap.fromTo(appli, { rotateX: ordi ? 24 : 10, scale: ordi ? 0.9 : 0.96 }, { rotateX: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: '.scene3d', start: 'top 92%', end: 'top 18%', scrub: 0.5 } });

      /* La séance se joue une fois dans la fenêtre du héros. */
      etat(appli, 0);
      const jeu = gsap.timeline({ delay: 1.4 });
      [1, 2, 3, 4].forEach((n, i) => jeu.call(() => etat(appli, n), null, i * 1.15));

      /* 3. La séance rejouée pas à pas, épinglée et liée au défilement (ordinateur). */
      if (ordi) {
        etat(copie, 1); marquer(1);
        ScrollTrigger.create({ trigger: '.seance-g', start: 'center center', end: '+=260%', pin: true, anticipatePin: 1,
          onUpdate: (s) => { const n = Math.min(4, 1 + Math.floor(s.progress * 4)); if (+copie.dataset.etat !== n) { etat(copie, n); marquer(n); } } });
      } else {
        /* Téléphone : chaque étape fait avancer la fenêtre quand on y arrive. */
        etat(copie, 1); marquer(1);
        pas.forEach((li) => ScrollTrigger.create({ trigger: li, start: 'top 80%', end: 'bottom 40%',
          onEnter: () => { etat(copie, +li.dataset.pas); marquer(+li.dataset.pas); },
          onEnterBack: () => { etat(copie, +li.dataset.pas); marquer(+li.dataset.pas); } }));
      }

      /* 4. Le reste se dévoile à son arrivée, depuis un état visible. */
      $$('[data-revele]').forEach((el) => gsap.from(el, { y: 24, opacity: 0.35, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
      ScrollTrigger.batch('[data-carte]', { start: 'top 90%', once: true,
        onEnter: (lot) => gsap.from(lot, { y: 28, opacity: 0.35, duration: 0.8, stagger: 0.08, ease: 'power3.out' }) });
      gsap.from('.mini-graph i', { scaleY: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.mini-graph', start: 'top 85%', once: true } });
      gsap.from('.mm', { x: 18, opacity: 0.35, duration: 0.6, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.mini-echelle', start: 'top 85%', once: true } });
      $$('[data-compte]').forEach((el) => {
        const fin = +el.dataset.compte; const o = { v: 0 };
        gsap.to(o, { v: fin, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: () => { el.textContent = Math.round(o.v); } });
      });

      return () => {
        ancres.forEach((a) => a.removeEventListener('click', aller));
        if (lenis) { gsap.ticker.remove(tic); lenis.destroy(); }
        titre.revert();
      };
    });
  }
}
