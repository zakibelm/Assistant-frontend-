import { useRef } from 'react';
import { ArrowRight, Layers, PlugZap, ShieldCheck } from 'lucide-react';
import { SPECIALIZED_AGENTS } from '../data/agents';
import { NAVIGATION_ITEMS } from '../data/navigation';
import { useVieEcran } from '../components/motion/vie';
import type { NavSectionId } from '../types/procurement';

interface ModulePlaceholderPageProps {
  sectionId: Exclude<NavSectionId, 'orchestrator'>;
  onOpenOrchestrator: () => void;
}

export function ModulePlaceholderPage({
  sectionId,
  onOpenOrchestrator,
}: ModulePlaceholderPageProps) {
  const pageRef = useRef<HTMLDivElement | null>(null);
  useVieEcran(pageRef, [sectionId]);
  const item = NAVIGATION_ITEMS.find((n) => n.id === sectionId);
  if (!item) return null;

  const connectedAgents = SPECIALIZED_AGENTS.filter((agent) =>
    item.plannedAgents.includes(agent.id),
  );

  return (
    <div ref={pageRef} className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="carte p-5 sm:p-8">
        <p data-entree className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-traitement-doux)] px-3 py-1 text-[13px] font-semibold text-[var(--color-traitement)]">
          <PlugZap className="h-3.5 w-3.5" aria-hidden="true" />
          {item.statusText}
        </p>
        <h1 data-titre className="mt-3 font-display text-[28px] font-bold leading-tight tracking-tight text-[var(--color-encre)] sm:text-[32px]">
          {item.label}
        </h1>
        <p data-entree className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-[var(--color-encre-2)]">
          {item.plannedScope}
        </p>

        <div data-entree className="mt-6 rounded-xl border border-dashed border-[var(--color-encre)]/20 bg-[var(--color-fond)] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            <div className="space-y-2 text-sm text-[var(--color-encre)]">
              <p className="font-semibold">Aucune donnée métier connectée dans le Lot A</p>
              <ul className="list-disc space-y-1 pl-4 text-[13px] leading-relaxed text-[var(--color-encre-2)]">
                {item.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {sectionId === 'dashboard' && (
          <div className="mt-6 rounded-xl border border-[var(--color-filet)] p-4 sm:p-5">
            <h2 className="text-[13px] font-semibold text-[var(--color-encre)]">
              Convention visuelle des priorités (sans données factices)
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-6 text-[13px] font-semibold">
              <span className="inline-flex items-center gap-2 text-[var(--color-negatif)]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-priority-high)]" aria-hidden="true" />
                Priorité haute
              </span>
              <span className="inline-flex items-center gap-2 text-[var(--color-traitement)]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-priority-medium)]" aria-hidden="true" />
                Priorité moyenne
              </span>
              <span className="inline-flex items-center gap-2 text-[var(--color-positif)]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-priority-low)]" aria-hidden="true" />
                Priorité faible
              </span>
            </div>
          </div>
        )}

        {sectionId === 'settings' && (
          <div className="mt-6 rounded-xl border border-[var(--color-filet)] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--color-encre)]">
                  Paramètres → Administration (préparation architecturale)
                </h2>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-encre-2)]">
                  Cette section accueillera le Centre de contrôle technique des
                  agents IA, la configuration de passerelle OmniRoute /
                  OpenRouter, le moteur privé local et l’isolation des
                  entreprises. Aucun secret ou SDK Gemini n’est utilisé.
                </p>
              </div>
            </div>
          </div>
        )}

        {connectedAgents.length > 0 && (
          <div data-entree className="mt-6">
            <h2 className="text-[13px] font-semibold text-[var(--color-encre)]">
              Agents prévus pour ce module (lots ultérieurs)
            </h2>
            <ul className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {connectedAgents.map((agent) => (
                <li key={agent.id} className="rounded-xl border border-[var(--color-filet)] p-3.5">
                  <p className="text-[13px] font-semibold text-[var(--color-encre)]">{agent.name}</p>
                  <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">{agent.subtitle}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div data-entree className="mt-8">
          <button
            type="button"
            onClick={onOpenOrchestrator}
            className="pressable anneau cible btn-action inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold whitespace-nowrap"
          >
            <span>Aller vers Assistant IA / Orchestrateur</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
