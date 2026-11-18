import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useFonctionsMotionPretes } from '../motion/chargementMotion';
import { NAVIGATION_ITEMS } from '../../data/navigation';
import type { NavSectionId } from '../../types/procurement';

/**
 * Recherche ⌘K (esprit V26) : une vraie navigation vers les 10 modules, pas une recherche simulée.
 * Dialogue modal ; Escape ferme et rend le focus au bouton qui l'a ouvert.
 */
export function PaletteCommandes({
  ouvert,
  onFermer,
  onChoisir,
  retourRef,
}: {
  ouvert: boolean;
  onFermer: () => void;
  onChoisir: (id: NavSectionId) => void;
  retourRef: RefObject<HTMLButtonElement | null>;
}) {
  const motionPret = useFonctionsMotionPretes();
  const [q, setQ] = useState('');
  const [index, setIndex] = useState(0);
  const champRef = useRef<HTMLInputElement | null>(null);
  const boiteRef = useRef<HTMLDivElement | null>(null);
  const resultats = useMemo(() => {
    const t = q.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    return NAVIGATION_ITEMS.filter((n) => !t || n.label.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').includes(t));
  }, [q]);

  useEffect(() => {
    if (!ouvert) return undefined;
    setQ('');
    setIndex(0);
    window.requestAnimationFrame(() => champRef.current?.focus());
    const touche = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); fermer(); return; }
      // Piège à focus : Tab et Maj+Tab bouclent dans la boîte tant qu'elle est ouverte.
      if (e.key === 'Tab' && boiteRef.current) {
        const focusables = Array.from(
          boiteRef.current.querySelectorAll<HTMLElement>('input, button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        );
        if (focusables.length === 0) return;
        const premier = focusables[0];
        const dernier = focusables[focusables.length - 1];
        const actif = document.activeElement;
        const dedans = actif instanceof Node && boiteRef.current.contains(actif);
        if (e.shiftKey && (actif === premier || !dedans)) { e.preventDefault(); dernier.focus(); }
        else if (!e.shiftKey && (actif === dernier || !dedans)) { e.preventDefault(); premier.focus(); }
      }
    };
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert]);

  const fermer = () => {
    onFermer();
    window.requestAnimationFrame(() => retourRef.current?.focus());
  };
  const choisir = (id: NavSectionId) => {
    onChoisir(id);
    fermer();
  };

  return (
    <AnimatePresence>
      {ouvert && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[12vh]">
          <m.div
            aria-hidden="true"
            onClick={fermer}
            className="fixed inset-0 bg-[rgba(20,19,43,0.35)]"
            initial={motionPret ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          />
          <m.div
            ref={boiteRef}
            role="dialog"
            aria-modal="true"
            aria-label="Aller à un module"
            className="carte relative w-full max-w-lg overflow-hidden p-0"
            initial={motionPret ? { opacity: 0.4, y: -10, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-2 border-b border-[var(--color-filet)] px-4">
              <Search className="h-4 w-4 shrink-0 text-[var(--color-encre-2)]" aria-hidden="true" />
              <label htmlFor="palette-recherche" className="sr-only">Rechercher un module</label>
              <input
                id="palette-recherche"
                ref={champRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setIndex(0); }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, resultats.length - 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
                  if (e.key === 'Enter' && resultats[index]) { e.preventDefault(); choisir(resultats[index].id); }
                }}
                placeholder="Aller à un module…"
                autoComplete="off"
                className="min-h-14 w-full bg-transparent text-[15px] text-[var(--color-encre)] placeholder:text-[var(--color-encre-2)] focus:outline-none"
              />
              <kbd className="rounded-md border border-[var(--color-filet)] px-1.5 py-0.5 text-[12px] text-[var(--color-encre-2)]">Échap</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {resultats.length === 0 && <li className="px-3 py-4 text-[13px] text-[var(--color-encre-2)]">Aucun module ne correspond.</li>}
              {resultats.map((n, i) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => choisir(n.id)}
                    onMouseEnter={() => setIndex(i)}
                    className={`pressable anneau flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-[14px] ${
                      i === index ? 'bg-[var(--color-lavande)] text-[var(--color-accent-fort)]' : 'text-[var(--color-encre)]'
                    }`}
                  >
                    <span className="font-medium">{n.label}</span>
                    <span className="flex items-center gap-2 text-[12px] text-[var(--color-encre-2)]">
                      {n.statusText.startsWith('Module à développer') ? 'Module à développer' : 'Actif'}
                      {i === index && <CornerDownLeft className="h-3.5 w-3.5" aria-hidden="true" />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
