import { ShieldAlert, X } from 'lucide-react';
import { useEffect, useRef, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { getAgentDisplayStatus, SPECIALIZED_AGENTS } from '../data/agents';
import { AGENT_STATUS_LABELS, type AgentId } from '../types/procurement';

interface AgentsSidebarProps {
  isOpen: boolean;
  isDesktopViewport: boolean;
  selectedAgentIds: AgentId[];
  onToggleAgent: (agentId: AgentId) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

function AgentsPanelBody({
  selectedAgentIds,
  onToggleAgent,
  onSelectAll,
  onClearAll,
  onClose,
  closeButtonRef,
}: Omit<AgentsSidebarProps, 'isOpen' | 'isDesktopViewport' | 'returnFocusRef'> & {
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const selectedCount = selectedAgentIds.length;
  const totalCount = SPECIALIZED_AGENTS.length;

  return (
    <div className="v35-glass flex h-full w-80 flex-col border-l border-indigo-950/10">
      <div className="flex h-16 items-center justify-between border-b border-indigo-950/10 px-4">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900 whitespace-nowrap">
            Agents IA spécialisés
          </h2>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            {selectedCount} / {totalCount} autorisé(s) localement
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Fermer le volet des agents IA"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-950/5 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-2 border-b border-indigo-950/10 px-4 py-2.5 text-xs">
        <button
          type="button"
          onClick={onSelectAll}
          className="font-medium text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
        >
          Tout autoriser
        </button>
        <span className="text-slate-300" aria-hidden="true">
          ·
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
        >
          Tout décocher
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {SPECIALIZED_AGENTS.map((agent) => {
          const isChecked = selectedAgentIds.includes(agent.id);
          const effectiveStatus = getAgentDisplayStatus(agent, isChecked);
          const statusLabel = AGENT_STATUS_LABELS[effectiveStatus];

          return (
            <label
              key={agent.id}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                isChecked
                  ? 'border-indigo-300 bg-indigo-50/70'
                  : 'border-indigo-950/10 bg-white/80 hover:border-indigo-200 hover:bg-white'
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => onToggleAgent(agent.id)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-slate-900">
                    {agent.name}
                  </span>
                  <span
                    data-agent-status={effectiveStatus}
                    className={`font-mono text-[11px] font-medium ${
                      effectiveStatus === 'desactive'
                        ? 'text-slate-500'
                        : 'text-amber-800'
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>
                <p className="text-xs font-medium text-indigo-800/80">
                  {agent.subtitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {agent.description}
                </p>
                {agent.humanValidationRequired && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-800">
                    Validation humaine requise
                  </p>
                )}
              </div>
            </label>
          );
        })}
      </div>

      <div className="border-t border-indigo-950/10 bg-white/60 p-3.5 text-xs leading-relaxed text-slate-600">
        <div className="flex items-start gap-2">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700"
            aria-hidden="true"
          />
          <p>
            Cocher un agent le rend uniquement éligible localement. Tous les
            agents sont actuellement non connectés au serveur et soumis aux
            futures permissions backend.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AgentsSidebar({
  isOpen,
  isDesktopViewport,
  selectedAgentIds,
  onToggleAgent,
  onSelectAll,
  onClearAll,
  onClose,
  returnFocusRef,
}: AgentsSidebarProps) {
  const desktopAsideRef = useRef<HTMLElement | null>(null);
  const mobileCloseBtnRef = useRef<HTMLButtonElement | null>(null);

  const desktopVisible = isDesktopViewport && isOpen;

  useEffect(() => {
    const el = desktopAsideRef.current;
    if (!el) return;
    if (desktopVisible) {
      el.removeAttribute('inert');
      el.inert = false;
    } else {
      el.setAttribute('inert', '');
      el.inert = true;
    }
  }, [desktopVisible]);

  useEffect(() => {
    if (!isDesktopViewport && isOpen) {
      mobileCloseBtnRef.current?.focus();

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          onClose();
          returnFocusRef.current?.focus();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
    return undefined;
  }, [isDesktopViewport, isOpen, onClose, returnFocusRef]);

  const handleCloseWithFocusReturn = () => {
    onClose();
    window.requestAnimationFrame(() => {
      returnFocusRef.current?.focus();
    });
  };

  return (
    <>
      {/* Desktop right collapsible sidebar */}
      <motion.aside
        ref={desktopAsideRef}
        id="right-agents-sidebar"
        aria-label="Sélection des agents IA"
        aria-hidden={!desktopVisible}
        inert={!desktopVisible ? true : undefined}
        initial={false}
        animate={{ width: isOpen ? 320 : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`hidden shrink-0 overflow-hidden lg:block ${
          desktopVisible ? 'visible' : 'invisible'
        }`}
      >
        <div className="sticky top-0 h-screen h-[100dvh] w-80">
          <AgentsPanelBody
            selectedAgentIds={selectedAgentIds}
            onToggleAgent={onToggleAgent}
            onSelectAll={onSelectAll}
            onClearAll={onClearAll}
            onClose={handleCloseWithFocusReturn}
          />
        </div>
      </motion.aside>

      {/* Mobile & tablet right drawer */}
      <AnimatePresence>
        {!isDesktopViewport && isOpen && (
          <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleCloseWithFocusReturn}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            />
            <motion.aside
              id="right-agents-sidebar-mobile"
              role="dialog"
              aria-modal="true"
              aria-label="Sélection des agents IA"
              initial={{ x: 320 }}
              animate={{ x: 0 }}
              exit={{ x: 320 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full bg-white shadow-xl"
            >
              <AgentsPanelBody
                selectedAgentIds={selectedAgentIds}
                onToggleAgent={onToggleAgent}
                onSelectAll={onSelectAll}
                onClearAll={onClearAll}
                onClose={handleCloseWithFocusReturn}
                closeButtonRef={mobileCloseBtnRef}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
