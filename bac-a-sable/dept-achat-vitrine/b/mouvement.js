// Variante B · mouvement : le cockpit qui se justifie (signature), le sélecteur d'écrans (transition de
// vue native), les révélations au défilement (GSAP, temporisées comme la référence) et les compteurs.
(() => {
  'use strict';
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const SORTIE_CSS = (t) => 1 - Math.pow(2, -10 * t); // ≈ cubic-bezier(0.16, 1, 0.3, 1)
  const format = (v) => `${Math.round(v).toLocaleString('fr-CA').replace(/\s/g, ' ')},00 $`;

  /* ---------- Signature : on touche un chiffre, ses écritures arrivent une à une et la somme roule
     jusqu'au total affiché. Sous mouvement réduit : même source, même total, sans déplacement. ---------- */
  const cockpit = document.getElementById('cockpit');
  if (cockpit) {
    const annonce = cockpit.querySelector('[data-annonce]');
    let jeton = 0;
    const ouvrir = (bouton, { animer = true } = {}) => {
      const cle = bouton.dataset.kpi;
      const source = cockpit.querySelector(`[data-source="${cle}"]`);
      cockpit.querySelectorAll('.kpi').forEach((b) => b.setAttribute('aria-expanded', String(b === bouton)));
      cockpit.querySelectorAll('[data-source]').forEach((s) => { s.hidden = s !== source; s.classList.remove('joue', 'verifie'); });
      cockpit.dataset.ouvert = cle;
      const somme = source.querySelector('[data-somme]');
      const total = Number(source.dataset.total || 0);
      const moi = ++jeton;
      const finir = () => {
        if (moi !== jeton) return;
        if (somme) somme.textContent = format(total);
        source.classList.add('verifie');
        cockpit.dataset.verifie = cle;
      };
      cockpit.dataset.verifie = '';
      if (annonce) {
        const nom = bouton.querySelector('.kpi-nom').textContent;
        annonce.textContent = total ? `${nom} : source affichée, ${source.querySelectorAll('.ecritures li').length} lignes, total recalculé ${format(total)}, égal au total affiché.` : `${nom} : module non connecté, aucune donnée inventée.`;
      }
      if (!animer || reduit.matches || !somme || !total) { finir(); return; }
      void source.offsetWidth;
      source.classList.add('joue');
      const lignes = source.querySelectorAll('.ecritures li').length;
      const duree = 380 + lignes * 90 + 260;
      const t0 = performance.now();
      const pas = (t) => {
        if (moi !== jeton) return;
        const p = Math.min(1, (t - t0) / duree);
        somme.textContent = format(total * SORTIE_CSS(p));
        if (p < 1) requestAnimationFrame(pas); else finir();
      };
      requestAnimationFrame(pas);
    };
    cockpit.addEventListener('click', (e) => {
      const b = e.target.closest('.kpi');
      if (b) ouvrir(b);
    });
    const initial = cockpit.querySelector('.kpi[aria-expanded="true"]');
    if (initial) ouvrir(initial, { animer: false });
    window.cockpitDemo = { ouvrir };
  }

  /* ---------- Sélecteur d'écrans réels : transition de vue native, repli instantané ---------- */
  const selecteur = document.querySelector('.selecteur');
  if (selecteur) {
    selecteur.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ecran]');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      const changer = () => {
        selecteur.querySelectorAll('[data-ecran]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        document.querySelectorAll('[data-ecran-contenu]').forEach((f) => { f.hidden = f.dataset.ecranContenu !== b.dataset.ecran; });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      };
      if (document.startViewTransition && !reduit.matches) document.startViewTransition(changer); else changer();
    });
  }

  /* ---------- GSAP : révélations et compteurs (absent → page complète et immobile) ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduitMq: '(prefers-reduced-motion: reduce)' }, (ctx) => {
    if (!ctx.conditions.normal) return;
    const aReveler = gsap.utils.toArray('[data-revele]').filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92);
    gsap.set(aReveler, { opacity: 0.35, y: 30 });
    ScrollTrigger.batch(aReveler, {
      start: 'top 88%',
      once: true,
      onEnter: (lot) => {
        gsap.to(lot, { opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.06, overwrite: 'auto' });
        gsap.to(lot, { y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06, overwrite: 'auto' });
      },
    });
    gsap.utils.toArray('[data-compte]').forEach((el) => {
      const fin = Number(el.dataset.compte);
      if (!fin) return;
      const obj = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 85%', once: true,
        onEnter: () => gsap.fromTo(obj, { v: 0 }, { v: fin, duration: 1.4, ease: 'expo.out', onUpdate: () => { el.textContent = String(Math.round(obj.v)); } }),
      });
    });
  });
})();
