// Variante A2 · mouvement : anneaux (pause hors écran et au bouton), visite guidée dans l'écran fixe
// (signature : épinglée et liée au défilement sur ordinateur, au toucher ailleurs), révélations et compteurs.
(() => {
  'use strict';

  /* ---------- Anneaux de mots : rotation CSS ; arrêt hors écran, onglet caché ou bouton ---------- */
  const anneaux = document.querySelector('[data-anneaux]');
  const pauseAnneaux = document.querySelector('[data-anneaux-pause]');
  if (anneaux) {
    let horsEcran = false; let pause = false;
    const appliquer = () => anneaux.classList.toggle('arret', horsEcran || pause || document.hidden);
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => { horsEcran = !e[0].isIntersecting; appliquer(); }).observe(anneaux);
    document.addEventListener('visibilitychange', appliquer);
    if (pauseAnneaux) pauseAnneaux.addEventListener('click', () => {
      pause = !pause;
      pauseAnneaux.setAttribute('aria-pressed', String(pause));
      pauseAnneaux.querySelector('.vh').textContent = pause ? 'Relancer les anneaux' : 'Mettre les anneaux en pause';
      appliquer();
    });
  }

  /* ---------- Pile des couches (animation signature de B2) ---------- */
  const couches = document.getElementById('couches');
  const COUCHES = [
    ['Vos données et vos outils actuels', "Données isolées par organisation ; vos documents ne servent pas à d'autres clients. Pas de migration d'ERP."],
    ['Les neuf agents', "Reach, RAG, Normalisation, Comparateur, Analyse, Planification, Recommandations, Commandes, Communication : autorisés un à un, moteur privé possible."],
    ["L'assistant et la validation humaine", "Les agents préparent ; un courriel, un bon de commande ou une recommandation ne sort qu'après approbation."],
    ['Le cockpit', "Chaque total indique sa période et sa source ; sans données, l'écran affiche « non connecté »."],
  ];
  function choisirCouche(i, { marquer = true } = {}) {
    if (!couches) return;
    couches.dataset.actif = String(i);
    if (marquer) couches.setAttribute('data-choisi', '');
    couches.querySelectorAll('[data-couche]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.couche) === i)));
    couches.querySelectorAll('[data-plaque]').forEach((p) => p.classList.toggle('actif', Number(p.dataset.plaque) === i));
    couches.querySelector('[data-legende-num]').textContent = `Couche 0${i + 1} / 04`;
    couches.querySelector('[data-legende-titre]').textContent = COUCHES[i][0];
    couches.querySelector('[data-legende-texte]').textContent = COUCHES[i][1];
  }
  if (couches) {
    couches.addEventListener('click', (e) => { const b = e.target.closest('[data-couche]'); if (b) choisirCouche(Number(b.dataset.couche)); });
    window.pileCouches = { choisir: choisirCouche };
  }

  /* ---------- Visite guidée (animation signature) ---------- */
  const visite = document.getElementById('visite');
  const TEXTES = [
    'Le tableau de bord achats : budget, engagé, réalisé et économies, chacun avec sa période.',
    "La source est écrite sur l'écran : « Démonstration · jeu de test isolé », et les totaux viennent du journal des écritures.",
    "L'Assistant IA : une conversation, et le volet des neuf agents, autorisés un à un (3 sur 9 ici).",
    "La validation humaine : rien ne part sans approbation, et l'écran dit qu'aucun serveur IA n'est encore connecté.",
  ];
  const etat = { courant: 0 };
  function aller(i) {
    if (!visite) return;
    const n = Math.max(0, Math.min(3, i));
    etat.courant = n;
    visite.dataset.etape = String(n);
    visite.querySelectorAll('[data-aller]').forEach((b) => { if (Number(b.dataset.aller) === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    const t = visite.querySelector('[data-texte]');
    if (t) t.textContent = TEXTES[n];
  }
  if (visite) {
    visite.addEventListener('click', (e) => { const b = e.target.closest('[data-aller]'); if (b) aller(Number(b.dataset.aller)); });
    window.visiteGuidee = { aller, etat };
  }

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add({ normal: '(prefers-reduced-motion: no-preference)', reduit: '(prefers-reduced-motion: reduce)', ordi: '(min-width: 1100px)' }, (ctx) => {
    const { normal, ordi } = ctx.conditions;
    if (!normal) return;

    // Révélations : départ visible (opacité 0,35, +30 px), 1 s / 1,2 s, sortie exponentielle (référence mesurée).
    const aReveler = gsap.utils.toArray('[data-revele]').filter((el) => el.getBoundingClientRect().top > innerHeight * 0.92);
    gsap.set(aReveler, { opacity: 0.35, y: 30 });
    ScrollTrigger.batch(aReveler, {
      start: 'top 88%', once: true,
      onEnter: (lot) => {
        gsap.to(lot, { opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.06, overwrite: 'auto' });
        gsap.to(lot, { y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06, overwrite: 'auto' });
      },
    });

    gsap.utils.toArray('[data-compte]').forEach((el) => {
      const fin = Number(el.dataset.compte);
      if (!fin) return;
      const obj = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.fromTo(obj, { v: 0 }, { v: fin, duration: 1.4, ease: 'expo.out', onUpdate: () => { el.textContent = String(Math.round(obj.v)); } }) });
    });

    // Écran fixe : la section s'épingle ~2 écrans ; le défilement fait avancer la visite 01 → 04.
    if (ordi && visite) {
      let derniere = -1;
      ScrollTrigger.create({
        trigger: visite,
        start: 'top top+=' + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--entete')) || 72),
        end: '+=180%',
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          const i = Math.min(3, Math.floor(self.progress * 4 * 0.999));
          if (i !== derniere) { derniere = i; aller(i); }
        },
      });
    }
  });
})();
