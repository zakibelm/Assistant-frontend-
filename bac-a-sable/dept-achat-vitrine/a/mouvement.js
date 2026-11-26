// Variante A · mouvement : révélations au défilement (temporisées, comme la référence), lecture annotée
// épinglée sur ordinateur, compteurs. CSS natif pour l'entrée du premier écran et les effets liés au
// défilement (style.css, variante.css) ; GSAP seulement là où le natif ne suffit pas.
(() => {
  'use strict';

  /* ---------- Lecture annotée (animation signature) : fonctionne sans GSAP et sous mouvement réduit ---------- */
  const lecture = document.getElementById('lecture');
  const etat = { courant: 0, total: 4 };
  const annonce = lecture && lecture.querySelector('[data-annonce]');
  const titres = lecture ? [...lecture.querySelectorAll('.annotation strong')].map((s) => s.textContent) : [];

  function aller(i, { annoncer = true } = {}) {
    if (!lecture) return;
    const n = Math.max(0, Math.min(etat.total - 1, i));
    etat.courant = n;
    lecture.querySelectorAll('.annotation').forEach((b) => {
      if (Number(b.dataset.aller) === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    lecture.querySelectorAll('.pastille[data-aller]').forEach((p) => p.classList.toggle('actif', Number(p.dataset.aller) === n));
    lecture.querySelectorAll('[data-cadre]').forEach((c) => c.classList.toggle('actif', Number(c.dataset.cadre) === n));
    const compteur = lecture.querySelector('[data-compteur]');
    if (compteur) compteur.textContent = String(n + 1).padStart(2, '0');
    lecture.style.setProperty('--progres', String((n + 1) / etat.total));
    lecture.dataset.etape = String(n);
    if (annonce && annoncer) annonce.textContent = `Annotation ${n + 1} sur ${etat.total} : ${titres[n] || ''}`;
  }
  window.lectureAnnotee = { aller, etat };

  if (lecture) {
    lecture.addEventListener('click', (e) => {
      const cible = e.target.closest('[data-aller]');
      if (cible) { aller(Number(cible.dataset.aller)); return; }
      if (e.target.closest('[data-suivant]')) aller(etat.courant + 1);
      else if (e.target.closest('[data-precedent]')) aller(etat.courant - 1);
    });
    lecture.addEventListener('keydown', (e) => {
      if (!e.target.closest('.annotation')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); aller(etat.courant + 1); lecture.querySelector(`.annotation[data-aller="${etat.courant}"]`).focus(); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); aller(etat.courant - 1); lecture.querySelector(`.annotation[data-aller="${etat.courant}"]`).focus(); }
    });
    aller(0, { annoncer: false });
  }

  /* ---------- GSAP : absent (réseau) → la page reste complète et immobile ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const SORTIE = 'expo.out'; // ≈ cubic-bezier(0.16, 1, 0.3, 1), la courbe mesurée sur la référence

  const mm = gsap.matchMedia();
  mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 1100px)' }, (ctx) => {
    const { normal, ordi } = ctx.conditions;
    if (!normal) return; // mouvement réduit : tout est déjà à sa place, la lecture se commande aux boutons

    // Révélations : départ VISIBLE (opacité 0,35, 30 px plus bas), 1 s d'opacité, 1,2 s de déplacement.
    const aReveler = gsap.utils.toArray('[data-revele]').filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92);
    gsap.set(aReveler, { opacity: 0.35, y: 30 });
    ScrollTrigger.batch(aReveler, {
      start: 'top 88%',
      once: true,
      onEnter: (lot) => {
        gsap.to(lot, { opacity: 1, duration: 1, ease: SORTIE, stagger: 0.06, overwrite: 'auto' });
        gsap.to(lot, { y: 0, duration: 1.2, ease: SORTIE, stagger: 0.06, overwrite: 'auto' });
      },
    });

    // Compteurs des engagements : la valeur finale est dans le HTML ; on la fait rouler une fois.
    gsap.utils.toArray('[data-compte]').forEach((el) => {
      const fin = Number(el.dataset.compte);
      if (!fin) return;
      const obj = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 85%', once: true,
        onEnter: () => gsap.fromTo(obj, { v: 0 }, { v: fin, duration: 1.4, ease: SORTIE, onUpdate: () => { el.textContent = String(Math.round(obj.v)); } }),
      });
    });

    // Lecture annotée sur ordinateur : la section s'épingle ~1,5 écran ; l'avancée du défilement allume
    // les pastilles 01 → 04. Les boutons et les pastilles restent actifs (même état, sans défiler).
    if (ordi && lecture) {
      let derniere = -1;
      ScrollTrigger.create({
        trigger: lecture,
        start: 'top top+=' + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--entete')) || 72),
        end: '+=120%',
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          const i = Math.min(etat.total - 1, Math.floor(self.progress * etat.total * 0.999));
          if (i !== derniere) { derniere = i; aller(i, { annoncer: false }); }
        },
      });
    }
  });
})();
