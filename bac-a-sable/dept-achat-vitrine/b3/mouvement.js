// Variante B3 · mouvement : filtre des modules par état (signature : transition de vue native, les lignes
// se rangent), onglets du produit, révélations au défilement et compteurs (GSAP).
(() => {
  'use strict';
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Onglets Tableau de bord / Assistant IA (animation signature) ---------- */
  const onglets = [...document.querySelectorAll('.onglet[data-vue]')];
  function montrer(cle, { focus = false } = {}) {
    const changer = () => {
      onglets.forEach((o) => {
        const actif = o.dataset.vue === cle;
        o.setAttribute('aria-selected', String(actif));
        o.tabIndex = actif ? 0 : -1;
        if (actif && focus) o.focus();
      });
      document.querySelectorAll('.vue').forEach((v) => {
        const actif = v.id === `vue-${cle}`;
        v.hidden = !actif;
        v.classList.remove('joue');
        if (actif && !reduit.matches) { void v.offsetWidth; v.classList.add('joue'); }
      });
      document.getElementById('produit').dataset.vue = cle;
    };
    if (document.startViewTransition && !reduit.matches) { const t = document.startViewTransition(changer); t.ready.catch(() => {}); t.finished.catch(() => {}); } else changer();
  }
  onglets.forEach((o, i) => {
    o.addEventListener('click', () => { if (o.getAttribute('aria-selected') !== 'true') montrer(o.dataset.vue); });
    o.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      montrer(onglets[(i + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length].dataset.vue, { focus: true });
    });
  });
  window.ongletsProduit = { montrer };

  /* ---------- Filtre des modules par état (animation signature de B3) ---------- */
  const filtres = document.querySelector('.filtres');
  const modules = [...document.querySelectorAll('#modules [data-module]')];
  const NOMS = { tous: 'tous les modules', disponible: 'disponible', pilote: 'en pilote', 'a-venir': 'à venir' };
  function filtrer(cle) {
    const appliquer = () => {
      filtres.querySelectorAll('[data-filtre]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtre === cle)));
      modules.forEach((m) => { m.hidden = cle !== 'tous' && m.dataset.etat !== cle; });
      document.getElementById('modules').dataset.filtre = cle;
      const n = modules.filter((m) => !m.hidden).length;
      const a = document.querySelector('[data-filtre-annonce]');
      if (a) a.textContent = `${n} module${n > 1 ? 's' : ''} : ${NOMS[cle]}.`;
    };
    if (document.startViewTransition && !reduit.matches) {
      modules.forEach((m, i) => { m.style.viewTransitionName = `module-${i}`; });
      const t = document.startViewTransition(appliquer);
      t.ready.catch(() => {});
      t.finished.catch(() => {}).finally(() => modules.forEach((m) => { m.style.viewTransitionName = ''; }));
    } else appliquer();
  }
  if (filtres) {
    filtres.addEventListener('click', (e) => { const b = e.target.closest('[data-filtre]'); if (b && b.getAttribute('aria-pressed') !== 'true') filtrer(b.dataset.filtre); });
    window.filtreModules = { filtrer };
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduitMq: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    if (!ctx.conditions.normal) return;
    // Révélations douces : départ visible (opacité 0,35, +24 px), 1 s / 1,2 s, sortie exponentielle.
    const aReveler = gsap.utils.toArray('[data-revele]').filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92);
    gsap.set(aReveler, { opacity: 0.35, y: 24 });
    ScrollTrigger.batch(aReveler, {
      start: 'top 90%', once: true,
      onEnter: (lot) => {
        gsap.to(lot, { opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.06, overwrite: 'auto' });
        gsap.to(lot, { y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06, overwrite: 'auto' });
      },
    });
    // Premier passage sur le produit : les pastilles et annotations arrivent une à une.
    ScrollTrigger.create({ trigger: '#produit', start: 'top 70%', once: true, onEnter: () => { const v = document.querySelector('.vue:not([hidden])'); if (v) v.classList.add('joue'); } });
    gsap.utils.toArray('[data-compte]').forEach((el) => {
      const fin = Number(el.dataset.compte);
      const obj = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.fromTo(obj, { v: 0 }, { v: fin, duration: 1.4, ease: 'expo.out', onUpdate: () => { el.textContent = String(Math.round(obj.v)); } }) });
    });
  });
})();
