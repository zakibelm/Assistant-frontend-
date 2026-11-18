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
import { useEffect, useLayoutEffect, useRef, type ComponentType, type RefObject } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { useFonctionsMotionPretes } from './motion/chargementMotion';
import { NAVIGATION_ITEMS } from '../data/navigation';
import { animationsEnabled } from './motion/motionPrefs';
import { gsap } from './motion/vie';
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

/** Menu mobile et tablette (dialogue) : libellés complets, aplat noir, pastille lavande active. */
function SidebarContent({
  pillId,
  activeSection,
  onSelectSection,
  showCloseButton,
  onCloseMobile,
  closeButtonRef,
}: {
  pillId: string;
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  showCloseButton?: boolean;
  onCloseMobile?: () => void;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div className="menu-degrade flex h-full w-full flex-col text-[var(--color-sur-menu)] select-none">
      <div className="flex h-16 items-center justify-between px-5">
        <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--color-lavande-fort)] text-[var(--color-actif-rail)]"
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
            className="pressable anneau-clair cible inline-flex items-center justify-center rounded-full p-2 text-[var(--color-sur-menu)] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav
        aria-label="Menu principal Dept achat"
        className="flex-1 space-y-1 overflow-y-auto px-3 pb-5 pt-2"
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
              className={`pressable anneau-clair relative flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium whitespace-nowrap ${
                isActive
                  ? 'text-[var(--color-actif-rail)]'
                  : 'text-[var(--color-sur-menu)] hover:bg-white/10 hover:text-white'
              }`}
            >
              {isActive && (
                <m.span
                  layoutId={pillId}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl bg-[var(--color-lavande-fort)]"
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

/**
 * Rail d'icônes de bureau (esprit V18) : étroit, noir, arrondi, flottant. Le libellé de chaque
 * entrée reste dans le bouton (texte masqué : nom accessible et texte du menu) et s'affiche en
 * info-bulle au survol et au focus. L'entrée active porte une pastille lavande qui glisse.
 */
function Rail({
  activeSection,
  onSelectSection,
}: {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
}) {
  return (
    <div className="menu-degrade flex h-full w-full flex-col items-center rounded-[28px] py-4 shadow-[0_24px_48px_-24px_rgba(17,17,24,0.75)] select-none">
      <span
        aria-hidden="true"
        title="Dept achat"
        className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white"
      >
        <ShoppingCart className="h-[18px] w-[18px]" />
      </span>
      <span aria-hidden="true" className="my-4 h-px w-8 bg-white/15" />
      <nav aria-label="Menu principal Dept achat" className="flex flex-1 flex-col items-center gap-1.5">
        {NAVIGATION_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-bulle={item.label}
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`rail-bouton pressable anneau-clair flex h-11 w-11 items-center justify-center rounded-full ${
                isActive ? 'text-[var(--color-actif-rail)]' : 'text-[var(--color-sur-menu)]/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {isActive && (
                <m.span
                  layoutId="rail-pastille"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[var(--color-lavande-fort)]"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                />
              )}
              {isActive && (
                <span aria-hidden="true" className="absolute -right-[9px] top-1/2 h-4 w-1.5 -translate-y-1/2 rounded-full bg-[var(--color-lavande-fort)]" />
              )}
              <Icon className="relative z-10 h-[18px] w-[18px]" aria-hidden="true" />
              <span className="sr-only">{item.label}</span>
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
  const panneauRef = useRef<HTMLDivElement | null>(null);
  const motionPret = useFonctionsMotionPretes();
  const premierRendu = useRef(true);

  useLayoutEffect(() => {
    const panneau = panneauRef.current;
    if (!panneau) return;
    const animer = !premierRendu.current && isDesktopViewport && animationsEnabled();
    premierRendu.current = false;
    gsap.killTweensOf(panneau);
    if (!animer) {
      gsap.set(panneau, { xPercent: isOpen ? 0 : -100, autoAlpha: isOpen ? 1 : 0 });
      return;
    }
    if (isOpen) {
      // Visible dès le début de l'ouverture (contenu accessible tout de suite) ; seuls l'opacité et
      // le glissement s'animent. La fermeture garde autoAlpha pour finir en visibility: hidden.
      gsap.set(panneau, { visibility: 'visible' });
      gsap.fromTo(panneau, { xPercent: -100, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.24, ease: 'power3.out' });
    } else {
      gsap.to(panneau, { xPercent: -100, autoAlpha: 0, duration: 0.24, ease: 'power2.in' });
    }
  }, [isOpen, isDesktopViewport]);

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
      {/* Volet de bureau : la place se libère en une fois, le panneau glisse (translateX + fondu). */}
      <aside
        ref={desktopAsideRef}
        id="left-navigation-sidebar"
        aria-label="Volet du menu principal"
        aria-hidden={!desktopVisible}
        inert={!desktopVisible ? true : undefined}
        style={{ width: isOpen ? 96 : 0 }}
        className="relative z-30 hidden shrink-0 lg:block"
      >
        <div ref={panneauRef} className="sticky top-0 h-screen h-[100dvh] w-24 py-4 pl-4 pr-2">
          <Rail activeSection={activeSection} onSelectSection={onSelectSection} />
        </div>
      </aside>

      {/* Mobile & tablet drawer */}
      <AnimatePresence>
        {!isDesktopViewport && isOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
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
              id="left-navigation-sidebar-mobile"
              role="dialog"
              aria-modal="true"
              aria-label="Menu principal (mobile)"
              initial={motionPret ? { x: -296 } : false}
              animate={{ x: 0 }}
              exit={{ x: -296 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 h-full w-[18.5rem] max-w-[85vw] shadow-xl"
            >
              <SidebarContent
                pillId="nav-pill-mobile"
                activeSection={activeSection}
                onSelectSection={onSelectSection}
                showCloseButton
                onCloseMobile={handleCloseWithFocusReturn}
                closeButtonRef={mobileCloseBtnRef}
              />
            </m.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
