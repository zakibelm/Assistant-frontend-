/* Variante A « La séance » : mouvement (GSAP 3.13, ScrollTrigger, SplitText, Lenis).
   Règles de l'atelier : seulement transform et opacity, mouvement réduit = état final, rien de caché sans JavaScript. */
{
  const ok = window.gsap && window.ScrollTrigger && window.SplitText;
  if (ok) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const seance = $('#seance');
    const sp = $$('[data-sp]', seance);
    const chemins = $$('.reseau path', seance);
    const barres = $$('.progression b');
    const mm = gsap.matchMedia();

    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 900px)' }, (ctx) => {
      const { reduit, ordi } = ctx.conditions;

      if (reduit) {
        /* État final direct : la séance complète, les spécialistes actifs, la progression pleine. */
        sp.forEach((n) => n.classList.add('on'));
        gsap.set(barres, { scaleX: 1 });
        $('#rejouer').hidden = true;
        return;
      }

      /* Défilement fluide, ordinateur seulement. */
      let lenis = null;
      const tic = (t) => lenis && lenis.raf(t * 1000);
      if (ordi && window.Lenis) {
        lenis = new Lenis({ lerp: 0.1 });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(tic);
        gsap.ticker.lagSmoothing(0);
      }
      const ancres = $$('a[href^="#"]:not([data-acces])');
      const aller = (e) => {
        const cible = document.querySelector(e.currentTarget.getAttribute('href'));
        if (!cible || !lenis) return;
        e.preventDefault();
        lenis.scrollTo(cible, { offset: -84 });
      };
      ancres.forEach((a) => a.addEventListener('click', aller));

      /* 1. Entrée du premier écran : titre ligne par ligne, puis le reste, en moins de 1,2 s. */
      const titre = SplitText.create('#titre', { type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 0.8, stagger: 0.09, ease: 'power4.out' }) });
      gsap.from('[data-entree]', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.25, ease: 'power3.out' });
      gsap.from('header .nav', { y: -16, opacity: 0, duration: 0.6, ease: 'power2.out' });

      /* 2. Signature : une séance qui se déroule une fois (question, répartition, enseignement, sources). */
      const echelle = $$('.echelle span', seance);
      const seanceTl = gsap.timeline({ delay: 0.7, defaults: { ease: 'power3.out' } });
      seanceTl
        .from(seance, { y: 24, opacity: 0, duration: 0.8 })
        .from('[data-s="q"]', { y: 14, opacity: 0, duration: 0.5 }, '-=0.3')
        .from('.noeud.coach', { scale: 0.85, opacity: 0, duration: 0.45 }, '+=0.15')
        .fromTo(chemins, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, stagger: 0.12, ease: 'power2.inOut' })
        .from(sp, { y: 8, opacity: 0, duration: 0.35, stagger: 0.1 }, '<0.2')
        .add(() => sp[0].classList.add('on'))
        .add(() => sp[1].classList.add('on'), '+=0.1')
        .add(() => sp[2].classList.add('on'), '+=0.1')
        .from('[data-s="a"]', { y: 16, opacity: 0, duration: 0.55 }, '+=0.15')
        .from(echelle, { opacity: 0.25, duration: 0.3, stagger: 0.35, ease: 'none' }, '<0.1')
        .from('[data-s="t"]', { opacity: 0, y: 6, duration: 0.6 }, '<0.5')
        .from('[data-s="c"]', { scale: 0.8, opacity: 0, duration: 0.35, stagger: 0.12, ease: 'back.out(2)' });
      const rejouer = () => { sp.forEach((n) => n.classList.remove('on')); seanceTl.restart(true); };
      $('#rejouer').addEventListener('click', rejouer);

      /* Compteurs qui roulent à leur arrivée. */
      $$('[data-compte]').forEach((el) => {
        const fin = +el.dataset.compte; const o = { v: 0 };
        gsap.to(o, { v: fin, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          onUpdate: () => { el.textContent = Math.round(o.v); } });
      });

      /* 3. Sections dévoilées à leur arrivée (depuis un état visible). */
      $$('[data-revele]').forEach((el) => gsap.from(el, { y: 28, opacity: 0.35, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
      ScrollTrigger.batch('[data-carte]', { start: 'top 90%', once: true,
        onEnter: (lot) => gsap.from(lot, { y: 26, opacity: 0.35, duration: 0.7, stagger: 0.07, ease: 'power3.out' }) });

      /* 4. Le parcours : piste horizontale épinglée et liée au défilement (ordinateur). */
      if (ordi) {
        const piste = $('#piste');
        const distance = () => Math.max(0, piste.scrollWidth - window.innerWidth);
        const horizontal = gsap.to(piste, { x: () => -distance(), ease: 'none',
          scrollTrigger: { trigger: '#epingle', start: 'center center', end: () => '+=' + distance(), pin: true, scrub: 0.6,
            invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: (self) => barres.forEach((b, i) => gsap.set(b, { scaleX: gsap.utils.clamp(0, 1, self.progress * 4.6 - i * 0.9) })) } });
        const scenes = $$('.scene');
        const quand = (scene, anim) => anim(gsap.timeline({ scrollTrigger: { trigger: scene, containerAnimation: horizontal, start: 'left 72%', toggleActions: 'play none none reverse' } }));
        quand(scenes[0], (tl) => tl.from($$('.ligne', scenes[0]), { scaleX: 0, transformOrigin: 'left', duration: 0.5, stagger: 0.05 }));
        quand(scenes[1], (tl) => tl.from($$('[data-surligne]', scenes[1]), { scaleX: 0, transformOrigin: 'left', duration: 0.5, stagger: 0.15 })
          .from($$('.note', scenes[1]), { x: 16, opacity: 0, duration: 0.45, stagger: 0.18 }, '-=0.2'));
        quand(scenes[2], (tl) => tl.from($$('.sp', scenes[2]), { scale: 0.92, opacity: 0.35, duration: 0.4, stagger: 0.04 })
          .from($('.coach-c', scenes[2]), { y: 10, opacity: 0, duration: 0.4 }));
        quand(scenes[3], (tl) => tl.from($$('.marche > div', scenes[3]), { x: 24, opacity: 0, duration: 0.45, stagger: 0.18 }));
        quand(scenes[4], (tl) => tl.from($('.rond', scenes[4]), { scale: 0.6, opacity: 0, duration: 0.6, ease: 'back.out(1.8)' })
          .from($('.rond path', scenes[4]), { strokeDasharray: 30, strokeDashoffset: 30, duration: 0.5 }, '-=0.2'));
      }

      return () => {
        ancres.forEach((a) => a.removeEventListener('click', aller));
        $('#rejouer').removeEventListener('click', rejouer);
        if (lenis) { gsap.ticker.remove(tic); lenis.destroy(); }
        titre.revert();
      };
    });
  }
}
