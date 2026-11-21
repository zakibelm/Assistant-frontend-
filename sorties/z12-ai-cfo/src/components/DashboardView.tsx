// src/components/DashboardView.tsx
import React from "react";
import Avatar from './Avatar';
import { AGENTS_STUDIO, A_STUDIO } from '../utils/agentsConfig';
import { PageHead, Spark } from './PageHead';
import { chargerMouvement, moteurPret } from '../atelier/mouvement';

export function DashboardView({lang, t}) {
  const fr = lang === "fr";
  // Vie : entrée de l'écran, compteurs qui roulent, panneaux dévoilés au défilement.
  const racine = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const corps = racine.current?.querySelector(".page-body") as HTMLElement | null;
    if (!corps) return;
    corps.querySelectorAll(".tile, .panel").forEach((el) => el.setAttribute("data-revele", ""));
    // Entrée et compteurs seulement si le moteur est déjà là (sinon les valeurs finales restent affichées).
    const M = moteurPret();
    const a = M ? M.entreeEcran(racine.current) : () => {}, b = M ? M.animerCompteurs(corps) : () => {};
    let c = () => {}; let fini = false;
    chargerMouvement().then((m) => { if (!fini) c = m.revelerAuDefilement(corps); }).catch(() => {});
    return () => { fini = true; a(); b(); c(); };
  }, []);
  return (
    <main className="page" data-screen-label="Dashboard" ref={racine}>
      <PageHead demo title={fr?"Tableau de bord":"Dashboard"} sub={fr?"Aperçu — Cabinet Belmeddah CPA · 14 mai 2026":"Overview — Belmeddah CPA · May 14, 2026"}
        actions={<><button className="btn">{fr?"Exporter":"Export"}</button><button className="btn btn-primary">+ {fr?"Nouvelle analyse":"New analysis"}</button></>}/>
      <div className="page-body">
        <div className="dash-grid">
          <div className="tile"><div className="tile-label">{fr?"Conversations":"Conversations"}</div><div className="tile-val">147</div><div className="tile-foot"><span className="tile-delta">↑ 23%</span><span className="tile-periode"><svg viewBox="0 0 16 16" className="i tile-ic" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/></svg>{fr?"30 derniers jours":"last 30 days"}</span></div><Spark/></div>
          <div className="tile"><div className="tile-label">{fr?"Documents indexés":"Indexed documents"}</div><div className="tile-val">412</div><div className="tile-foot"><span className="tile-delta">↑ 8</span><span className="tile-periode"><svg viewBox="0 0 16 16" className="i tile-ic" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/></svg>{fr?"cette semaine":"this week"}</span></div><Spark color="var(--gold)"/></div>
          <div className="tile"><div className="tile-label">{fr?"Workflows · mai":"Workflows · May"}</div><div className="tile-val">52</div><div className="tile-foot"><span style={{color:"var(--ink-3)"}}>{fr?"38 hybrid · 14 single":"38 hybrid · 14 single"}</span></div><Spark/></div>
          <div className="tile"><div className="tile-label">{fr?"Coût · mai":"Cost · May"}</div><div className="tile-val">38,40 $</div><div className="tile-foot"><span className="tile-delta neg">↓ 12%</span><span>↓ vs avril</span></div><Spark color="var(--warn)"/></div>
        </div>

        <div className="col-2">
          <div className="panel">
            <div className="panel-head"><div className="panel-title">{fr?"Calendrier fiscal — prochaines échéances":"Tax calendar — upcoming deadlines"}</div><span className="cal-tag">5</span></div>
            <div className="panel-body">
              {[
                {d:"31",m:fr?"MAI":"MAY",name:fr?"Acompte trimestriel T2 — SPCC":"Quarterly T2 instalment — CCPC",info:fr?"Trois clients concernés · 14 jours":"3 clients · 14 days",t:"urgent",tag:"T2"},
                {d:"15",m:"JUN",name:fr?"Remise TPS/TVQ — déclarants mensuels":"GST/QST remittance — monthly filers",info:fr?"7 clients · 29 jours":"7 clients · 29 days",t:"",tag:"TPS"},
                {d:"30",m:"JUN",name:fr?"T2 — fin d'exercice 31 décembre":"T2 — Dec 31 year-end",info:fr?"2 clients · 44 jours":"2 clients · 44 days",t:"",tag:"T2"},
                {d:"31",m:fr?"JUL":"JUL",name:fr?"RS&DE T661 — délai 18 mois":"SR&ED T661 — 18-month deadline",info:fr?"1 client · 75 jours · ~85 K$":"1 client · 75 days · ~$85K",t:"",tag:"R&D"},
                {d:"15",m:fr?"AOÛT":"AUG",name:fr?"Acompte T1 personnel":"Personal T1 instalment",info:fr?"4 clients · 90 jours":"4 clients · 90 days",t:"",tag:"T1"},
              ].map((r,i)=>(
                <div className="cal-row" key={i}>
                  <div className="cal-date">{r.d}<small>{r.m}</small></div>
                  <div className="cal-meta"><div className="cal-name">{r.name}</div><div className="cal-info">{r.info}</div></div>
                  <span className={"cal-tag " + r.t}>{r.tag}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><div className="panel-title">{fr?"Activité agents · 30 j":"Agent activity · 30d"}</div></div>
            <div className="act-list">
              {[
                ["TaxAgent",84],["FinancialAgent",72],["InvestmentAgent",58],["CashFlowAgent",46],
                ["AuditAgent",38],["ComplianceAgent",32],["SubventionsAgent",28],["VeilleAgent",22],["OCRAgent",18],
              ].map(([id,n])=>{
                const a = AGENTS_STUDIO.find((x:any)=>x.id===id);
                return (
                  <div className="act-row" key={id}>
                    <span className="act-name">{a.name.split(" ")[0]}</span>
                    <div className="act-bar"><div className="act-fill" style={{width:n+"%",background:"var(--accent)"}}/></div>
                    <span className="act-num">{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head"><div className="panel-title">{fr?"Conversations récentes":"Recent conversations"}</div><button className="btn">{fr?"Tout voir":"See all"}</button></div>
          <div className="panel-body">
            {[
              {title:fr?"Évaluation acquisition — Atelier Boréal inc.":"Acquisition assessment — Atelier Boréal inc.", info:"#4521 · hybrid · 5 agents · 38s", agents:["OCRAgent","FinancialAgent","InvestmentAgent","TaxAgent","CashFlowAgent"]},
              {title:fr?"Subventions IA — startup techno Drummondville":"AI grants — Drummondville tech startup", info:"#4520 · sequential · 3 agents · 12s", agents:["VeilleAgent","SubventionsAgent","TaxAgent"]},
              {title:fr?"Diagnostic Loi 25 — application RH":"Law 25 review — HR application", info:"#4519 · single · 1 agent · 6s", agents:["ComplianceAgent"]},
              {title:fr?"Audit ASPE 2025 — Constructions Lévis ltée":"ASPE 2025 audit — Constructions Lévis ltd", info:"#4518 · parallel · 2 agents · 18s", agents:["AuditAgent","FinancialAgent"]},
              {title:fr?"Rolling forecast 13 sem. — distribution Québec":"13-wk rolling forecast — Quebec distribution", info:"#4517 · single · 1 agent · 8s", agents:["CashFlowAgent"]},
            ].map((c,i)=>(
              <div className="conv-row" key={i}>
                <div className="conv-text"><div className="conv-title">{c.title}</div><div className="conv-info">{c.info}</div></div>
                <div className="conv-stack">{c.agents.map(id=><Avatar key={id} agent={A_STUDIO[id]} size={22}/>)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
