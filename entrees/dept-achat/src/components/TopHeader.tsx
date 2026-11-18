import { ChevronRight, LogOut, Menu, PanelRightClose, PanelRightOpen } from 'lucide-react';
import type { RefObject } from 'react';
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
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}

const DATE_FORMATTER = new Intl.DateTimeFormat('fr-CA', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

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
}: TopHeaderProps) {
  const showRole =
    currentUser !== undefined &&
    currentUser.displayName.trim().toLowerCase() !==
      ROLE_LABELS[currentUser.role].toLowerCase();

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 bg-[rgba(248,247,252,0.85)] px-4 pt-3 backdrop-blur-sm sm:px-6">
      <div className="da-card flex min-w-0 items-center gap-3 !rounded-full py-1.5 pl-1.5 pr-4">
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
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 hover:bg-[var(--color-lavender-soft)] hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-strong)]"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <nav aria-label="Fil d’Ariane" className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden text-slate-600 sm:inline">Achats</span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" aria-hidden="true" />
          <span className="truncate font-display font-semibold text-slate-900" aria-current="page">
            {sectionTitle}
          </span>
        </nav>

        <span className="hidden border-l border-slate-200 pl-3 text-xs text-slate-600 md:inline">
          {DATE_FORMATTER.format(new Date())}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {activeSection === 'orchestrator' && (
          <button
            ref={rightToggleRef}
            type="button"
            onClick={onToggleRightSidebar}
            aria-expanded={rightSidebarOpen}
            aria-controls="right-agents-sidebar"
            className="da-card inline-flex items-center gap-2 !rounded-full px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-strong)] whitespace-nowrap"
          >
            {rightSidebarOpen ? (
              <PanelRightClose className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
            ) : (
              <PanelRightOpen className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
            )}
            <span>Agents IA</span>
            <span className="font-mono text-[var(--color-accent-strong)] tabular-nums">
              ({selectedAgentsCount}/{SPECIALIZED_AGENTS.length})
            </span>
          </button>
        )}

        {currentUser && onLogout && (
          <div className="da-card flex items-center gap-2.5 !rounded-full py-1.5 pl-1.5 pr-2">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-sidebar-end)] text-xs font-semibold text-white"
            >
              {initialsOf(currentUser.displayName)}
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-xs font-semibold text-slate-900">
                {currentUser.displayName}
              </span>
              {showRole && (
                <span className="block text-[11px] text-slate-600">
                  {ROLE_LABELS[currentUser.role]}
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Se déconnecter"
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-slate-800 hover:bg-[var(--color-lavender-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-strong)]"
            >
              <LogOut className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
