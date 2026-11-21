// Version de DÉMONSTRATION statique (build `npm run build:demo`, mode Vite « demo ») :
// toutes les requêtes /api/* sont simulées dans le navigateur, sans aucun appel réseau.
// Ce module n'existe pas dans le build normal (import dynamique dans une branche éliminée).
// Les réponses imitent la forme de celles du serveur FastAPI pour que la logique de l'application
// (routage, exécution des spécialistes, synthèse, budgets, dossiers) tourne telle quelle.
import { AGENTS_DEF } from "../utils/agentsConfig";

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });
const reponseModele = (content: string) => json({ choices: [{ message: { role: "assistant", content }, finish_reason: "stop" }] });

const UTILISATEUR = { id: "1", email: "demo@z12.example", name: "Camille Démo", is_admin: true };

type Plan = { type: string; agents: string[]; reason: string; priority: string; synthesis_needed: boolean; estimated_seconds: number };
function planPour(q: string): Plan {
  const m = q.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (/subvention|aide|grant|credit/.test(m))
    return { type: "parallel", agents: ["SubventionsAgent", "TaxAgent", "CashFlowAgent"], priority: "normal", synthesis_needed: true, estimated_seconds: 20,
      reason: "Programmes d'aide, crédits d'impôt et effet sur la trésorerie, en parallèle" };
  if (/acquisition|evaluer|valoris/.test(m))
    return { type: "sequential", agents: ["OCRAgent", "FinancialAgent", "InvestmentAgent"], priority: "high", synthesis_needed: true, estimated_seconds: 30,
      reason: "Extraction des états, BAIIA normalisé, puis valorisation" };
  if (/loi 25|conformite|vie privee/.test(m))
    return { type: "parallel", agents: ["ComplianceAgent", "AuditAgent"], priority: "normal", synthesis_needed: true, estimated_seconds: 15,
      reason: "Obligations Loi 25 et contrôles internes" };
  if (/diagnostic|analyse|ratio/.test(m))
    return { type: "parallel", agents: ["FinancialAgent", "CashFlowAgent", "TaxAgent", "AuditAgent"], priority: "normal", synthesis_needed: true, estimated_seconds: 25,
      reason: "Ratios, trésorerie, fiscalité et risques, en parallèle" };
  return { type: "single", agents: ["FinancialAgent"], priority: "normal", synthesis_needed: false, estimated_seconds: 8, reason: "Question financière générale" };
}

const REPONSES: Record<string, string> = {
  SubventionsAgent: "**Trois programmes à examiner (données de démonstration)**\n- ESSOR (Investissement Québec) : jusqu'à 25 % du projet d'automatisation.\n- PARI-CNRC : soutien à la R-D, à valider avec un conseiller.\n- Crédit RS&DE fédéral : 15 % des dépenses admissibles.\nPriorité : monter le dossier ESSOR avant le 31 mars.",
  TaxAgent: "**Effet fiscal (démonstration)**\n- Le crédit RS&DE réduit l'impôt de la SPCC de 38 400 $ environ.\n- Les subventions reçues réduisent le coût en capital : à intégrer dans le calcul de la DPA.\n- Acompte T2 du 31 mai à recalculer.",
  CashFlowAgent: "**Trésorerie (démonstration)**\n- Les versements arrivent 6 à 9 mois après la dépense : prévoir un pont de 120 000 $.\n- Marge de crédit actuelle suffisante si le projet démarre au T3.\n- Suivi mensuel recommandé dans la prévision glissante.",
  OCRAgent: "**Extraction (démonstration)**\n- États financiers 2023 à 2025 lus : 3 bilans, 3 états des résultats.\n- 2 pages manuscrites à vérifier (annexe des immobilisations).",
  FinancialAgent: "**Analyse (démonstration)**\n- BAIIA normalisé : 1,24 M$ (marge 14,8 %).\n- Ratio de liquidité générale : 1,6 ; endettement : 0,9.\n- Rentabilité au-dessus de la médiane du secteur manufacturier.",
  InvestmentAgent: "**Valorisation (démonstration)**\n- Fourchette DCF : 7,1 à 8,4 M$.\n- Multiples comparables : 5,5 à 6,5 × BAIIA.\n- Points de diligence : contrats clients et fonds de roulement normalisé.",
  ComplianceAgent: "**Loi 25 (démonstration)**\n- Registre des incidents et EFVP à jour : à confirmer.\n- Politique de confidentialité publiée : oui.\n- Responsable de la protection des renseignements désigné : à formaliser.",
  AuditAgent: "**Contrôles (démonstration)**\n- Séparation des tâches insuffisante sur les paiements fournisseurs.\n- Rapprochements bancaires mensuels : en place.\n- Risque principal : stocks non dénombrés depuis 14 mois.",
  VeilleAgent: "**Veille (démonstration)**\n- Aucune nouvelle norme applicable ce mois-ci.",
};

const SYNTHESE = "## Synthèse de l'orchestrateur (démonstration)\n**Recommandation :** déposer la demande ESSOR, documenter les dépenses RS&DE dès maintenant et ouvrir un financement relais.\n- URGENT : calendrier ESSOR (Patrick).\n- PRIORITAIRE : recalcul de l'acompte T2 (Sophie).\n- NORMAL : prévision de trésorerie mensuelle (Natalie).";

function agentDuPrompt(system: string): string {
  for (const a of AGENTS_DEF) {
    const nom = a.personName?.fr || "";
    if (nom && system.includes(nom)) return a.id;
  }
  for (const a of AGENTS_DEF) if (system.includes(a.id)) return a.id;
  return "FinancialAgent";
}

const DELAI_AGENT: Record<string, number> = {
  SubventionsAgent: 1500, TaxAgent: 2100, CashFlowAgent: 2700, OCRAgent: 1100, FinancialAgent: 1300,
  InvestmentAgent: 1500, ComplianceAgent: 1400, AuditAgent: 1900, VeilleAgent: 1200,
};

// Les appels des spécialistes partent dans l'ordre du plan (parallèle ou séquentiel) : on les attribue ainsi.
let fileAgents: string[] = [];

async function chat(corps: any): Promise<Response> {
  const messages = corps?.messages || [];
  const system = messages.find((m: any) => m.role === "system")?.content || "";
  const derniere = [...messages].reverse().find((m: any) => m.role === "user")?.content || "";
  if (corps?.purpose === "routing") {
    await attendre(700);
    const q = (derniere.match(/"([\s\S]*)"\s*$/) || [, derniere])[1];
    const plan = planPour(q);
    fileAgents = [...plan.agents];
    return reponseModele(JSON.stringify(plan));
  }
  if (corps?.purpose === "synthesis") {
    await attendre(900);
    return reponseModele(SYNTHESE);
  }
  const id = fileAgents.shift() || agentDuPrompt(system);
  await attendre(DELAI_AGENT[id] || 1400);
  return reponseModele(REPONSES[id] || REPONSES.FinancialAgent);
}

const CLIENTS = { clients: [
  { id: "c1", name: "Atelier Boréal inc.", projects: [{ id: "p1", name: "Exercice 2025" }], documents: 4 },
  { id: "c2", name: "Fromagerie des Cantons", projects: [], documents: 2 },
], unfiled: 0 };

async function api(url: URL, init: RequestInit = {}): Promise<Response> {
  const methode = (init.method || "GET").toUpperCase();
  const chemin = url.pathname.replace(/^.*?\/api\//, "/api/");
  let corps: any = null;
  try { corps = typeof init.body === "string" ? JSON.parse(init.body) : null; } catch { corps = null; }
  await attendre(120);
  if (chemin === "/api/auth/local/me") return json(UTILISATEUR);
  if (chemin === "/api/auth/local/login" || chemin === "/api/auth/local/register") return json({ ok: true, user: UTILISATEUR });
  if (chemin === "/api/auth/local/logout") return json({ ok: true });
  if (chemin === "/api/auth/local/registration-mode") return json({ mode: "invite" });
  if (chemin === "/api/chat") return chat(corps);
  if (chemin === "/api/budget") return json({ unlimited: false, budget_cad: 50, spent_cad: 12.4, remaining_cad: 37.6, percent: 25, warning: false, blocked: false, reason: null });
  if (chemin === "/api/knowledge/list") return json({ documents: [
    { doc_id: "d1", filename: "etats-financiers-2025.pdf", file_size_bytes: 482000, uploaded_at: "2026-11-12", chunks_count: 38, content_type: "client_data", client_id: "c1", status: "ready", language: "fr" },
    { doc_id: "d2", filename: "guide-essor-2026.pdf", file_size_bytes: 1210000, uploaded_at: "2026-11-02", chunks_count: 64, content_type: "knowledge", status: "ready", language: "fr" },
  ] });
  if (chemin === "/api/clients" && methode === "GET") return json(CLIENTS);
  if (chemin === "/api/clients" && methode === "POST") return json({ id: "c" + Date.now(), name: corps?.name || "Nouveau client" });
  if (chemin === "/api/admin/invitations" && methode === "GET") return json({ invitations: [], mode: "invite" });
  if (chemin === "/api/admin/invitations" && methode === "POST") return json({ code: "DEMO-7K2P-Q9XW", label: corps?.label || null });
  if (chemin.startsWith("/api/admin/budgets")) return json({ users: [], default_budget_cad: 50 });
  if (chemin === "/api/attachments/extract") return json({ files: [] });
  return methode === "GET" ? json({}) : json({ ok: true });
}

export function installerDemo() {
  const original = window.fetch.bind(window);
  window.fetch = async (entree: RequestInfo | URL, init?: RequestInit) => {
    const brut = typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url;
    const url = new URL(brut, location.href);
    if (url.pathname.includes("/api/")) return api(url, init || (entree instanceof Request ? { method: entree.method } : {}));
    if (url.origin !== location.origin) return json({ data: [] }); // aucun appel externe en démonstration
    return original(entree as any, init);
  };
  // Téléversement (XMLHttpRequest) : en démonstration, rien ne part ; le composant se replie sur fetch.
  try { (window as any).XMLHttpRequest = undefined; } catch { /* ignoré */ }
  document.documentElement.classList.add("demo");
  const ruban = document.createElement("div");
  ruban.className = "ruban-demo";
  ruban.setAttribute("role", "note");
  ruban.innerHTML = "<b>Démo</b> <span>Données simulées<span class=\"ruban-long\"> dans le navigateur · aucun appel réseau</span></span> · <a href=\"./landing.html\">Page d'accueil</a>";
  document.body.prepend(ruban);
}
