import { ShieldAlert, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { useFonctionsMotionPretes } from './motion/chargementMotion';
import { getAgentDisplayStatus, SPECIALIZED_AGENTS } from '../data/agents';
import { AGENT_STATUS_LABELS, type AgentId } from '../types/procurement';
import { animationsEnabled } from './motion/motionPrefs';
import { gsap } from './motion/vie';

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
    <div className="flex h-full w-80 max-w-[88vw] flex-col border-l border-[var(--color-filet)] bg-[var(--color-surface)]">
      <div className="flex h-[4.5rem] items-center justify-between gap-2 border-b border-[var(--color-filet)] px-4">
        <div className="min-w-0">
          <h2 className="font-display text-[15px] font-semibold text-[var(--color-encre)] whitespace-nowrap">
            Agents IA spécialisés
          </h2>
          <p className="chiffres text-[13px] text-[var(--color-encre-2)]">
            {selectedCount} / {totalCount} autorisé(s) localement
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Fermer le volet des agents IA"
          className="pressable anneau cible inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-encre-2)] hover:bg-[var(--color-lavande)] hover:text-[var(--color-encre)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center gap-2 border-b border-[var(--color-filet)] px-3 py-2 text-[13px]">
        <button
          type="button"
          onClick={onSelectAll}
          className="pressable anneau cible min-h-9 rounded-full px-3 font-semibold text-[var(--color-accent)] hover:bg-[var(--color-lavande)] whitespace-nowrap"
        >
          Tout autoriser
        </button>
        <button
          type="button"
          onClick={onClearAll}
          className="pressable anneau cible min-h-9 rounded-full px-3 font-medium text-[var(--color-encre-2)] hover:bg-[var(--color-lavande)] hover:text-[var(--color-encre)] whitespace-nowrap"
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
              className={`pressable flex cursor-pointer items-start gap-3 rounded-xl border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--color-accent)] ${
                isChecked
                  ? 'border-[var(--color-accent)]/50 bg-[var(--color-lavande)]'
                  : 'border-[var(--color-filet)] bg-[var(--color-surface)] hover:border-[var(--color-accent)]/30'
              }`}
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => onToggleAgent(agent.id)}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[var(--color-accent)] focus:outline-none"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                  <span className="text-sm font-semibold text-[var(--color-encre)]">
                    {agent.name}
                  </span>
                  <span
                    data-agent-status={effectiveStatus}
                    className={`text-xs font-semibold ${
                      effectiveStatus === 'desactive'
                        ? 'text-[var(--color-encre-2)]'
                        : 'text-[var(--color-traitement)]'
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>
                <p className="text-[13px] font-medium text-[var(--color-accent-fort)]">
                  {agent.subtitle}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-encre-2)]">
                  {agent.description}
                </p>
                {agent.humanValidationRequired && (
                  <p className="mt-1.5 inline-flex rounded-full bg-[var(--color-traitement-doux)] px-2 py-0.5 text-xs font-semibold text-[var(--color-traitement)]">
                    Validation humaine requise
                  </p>
                )}
              </div>
            </label>
          );
        })}
      </div>

      <div className="border-t border-[var(--color-filet)] bg-[var(--color-fond)] p-3.5 text-[13px] leading-relaxed text-[var(--color-encre-2)]">
        <div className="flex items-start gap-2">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]"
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
  const panneauRef = useRef<HTMLDivElement | null>(null);
  const motionPret = useFonctionsMotionPretes();
  const premierRendu = useRef(true);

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

  // Le volet glisse (translateX + fondu, 240 ms) ; la place qu'il occupe change en une fois.
  useLayoutEffect(() => {
    const panneau = panneauRef.current;
    if (!panneau) return;
    const animer = !premierRendu.current && isDesktopViewport && animationsEnabled();
    premierRendu.current = false;
    gsap.killTweensOf(panneau);
    if (!animer) {
      gsap.set(panneau, { xPercent: isOpen ? 0 : 100, autoAlpha: isOpen ? 1 : 0 });
      return;
    }
    if (isOpen) {
      // Visible dès le début de l'ouverture (contenu accessible tout de suite) ; seuls l'opacité et
      // le glissement s'animent. La fermeture garde autoAlpha pour finir en visibility: hidden.
      gsap.set(panneau, { visibility: 'visible' });
      gsap.fromTo(panneau, { xPercent: 100, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.24, ease: 'power3.out' });
    } else {
      gsap.to(panneau, { xPercent: 100, autoAlpha: 0, duration: 0.24, ease: 'power2.in' });
    }
  }, [isOpen, isDesktopViewport]);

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
      <aside
        ref={desktopAsideRef}
        id="right-agents-sidebar"
        aria-label="Sélection des agents IA"
        aria-hidden={!desktopVisible}
        inert={!desktopVisible ? true : undefined}
        style={{ width: isOpen ? 320 : 0 }}
        className="relative z-30 hidden shrink-0 lg:block"
      >
        <div ref={panneauRef} className="sticky top-0 ml-auto h-screen h-[100dvh] w-80" style={{ marginLeft: isOpen ? 0 : -320 }}>
          <AgentsPanelBody
            selectedAgentIds={selectedAgentIds}
            onToggleAgent={onToggleAgent}
            onSelectAll={onSelectAll}
            onClearAll={onClearAll}
            onClose={handleCloseWithFocusReturn}
          />
        </div>
      </aside>

      <AnimatePresence>
        {!isDesktopViewport && isOpen && (
          <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
            <m.div
              initial={motionPret ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleCloseWithFocusReturn}
              aria-hidden="true"
              className="fixed inset-0 bg-[rgba(20,19,43,0.45)]"
            />
            <m.aside
              id="right-agents-sidebar-mobile"
              role="dialog"
              aria-modal="true"
              aria-label="Sélection des agents IA"
              initial={motionPret ? { x: 320 } : false}
              animate={{ x: 0 }}
              exit={{ x: 320 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full shadow-xl"
            >
              <AgentsPanelBody
                selectedAgentIds={selectedAgentIds}
                onToggleAgent={onToggleAgent}
                onSelectAll={onSelectAll}
                onClearAll={onClearAll}
                onClose={handleCloseWithFocusReturn}
                closeButtonRef={mobileCloseBtnRef}
              />
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
