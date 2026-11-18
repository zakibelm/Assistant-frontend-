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
    <div ref={pageRef} className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-3 py-5 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:items-start lg:px-8">
      <div className="min-w-0 lg:col-start-1 lg:row-start-1">
        <p data-entree className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-traitement-doux)] px-3 py-1 text-[13px] font-semibold text-[var(--color-traitement)]">
          <PlugZap className="h-3.5 w-3.5" aria-hidden="true" />
          {item.statusText}
        </p>
        <h1 data-titre className="mt-3 font-display text-[32px] font-bold leading-[1.05] tracking-tight text-[var(--color-encre)] sm:text-[44px]">
          {item.label}
        </h1>
        <p data-entree className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-[var(--color-encre-2)] sm:text-base">
          {item.plannedScope}
        </p>
      </div>

      {/* Le rail : où agir maintenant, et ce qui viendra */}
      <aside aria-label="En attendant ce module" className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div data-entree className="encart p-5">
          <p className="text-[13px] font-semibold text-[var(--color-accent-encart)]">En attendant ce module</p>
          <p className="mt-1 text-sm leading-relaxed text-white/90">Préparez la demande avec l’assistant et les agents autorisés.</p>
          <button
            type="button"
            onClick={onOpenOrchestrator}
            className="pressable anneau-clair cible mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-[var(--color-encart)] hover:bg-[var(--color-accent-encart)]"
          >
            <span>Aller vers Assistant IA / Orchestrateur</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        {connectedAgents.length > 0 && (
          <div data-entree className="carte p-4">
            <h2 className="text-[13px] font-semibold text-[var(--color-encre)]">Agents prévus pour ce module (lots ultérieurs)</h2>
            <ul className="mt-2 divide-y divide-[var(--color-filet)]">
              {connectedAgents.map((agent) => (
                <li key={agent.id} className="py-2.5">
                  <p className="text-[13px] font-semibold text-[var(--color-encre)]">{agent.name}</p>
                  <p className="text-[13px] text-[var(--color-encre-2)]">{agent.subtitle}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-4 lg:col-start-1">
        <div data-entree className="rounded-2xl border border-dashed border-[var(--color-encre)]/20 p-4 sm:p-5">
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
          <div className="carte p-4 sm:p-5">
            <h2 className="text-[13px] font-semibold text-[var(--color-encre)]">Convention visuelle des priorités (sans données factices)</h2>
            <div className="mt-3 flex flex-wrap items-center gap-6 text-[13px] font-semibold">
              <span className="inline-flex items-center gap-2 text-[var(--color-negatif)]"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-priority-high)]" aria-hidden="true" />Priorité haute</span>
              <span className="inline-flex items-center gap-2 text-[var(--color-traitement)]"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-priority-medium)]" aria-hidden="true" />Priorité moyenne</span>
              <span className="inline-flex items-center gap-2 text-[var(--color-positif)]"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-priority-low)]" aria-hidden="true" />Priorité faible</span>
            </div>
          </div>
        )}

        {sectionId === 'settings' && (
          <div className="carte p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--color-encre)]">Paramètres → Administration (préparation architecturale)</h2>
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
      </div>
    </div>
  );
}
