/* Variante B « Le récit » : mouvement (GSAP 3.13, ScrollTrigger, SplitText, Lenis).
   Règles de l'atelier : seulement transform et opacity, mouvement réduit = changements instantanés, rien de caché sans JavaScript. */
{
  const entete = document.getElementById('entete');
  const plein = () => entete.classList.toggle('plein', window.scrollY > 40);
  window.addEventListener('scroll', plein, { passive: true });
  plein();

  const ok = window.gsap && window.ScrollTrigger && window.SplitText;
  if (ok) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const etape = $('#etape');
    const mm = gsap.matchMedia();

    /* Le schéma : cinq états, du cas posé à la réussite. Une timeline, une étiquette par état. */
    const schema = () => {
      const tl = gsap.timeline({ paused: true, defaults: { duration: 0.6, ease: 'power2.inOut' } });
      gsap.set(['#d-surl', '#d-coach', '#d-sp > g', '#d-echelle > g', '#d-ok'], { opacity: 0 });
      gsap.set(['#d-coach', '#d-ok'], { scale: 0.8, transformOrigin: '50% 50%' });
      gsap.set('#d-echelle > g', { y: 24 });
      gsap.set(['#p-doc', '#d-liens path', '#p-ok'], { strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 });
      tl.addLabel('e1')
        .to('#d-surl', { opacity: 1 })
        .to('#p-doc', { strokeDashoffset: 0, opacity: 1 }, '<')
        .to('#d-coach', { opacity: 1, scale: 1, ease: 'back.out(1.6)' }, '<0.25')
        .addLabel('e2')
        .to('#d-liens path', { strokeDashoffset: 0, opacity: 1, stagger: 0.1 })
        .to('#d-sp > g', { opacity: 1, stagger: 0.12 }, '<0.2')
        .addLabel('e3')
        .to(['#d-doc', '#d-surl'], { opacity: 0.35 })
        .to('#d-echelle > g', { opacity: 1, y: 0, stagger: 0.15, ease: 'power3.out' }, '<')
        .addLabel('e4')
        .to(['#d-doc', '#d-surl', '#p-doc', '#d-coach', '#d-liens', '#d-sp', '#d-echelle'], { opacity: 0.04 })
        .to('#d-ok', { opacity: 1, scale: 1, ease: 'back.out(1.5)' }, '<0.1')
        .to('#p-ok', { strokeDashoffset: 0, opacity: 1, duration: 0.5 }, '-=0.2')
        .addLabel('e5');
      return tl;
    };

    mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 900px)' }, (ctx) => {
      const { reduit, ordi } = ctx.conditions;
      const tl = schema();
      const aller = (n) => {
        etape.textContent = n + ' sur 5';
        if (reduit) tl.seek('e' + n); else tl.tweenTo('e' + n);
      };
      /* Chaque chapitre, à son arrivée au centre de l'écran, fait avancer le schéma. */
      const chapitres = () => $$('[data-etat]').forEach((ch) => ScrollTrigger.create({ trigger: ch, start: 'top 55%', end: 'bottom 55%',
        onEnter: () => aller(+ch.dataset.etat), onEnterBack: () => aller(+ch.dataset.etat) }));

      if (reduit) { chapitres(); return; } /* Mouvement réduit : texte plein, schéma qui change sans animation, pas de défilement fluide. */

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
      const sauter = (e) => {
        const cible = document.querySelector(e.currentTarget.getAttribute('href'));
        if (!cible || !lenis) return;
        e.preventDefault();
        lenis.scrollTo(cible, { offset: -72 });
      };
      ancres.forEach((a) => a.addEventListener('click', sauter));

      /* 1. Ouverture : le livre apparaît, le titre se compose ligne par ligne. */
      const titre = SplitText.create('#titre', { type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 0.85, stagger: 0.1, delay: 0.25, ease: 'power4.out' }) });
      gsap.from('#livre', { scale: 0.9, opacity: 0, duration: 1, ease: 'power3.out' });
      gsap.from('[data-entree]', { y: 16, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.55, ease: 'power3.out' });

      /* Le livre s'approche et s'efface pendant qu'on entre dans le récit. */
      gsap.timeline({ scrollTrigger: { trigger: '#ouverture', start: 'top top', end: 'bottom top', scrub: 0.6 } })
        .to('#livre', { scale: 1.35, opacity: 0, ease: 'none' })
        .to('#ouverture h1, #ouverture [data-entree]', { y: -50, opacity: 0, stagger: 0.04, ease: 'none' }, 0);
      chapitres(); /* après l'épinglage de l'ouverture, pour que les positions en tiennent compte */

      /* 2. Signature : le texte de chaque chapitre se remplit pendant la lecture. */
      const remplis = $$('[data-remplir]').map((p) => SplitText.create(p, { type: 'words' }));
      remplis.forEach((s) => gsap.fromTo(s.words, { opacity: 0.2 }, { opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: s.elements[0], start: ordi ? 'top 78%' : 'top 96%', end: ordi ? 'bottom 48%' : 'bottom 68%', scrub: true } }));
      $$('.chapitre').forEach((ch) => gsap.from($$('.k, .plus, .actions', ch), { y: 20, opacity: 0.35, duration: 0.7, stagger: 0.1, ease: 'power3.out',
        scrollTrigger: { trigger: ch, start: 'top 70%', once: true } }));

      /* 3. Le reste se dévoile à son arrivée (depuis un état visible) ; les chiffres roulent. */
      $$('[data-revele]').forEach((el) => gsap.from(el, { y: 28, opacity: 0.35, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
      ScrollTrigger.batch('[data-carte]', { start: 'top 90%', once: true,
        onEnter: (lot) => gsap.from(lot, { y: 24, opacity: 0.35, duration: 0.7, stagger: 0.06, ease: 'power3.out' }) });
      $$('[data-compte]').forEach((el) => {
        const fin = +el.dataset.compte; const o = { v: 0 };
        gsap.to(o, { v: fin, duration: 1.4, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          onUpdate: () => { el.textContent = Math.round(o.v); } });
      });

      return () => {
        ancres.forEach((a) => a.removeEventListener('click', sauter));
        if (lenis) { gsap.ticker.remove(tic); lenis.destroy(); }
        titre.revert();
        remplis.forEach((s) => s.revert());
      };
    });
  }
}
