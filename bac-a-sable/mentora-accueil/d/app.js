/* Variante D « L'Atelier » : GSAP 3.13 (ScrollTrigger, SplitText) + Lenis.
   Règles de l'atelier : transform et opacity seulement, mouvement réduit = état final, rien de caché sans JavaScript. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* En-tête : crème dès qu'on quitte la bande. */
  const entete = $('#entete');
  const plein = () => entete.classList.toggle('plein', window.scrollY > 40);
  window.addEventListener('scroll', plein, { passive: true }); plein();

  /* Onglets d'une séance (accessibles au clavier). */
  const ongs = $$('.ong');
  const pans = $$('.pan');
  let actif = 0;
  let animerPanneau = null;
  const choisir = (i, focus) => {
    actif = (i + ongs.length) % ongs.length;
    ongs.forEach((o, k) => { const on = k === actif; o.classList.toggle('on', on); o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1; });
    pans.forEach((p, k) => { p.hidden = k !== actif; p.classList.toggle('on', k === actif); });
    if (focus) ongs[actif].focus();
    if (animerPanneau) animerPanneau(pans[actif]);
  };
  ongs.forEach((o, i) => {
    o.addEventListener('click', () => { arreterAuto(); choisir(i); });
    o.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); arreterAuto(); choisir(actif + 1, true); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); arreterAuto(); choisir(actif - 1, true); }
    });
  });
  let arreterAuto = () => {};
  choisir(0);

  const ok = window.gsap && window.ScrollTrigger && window.SplitText;
  if (ok) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 980px)' }, (ctx) => {
      const { reduit, ordi } = ctx.conditions;
      if (reduit) { animerPanneau = null; return; } /* Onglets instantanés, pas de défilement automatique. */

      let lenis = null;
      const tic = (t) => lenis && lenis.raf(t * 1000);
      if (ordi && window.Lenis) {
        lenis = new Lenis({ lerp: 0.09 });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(tic); gsap.ticker.lagSmoothing(0);
      }
      const ancres = $$('a[href^="#"]:not([data-acces])');
      const aller = (e) => { const c = document.querySelector(e.currentTarget.getAttribute('href')); if (!c || !lenis) return; e.preventDefault(); lenis.scrollTo(c, { offset: -84 }); };
      ancres.forEach((a) => a.addEventListener('click', aller));

      /* 1. Entrée : titre, texte, puis les cartes de l'application se posent l'une après l'autre. */
      const titre = SplitText.create('#titre', { type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (s) => gsap.from(s.lines, { yPercent: 105, duration: 0.9, stagger: 0.1, ease: 'expo.out' }) });
      gsap.from('[data-entree]', { y: 14, opacity: 0, duration: 0.8, stagger: 0.08, delay: 0.25, ease: 'power3.out' });
      gsap.from('.fen', { y: 40, opacity: 0, duration: 1, stagger: 0.18, delay: 0.5, ease: 'expo.out' });

      /* 2. Profondeur liée au défilement : les cartes se séparent légèrement (ordinateur). */
      if (ordi) {
        const prof = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
        prof.to('.fen-fil', { y: -20, ease: 'none' }, 0).to('.fen-plan', { y: -70, ease: 'none' }, 0).to('.fen-ok', { y: -120, ease: 'none' }, 0);
      }

      /* 3. Signature : les onglets avancent seuls une fois, barre de progression à l'appui ; un clic reprend la main. */
      animerPanneau = (p) => gsap.from(p.querySelectorAll(':scope > *, .ep, .es, .notes span, .doc i'), { y: 14, opacity: 0, duration: 0.5, stagger: 0.04, ease: 'power3.out' });
      let tour = null;
      const lancer = () => {
        if (tour) return;
        tour = gsap.timeline({ onComplete: () => { tour = null; } });
        ongs.forEach((o, i) => {
          tour.call(() => choisir(i));
          tour.fromTo($('.barre i', o), { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none' });
          tour.set($('.barre i', o), { scaleX: 0 });
        });
      };
      arreterAuto = () => { if (tour) { tour.kill(); tour = null; } gsap.set('.barre i', { scaleX: 0 }); document.querySelector('.onglets').classList.add('manuel'); arreterAuto = () => {}; };
      const declencheur = ScrollTrigger.create({ trigger: '.onglets-g', start: 'top 70%', once: true, onEnter: lancer });

      /* 4. Le reste se dévoile depuis un état visible. */
      $$('[data-revele]').forEach((el) => gsap.from(el, { y: 24, opacity: 0.35, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
      ScrollTrigger.batch('[data-carte]', { start: 'top 90%', once: true, onEnter: (lot) => gsap.from(lot, { y: 26, opacity: 0.35, duration: 0.8, stagger: 0.08, ease: 'power3.out' }) });
      ScrollTrigger.batch('[data-ligne]', { start: 'top 88%', once: true, onEnter: (lot) => gsap.from(lot, { x: -16, opacity: 0.35, duration: 0.7, stagger: 0.1, ease: 'power3.out' }) });
      gsap.from('.graph i', { scaleY: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.graph', start: 'top 85%', once: true } });
      $$('[data-compte]').forEach((el) => {
        const fin = +el.dataset.compte; const o = { v: 0 };
        gsap.to(o, { v: fin, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => { el.textContent = Math.round(o.v); } });
      });

      return () => {
        ancres.forEach((a) => a.removeEventListener('click', aller));
        if (lenis) { gsap.ticker.remove(tic); lenis.destroy(); }
        if (tour) tour.kill();
        declencheur.kill();
        titre.revert();
        animerPanneau = null;
      };
    });
  }
}
