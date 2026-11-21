// src/components/TeamView.tsx — VARIANTE A « Le dispatch »
// Un spécialiste en grand format avec sa fiche ; les huit autres en grille. Toucher un portrait
// l'amène au premier plan (GSAP Flip) ; la grille se dévoile au défilement (ScrollTrigger).
import React from "react";
import { AGENTS_STUDIO, AGENTS_DEF } from '../utils/agentsConfig';
import { PageHead } from './PageHead';
import { Portrait } from '../atelier/Portrait';
import { chargerMouvement, moteurPret, mouvementReduit } from '../atelier/mouvement';

export function TeamView({lang, t}) {
  const fr = lang === "fr";
  const [choisi, setChoisi] = React.useState<string>(AGENTS_STUDIO[1]?.id || AGENTS_STUDIO[0].id);
  const etatFlip = React.useRef<any>(null);
  const corps = React.useRef<HTMLDivElement>(null);
  const contenu = React.useRef<HTMLDivElement>(null);
  const racine = React.useRef<HTMLElement>(null);
  const def = (id: string) => AGENTS_DEF.find(d => d.id === id);
  const choisir = (id: string) => {
    if (id === choisi) return;
    const M = moteurPret();
    if (M && !mouvementReduit()) etatFlip.current = M.Flip.getState(".ta-equipe [data-flip-id]");
    setChoisi(id);
  };
  React.useLayoutEffect(() => {
    if (!etatFlip.current) return;
    const etat = etatFlip.current; etatFlip.current = null;
    const M = moteurPret(); if (!M) return;
    const { gsap, Flip } = M;
    Flip.from(etat, { targets: ".ta-equipe [data-flip-id]", duration: 0.6, ease: "power3.inOut", scale: true, absolute: false,
      onEnter: (els: Element[]) => gsap.fromTo(els, { opacity: 0.4, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.4 }) });
    gsap.from(".ta-fiche-texte > *", { y: 10, opacity: 0.4, duration: 0.4, stagger: 0.05 });
  }, [choisi]);
  React.useEffect(() => {
    if (!corps.current) return;
    // Entrée seulement si le moteur est déjà là ; défilement révélé et Lenis dès qu'il arrive.
    const pret = moteurPret();
    const stopEntree = pret ? pret.entreeEcran(racine.current) : () => {};
    let arret = () => {}; let fini = false;
    chargerMouvement().then(({ revelerAuDefilement, defilementFluide }) => {
      if (fini || !corps.current) return;
      const stop = revelerAuDefilement(corps.current);
      const stopLenis = contenu.current ? defilementFluide(corps.current, contenu.current) : () => {};
      arret = () => { stop(); stopLenis(); };
    }).catch(() => {});
    return () => { fini = true; stopEntree(); arret(); };
  }, []);
  const a = def(choisi)!;
  return (
    <main className="page ta-page" data-screen-label="Team" ref={racine}>
      <PageHead demo title={fr?"Équipe CPA virtuelle":"Virtual CPA Team"} sub={fr?"9 spécialistes IA · prompts éditables · Claude Sonnet 4.5":"9 AI specialists · editable prompts · Claude Sonnet 4.5"}
        actions={<button className="btn">{fr?"Diagramme d'équipe":"Team diagram"}</button>}/>
      <div className="page-body" ref={corps}>
        <div className="ta-equipe" ref={contenu}>
          <section className="ta-fiche" aria-live="polite" aria-label={fr?"Spécialiste choisi":"Selected specialist"}>
            <div className="ta-fiche-portrait">
              <Portrait agentId={choisi} taille={200} flipId={choisi} decoratif />
            </div>
            <div className="ta-fiche-texte">
              <span className="ta-mention">{fr?"Spécialiste IA":"AI specialist"}</span>
              <h2 className="ta-nom">{a.personName?.[lang as "fr"|"en"] || a.name}</h2>
              <p className="ta-role">{a.personTitle?.[lang as "fr"|"en"]}</p>
              <p className="ta-domaine">{a.domain?.[lang as "fr"|"en"]}</p>
              <dl className="ta-details">
                <div><dt>{fr?"Modèle":"Model"}</dt><dd className="chiffres">{a.webSearch?"sonnet-4-5 + web":"sonnet-4-5"}</dd></div>
                <div><dt>{fr?"Outils":"Tools"}</dt><dd>{a.webSearch ? (fr?"Recherche web, documents":"Web search, documents") : (fr?"Documents du dossier":"Folder documents")}</dd></div>
              </dl>
              <button className="btn">{fr?"Modifier le prompt":"Edit prompt"}</button>
            </div>
          </section>
          <section className="ta-grille" aria-label={fr?"Les autres spécialistes":"Other specialists"}>
            <ul>
              {AGENTS_STUDIO.filter((x:any) => x.id !== choisi).map((x:any) => (
                <li key={x.id} data-revele>
                  <button type="button" className="ta-carte" onClick={() => choisir(x.id)} aria-label={`${def(x.id)?.personName?.[lang as "fr"|"en"]}, ${def(x.id)?.personTitle?.[lang as "fr"|"en"] || ""}`}>
                    <Portrait agentId={x.id} taille={48} flipId={x.id} decoratif />
                    <span className="ta-carte-nom">{def(x.id)?.personName?.[lang as "fr"|"en"]}</span>
                    <span className="ta-carte-role">{def(x.id)?.personTitle?.[lang as "fr"|"en"]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}
