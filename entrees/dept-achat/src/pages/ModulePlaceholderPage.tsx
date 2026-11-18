import { ArrowRight, Layers, ShieldCheck } from 'lucide-react';
import { SPECIALIZED_AGENTS } from '../data/agents';
import { NAVIGATION_ITEMS } from '../data/navigation';
import type { NavSectionId } from '../types/procurement';

interface ModulePlaceholderPageProps {
  sectionId: Exclude<NavSectionId, 'orchestrator'>;
  onOpenOrchestrator: () => void;
}

export function ModulePlaceholderPage({
  sectionId,
  onOpenOrchestrator,
}: ModulePlaceholderPageProps) {
  const item = NAVIGATION_ITEMS.find((n) => n.id === sectionId);
  if (!item) return null;

  const connectedAgents = SPECIALIZED_AGENTS.filter((agent) =>
    item.plannedAgents.includes(agent.id),
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="v35-glass rounded-2xl border border-indigo-950/10 p-6 shadow-xs sm:p-8">
        <p className="text-xs font-medium text-indigo-800">
          {item.statusText}
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-900">
          {item.label}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
          {item.plannedScope}
        </p>

        <div className="mt-6 rounded-xl border border-indigo-950/10 bg-white/85 p-5">
          <div className="flex items-start gap-3">
            <Layers
              className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700"
              aria-hidden="true"
            />
            <div className="space-y-2 text-sm text-slate-700">
              <p className="font-medium text-slate-900">
                Aucune donnée métier connectée dans le Lot A
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
                {item.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {sectionId === 'dashboard' && (
          <div className="mt-6 rounded-xl border border-indigo-950/10 bg-white/85 p-5">
            <h2 className="text-xs font-semibold text-slate-900">
              Convention visuelle des priorités (sans données factices)
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-6 text-xs font-medium">
              <span className="inline-flex items-center gap-2 text-red-700">
                <span
                  className="h-2.5 w-2.5 rounded-sm bg-red-600"
                  aria-hidden="true"
                />
                Priorité haute
              </span>
              <span className="inline-flex items-center gap-2 text-amber-700">
                <span
                  className="h-2.5 w-2.5 rounded-sm bg-amber-500"
                  aria-hidden="true"
                />
                Priorité moyenne
              </span>
              <span className="inline-flex items-center gap-2 text-emerald-700">
                <span
                  className="h-2.5 w-2.5 rounded-sm bg-emerald-600"
                  aria-hidden="true"
                />
                Priorité faible
              </span>
            </div>
          </div>
        )}

        {sectionId === 'settings' && (
          <div className="mt-6 rounded-xl border border-indigo-950/10 bg-white/85 p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Paramètres → Administration (préparation architecturale)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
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
          <div className="mt-6">
            <h2 className="text-xs font-semibold text-slate-700">
              Agents prévus pour ce module (lots ultérieurs)
            </h2>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {connectedAgents.map((agent) => (
                <div
                  key={agent.id}
                  className="rounded-xl border border-indigo-950/10 bg-white/80 p-3.5"
                >
                  <p className="text-xs font-semibold text-slate-900">
                    {agent.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {agent.subtitle}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenOrchestrator}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent-strong)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4a37c0] whitespace-nowrap"
          >
            <span>Aller vers Assistant IA / Orchestrateur</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
