import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { animationsEnabled } from '../motion/motionPrefs';
import type { Flip as PluginFlip } from 'gsap/Flip';
import { chargerFlip, EASE, gsap } from '../motion/vie';
import { formatCurrencyFrCA } from '../../services/financeClient';
import type { FinancialTransactionRecord } from '../../types/finance';
import { Avatar } from './Avatar';

const ETAPES = [
  { statut: 'pending', titre: 'En attente de validation', point: 'bg-[var(--color-traitement-point)]', rang: 1 },
  { statut: 'approved', titre: 'Approuvée · engagée', point: 'bg-[var(--color-accent)]', rang: 2 },
  { statut: 'posted', titre: 'Comptabilisée · réalisée', point: 'bg-[var(--color-serie)]', rang: 3 },
] as const;
const JOUR = new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Animation signature de la variante D (esprit V26) : le pipeline des engagements, en colonnes par
 * étape de validation (statuts réels du journal). Au changement de période, les cartes qui restent
 * glissent vers leur nouvelle place (Flip), celles qui arrivent se posent, les totaux sont exacts.
 */
export function Pipeline({
  transactions,
  currency,
  demo,
  monthsWindow,
}: {
  transactions: FinancialTransactionRecord[];
  currency: string;
  demo: boolean;
  monthsWindow: number;
}) {
  const money = (c: number) => formatCurrencyFrCA(c, currency);
  // Les cartes qui sortent de la période restent un instant pour s'effacer (opacité, échelle),
  // puis les autres se recalent (Flip). Sous mouvement réduit : état final direct.
  const precedentes = useRef<FinancialTransactionRecord[]>(transactions);
  const [sortantes, setSortantes] = useState<FinancialTransactionRecord[]>([]);
  useLayoutEffect(() => {
    const ids = new Set(transactions.map((t) => t.id));
    const parties = precedentes.current.filter((t) => t.kind === 'expense' && !ids.has(t.id));
    precedentes.current = transactions;
    setSortantes(animationsEnabled() ? parties : []);
  }, [transactions]);
  useEffect(() => {
    if (sortantes.length === 0) return undefined;
    const id = window.setTimeout(() => setSortantes([]), 340);
    return () => window.clearTimeout(id);
  }, [sortantes]);

  const colonnes = useMemo(() => {
    const idsSortants = new Set(sortantes.map((t) => t.id));
    const depenses = [...transactions.filter((t) => t.kind === 'expense'), ...sortantes].sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
    return ETAPES.map((e) => {
      const cartes = depenses.filter((t) => t.status === e.statut);
      const restantes = cartes.filter((t) => !idsSortants.has(t.id));
      return { ...e, cartes, nombre: restantes.length, total: restantes.reduce((s, t) => s + t.amountCents, 0), idsSortants };
    });
  }, [transactions, sortantes]);

  const zoneRef = useRef<HTMLDivElement | null>(null);
  const etat = useRef<ReturnType<typeof PluginFlip.getState> | null>(null);
  // Flip (module à part) est chargé une fois la page au repos : tant qu'il n'est pas là, un
  // changement de période pose directement l'état final (aucune information perdue).
  const flipRef = useRef<typeof PluginFlip | null>(null);
  const selecteurCartes = '[data-flip-id]:not([data-sortante="oui"])';
  useEffect(() => {
    if (!animationsEnabled()) return undefined;
    let annule = false;
    chargerFlip().then((Flip) => {
      if (annule) return;
      flipRef.current = Flip;
      const zone = zoneRef.current;
      if (zone) etat.current = Flip.getState(zone.querySelectorAll(selecteurCartes));
    });
    return () => {
      annule = true;
    };
  }, []);
  useLayoutEffect(() => {
    const zone = zoneRef.current;
    const avant = etat.current;
    const Flip = flipRef.current;
    if (zone && animationsEnabled()) {
      const partantes = zone.querySelectorAll('[data-sortante="oui"]');
      // Les cartes sortantes quittent le flux tout de suite (la mise en page change en une fois,
      // pendant le geste) et s'effacent par-dessus, à leur place.
      partantes.forEach((el) => {
        const h = el as HTMLElement;
        gsap.set(h, { position: 'absolute', top: h.offsetTop, left: h.offsetLeft, width: h.offsetWidth, zIndex: 1, pointerEvents: 'none' });
      });
      if (partantes.length) gsap.to(partantes, { opacity: 0, scale: 0.94, duration: 0.3, ease: 'power2.in', stagger: 0.03 });
      if (avant && Flip) {
        Flip.from(avant, {
          targets: zone.querySelectorAll(selecteurCartes),
          duration: 0.55,
          ease: 'power3.inOut',
          stagger: 0.03,
          onEnter: (els) => gsap.fromTo(els, { opacity: 0.35, y: 14, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: EASE, stagger: 0.04 }),
        });
      }
      const totaux = zone.querySelectorAll('[data-total-colonne]');
      if (partantes.length) gsap.fromTo(totaux, { y: 6, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.3, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' });
    }
    etat.current = zone && Flip ? Flip.getState(zone.querySelectorAll(selecteurCartes)) : null;
  }, [transactions, sortantes]);

  return (
    <section aria-labelledby="titre-pipeline" data-preuve className="carte p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="titre-pipeline" className="font-display text-[17px] font-semibold text-[var(--color-encre)]">
            Pipeline des engagements
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">
            Dépenses du journal par étape de validation · {monthsWindow} mois
          </p>
        </div>
        {demo && <span className="pastille-demo">Démo</span>}
      </div>
      {/* Sous 768 px, les étapes s'empilent (pas de colonne voisine plus haute qui laisse un vide) ;
          au-delà, trois colonnes côte à côte. */}
      <div ref={zoneRef} className="mt-4 flex flex-col gap-3 md:grid md:grid-cols-3 md:items-stretch">
        {colonnes.map((c) => (
          <div key={c.statut} className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[var(--color-fond)] p-2.5">
            {/* Titre sur sa ligne ; nombre et total dessous (sur une seule ligne à partir de 1280 px) :
                « En attente de validation » ne se coupe pas en tablette. */}
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1.5 pb-2.5 pt-1">
              <p className="flex min-w-0 basis-full items-center gap-2 text-[13px] font-semibold text-[var(--color-encre)] xl:basis-auto">
                <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${c.point}`} />
                {c.titre}
              </p>
              <span className="flex flex-1 items-center justify-between gap-2 xl:flex-none xl:justify-end">
                <span className="chiffres rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[12px] text-[var(--color-encre-2)]">
                  {c.nombre} écriture{c.nombre > 1 ? 's' : ''}
                </span>
                <span data-total-colonne className="chiffres text-[12px] font-semibold text-[var(--color-encre)]">{money(c.total)}</span>
              </span>
            </div>
            <ul className="relative flex flex-col gap-2" aria-label={`${c.titre} : ${c.nombre} écriture${c.nombre > 1 ? 's' : ''}, ${money(c.total)}`}>
              {c.cartes.length === 0 && (
                <li data-flip-id={`vide-${c.statut}`} className="rounded-xl border border-dashed border-[var(--color-encre)]/15 px-3 py-5 text-center text-[12px] text-[var(--color-encre-2)]">
                  Aucune écriture à cette étape
                </li>
              )}
              {c.cartes.map((t) => (
                <li key={t.id} data-flip-id={t.id} data-sortante={c.idsSortants.has(t.id) ? 'oui' : undefined} aria-hidden={c.idsSortants.has(t.id) || undefined} className="souleve rounded-xl border border-[var(--color-filet)] bg-[var(--color-surface)] p-3 shadow-[0_8px_20px_-18px_rgba(20,19,43,0.5)]">
                  <div className="flex items-start gap-2.5">
                    <Avatar nom={t.counterparty} taille={30} carre />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold leading-snug text-[var(--color-encre)]">{t.label}</p>
                      <p className="truncate text-[12px] text-[var(--color-encre-2)]">{t.counterparty} · {t.category}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="chiffres font-display text-[15px] font-semibold text-[var(--color-encre)]">{money(t.amountCents)}</span>
                    <span className="flex items-center gap-1 text-[12px] text-[var(--color-encre-2)]">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {JOUR.format(new Date(`${t.occurredOn}T12:00:00`))}
                    </span>
                  </div>
                  <div className="mt-2 flex gap-1" aria-label={`Étape ${c.rang} sur 3`} role="img">
                    {[1, 2, 3].map((n) => (
                      <span key={n} className={`h-1 flex-1 rounded-full ${n <= c.rang ? c.point : 'bg-[var(--color-filet)]'}`} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[12px] text-[var(--color-encre-2)]">
        Bons de commande et réceptions : non connecté (module Achats &amp; Commandes). Le Kanban des dossiers reste un module à développer.
      </p>
    </section>
  );
}
