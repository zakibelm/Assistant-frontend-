// MODE DÉMONSTRATION DU BAC À SABLE — n'entre jamais dans la livraison.
// Chargé seulement par vite.demo.config.ts, avant src/main.tsx. Remplace les appels /api par les
// réponses figées capturées sur le vrai serveur (demo/reponses.json) et simule la session, pour que
// la variante se manipule sans serveur (page publiée, téléphone).
import reponses from './reponses.json';

type Corps = unknown;

// Sur claude.ai, la page publiée tourne dans un cadre isolé sans « allow-same-origin » :
// lire localStorage ou sessionStorage y lève une erreur. On les remplace alors par un
// stockage en mémoire (perdu au rechargement), pour que l'application reste utilisable.
function stockageEnMemoire(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k: string) => (m.has(k) ? (m.get(k) as string) : null),
    key: (i: number) => Array.from(m.keys())[i] ?? null,
    removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
  };
}
for (const nom of ['localStorage', 'sessionStorage'] as const) {
  try { window[nom].getItem('dept-achat.demo.test'); }
  catch { Object.defineProperty(window, nom, { value: stockageEnMemoire(), configurable: true }); }
}
const CLE_SESSION = 'dept-achat.demo.session';
const COMPTE = { courriel: 'atelier@example.test', motDePasse: 'Atelier-Test-2026!' };

function lireSession(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === 'deconnecte') {
      sessionStorage.setItem(CLE_SESSION, '0');
      return false;
    }
    return sessionStorage.getItem(CLE_SESSION) !== '0';
  } catch {
    return true;
  }
}
let session = lireSession();
function ecrireSession(v: boolean) {
  session = v;
  try { sessionStorage.setItem(CLE_SESSION, v ? '1' : '0'); } catch { /* stockage indisponible */ }
}

function json(statut: number, corps: Corps): Response {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
const attendre = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

const fetchOriginal = window.fetch.bind(window);
window.fetch = async (entree: RequestInfo | URL, init: RequestInit = {}) => {
  // Sur claude.ai la page tourne dans un cadre « about:srcdoc » : une adresse relative
  // ne peut pas y être résolue, donc on lit le chemin sans dépendre de location.
  const brut = typeof entree === 'string' ? entree : entree instanceof URL ? entree.href : entree.url;
  let pathname: string;
  try { pathname = new URL(brut, window.location.href).pathname; } catch { pathname = brut.split(/[?#]/)[0]; }
  const i = pathname.indexOf('/api/');
  if (i < 0) return fetchOriginal(entree, init);
  const chemin = pathname.slice(i);
  const requete = new URLSearchParams(brut.includes('?') ? brut.split('?')[1].split('#')[0] : '');
  const methode = (init.method || 'GET').toUpperCase();
  await attendre(140); // latence réaliste : les états de chargement restent visibles

  if (chemin === '/api/auth/me') return session ? json(200, reponses.me) : json(401, reponses.nonAuthentifie);
  if (chemin === '/api/auth/login' && methode === 'POST') {
    let corps: { email?: string; password?: string } = {};
    try { corps = JSON.parse(String(init.body || '{}')); } catch { /* corps illisible */ }
    if (corps.email === COMPTE.courriel && corps.password === COMPTE.motDePasse) {
      ecrireSession(true);
      return json(200, reponses.login);
    }
    return json(401, reponses.identifiantsInvalides);
  }
  if (!session) return json(401, reponses.nonAuthentifie);
  if (chemin === '/api/auth/logout') { ecrireSession(false); return json(200, reponses.deconnexion); }
  if (chemin === '/api/finance/overview') {
    const mois = requete.get('months') || '6';
    const categorie = requete.get('category') || 'all';
    const r = (reponses.apercus as Record<string, Corps>)[`${mois}|${categorie}`];
    return r ? json(200, r) : json(200, (reponses.apercus as Record<string, Corps>)[`${mois}|all`]);
  }
  if (chemin === '/api/orchestrator/requests' && methode === 'POST') {
    // Corps exact du serveur ; seuls l'identifiant (unique par demande) et le statut des agents
    // (calculé par le serveur à partir des agents éligibles) sont recalculés comme il le fait.
    let demande: { eligibleAgentIds?: string[] } = {};
    try { demande = JSON.parse(String(init.body || '{}')); } catch { /* corps illisible */ }
    const tous = ['reach', 'rag_documents', 'normalisation', 'comparateur', 'analyse', 'planification', 'recommandations', 'commandes', 'communication'];
    const eligibles = new Set(demande.eligibleAgentIds || []);
    const agentStatuses = Object.fromEntries(tous.map((id) => [id, eligibles.has(id) ? 'non_connecte' : 'desactive']));
    return json(reponses.orchestrateur.statut, {
      ...reponses.orchestrateur.corps,
      requestId: `srv-demo-${Date.now()}`,
      agentStatuses,
    });
  }
  if (chemin.startsWith('/api/finance/')) {
    return json(403, { error: { code: 'DEMO_HORS_LIGNE', message: 'Page de démonstration hors ligne : enregistrer ou supprimer une écriture demande le serveur.' } });
  }
  return json(404, { error: { code: 'NOT_FOUND', message: 'Ressource introuvable.' } });
};

// Bandeau de démonstration : hors de l'application (#root), toujours visible en haut.
function bandeau() {
  if (document.getElementById('demo-bandeau')) return;
  const b = document.createElement('header'); // rôle « note » : pas de second repère « banner »
  b.id = 'demo-bandeau';
  b.setAttribute('role', 'note');
  b.innerHTML = '<span><strong>Démo hors ligne</strong> · bac à sable · réponses figées du vrai serveur, session simulée</span>'
    + '<button type="button" id="demo-remplir">Remplir le compte de démo</button>';
  document.body.prepend(b);
  const remplir = b.querySelector<HTMLButtonElement>('#demo-remplir')!;
  const majBouton = () => { remplir.hidden = !document.getElementById('login-email'); };
  new MutationObserver(majBouton).observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
  majBouton();
  remplir.addEventListener('click', () => {
    const poser = (id: string, v: string) => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (!el) return;
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    poser('login-email', COMPTE.courriel);
    poser('login-password', COMPTE.motDePasse);
    (document.getElementById('login-password') as HTMLInputElement | null)?.focus();
  });
  const style = document.createElement('style');
  style.textContent = `#demo-bandeau{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 12px;padding:6px 16px;background:#17152e;color:#eeebff;font:13px/1.4 "DM Sans",system-ui,sans-serif;text-align:center}
#demo-bandeau strong{color:#fff}
#demo-bandeau button{font:inherit;font-weight:600;color:#17152e;background:#eeebff;border:0;border-radius:999px;padding:6px 12px;min-height:32px;cursor:pointer;touch-action:manipulation}
#demo-bandeau button:focus-visible{outline:2px solid #b9b0ff;outline-offset:2px}
#demo-bandeau button[hidden]{display:none}`;
  document.head.append(style);
  const mesurer = () => document.documentElement.style.setProperty('--hauteur-demo', `${b.offsetHeight}px`);
  mesurer();
  new ResizeObserver(mesurer).observe(b);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bandeau);
else bandeau();
