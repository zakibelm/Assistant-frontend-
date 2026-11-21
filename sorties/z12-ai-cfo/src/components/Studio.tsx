// src/components/Studio.tsx — VARIANTE A « Le dispatch »
// Logique (état, envoi, routage, exécution, synthèse, historique) identique à l'original ; seul le rendu change.
// Composition : le banc des neuf spécialistes en haut, la scène de l'orchestrateur (plan) au-dessus du fil,
// la saisie en bas, le contexte (Workflow · Sources · Coût) à droite sur ordinateur.
import React from "react";
import { executeWorkflow, synthesizeResults, genTitle, agentById, analyzeWorkflow } from '../utils/workflow';
import { fmtTime, agentName, agentTitle } from '../utils/uiHelpers';
import Avatar from './Avatar';
import { AGENTS_STUDIO, A_STUDIO, AGENTS_DEF } from '../utils/agentsConfig';
import { OrchestratorPanel } from './OrchestratorPanel';
import { getActiveFolder, activeFolderLabel, ACTIVE_FOLDER_EVENT } from '../utils/activeFolder';
import { BudgetBadge } from './BudgetBadge';
import { readAttachments, allocate, attachmentsBlock, attachmentSummary } from '../utils/attachments';
import { m as anim } from "motion/react"; // « m » est déjà le nom des messages dans ce fichier
import { Portrait } from "../atelier/Portrait";
import { chargerMouvement, moteurPret, mouvementReduit } from "../atelier/mouvement";
import LOGO_Z12 from "../atelier/img/logo-z12.webp";

export function Studio({ t, P, lang, agentSettings, openrouterKey, convs, setConvs, activeId, setActiveId, setView, onAgentsChange }: any) {
  const { useState: _s, useEffect: _e, useRef: _r, useMemo: _m, useCallback: _c } = React;

  //  Core state 
  const [msgs,      setMsgs]      = _s<any[]>([]);
  const [input,     setInput]     = _s("");
  const [attachedFiles, setAttachedFiles] = _s([]);
  const [readingFiles, setReadingFiles] = _s(0);
  const fileInputRef = _r(null);
  const [loading,   setLoading]   = _s(false);
  const [routing,   setRouting]   = _s(false);
  const [workflow,  setWorkflow]  = _s<any>(null);
  const [wfSteps,   setWfSteps]   = _s<any[]>([]);
  const [synthesis, setSynthesis] = _s<string|null>(null);
  const [agentId,   setAgentId]   = _s(AGENTS_DEF[0].id);
  const [ctxTab,    setCtxTab]    = _s("workflow");
  const [webOn,     setWebOn]     = _s(false);
  const [ragOn,     setRagOn]     = _s(true);
  // Dossier client actif (choisi dans Documents > RAG client).
  const [activeFolder, setActiveFolderState] = _s<any>(() => getActiveFolder());
  _e(() => {
    const sync = () => setActiveFolderState(getActiveFolder());
    window.addEventListener(ACTIVE_FOLDER_EVENT, sync);
    return () => window.removeEventListener(ACTIVE_FOLDER_EVENT, sync);
  }, []);
  const [showRight, setShowRight] = _s(true);
  const [copied,    setCopied]    = _s<number|null>(null);
  const threadRef  = _r<HTMLDivElement>(null);
  const inputRef   = _r<HTMLTextAreaElement>(null);

  //  Orchestrator welcome 
  // L'accueil ne liste pas les spécialistes : ils apparaissent quand ils travaillent sur la demande.
  const orchWelcome = _m(() => [{
    role:"assistant", isOrchestrator:true, isWelcome:true, ts:Date.now(),
    content: lang==="fr"
      ? "Bonjour ! Décrivez votre demande : je l'analyse et j'assigne les spécialistes appropriés."
      : "Hello! Describe your request: I'll analyze it and assign the appropriate specialists."
  }], [lang]);

  // Les conversations enregistrées avant ce changement commencent par l'ancien accueil (liste des
  // neuf spécialistes) : il est remplacé par l'accueil court à l'ouverture.
  const isOldWelcome = (m: any) => !!m?.isOrchestrator && !m?.isWelcome
    && /9 spécialistes CPA|9 CPA specialists/.test(m?.content || "");
  const withShortWelcome = (list: any[]) => (list || []).map((m: any) => isOldWelcome(m) ? orchWelcome[0] : m);

  _e(() => {
    if (msgs.length===0 || (msgs.length===1 && msgs[0]?.isWelcome && msgs[0].content!==orchWelcome[0].content)) setMsgs(orchWelcome);
    else if (msgs.some(isOldWelcome)) setMsgs(withShortWelcome(msgs));
  }, [orchWelcome, msgs]);
  // Défilement du fil : pendant le dispatch (routage, spécialistes au travail), la question reste entière
  // en haut du fil, avec la scène sous elle ; sinon, on suit la fin du fil comme avant.
  _e(() => {
    const fil = threadRef.current; if (!fil) return;
    if (loading || routing) {
      const questions = fil.querySelectorAll<HTMLElement>(".msg-user");
      const q = questions[questions.length - 1];
      if (q) {
        const marge = parseFloat(getComputedStyle(q).scrollMarginTop) || 16;
        fil.scrollTo?.({ top: q.getBoundingClientRect().top - fil.getBoundingClientRect().top + fil.scrollTop - marge, behavior: "smooth" });
        return;
      }
    }
    fil.scrollTo?.({top:99999,behavior:"smooth"});
  }, [msgs, loading, routing]);

  // Pièces jointes : le serveur en lit le texte (PDF, Word, Excel, images…) sans rien enregistrer.
  const handleFileAttach = async (e: any) => {
    const files = Array.from(e.target.files || []) as File[];
    e.target.value = "";
    if (!files.length) return;
    setReadingFiles(n => n + files.length);
    try {
      const read = await readAttachments(files, lang==="fr");
      setAttachedFiles(prev => [...prev, ...read]);
    } finally {
      setReadingFiles(n => Math.max(0, n - files.length));
    }
  };
  const send = _c(async () => {
    if (!input.trim() || loading || readingFiles) return;
    // Le texte des pièces jointes part avec la question ; la bulle n'affiche que les noms.
    const attached = allocate(attachedFiles);
    const filePrefix = attached.length ? attachmentsBlock(attached, lang==="fr") + "\n" : "";
    const userMsg: any = {role:"user", content: filePrefix + input, ts:Date.now(),
      ...(attached.length ? { display: input, files: attached.map((f:any) => ({ name:f.name, note: attachmentSummary(f, lang==="fr"), failed: !!f.error || !f.text })) } : {})};
    const draft   = [...msgs, userMsg];
    setMsgs(draft); setInput(""); setAttachedFiles([]); setWorkflow(null); setSynthesis(null); setWfSteps([]);

    setRouting(true);
    const plan = await analyzeWorkflow(input, draft, lang, openrouterKey);
    setRouting(false);
    setWorkflow(plan);

    const allIds  = plan.phases ? plan.phases.flatMap((p: any) => p.agents) : (plan.agents || []);
    const primary = allIds[0] || agentId;
    setWfSteps(allIds.map((id: string) => ({agentId:id, status:"pending"})));
    if (primary !== agentId) setAgentId(primary);

    setLoading(true);
    let finalReply = "", results: any[] = [];
    try {
      results = await executeWorkflow(
        plan, input, draft, agentSettings, openrouterKey, lang,
        (id: string, status: string) => setWfSteps((prev: any[]) => prev.map(s => s.agentId===id ? {...s,status} : s)),
        
      );
      if (results.length > 1 && plan.synthesis_needed !== false) {
        const synth = await synthesizeResults(results, input, plan, lang, openrouterKey, agentSettings);
        setSynthesis(synth);
        finalReply = synth || results.map((r: any) => `### ${r.name}\n${r.reply}`).join("\n\n---\n\n");
      } else {
        finalReply = results[0]?.reply || (lang==="fr" ? "Aucune réponse." : "No response.");
      }
    } catch(e: any) { finalReply = (lang==="fr" ? "Impossible de répondre : " : "Could not answer: ") + e.message; }

    const aiMsg: any = {role:"assistant", content:finalReply, agent:primary, ts:Date.now(), wfResults:results.length>1?results:null};
    const final = [...draft, aiMsg];
    setMsgs(final); setLoading(false);

    const now = new Date().toISOString();
    if (activeId) {
      setConvs((prev: any[]) => prev.map((co: any) => co.id===activeId ? {...co,messages:final,updatedAt:now,agentId:primary} : co));
    } else {
      const nc = {id:"cv_"+Date.now(), title:genTitle(input), agentId:primary, messages:final, createdAt:now, updatedAt:now};
      setConvs((prev: any[]) => [nc,...prev]); setActiveId(nc.id);
    }
  }, [input, loading, msgs, agentId, lang, agentSettings, activeId, openrouterKey, setConvs, setActiveId, attachedFiles, readingFiles]);

  const copy = _c(async (text: string, i: number) => {
    try { await navigator.clipboard.writeText(text); setCopied(i); setTimeout(()=>setCopied(null),2000); } catch {}
  }, []);

    const renderText = (s: string) => s
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>")
    .replace(/\*(.+?)\*/g,"<em>$1</em>")
    .replace(/^###\s(.+)$/gm,"<h4>$1</h4>")
    .replace(/^##\s(.+)$/gm,"<h3>$1</h3>")
    .replace(/^-\s(.+)$/gm,"<li>$1</li>")
    .replace(/(<li>.*<\/li>)/s,"<ul>$1</ul>")
    .replace(/\n/g,"<br/>");

  //  Compute busy/done sets for roster highlight 
  const busyIds = _m(() => new Set(wfSteps.filter((s:any) => s.status==="working").map((s:any) => {
    const def = AGENTS_DEF.find((a:any) => a.id === s.agentId);
    return def?.id || s.agentId;
  })), [wfSteps]);
  const doneIds = _m(() => new Set(wfSteps.filter((s:any) => s.status==="done").map((s:any) => s.agentId)), [wfSteps]);

  // Le menu latéral n'affiche que les spécialistes à l'œuvre dans cette conversation.
  _e(() => {
    onAgentsChange?.({ busy: Array.from(busyIds), done: Array.from(doneIds),
                       assigned: wfSteps.map((s:any) => s.agentId) });
  }, [busyIds, doneIds, wfSteps]);
  _e(() => () => { onAgentsChange?.({ busy: [], done: [], assigned: [] }); }, []);

  //  QUICK PROMPTS (caractères corrompus et émojis retirés : option 7A)
  const quickPrompts = lang==="fr" ? [
    "Analyse complète de l'entreprise",
    "Diagnostic financier PME",
    "Subventions disponibles 2026",
    "Revue conformité Loi 25",
    "Évaluer une acquisition",
  ] : [
    "Full company analysis",
    "SME financial diagnostic",
    "Available grants 2026",
    "Law 25 compliance review",
    "Evaluate an acquisition",
  ];

  //  ===== Rendu : variante A « Le dispatch » =====
  const fr = lang === "fr";
  const racine = _r<HTMLDivElement>(null);
  const titreRef = _r<HTMLHeadingElement>(null);
  const nomComplet = (id: string) => (AGENTS_DEF.find((a: any) => a.id === id) as any)?.personName?.[lang] || agentName(id, lang) || id;
  const prenom = (id: string) => nomComplet(id).split(" ")[0];
  const titreDe = (id: string) => (AGENTS_DEF.find((a: any) => a.id === id) as any)?.personTitle?.[lang] || "";
  const TYPES: Record<string,string> = { single: fr?"Un spécialiste":"One specialist", parallel: fr?"En parallèle":"In parallel",
    sequential: fr?"En séquence":"In sequence", hybrid: fr?"Hybride":"Hybrid" };
  const ETATS: Record<string,string> = { pending: fr?"En attente":"Queued", working: fr?"Au travail…":"Working…", done: fr?"Terminé":"Done", error: fr?"Erreur":"Error" };
  const statutDe = (id: string) => wfSteps.find((s: any) => s.agentId === id)?.status as any;
  const partis = new Set(wfSteps.map((s: any) => s.agentId));
  const planCle = wfSteps.map((s: any) => s.agentId).join(",");
  const termines = wfSteps.filter((s: any) => s.status === "done" || s.status === "error").length;
  // Dernier plan de la conversation ouverte (lecture seule, d'après les réponses déjà reçues).
  const dernierPlan: { agentId: string; status: string }[] = (() => {
    for (let i = msgs.length - 1; i >= 0; i--) {
      const mm = msgs[i];
      if (mm.role !== "assistant" || mm.isOrchestrator) continue;
      if (mm.wfResults?.length) return mm.wfResults.map((r: any) => ({ agentId: r.agentId, status: r.status === "error" ? "error" : "done" }));
      if (mm.agent || mm.agentId) return [{ agentId: mm.agent || mm.agentId, status: "done" }];
    }
    return [];
  })();
  const dernierUser = (() => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === "user") return i; return -1; })();
  const etatOrch = routing ? (fr?"Analyse de la demande…":"Analyzing request…")
    : loading ? (fr?"Spécialistes au travail…":"Specialists working…")
    : wfSteps.length ? (fr?`Plan exécuté · ${termines}/${wfSteps.length}`:`Plan done · ${termines}/${wfSteps.length}`)
    : (fr?"En attente de votre demande":"Waiting for your request");

  // Entrée du premier écran : le titre se compose, puis le banc, puis la scène (moins de 1 s).
  React.useLayoutEffect(() => {
    // Moteur chargé à part : sans lui (premier affichage), l'écran reste tel quel, entièrement visible.
    const M = moteurPret();
    if (!M || mouvementReduit() || !racine.current) return;
    const { gsap, SplitText } = M;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      // Le titre se pose mot à mot une fois la police prête ; il reste lisible tout du long
      // (opacité pleine, léger décalage) : c'est souvent le plus grand élément de l'écran.
      (document.fonts?.ready ?? Promise.resolve()).then(() => ctx.add(() => {
        if (!titreRef.current) return;
        const split = SplitText.create(titreRef.current, { type: "words" });
        gsap.from(split.words, { yPercent: 35, duration: 0.5, stagger: 0.04, onComplete: () => split.revert() });
      }));
      tl.from(".sa-place", { y: 12, opacity: 0.4, duration: 0.45, stagger: 0.035, clearProps: "transform,opacity" })
        .from(".sa-scene", { y: 16, opacity: 0.4, duration: 0.5, clearProps: "transform,opacity" }, "-=0.3");
    }, racine);
    return () => ctx.revert();
  }, []);

  // ANIMATION SIGNATURE « Le dispatch » : à l'arrivée du plan, chaque spécialiste retenu quitte sa place
  // sur le banc pour la scène (Flip), le fil de l'orchestrateur se trace vers lui, puis son anneau
  // porte son statut (au travail → terminé). Mouvement réduit : état final direct.
  React.useLayoutEffect(() => {
    if (!planCle || mouvementReduit() || !racine.current) return;
    const M = moteurPret();
    if (!M) { chargerMouvement().catch(() => {}); return; } // pas encore là : état final direct, le moteur arrive pour la suite
    const { gsap, Flip } = M;
    const ctx = gsap.context(() => {
      const ids = planCle.split(",");
      ids.forEach((id, i) => {
        const cible = racine.current!.querySelector(`.sa-plan [data-slot="${id}"]`) as HTMLElement | null;
        const depart = racine.current!.querySelector(`[data-bench="${id}"] .portrait`) as HTMLElement | null;
        if (!cible || !depart) return;
        const vars: any = Flip.fit(cible, depart, { getVars: true, scale: true });
        gsap.from(cible, { ...vars, duration: 0.75, delay: i * 0.09, ease: "power3.inOut", immediateRender: true });
      });
      gsap.from(".sa-trait", { scaleX: 0, transformOrigin: "left center", duration: 0.5, delay: 0.25, stagger: 0.09, ease: "power2.out" });
      gsap.from(".sa-ligne-texte, .sa-ligne-etat", { opacity: 0.35, x: -8, duration: 0.45, delay: 0.35, stagger: 0.05 });
    }, racine);
    return () => ctx.revert();
  }, [planCle]);

  const scene = (
    <section className="sa-scene" data-preuve aria-label={fr?"Plan de l'orchestrateur":"Orchestrator plan"} key="scene">
      <div className="sa-orch">
        <span className="sa-orch-marque" aria-hidden="true"><img src={LOGO_Z12} alt="" width={36} height={25} /></span>
        <div className="sa-orch-texte">
          <div className="sa-orch-titre">{fr?"Orchestrateur":"Orchestrator"}</div>
          <div className="sa-orch-etat" role="status">{etatOrch}</div>
        </div>
        <div className="sa-pastilles">
          {workflow && <span className="sa-pastille">{TYPES[workflow.type] || workflow.type}</span>}
          {workflow?.priority==="urgent" && <span className="sa-pastille alerte-p">{fr?"Urgent":"Urgent"}</span>}
          {workflow?.priority==="high" && <span className="sa-pastille or">{fr?"Prioritaire":"High"}</span>}
          {workflow?.fallback && <span className="sa-pastille alerte-p" title={workflow.user_message}>{fr?"Routage automatique":"Auto routing"}</span>}
        </div>
      </div>
      {wfSteps.length === 0 ? (
        <div className="sa-attente orch-card" data-demo>
          {/* Le message d'accueil de l'orchestrateur (texte d'origine), porté par la scène. */}
          <p className="sa-attente-texte">{orchWelcome[0].content}</p>
          <div className="sa-suggestions">
            {quickPrompts.map((q: string, i: number) => (
              <button type="button" key={i} className="sa-suggestion" onClick={()=>{ setInput(q); inputRef.current?.focus(); }}>{q}</button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="sa-plan" data-type={workflow?.type || "single"}>
          {wfSteps.map((step: any) => (
            <li className="sa-ligne" key={step.agentId} data-statut={step.status}>
              <span className="sa-trait" aria-hidden="true" />
              <Portrait agentId={step.agentId} taille={44} statut={step.status} className="sa-slot" data-slot={step.agentId} decoratif />
              <div className="sa-ligne-texte">
                <strong>{nomComplet(step.agentId)}</strong>
                <span>{titreDe(step.agentId)}</span>
              </div>
              <span className="sa-ligne-etat">{ETATS[step.status] || step.status}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  const carteReponse = (m: any, i: number) => {
    const auteur = m.agent || agentId;
    const multi = m.wfResults && m.wfResults.length > 1;
    return (
      <anim.article className="sa-reponse" key={i} initial={{ opacity: 0.4, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22,1,0.36,1] }}>
        <header className="sa-reponse-tete">
          {multi
            ? <span className="sa-orch-marque petite" aria-hidden="true"><img src={LOGO_Z12} alt="" width={28} height={19} /></span>
            : <Portrait agentId={auteur} taille={36} statut="done" decoratif />}
          <div className="sa-reponse-auteur">
            <strong>{multi ? (fr?"Synthèse de l'orchestrateur":"Orchestrator synthesis") : nomComplet(auteur)}</strong>
            <span>{multi ? (fr?`${m.wfResults.length} spécialistes consultés`:`${m.wfResults.length} specialists consulted`) : titreDe(auteur)}</span>
          </div>
          <time className="sa-heure">{m.ts ? fmtTime(new Date(m.ts).toISOString()) : "—"}</time>
        </header>
        <div className="sa-reponse-corps" dangerouslySetInnerHTML={{__html:renderText(m.content)}}/>
        {multi && (
          <div className="sa-contributions">
            {m.wfResults.map((r: any, ri: number) => (
              <details className="sa-contribution" key={ri}>
                <summary>
                  <Portrait agentId={r.agentId} taille={28} statut={r.status==="error"?"error":"done"} decoratif />
                  <span><strong>{r.name}</strong> · {r.title}</span>
                </summary>
                <div className="sa-reponse-corps" dangerouslySetInnerHTML={{__html:renderText(r.reply || "")}}/>
              </details>
            ))}
          </div>
        )}
        <div className="sa-reponse-actions">
          <button type="button" className="sa-lien" onClick={()=>copy(m.content,i)}>
            {copied===i?(fr?"Copié ✓":"Copied ✓"):(fr?"Copier":"Copy")}
          </button>
          <button type="button" className="sa-lien" onClick={()=>{localStorage.setItem("z12-sandbox-prefill",m.content);setView("sandbox");}}>
            {fr?"Ouvrir dans la Sandbox":"Open in Sandbox"}
          </button>
        </div>
      </anim.article>
    );
  };

  return (
    <div className={"studio-a" + (showRight ? "" : " sans-contexte")} ref={racine}>
      <div className="sa-centre">
        <header className="sa-tete">
          <div className="sa-titre-bloc">
            <h1 className="sa-titre" ref={titreRef}>{fr?"Votre bureau CPA, au travail":"Your CPA firm, at work"}</h1>
            <p className="sa-meta">
              {workflow ? `${TYPES[workflow.type] || workflow.type} · ${(workflow.agents||[]).length} ${fr?"spécialiste":"specialist"}${(workflow.agents||[]).length!==1?"s":""}` : (fr?"Prêt — décrivez votre demande":"Ready — describe your request")}
            </p>
          </div>
          <div className="sa-tete-actions">
            <button type="button" className="btn sa-multi" onClick={() => { const last = [...msgs].reverse().find((m) => m.role === "user"); if (last) { window.dispatchEvent(new CustomEvent("z12-orchestrate", {detail: {question: last.content}})); } }} title={fr?"Analyse multi-experts":"Multi-expert analysis"}>
              Multi-experts
            </button>
            <button type="button" className="icon-btn sa-panneau" aria-pressed={showRight} aria-label={fr?"Panneau de contexte":"Context panel"} onClick={()=>setShowRight(v=>!v)}>
              <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M10 3v10"/></svg>
            </button>
          </div>
        </header>

        {/* Le banc : les neuf spécialistes, chacun à sa place ; ceux qui partent au travail laissent leur place vide */}
        <section className="sa-banc" aria-label={fr?"L'équipe : 9 spécialistes IA":"The team: 9 AI specialists"}>
          <ul className="sa-banc-liste" tabIndex={0} aria-label={fr?"Les 9 spécialistes (faire défiler)":"The 9 specialists (scroll)"}>
            {AGENTS_STUDIO.map((a: any) => (
              <li key={a.id} className={"sa-place" + (["pending","working"].includes(statutDe(a.id)) ? " partie" : "")} data-bench={a.id}>
                <Portrait agentId={a.id} taille={52} statut={partis.has(a.id) ? statutDe(a.id) : undefined} />
                <span className="sa-place-nom">{prenom(a.id)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Scrollable message thread */}
        <div className="thread sa-fil" ref={threadRef} tabIndex={0} aria-label={fr?"Fil de la conversation":"Conversation thread"}>
          <div className="thread-inner sa-fil-interne">
            {dernierUser < 0 && scene}
            {msgs.map((m: any, i: number) => {
              if (m.isWelcome) return null; // l'accueil est porté par la scène
              if (m.role === "user") return (
                <React.Fragment key={i}>
                  <div className="msg msg-user">
                    <div className="msg-user-bubble">
                      {m.files?.length > 0 && (
                        <div data-testid="msg-files" className="sa-fichiers">
                          {m.files.map((f:any, k:number) => (
                            <div key={k} className={f.failed ? "echec" : ""}>{f.name} <span>— {f.note}</span></div>
                          ))}
                        </div>
                      )}
                      <div dangerouslySetInnerHTML={{__html:renderText(m.display ?? m.content)}}/>
                    </div>
                  </div>
                  {i === dernierUser && scene}
                </React.Fragment>
              );
              if (m.isOrchestrator) return (
                <div className="sa-reponse sa-orch-message" key={i} dangerouslySetInnerHTML={{__html:renderText(m.content)}}/>
              );
              return carteReponse(m, i);
            })}
            {loading && (
              <div className="sa-reponse sa-attente-reponse" aria-hidden="true">
                <div className="shimmer s60"/><div className="shimmer s40"/><div className="shimmer" style={{width:"75%"}}/>
              </div>
            )}
            <div className="sa-fin-fil" aria-hidden="true"/>
          </div>
        </div>

        {/* Saisie, toujours au bas de la colonne */}
        <div className="composer-wrap sa-saisie">
          <div className="composer">
            <label htmlFor="z12-question" className="visuellement-cache">{fr?"Votre demande":"Your request"}</label>
            <textarea
              id="z12-question"
              ref={inputRef}
              className="composer-input"
              placeholder={fr?"Posez une question, déposez un document, ou lancez une analyse…":"Ask a question, drop a document, or run an analysis…"}
              value={input}
              onChange={(e:any)=>setInput(e.target.value)}
              rows={1}
              onInput={(e:any) => { e.target.style.height="auto"; e.target.style.height=Math.min(e.target.scrollHeight,140)+"px"; }}
              onKeyDown={(e:any)=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}
            />
            <div className="composer-tools">
              <div className="outils-saisie">
                <input ref={fileInputRef} data-testid="attach-input" type="file" accept="*" multiple style={{display:"none"}} onChange={handleFileAttach} />
                {readingFiles>0 ? (
                  <span className="tool-chip" role="status" data-testid="attach-reading">
                    {fr ? `Lecture de ${readingFiles} fichier${readingFiles>1?"s":""}…` : `Reading ${readingFiles} file${readingFiles>1?"s":""}…`}
                  </span>
                ) : attachedFiles.length>0 ? (
                  <button type="button" className={"tool-chip attach" + (attachedFiles.some((f:any)=>f.error||!f.text) ? " echec" : "")} data-testid="attach-chip"
                    title={attachedFiles.map((f:any)=>`${f.name} — ${attachmentSummary(f, fr)}`).join("\n")+"\n"+(fr?"Cliquer pour retirer":"Click to remove")}
                    onClick={()=>setAttachedFiles([])}>
                    <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3"/></svg>
                    <span>{attachedFiles.length} fichier{attachedFiles.length>1?"s":""}
                      {attachedFiles.some((f:any)=>f.error||!f.text)
                        ? (fr ? ` — ${attachedFiles.filter((f:any)=>f.error||!f.text).length} non lu` : ` — ${attachedFiles.filter((f:any)=>f.error||!f.text).length} not read`)
                        : (fr ? " lus" : " read")} ×</span>
                  </button>
                ) : (
                  <button type="button" className="tool-chip" title={fr?"Joindre des fichiers":"Attach files"} onClick={()=>fileInputRef.current&&fileInputRef.current.click()}>
                    <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><path d="M10.5 4.5l-5 5a1.4 1.4 0 0 0 2 2l5.5-5.5a2.8 2.8 0 0 0-4-4L3.5 7.5a4.2 4.2 0 0 0 6 6l4-4"/></svg>
                    <span>{fr?"Joindre":"Attach"}</span>
                  </button>
                )}
                <button type="button" className={`tool-chip ${ragOn?"on":""}`} aria-pressed={ragOn} onClick={()=>setRagOn((v:boolean)=>!v)}>
                  <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3"/></svg>
                  <span>{fr?"RAG documents":"RAG documents"}</span>
                </button>
                <BudgetBadge lang={lang}/>
                <button type="button" className={`tool-chip ${activeFolder?"on":""}`} onClick={()=>setView&&setView("docs")}
                  title={fr?"Dossier client dont les agents lisent les documents. Cliquez pour le changer.":"Client folder the agents read. Click to change."}>
                  <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><path d="M2 4.5h4l1.5 1.5H14v6.5H2z"/></svg>
                  <span>{activeFolder ? activeFolderLabel(activeFolder) : (fr?"Aucun dossier client":"No client folder")}</span>
                </button>
                <button type="button" className={`tool-chip ${webOn?"on":""}`} aria-pressed={webOn} onClick={()=>setWebOn((v:boolean)=>!v)}>
                  <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12"/></svg>
                  <span>{fr?"Recherche web":"Web search"}</span>
                </button>
              </div>
              <button type="button" className="send-btn" disabled={loading||routing||readingFiles>0||!input.trim()} onClick={send} aria-busy={loading||routing ? true : undefined}>
                <span>{fr?"Envoyer":"Send"}</span>
                <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><path d="M2 8l12-5-5 12-2-5z"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/*  Context panel column  */}
      {showRight && (
        <aside className="context sa-contexte" aria-label={fr?"Contexte de la demande":"Request context"}>
          <div className="ctx-tabs" role="tablist" aria-label={fr?"Contexte":"Context"}>
            {(["workflow","sources","cost"] as string[]).map(k => (
              <button type="button" role="tab" id={`ctx-onglet-${k}`} aria-selected={ctxTab===k} aria-controls="ctx-panneau" key={k} className={`ctx-tab ${ctxTab===k?"on":""}`} onClick={()=>setCtxTab(k)}>
                {k==="workflow"?"Workflow":k==="sources"?"Sources":(fr?"Coût":"Cost")}
                {k==="workflow" && wfSteps.length > 0 && <span className="ct-count">{wfSteps.filter((s:any)=>s.status!=="pending").length}/{wfSteps.length}</span>}
                {k==="sources" && <span className="ct-count">{convs.length}</span>}
              </button>
            ))}
          </div>
          <div className="ctx-scroll" role="tabpanel" id="ctx-panneau" aria-labelledby={`ctx-onglet-${ctxTab}`}>
            {ctxTab==="workflow" && (
              <div className="ctx-section">
                {wfSteps.length === 0 ? (
                  <div className="ctx-vide">
                    <h2 className="ctx-vide-titre">{fr?"Aucune demande en cours":"No request in progress"}</h2>
                    <p className="ctx-vide-texte">{fr
                      ? "Posez votre question en bas de l'écran, ou touchez une demande type. L'orchestrateur choisit les spécialistes ; leur plan s'affiche ici, étape par étape."
                      : "Ask your question at the bottom of the screen, or tap a sample request. The orchestrator picks the specialists; their plan shows here, step by step."}</p>
                    {dernierPlan.length > 0 && (
                      <>
                        <h3 className="ctx-section-title ctx-vide-sous">{fr?"Dernier plan":"Last plan"}</h3>
                        <ol className="timeline sa-timeline">
                          {dernierPlan.map((step, i) => (
                            <li key={i} className="tl-item done">
                              <Portrait agentId={step.agentId} taille={24} statut={step.status as any} decoratif />
                              <div className="tl-name">{nomComplet(step.agentId)}</div>
                              <div className="tl-time">{ETATS[step.status] || step.status}</div>
                            </li>
                          ))}
                        </ol>
                      </>
                    )}
                  </div>
                ) : (
                <h2 className="ctx-section-title">
                  {wfSteps.some((s:any)=>s.status==="working") ? `${wfSteps.filter((s:any)=>s.status==="working").length} ${fr?"au travail":"working"}`
                    : (fr?`Plan · ${termines}/${wfSteps.length} terminé(s)`:`Plan · ${termines}/${wfSteps.length} done`)}
                </h2>
                )}
                <ol className="timeline sa-timeline">
                  {wfSteps.map((step: any, i: number) => (
                    <li key={i} className={`tl-item ${step.status==="working"?"busy":step.status==="done"?"done":"pending"}`}>
                      <Portrait agentId={step.agentId} taille={24} statut={step.status} decoratif />
                      <div className="tl-name">{nomComplet(step.agentId)}</div>
                      <div className="tl-time">{ETATS[step.status] || step.status}</div>
                    </li>
                  ))}
                </ol>
                {convs.length > 0 && (
                  <>
                    <h2 className="ctx-section-title" style={{marginTop:24}}>{fr?"Historique":"History"}</h2>
                    <ul className="sa-historique">
                      {convs.slice(0,8).map((conv: any) => (
                        <li key={conv.id}>
                          <button type="button" className="doc-row" onClick={()=>{setActiveId(conv.id);setMsgs(withShortWelcome(conv.messages||[]));}}>
                            <Portrait agentId={conv.agentId} taille={24} decoratif />
                            <span className="doc-meta">
                              <span className="doc-name">{conv.title||"Conversation"}</span>
                              <span className="doc-info">{fmtTime(conv.updatedAt)}</span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            {ctxTab==="sources" && (
              <div className="ctx-section">
                <h2 className="ctx-section-title">Conversations</h2>
                {convs.length === 0 && <p className="sa-vide">{fr?"Aucune conversation":"No conversations yet"}</p>}
                <ul className="sa-historique">
                  {convs.map((conv: any) => (
                    <li key={conv.id}>
                      <button type="button" className="doc-row" onClick={()=>{setActiveId(conv.id);setMsgs(withShortWelcome(conv.messages||[]));}}>
                        <Portrait agentId={conv.agentId} taille={24} decoratif />
                        <span className="doc-meta">
                          <span className="doc-name">{conv.title||(fr?"Sans titre":"Untitled")}</span>
                          <span className="doc-info">{fmtTime(conv.updatedAt)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {ctxTab==="cost" && (
              <div className="ctx-section">
                <div className="meter">
                  <div className="meter-row"><span>{fr?"Tokens utilisés":"Tokens used"}</span><strong className="chiffres">{msgs.reduce((acc: number, m: any) => acc + (m.content?.length||0), 0).toLocaleString()}</strong></div>
                  <div className="meter-row"><span>Conversations</span><strong className="chiffres">{convs.length}</strong></div>
                  <div className="meter-row"><span>{fr?"Agents actifs":"Active agents"}</span><strong className="chiffres">{wfSteps.filter((s:any)=>s.status==="working").length}</strong></div>
                  <div className="meter-bar"><div className="meter-fill" style={{transform:`scaleX(${Math.min(100, convs.length * 5)/100})`}}/></div>
                  <div className="meter-foot"><span>session</span><span>OpenRouter</span></div>
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
