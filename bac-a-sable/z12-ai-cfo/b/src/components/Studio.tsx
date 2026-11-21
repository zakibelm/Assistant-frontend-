// src/components/Studio.tsx — VARIANTE B « Le dossier qui se monte »
// Logique (état, envoi, routage, exécution, synthèse, historique) identique à l'original ; seul le rendu change.
// Composition éditoriale : la question s'écrit comme l'intitulé du dossier, en haut ; dessous, le dossier
// (couverture et pages signées par les spécialistes) ; le sommaire à droite sur ordinateur.
import React from "react";
import { executeWorkflow, synthesizeResults, genTitle, agentById, analyzeWorkflow } from '../utils/workflow';
import { fmtTime, agentName, agentTitle } from '../utils/uiHelpers';
import Avatar from './Avatar';
import { AGENTS_STUDIO, A_STUDIO, AGENTS_DEF } from '../utils/agentsConfig';
import { OrchestratorPanel } from './OrchestratorPanel';
import { getActiveFolder, activeFolderLabel, ACTIVE_FOLDER_EVENT } from '../utils/activeFolder';
import { BudgetBadge } from './BudgetBadge';
import { readAttachments, allocate, attachmentsBlock, attachmentSummary } from '../utils/attachments';
import { motion } from "motion/react";
import { Portrait } from "../atelier/Portrait";
import { gsap, Flip, SplitText, mouvementReduit } from "../atelier/motion";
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
  _e(() => { threadRef.current?.scrollTo({top:99999,behavior:"smooth"}); }, [msgs, loading]);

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

  //  ===== Rendu : variante B « Le dossier qui se monte » =====
  const fr = lang === "fr";
  const racine = _r<HTMLDivElement>(null);
  const titreRef = _r<HTMLHeadingElement>(null);
  const def = (id: string) => AGENTS_DEF.find((a: any) => a.id === id) as any;
  const nomComplet = (id: string) => def(id)?.personName?.[lang] || agentName(id, lang) || id;
  const titreDe = (id: string) => def(id)?.personTitle?.[lang] || "";
  const ETATS: Record<string,string> = { pending: fr?"Page à venir":"Page to come", working: fr?"En rédaction…":"Writing…", done: fr?"Rédigée":"Written", error: fr?"Erreur":"Error" };
  const TYPES: Record<string,string> = { single: fr?"un spécialiste":"one specialist", parallel: fr?"en parallèle":"in parallel",
    sequential: fr?"en séquence":"in sequence", hybrid: fr?"hybride":"hybrid" };

  // Dossiers : chaque question ouvre un dossier ; sa réponse en est la couverture et les pages.
  const dossiers = _m(() => {
    const out: any[] = [];
    msgs.forEach((m: any, i: number) => {
      if (m.role === "user") out.push({ i, question: m, reponse: null });
      else if (!m.isWelcome && !m.isOrchestrator && out.length && !out[out.length-1].reponse) out[out.length-1].reponse = { ...m, i };
    });
    return out;
  }, [msgs]);
  const courant = dossiers[dossiers.length - 1];
  const enCours = routing || loading;

  // Pages du dossier courant : en cours, une par spécialiste du plan ; terminé, la couverture puis les pages.
  const pages = _m(() => {
    const rep = courant?.reponse;
    if (rep && !enCours) {
      const multi = rep.wfResults && rep.wfResults.length > 1;
      if (multi) return [{ id: "couverture", couverture: true, contenu: rep.content, statut: "done" },
        ...rep.wfResults.map((r: any) => ({ id: r.agentId, auteur: r.agentId, contenu: r.reply, statut: r.status === "error" ? "error" : "done" }))];
      return [{ id: rep.agent || agentId, auteur: rep.agent || agentId, contenu: rep.content, statut: "done", couverture: true }];
    }
    // En cours : la couverture (synthèse à venir) est réservée devant dès le plan, les pages se rangent dessous :
    // la pile garde sa géométrie du début à la fin (aucun décalage de mise en page).
    const fini = wfSteps.length > 0 && wfSteps.every((s: any) => s.status === "done" || s.status === "error");
    const couverture = wfSteps.length > 1 ? [{ id: "couverture", couverture: true, contenu: null, statut: fini ? "working" : "pending" }] : [];
    return [...couverture, ...wfSteps.map((s: any) => ({ id: s.agentId, auteur: s.agentId, contenu: null, statut: s.status }))];
  }, [courant, enCours, wfSteps, agentId]);
  const [devant, setDevant] = _s<string | null>(null);
  const etatFlip = _r<any>(null);
  const ordre = _m(() => {
    if (!devant || !pages.some((p: any) => p.id === devant)) return pages;
    return [pages.find((p: any) => p.id === devant), ...pages.filter((p: any) => p.id !== devant)];
  }, [pages, devant]);
  const ouvrirPage = (id: string) => {
    if (!mouvementReduit()) etatFlip.current = Flip.getState(".sb-pile .sb-feuille");
    setDevant(id);
  };
  _e(() => { setDevant(null); }, [courant?.i]);

  // Entrée : le titre se compose ligne à ligne, puis la saisie, puis le dossier (moins de 1 s).
  React.useLayoutEffect(() => {
    if (mouvementReduit() || !racine.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".sb-surtitre, .sb-saisie, .sb-exemples", { y: 14, opacity: 0.4, duration: 0.5, stagger: 0.07, delay: 0.15, clearProps: "transform,opacity" });
      gsap.from(".sb-pile, .sb-sommaire", { y: 24, opacity: 0.4, duration: 0.6, delay: 0.3, stagger: 0.08, clearProps: "transform,opacity" });
      document.fonts.ready.then(() => ctx.add(() => {
        if (!titreRef.current) return;
        const split = SplitText.create(titreRef.current, { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 100, opacity: 0.4, duration: 0.7, stagger: 0.08, onComplete: () => split.revert() });
      }));
    }, racine);
    return () => ctx.revert();
  }, []);

  // Le titre du dossier change : la question se pose en titre (lignes qui montent).
  const titre = courant ? (courant.question.display ?? courant.question.content) : (fr ? "Quelle question confiez-vous au cabinet ?" : "What question do you entrust to the firm?");
  React.useLayoutEffect(() => {
    if (!courant || mouvementReduit() || !titreRef.current) return;
    const split = SplitText.create(titreRef.current, { type: "lines", mask: "lines" });
    const tw = gsap.from(split.lines, { yPercent: 100, opacity: 0.4, duration: 0.6, stagger: 0.07, onComplete: () => split.revert() });
    return () => { tw.progress(1).kill(); split.revert(); };
  }, [courant?.i]);

  // ANIMATION SIGNATURE « Le dossier qui se monte » : chaque page rédigée glisse et se range dans le
  // dossier, signée du portrait de son auteur ; la synthèse vient se poser en couverture ; toucher un
  // signet ramène sa page devant (Flip). Mouvement réduit : pages déjà rangées.
  const signatureStatuts = pages.map((p: any) => `${p.id}:${p.statut}:${p.couverture ? 1 : 0}`).join("|");
  const precedent = _r<Record<string,string>>({});
  React.useLayoutEffect(() => {
    const avant = precedent.current; const apres: Record<string,string> = {};
    pages.forEach((p: any) => { apres[p.id] = p.couverture ? (p.contenu ? "couverture" : "couverture-attente") : p.statut; });
    precedent.current = apres;
    if (mouvementReduit() || !racine.current) return;
    const ctx = gsap.context(() => {
      pages.forEach((p: any, k: number) => {
        const el = racine.current!.querySelector(`.sb-pile [data-page="${p.id}"]`);
        if (!el) return;
        const etat = apres[p.id];
        if (avant[p.id] === etat) return;
        if (etat === "couverture") gsap.from(el, { y: -36, rotation: 1.2, scale: 1.02, opacity: 0.4, duration: 0.7, ease: "power3.out" });
        else if (etat === "done" || etat === "error") gsap.from(el, { y: 32, rotation: -1.6, opacity: 0.45, duration: 0.6, delay: k * 0.04, ease: "power3.out" });
        else if (!avant[p.id] || etat === "couverture-attente") gsap.from(el, { y: 18, opacity: 0.4, duration: 0.45, delay: k * 0.06 });
      });
    }, racine);
    return () => ctx.revert();
  }, [signatureStatuts]);
  React.useLayoutEffect(() => {
    if (!etatFlip.current) return;
    const etat = etatFlip.current; etatFlip.current = null;
    Flip.from(etat, { duration: 0.55, ease: "power3.inOut", scale: true, absolute: false });
  }, [devant]);

  const feuille = (p: any, k: number) => {
    const devantPage = k === 0;
    const auteur = p.auteur;
    const multiCouverture = p.couverture && !auteur;
    return (
      <article key={p.id} className={"sb-feuille" + (devantPage ? " devant" : " rangee") + (p.couverture ? " couverture" : "")}
        data-page={p.id} data-statut={p.statut} data-flip-id={p.id} style={{ zIndex: 50 - k }}>
        <header className="sb-feuille-tete">
          {multiCouverture
            ? <span className="sb-marque" aria-hidden="true"><img src={LOGO_Z12} alt="" width={26} height={18} /></span>
            : <Portrait agentId={auteur} taille={36} statut={p.statut === "done" ? undefined : p.statut} decoratif />}
          <div className="sb-feuille-auteur">
            <strong>{multiCouverture ? (fr?"Couverture · synthèse de l'orchestrateur":"Cover · orchestrator synthesis") : nomComplet(auteur)}</strong>
            <span>{multiCouverture ? (p.contenu ? (fr?`${pages.length - 1} pages signées`:`${pages.length - 1} signed pages`) : (fr?"Se pose quand toutes les pages sont rangées":"Lands once every page is filed")) : titreDe(auteur)}</span>
          </div>
          <span className="sb-feuille-etat">{p.couverture && p.contenu ? (fr?"Couverture":"Cover") : p.couverture && p.statut === "pending" ? (fr?"En attente":"Waiting") : ETATS[p.statut] || p.statut}</span>
          {!devantPage && (
            <button type="button" className="sb-ouvrir" onClick={() => ouvrirPage(p.id)}>
              {fr ? "Ouvrir" : "Open"}<span className="visuellement-cache"> {multiCouverture ? (fr?"la couverture":"the cover") : (fr?`la page de ${nomComplet(auteur)}`:`${nomComplet(auteur)}'s page`)}</span>
            </button>
          )}
        </header>
        {devantPage && (
          p.contenu
            ? <div className="sb-feuille-corps" tabIndex={0} aria-label={fr?"Contenu de la page":"Page content"} dangerouslySetInnerHTML={{__html:renderText(p.contenu)}}/>
            : <div className="sb-feuille-corps sb-brouillon" aria-hidden="true"><div className="shimmer s60"/><div className="shimmer s40"/><div className="shimmer" style={{width:"72%"}}/></div>
        )}
      </article>
    );
  };

  const signets = (ids: string[], interactif: boolean) => (
    <ul className="sb-signets" aria-label={fr?"Signets du dossier":"Folder bookmarks"}>
      {ids.map((id) => {
        const p = pages.find((x: any) => x.id === id);
        return (
          <li key={id}>
            {interactif
              ? <button type="button" className={"sb-signet" + (ordre[0]?.id === id ? " actif" : "")} onClick={() => ouvrirPage(id)} aria-label={id === "couverture" ? (fr?"Couverture":"Cover") : nomComplet(id)} aria-pressed={ordre[0]?.id === id}>
                  {id === "couverture"
                    ? <span className="sb-marque petite" aria-hidden="true"><img src={LOGO_Z12} alt="" width={22} height={15} /></span>
                    : <Portrait agentId={id} taille={32} statut={p?.statut === "done" ? undefined : p?.statut} decoratif />}
                </button>
              : <span className="sb-signet"><Portrait agentId={id} taille={32} decoratif /></span>}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="studio-b" ref={racine}>
      <div className="sb-colonne">
        <div className="sb-colonne-interne">
          <p className="sb-surtitre">
            <span className="chiffres">{fr?"Dossier":"Folder"} n° {String(convs.length + (courant && !activeId ? 1 : 0) || 1).padStart(3, "0")}</span>
            <span role="status">{routing ? (fr?"L'orchestrateur lit la demande…":"The orchestrator reads the request…") : workflow ? `${(workflow.agents||[]).length} ${fr?"spécialiste":"specialist"}${(workflow.agents||[]).length!==1?"s":""} · ${TYPES[workflow.type] || workflow.type}` : (fr?"Orchestrateur · 9 spécialistes IA":"Orchestrator · 9 AI specialists")}</span>
            {workflow?.priority==="urgent" && <span className="sb-pastille alerte-p">Urgent</span>}
            {workflow?.priority==="high" && <span className="sb-pastille or">{fr?"Prioritaire":"High"}</span>}
            {workflow?.fallback && <span className="sb-pastille alerte-p" title={workflow.user_message}>{fr?"Routage automatique":"Auto routing"}</span>}
          </p>
          <h1 className="sb-titre" ref={titreRef} key={courant?.i ?? "vide"}>{titre}</h1>

          {/* La question s'écrit comme l'intitulé du dossier */}
          <div className="composer-wrap sb-saisie" data-demo>
            <div className="composer">
              <label htmlFor="z12-question" className="sb-etiquette">{courant ? (fr?"Question suivante pour ce dossier":"Next question for this folder") : (fr?"Votre question":"Your question")}</label>
              <textarea
                id="z12-question"
                ref={inputRef}
                className="composer-input"
                placeholder={fr?"Posez une question, déposez un document, ou lancez une analyse…":"Ask a question, drop a document, or run an analysis…"}
                value={input}
                onChange={(e:any)=>setInput(e.target.value)}
                rows={2}
                onInput={(e:any) => { e.target.style.height="auto"; e.target.style.height=Math.min(e.target.scrollHeight,160)+"px"; }}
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
                    <span>{fr?"RAG documents":"RAG documents"}</span>
                  </button>
                  <BudgetBadge lang={lang}/>
                  <button type="button" className={`tool-chip ${activeFolder?"on":""}`} onClick={()=>setView&&setView("docs")}
                    title={fr?"Dossier client dont les agents lisent les documents. Cliquez pour le changer.":"Client folder the agents read. Click to change."}>
                    <span>{activeFolder ? activeFolderLabel(activeFolder) : (fr?"Aucun dossier client":"No client folder")}</span>
                  </button>
                  <button type="button" className={`tool-chip ${webOn?"on":""}`} aria-pressed={webOn} onClick={()=>setWebOn((v:boolean)=>!v)}>
                    <span>{fr?"Recherche web":"Web search"}</span>
                  </button>
                </div>
                <button type="button" className="send-btn" disabled={loading||routing||readingFiles>0||!input.trim()} onClick={send} aria-busy={enCours ? true : undefined}>
                  <span>{fr?"Envoyer":"Send"}</span>
                  <svg viewBox="0 0 16 16" className="i" aria-hidden="true"><path d="M2 8l12-5-5 12-2-5z"/></svg>
                </button>
              </div>
            </div>
          </div>
          {(
            <p className="sb-exemples">
              <span>{fr?"Exemples :":"Examples:"}</span>
              {quickPrompts.map((q: string, i: number) => (
                <button type="button" key={i} className="sb-exemple" onClick={()=>{ setInput(q); inputRef.current?.focus(); }}>{q}</button>
              ))}
            </p>
          )}

          {/* Le dossier : couverture et pages signées, empilées */}
          <section className="sb-dossier" data-preuve aria-live="polite" aria-busy={enCours ? true : undefined} aria-label={fr?"Le dossier":"The folder"}>
            {pages.length === 0 && !routing ? (
              <div className="sb-pile sb-pile-vide">
                <div className="sb-feuille devant vide">
                  <p className="sb-vide-titre">{fr?"Le dossier attend sa question.":"The folder awaits its question."}</p>
                  <p className="sb-vide-texte">{fr
                    ? "L'orchestrateur choisit les spécialistes ; chacun signe sa page, qui vient se ranger ici. La synthèse se pose en couverture."
                    : "The orchestrator picks the specialists; each one signs a page that lands here. The synthesis becomes the cover."}</p>
                  <div className="sb-vide-lignes" aria-hidden="true"><span/><span/><span/></div>
                </div>
                {signets(AGENTS_STUDIO.map((a: any) => a.id), false)}
              </div>
            ) : (
              <div className="sb-pile">
                <div className="sb-feuilles">{ordre.map(feuille)}</div>
                {signets(pages.map((p: any) => p.id), true)}
              </div>
            )}
            {courant?.reponse && !enCours && (
              <div className="sb-actions">
                <button type="button" className="sa-lien" onClick={()=>copy(courant.reponse.content, courant.reponse.i)}>
                  {copied===courant.reponse.i?(fr?"Copié ✓":"Copied ✓"):(fr?"Copier la couverture":"Copy the cover")}
                </button>
                <button type="button" className="sa-lien" onClick={()=>{localStorage.setItem("z12-sandbox-prefill",courant.reponse.content);setView("sandbox");}}>
                  {fr?"Ouvrir dans la Sandbox":"Open in Sandbox"}
                </button>
                <button type="button" className="sa-lien" onClick={() => { const last = [...msgs].reverse().find((m) => m.role === "user"); if (last) { window.dispatchEvent(new CustomEvent("z12-orchestrate", {detail: {question: last.content}})); } }}>
                  Multi-experts
                </button>
              </div>
            )}
          </section>

          {/* Dossiers précédents de cette conversation (du plus récent au plus ancien) */}
          {dossiers.length > 1 && (
            <section className="sb-precedents" aria-label={fr?"Questions précédentes":"Previous questions"}>
              <h2 className="sb-section-titre">{fr?"Plus tôt dans ce dossier":"Earlier in this folder"}</h2>
              {dossiers.slice(0, -1).reverse().map((d: any) => (
                <details className="sb-precedent" key={d.i}>
                  <summary>
                    <span className="sb-precedent-q">{d.question.display ?? d.question.content}</span>
                    {d.question.files?.length > 0 && <span data-testid="msg-files" className="sb-precedent-f">{d.question.files.map((f: any) => f.name).join(", ")}</span>}
                  </summary>
                  {d.reponse && <div className="sb-feuille-corps" dangerouslySetInnerHTML={{__html:renderText(d.reponse.content)}}/>}
                </details>
              ))}
            </section>
          )}
          {courant?.question.files?.length > 0 && (
            <ul data-testid="msg-files" className="sb-fichiers">
              {courant.question.files.map((f:any, k:number) => (
                <li key={k} className={f.failed ? "echec" : ""}>{f.name} <span>— {f.note}</span></li>
              ))}
            </ul>
          )}
          <div ref={threadRef} aria-hidden="true" />
        </div>
      </div>

      {/* Sommaire du dossier (ordinateur) */}
      <aside className="sb-sommaire" aria-label={fr?"Sommaire":"Contents"}>
        <h2 className="sb-section-titre">{fr?"Sommaire":"Contents"}</h2>
        {pages.length === 0 ? (
          <p className="sb-vide-court">{routing ? (fr?"Plan en préparation…":"Plan in progress…") : (fr?"Les pages apparaîtront avec le plan de l'orchestrateur.":"Pages appear with the orchestrator's plan.")}</p>
        ) : (
          <ol className="sb-toc">
            {pages.map((p: any, k: number) => (
              <li key={p.id} data-statut={p.statut}>
                <button type="button" className={"sb-toc-entree" + (ordre[0]?.id === p.id ? " actif" : "")} onClick={() => ouvrirPage(p.id)} aria-current={ordre[0]?.id === p.id ? "true" : undefined}>
                  <span className="sb-toc-num chiffres">{p.couverture && !p.auteur ? "—" : String(k + (pages[0]?.couverture && !pages[0]?.auteur ? 0 : 1)).padStart(2, "0")}</span>
                  <span className="sb-toc-texte">
                    <strong>{p.couverture && !p.auteur ? (fr?"Couverture":"Cover") : nomComplet(p.auteur)}</strong>
                    <span>{p.couverture && !p.auteur ? (fr?"Synthèse":"Synthesis") : ETATS[p.statut] || p.statut}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <h2 className="sb-section-titre" style={{marginTop:32}}>{fr?"Dossiers précédents":"Previous folders"}</h2>
        {convs.length === 0 ? <p className="sb-vide-court">{fr?"Aucun dossier pour l'instant.":"No folders yet."}</p> : (
          <ul className="sb-historique">
            {convs.slice(0,8).map((conv: any) => (
              <li key={conv.id}>
                <button type="button" className="sb-histo" onClick={()=>{setActiveId(conv.id);setMsgs(withShortWelcome(conv.messages||[]));}}>
                  <span className="sb-histo-titre">{conv.title||"Conversation"}</span>
                  <span className="sb-histo-date chiffres">{fmtTime(conv.updatedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="sb-cout">
          <span>{fr?"Tokens de la session":"Session tokens"}</span>
          <strong className="chiffres">{msgs.reduce((acc: number, m: any) => acc + (m.content?.length||0), 0).toLocaleString()}</strong>
        </div>
      </aside>
    </div>
  );
}
