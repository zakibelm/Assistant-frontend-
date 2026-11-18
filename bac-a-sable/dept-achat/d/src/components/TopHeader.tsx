import { ChevronRight, LogOut, Menu, PanelRightClose, PanelRightOpen, Search } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { motion } from 'motion/react';
import { PaletteCommandes } from './studio/PaletteCommandes';
import { SPECIALIZED_AGENTS } from '../data/agents';
import { ROLE_LABELS, type AuthUser } from '../services/authClient';
import type { NavSectionId } from '../types/procurement';

interface TopHeaderProps {
  sectionTitle: string;
  activeSection: NavSectionId;
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  selectedAgentsCount: number;
  leftToggleRef: RefObject<HTMLButtonElement | null>;
  rightToggleRef: RefObject<HTMLButtonElement | null>;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  currentUser?: AuthUser;
  onLogout?: () => void;
  onSelectSection?: (section: NavSectionId) => void;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

const BOUTON_ROND =
  'pressable anneau cible inline-flex h-10 items-center justify-center rounded-full text-[var(--color-encre)] hover:bg-[var(--color-lavande)]';

export function TopHeader({
  sectionTitle,
  activeSection,
  leftSidebarOpen,
  rightSidebarOpen,
  selectedAgentsCount,
  leftToggleRef,
  rightToggleRef,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  currentUser,
  onLogout,
  onSelectSection,
}: TopHeaderProps) {
  const [palette, setPalette] = useState(false);
  const paletteRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, []);
  const ONGLETS: { id: NavSectionId; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' },
    { id: 'orchestrator', label: 'Assistant IA' },
    { id: 'orders', label: 'Achats & Commandes' },
  ];
  const showRole =
    currentUser !== undefined &&
    currentUser.displayName.trim().toLowerCase() !==
      ROLE_LABELS[currentUser.role].toLowerCase();

  return (
    <header className="sticky top-0 z-20 flex h-[4.5rem] shrink-0 items-center justify-between gap-2 border-b border-[var(--color-filet)] bg-[var(--color-fond)] px-3 sm:gap-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          ref={leftToggleRef}
          type="button"
          onClick={onToggleLeftSidebar}
          aria-expanded={leftSidebarOpen}
          aria-controls="left-navigation-sidebar"
          aria-label={
            leftSidebarOpen
              ? 'Réduire le menu principal'
              : 'Ouvrir le menu principal'
          }
          className={`${BOUTON_ROND} w-10 shrink-0 border border-[var(--color-filet)] bg-[var(--color-surface)]`}
        >
          <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>

        <nav aria-label="Fil d’Ariane" className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden text-[var(--color-encre-2)] md:inline">Achats</span>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-[var(--color-encre-2)] md:inline" aria-hidden="true" />
          <span className="min-w-0 truncate font-display text-[15px] font-semibold text-[var(--color-encre)]" aria-current="page">
            {sectionTitle}
          </span>
        </nav>

        {onSelectSection && !(activeSection === 'orchestrator' && rightSidebarOpen) && (
          <nav aria-label="Raccourcis" className="ml-2 hidden items-center gap-1 border-l border-[var(--color-filet)] pl-3 xl:flex">
            {ONGLETS.map((o) => {
              const actif = activeSection === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onSelectSection(o.id)}
                  aria-current={actif ? 'true' : undefined}
                  className={`pressable anneau relative min-h-10 rounded-full px-3 text-[13px] font-semibold whitespace-nowrap ${actif ? 'text-[var(--color-encre)]' : 'text-[var(--color-encre-2)] hover:text-[var(--color-encre)]'}`}
                >
                  {actif && (
                    <motion.span layoutId="onglet-actif" aria-hidden="true" className="absolute inset-0 rounded-full bg-[var(--color-surface)] shadow-[0_4px_14px_-8px_rgba(20,19,43,0.45)]" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />
                  )}
                  <span className="relative">{o.label}</span>
                </button>
              );
            })}
          </nav>
        )}
        {onSelectSection && (
          <button
            ref={paletteRef}
            type="button"
            onClick={() => setPalette(true)}
            aria-label="Aller à un module (Ctrl ou ⌘ + K)"
            className="pressable anneau cible ml-auto hidden min-h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] pl-3 pr-1.5 text-[13px] text-[var(--color-encre-2)] hover:border-[var(--color-accent)]/40 md:inline-flex"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden w-32 text-left 2xl:inline">Aller à un module…</span>
            <kbd className="rounded-full bg-[var(--color-fond)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-encre-2)]">⌘K</kbd>
          </button>
        )}
      </div>
      {onSelectSection && (
        <PaletteCommandes ouvert={palette} onFermer={() => setPalette(false)} onChoisir={onSelectSection} retourRef={paletteRef} />
      )}

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {activeSection === 'orchestrator' && (
          <button
            ref={rightToggleRef}
            type="button"
            onClick={onToggleRightSidebar}
            aria-expanded={rightSidebarOpen}
            aria-controls="right-agents-sidebar"
            aria-label={`Agents IA (${selectedAgentsCount}/${SPECIALIZED_AGENTS.length})`}
            className={`${BOUTON_ROND} gap-2 border border-[var(--color-filet)] bg-[var(--color-surface)] px-3 text-[13px] font-semibold whitespace-nowrap`}
          >
            {rightSidebarOpen ? (
              <PanelRightClose className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Agents IA</span>
            <span className="chiffres text-[var(--color-accent)]">
              ({selectedAgentsCount}/{SPECIALIZED_AGENTS.length})
            </span>
          </button>
        )}

        {currentUser && onLogout && (
          <div className="flex items-center gap-1 rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] p-1 sm:gap-2 sm:pr-1.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-lavande)] text-xs font-semibold text-[var(--color-accent-fort)]"
            >
              {initialsOf(currentUser.displayName)}
            </span>
            <span className="hidden leading-tight xl:block">
              <span className="block text-[13px] font-semibold text-[var(--color-encre)]">
                {currentUser.displayName}
              </span>
              {showRole && (
                <span className="block text-xs text-[var(--color-encre-2)]">
                  {ROLE_LABELS[currentUser.role]}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className={`${BOUTON_ROND} h-9 gap-1.5 px-2.5 text-[13px] font-medium sm:px-3`}
            >
              <LogOut className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              <span className="hidden sm:inline">Se déconnecter</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
