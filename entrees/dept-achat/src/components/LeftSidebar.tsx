import {
  BarChart3,
  BotMessageSquare,
  Boxes,
  Building2,
  CalendarDays,
  KanbanSquare,
  LayoutDashboard,
  Mail,
  Settings,
  ShoppingCart,
  X,
} from 'lucide-react';
import { useEffect, useRef, type ComponentType, type RefObject } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { NAVIGATION_ITEMS } from '../data/navigation';
import type { NavSectionId } from '../types/procurement';

interface LeftSidebarProps {
  isOpen: boolean;
  isDesktopViewport: boolean;
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  onCloseMobile: () => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
}

const NAV_ICONS: Record<NavSectionId, ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  orchestrator: BotMessageSquare,
  communications: Mail,
  orders: ShoppingCart,
  suppliers: Building2,
  inventory: Boxes,
  kanban: KanbanSquare,
  calendar: CalendarDays,
  analytics: BarChart3,
  settings: Settings,
};

function SidebarContent({
  pillId,
  activeSection,
  onSelectSection,
  floating,
  showCloseButton,
  onCloseMobile,
  closeButtonRef,
}: {
  pillId: string;
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  floating?: boolean;
  showCloseButton?: boolean;
  onCloseMobile?: () => void;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div
      className={`v35-sidebar-bg flex h-full w-full flex-col text-slate-100 select-none ${
        floating ? 'rounded-[1.75rem] shadow-[0_18px_40px_-18px_rgba(18,18,43,0.55)]' : ''
      }`}
    >
      <div className="flex h-16 items-center justify-between px-5">
        <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-accent)] text-white"
          >
            <ShoppingCart className="h-4 w-4" />
          </span>
          Dept achat
        </span>
        {showCloseButton && onCloseMobile && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Fermer le menu principal"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Menu principal Dept achat"
        className="flex-1 space-y-1 overflow-y-auto px-3 pb-5 pt-3"
      >
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                if (showCloseButton && onCloseMobile) {
                  onCloseMobile();
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium whitespace-nowrap hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                isActive
                  ? 'text-[var(--color-sidebar-start)]'
                  : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={pillId}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl bg-white shadow-md"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

    </div>
  );
}

export function LeftSidebar({
  isOpen,
  isDesktopViewport,
  activeSection,
  onSelectSection,
  onCloseMobile,
  returnFocusRef,
}: LeftSidebarProps) {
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
          onCloseMobile();
          returnFocusRef.current?.focus();
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
    return undefined;
  }, [isDesktopViewport, isOpen, onCloseMobile, returnFocusRef]);

  const handleCloseWithFocusReturn = () => {
    onCloseMobile();
    window.requestAnimationFrame(() => {
      returnFocusRef.current?.focus();
    });
  };

  return (
    <>
      {/* Desktop collapsible sidebar */}
      <motion.aside
        ref={desktopAsideRef}
        id="left-navigation-sidebar"
        aria-label="Menu principal Dept achat"
        aria-hidden={!desktopVisible}
        inert={!desktopVisible ? true : undefined}
        initial={false}
        animate={{ width: isOpen ? 288 : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`hidden shrink-0 overflow-hidden lg:block ${
          desktopVisible ? 'visible' : 'invisible'
        }`}
      >
        <div className="sticky top-0 h-screen h-[100dvh] w-72 p-3">
          <SidebarContent
            pillId="nav-pill-desktop"
            floating
            activeSection={activeSection}
            onSelectSection={onSelectSection}
          />
        </div>
      </motion.aside>

      {/* Mobile & tablet drawer */}
      <AnimatePresence>
        {!isDesktopViewport && isOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={handleCloseWithFocusReturn}
              aria-hidden="true"
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            />
            <motion.aside
              id="left-navigation-sidebar-mobile"
              role="dialog"
              aria-modal="true"
              aria-label="Menu principal Dept achat"
              initial={{ x: -264 }}
              animate={{ x: 0 }}
              exit={{ x: -264 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-64 shadow-xl"
            >
              <SidebarContent
                pillId="nav-pill-mobile"
                activeSection={activeSection}
                onSelectSection={onSelectSection}
                showCloseButton
                onCloseMobile={handleCloseWithFocusReturn}
                closeButtonRef={mobileCloseBtnRef}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
