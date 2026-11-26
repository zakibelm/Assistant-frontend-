// Dept achat · vitrine · comportements communs : menu, bandeaux, formulaire.
// Aucune requête réseau, aucun alert() : la demande est préparée, pas transmise (cahier § 3.8).
(() => {
  'use strict';
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Menu mobile (popover natif) : se referme quand on choisit une ancre ---------- */
  const menu = document.getElementById('menu-mobile');
  if (menu && typeof menu.hidePopover === 'function') {
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.hidePopover(); });
  }

  /* ---------- Ancres : défilement doux en JavaScript (pas de scroll-behavior global, qui ralentit aussi
     les défilements programmés), direct sous mouvement réduit ; le focus suit la section. ---------- */
  document.addEventListener('click', (e) => {
    const lien = e.target.closest('a[href^="#"]');
    if (!lien || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    const id = decodeURIComponent(lien.getAttribute('href').slice(1));
    const cible = id && document.getElementById(id);
    if (!cible) return;
    e.preventDefault();
    cible.scrollIntoView({ behavior: reduit.matches ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', `#${id}`);
    if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1');
    cible.focus({ preventScroll: true });
  });

  /* ---------- Menu : la section où l'on est est surlignée (aria-current) ---------- */
  const blocs = [...document.querySelectorAll('[data-bloc]')];
  const liens = [...document.querySelectorAll('[data-nav] a[href^="#"]')];
  const activer = (bloc) => {
    const ids = (bloc.dataset.lien || bloc.id).split(' ');
    liens.forEach((l) => {
      const actif = ids.includes(l.getAttribute('href').slice(1));
      if (actif) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
    });
    document.documentElement.dataset.section = bloc.id;
  };
  if (blocs.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entrees) => {
      entrees.filter((e) => e.isIntersecting).forEach((e) => activer(e.target));
    }, { rootMargin: '-40% 0px -55% 0px' });
    blocs.forEach((b) => io.observe(b));
    activer(blocs[0]);
  }

  /* ---------- Bandeaux : 30 px/s au repos, accélérés par le défilement, arrêtés hors écran ----------
     Spécification mesurée sur la référence (fiche 2) : vitesse ≈ 30 px/s, un coup de molette de 400 px
     ajoute ≈ 116 px en ≈ 250 ms, bords en fondu sur 8 %. Réécrit ici : transform seulement, pause par
     bouton, au survol et au focus, arrêt hors écran et onglet caché, figé sous mouvement réduit. */
  const bandeaux = [...document.querySelectorAll('[data-bandeau]')].map((el) => {
    const piste = el.querySelector('.bandeau-piste');
    const jeu = piste && piste.querySelector('.bandeau-jeu');
    const bouton = el.querySelector('[data-bandeau-pause]');
    const b = { el, piste, jeu, bouton, x: 0, sens: Number(el.dataset.sens || -1), largeur: 0, visible: false, survol: false, pause: false, enAttente: 0 };
    if (bouton) {
      bouton.addEventListener('click', () => {
        b.pause = !b.pause;
        bouton.setAttribute('aria-pressed', String(b.pause));
        bouton.querySelector('.vh').textContent = b.pause ? 'Relancer le bandeau' : 'Mettre le bandeau en pause';
      });
    }
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') b.survol = true; });
    el.addEventListener('pointerleave', () => { b.survol = false; });
    el.addEventListener('focusin', () => { b.survol = true; });
    el.addEventListener('focusout', () => { b.survol = false; });
    return b;
  }).filter((b) => b.piste && b.jeu);

  const mesurer = () => bandeaux.forEach((b) => { b.largeur = b.jeu.getBoundingClientRect().width; });
  mesurer();
  addEventListener('resize', mesurer, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurer);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entrees) => entrees.forEach((en) => {
      const b = bandeaux.find((x) => x.el === en.target);
      if (b) b.visible = en.isIntersecting;
    }), { rootMargin: '64px 0px' });
    bandeaux.forEach((b) => io.observe(b.el));
  } else {
    bandeaux.forEach((b) => { b.visible = true; });
  }

  let dernierY = scrollY;
  addEventListener('scroll', () => {
    const delta = Math.abs(scrollY - dernierY);
    dernierY = scrollY;
    if (reduit.matches) return;
    // ≈ 0,29 px de bandeau par pixel défilé (116 / 400), consommés en ≈ 250 ms.
    bandeaux.forEach((b) => { if (b.visible && !b.pause) b.enAttente = Math.min(b.enAttente + delta * 0.29, 600); });
  }, { passive: true });

  let t0 = 0;
  const boucle = (t) => {
    const dt = t0 ? Math.min((t - t0) / 1000, 0.05) : 0;
    t0 = t;
    if (!reduit.matches && !document.hidden) {
      for (const b of bandeaux) {
        if (!b.visible || b.pause || b.survol || !b.largeur) continue;
        const surplus = b.enAttente * (1 - Math.exp(-dt / 0.085));
        b.enAttente -= surplus;
        b.x += b.sens * (30 * dt + surplus);
        if (b.x <= -b.largeur) b.x += b.largeur;
        if (b.x > 0) b.x -= b.largeur;
        b.piste.style.transform = `translate3d(${b.x.toFixed(2)}px, 0, 0)`;
      }
    }
    requestAnimationFrame(boucle);
  };
  if (bandeaux.length) {
    // Le bandeau « vers la droite » commence décalé pour ne pas montrer de vide.
    bandeaux.forEach((b) => { if (b.sens > 0) { b.x = -b.largeur / 2; } });
    requestAnimationFrame(boucle);
  }
  reduit.addEventListener('change', () => { if (reduit.matches) bandeaux.forEach((b) => { b.x = 0; b.piste.style.transform = ''; }); });

  /* ---------- Formulaire de demande ---------- */
  const form = document.getElementById('form-demande');
  const statut = document.getElementById('demande-statut');
  if (form && statut) {
    const note = form.querySelector('[data-sans-js]');
    if (note) note.remove();
    const libelles = { nom: 'votre nom', courriel: 'votre courriel professionnel', organisation: 'votre organisation', taille: 'la taille du service achats' };
    const obligatoires = ['nom', 'courriel', 'organisation', 'taille'];
    const courrielValide = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const echapper = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    const montrer = (ton, html) => {
      statut.removeAttribute('data-ton');
      void statut.offsetWidth; // relance l'animation d'apparition du message
      statut.dataset.ton = ton;
      statut.innerHTML = html;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const champ = (n) => form.elements[n];
      obligatoires.forEach((n) => champ(n).removeAttribute('aria-invalid'));
      champ('courriel').removeAttribute('aria-describedby');

      const manquants = obligatoires.filter((n) => !String(champ(n).value || '').trim());
      if (manquants.length) {
        manquants.forEach((n) => champ(n).setAttribute('aria-invalid', 'true'));
        montrer('erreur', `Il manque : ${manquants.map((n) => libelles[n]).join(', ')}.`);
        champ(manquants[0]).focus();
        return;
      }
      if (!courrielValide(champ('courriel').value.trim())) {
        champ('courriel').setAttribute('aria-invalid', 'true');
        champ('courriel').setAttribute('aria-describedby', 'demande-statut');
        montrer('erreur', 'Ce courriel ne semble pas valide. Exemple : prenom.nom@organisation.ca');
        champ('courriel').focus();
        return;
      }
      const type = form.querySelector('[name="type"]:checked');
      const taille = champ('taille');
      const resume = [
        ['Demande', type && type.value === 'pilote' ? 'Devenir pilote' : 'Une démonstration'],
        ['Nom', champ('nom').value.trim()],
        ['Courriel', champ('courriel').value.trim()],
        ['Organisation', champ('organisation').value.trim()],
        ['Service achats', taille.options[taille.selectedIndex].text],
      ];
      const message = champ('message').value.trim();
      if (message) resume.push(['Message', message.length > 140 ? `${message.slice(0, 140)}…` : message]);
      montrer('succes', `<strong>Demande préparée.</strong> Elle n'est pas encore transmise : la réception en ligne sera branchée avant la mise en ligne.<dl>${resume.map(([k, v]) => `<dt>${k}</dt><dd>${echapper(v)}</dd>`).join('')}</dl>`);
    });
  }
})();
