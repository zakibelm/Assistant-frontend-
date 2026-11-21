// Cadre de portrait commun à toute l'application : la photo (ou le monogramme), et un anneau
// dessiné en SVG qui porte le statut du spécialiste (attente, au travail, terminé, erreur).
import React from "react";
import { srcsetPortrait } from "./portraits";
import { AGENTS_DEF } from "../utils/agentsConfig";

export type Statut = "idle" | "pending" | "working" | "done" | "error" | undefined | null;

const nomDe = (id: string) => AGENTS_DEF.find(a => a.id === id)?.personName?.fr || id;
const initiales = (nom: string) => nom.split(/[\s-]+/).filter(Boolean).map(m => m[0]).join("").slice(0, 2).toUpperCase();

export function Portrait({ agentId, taille = 40, statut, decoratif = false, className = "", flipId, ...reste }:
  { agentId: string; taille?: number; statut?: Statut; decoratif?: boolean; className?: string; flipId?: string; [k: string]: any }) {
  const nom = nomDe(agentId);
  const img = srcsetPortrait(agentId);
  const libelle = statut === "working" ? `${nom}, au travail` : statut === "done" ? `${nom}, terminé` : statut === "error" ? `${nom}, en erreur` : nom;
  return (
    <span className={"portrait " + className} data-statut={statut || "idle"} data-agent={agentId} data-flip-id={flipId}
      style={{ ["--s" as any]: `${taille}px` }} role={decoratif ? undefined : "img"} aria-label={decoratif ? undefined : libelle}
      aria-hidden={decoratif ? true : undefined} title={decoratif ? undefined : nom} {...reste}>
      {img ? (
        <img className="portrait-img" src={img.src} srcSet={img.srcSet} sizes={`${taille}px`} width={taille} height={taille}
          alt="" decoding="async" draggable={false} />
      ) : (
        <span className="portrait-mono" aria-hidden="true">{initiales(nom)}</span>
      )}
      <svg className="portrait-anneau" viewBox="0 0 40 40" aria-hidden="true">
        <circle className="fond" cx="20" cy="20" r="19.25" />
        <circle className="arc" cx="20" cy="20" r="19.25" pathLength={100} transform="rotate(-90 20 20)" />
      </svg>
      <span className="portrait-badge" aria-hidden="true">
        {statut === "error"
          ? <svg viewBox="0 0 12 12"><path d="M6 3v3.5M6 8.6v.1" /></svg>
          : <svg viewBox="0 0 12 12"><path d="M3 6.2l2 2 4-4.4" /></svg>}
      </span>
    </span>
  );
}

export default Portrait;
