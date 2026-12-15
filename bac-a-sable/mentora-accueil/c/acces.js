document.getElementById('annee').textContent = new Date().getFullYear();
(function () {
  const dlg = document.getElementById('acces');
  const form = document.getElementById('formAcces');
  const msg = document.getElementById('accesMsg');
  const envoi = document.getElementById('accesEnvoi');
  const formWrap = document.getElementById('accesForm');
  const ok = document.getElementById('accesOk');
  let declencheur = null;
  function ouvrir(e) {
    if (e) e.preventDefault();
    declencheur = e && e.currentTarget;
    formWrap.hidden = false; ok.hidden = true; msg.textContent = ''; msg.className = 'msg'; envoi.disabled = false;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    document.getElementById('fNom').focus();
  }
  function fermer() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
  document.querySelectorAll('[data-acces]').forEach(a => a.addEventListener('click', ouvrir));
  if (location.hash === '#acces') window.addEventListener('load', () => ouvrir(null));
  document.getElementById('accesFermer').addEventListener('click', fermer);
  document.getElementById('accesOkFermer').addEventListener('click', fermer);
  dlg.addEventListener('click', e => { if (e.target === dlg) fermer(); });
  dlg.addEventListener('close', () => {
    if (declencheur && declencheur.focus) declencheur.focus();
    if (location.hash === '#acces') history.replaceState(null, '', location.pathname + location.search);
  });
  const CHAMPS = 'Indiquez votre nom, un courriel valide et votre école, cabinet ou entreprise.';
  const RESEAU = 'Le service ne répond pas. Réessayez dans quelques minutes.';
  const erreur = t => { msg.className = 'msg err'; msg.textContent = t; envoi.disabled = false; };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    const nom = (d.name || '').trim(), courriel = (d.email || '').trim(), ecole = (d.company || '').trim();
    if (nom.length < 2 || ecole.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(courriel)) { erreur(CHAMPS); return; }
    envoi.disabled = true; msg.className = 'msg'; msg.textContent = 'Envoi…';
    try {
      const r = await fetch('/api/access-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nom, email: courriel, company: ecole, lang: 'fr', website: d.website || '' }) });
      if (r.status === 429) { erreur('Trop de demandes en peu de temps. Réessayez dans une heure.'); return; }
      if (r.status === 400) { erreur(CHAMPS); return; }
      if (!r.ok) { erreur(RESEAU); return; }
      formWrap.hidden = true; ok.hidden = false; ok.querySelector('button').focus();
    } catch (err) { erreur(RESEAU); }
  });
})();
/* Visiteur déjà connecté : « Se connecter » mène au Studio */
(function () {
  if (!window.fetch) return;
  fetch('/api/auth/local/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then(r => { if (r.status !== 200) return; document.querySelectorAll('[data-auth]').forEach(a => { a.setAttribute('href', '/'); a.textContent = 'Ouvrir le Studio'; }); })
    .catch(() => {});
})();
