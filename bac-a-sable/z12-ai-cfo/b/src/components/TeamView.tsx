// src/components/TeamView.tsx — VARIANTE B « Le dossier qui se monte »
// Trombinoscope éditorial : les neuf spécialistes en colonnes de magazine, dévoilés au défilement
// (ScrollTrigger) ; chaque portrait se pose pendant qu'on lit (scrub). Défilement fluide sur ordinateur.
import React from "react";
import { AGENTS_DEF } from '../utils/agentsConfig';
import { PageHead } from './PageHead';
import { Portrait } from '../atelier/Portrait';
import { gsap, mouvementReduit, revelerAuDefilement, defilementFluide, entreeEcran } from '../atelier/motion';

export function TeamView({lang, t}) {
  const fr = lang === "fr";
  const L = lang as "fr" | "en";
  const racine = React.useRef<HTMLElement>(null);
  const corps = React.useRef<HTMLDivElement>(null);
  const contenu = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!corps.current) return;
    const a = entreeEcran(racine.current);
    const b = revelerAuDefilement(corps.current);
    const c = contenu.current ? defilementFluide(corps.current, contenu.current) : () => {};
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>(corps.current!.querySelectorAll(".tb-fiche .portrait")).forEach((el) => {
        gsap.from(el, { scale: 0.9, rotation: -4, scrollTrigger: { trigger: el, scroller: corps.current, start: "top 96%", end: "top 60%", scrub: 0.5 } });
      });
    });
    return () => { a(); b(); c(); mm.revert(); };
  }, []);
  return (
    <main className="page tb-page" data-screen-label="Team" ref={racine}>
      <PageHead demo title={fr?"Équipe CPA virtuelle":"Virtual CPA Team"} sub={fr?"9 spécialistes IA · prompts éditables · Claude Sonnet 4.5":"9 AI specialists · editable prompts · Claude Sonnet 4.5"}
        actions={<button className="btn">{fr?"Diagramme d'équipe":"Team diagram"}</button>}/>
      <div className="page-body" ref={corps}>
        <div className="tb-contenu" ref={contenu}>
          <p className="tb-chapo" data-revele>{fr
            ? <>Un orchestrateur, neuf spécialistes IA. Chacun signe <em>sa page</em> du dossier ; l'orchestrateur en rédige la couverture.</>
            : <>One orchestrator, nine AI specialists. Each signs <em>their page</em> of the folder; the orchestrator writes the cover.</>}</p>
          <ol className="tb-grille">
            {AGENTS_DEF.map((a, i) => (
              <li className="tb-fiche" key={a.id} data-revele>
                <span className="tb-num chiffres" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <Portrait agentId={a.id} taille={112} decoratif />
                <h2 className="tb-nom">{a.personName?.[L]}</h2>
                <p className="tb-role">{a.personTitle?.[L]}</p>
                <p className="tb-domaine">{a.domain?.[L]}</p>
                <p className="tb-meta"><span>{fr?"Spécialiste IA":"AI specialist"}</span> · {a.webSearch ? (fr?"recherche web et documents":"web search and documents") : (fr?"documents du dossier":"folder documents")} · <span className="chiffres" style={{color:"inherit",fontWeight:400}}>{a.webSearch?"sonnet-4-5 + web":"sonnet-4-5"}</span></p>
                <button className="btn">{fr?"Modifier le prompt":"Edit prompt"}</button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </main>
  );
}
