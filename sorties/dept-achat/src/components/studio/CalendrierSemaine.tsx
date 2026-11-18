import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { animationsEnabled } from '../motion/motionPrefs';
import { EASE, gsap } from '../motion/vie';
import { formatCurrencyFrCA } from '../../services/financeClient';
import type { FinancialTransactionRecord } from '../../types/finance';
import { OfflineNotice } from '../dashboard/OfflineNotice';

interface CalendrierSemaineProps {
  transactions: FinancialTransactionRecord[];
  currency: string;
  demo: boolean;
  compact?: boolean;
}

const cle = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function lundi(iso: string): Date {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
const JOUR_COURT = new Intl.DateTimeFormat('fr-CA', { weekday: 'short' });
const MOIS_AN = new Intl.DateTimeFormat('fr-CA', { month: 'long', year: 'numeric' });
const JOUR_LONG = new Intl.DateTimeFormat('fr-CA', { weekday: 'long', day: 'numeric', month: 'long' });

/**
 * Mini-calendrier semaine (esprit V18) des écritures RÉELLES du journal : on passe d'une semaine qui
 * contient des écritures à la précédente ou à la suivante ; un point marque chaque jour qui en a ;
 * toucher un jour affiche ses écritures. Les échéances de commandes restent « Non connecté ».
 */
export function CalendrierSemaine({ transactions, currency, demo, compact = false }: CalendrierSemaineProps) {
  const money = (c: number) => formatCurrencyFrCA(c, currency);
  const semaines = useMemo(() => {
    const s = new Set(transactions.map((t) => cle(lundi(t.occurredOn))));
    return [...s].sort().reverse();
  }, [transactions]);
  const [index, setIndex] = useState(0);
  const semaine = semaines[Math.min(index, semaines.length - 1)];
  const jours = useMemo(() => {
    if (!semaine) return [];
    const d0 = new Date(`${semaine}T12:00:00`);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(d0);
      d.setDate(d0.getDate() + i);
      return d;
    });
  }, [semaine]);
  const parJour = useMemo(() => {
    const m = new Map<string, FinancialTransactionRecord[]>();
    for (const t of transactions) m.set(t.occurredOn, [...(m.get(t.occurredOn) ?? []), t]);
    return m;
  }, [transactions]);
  const dernierJour = [...jours].reverse().find((d) => parJour.has(cle(d)));
  const [jourChoisi, setJourChoisi] = useState<string | null>(null);
  const actif = jourChoisi && jours.some((d) => cle(d) === jourChoisi) ? jourChoisi : dernierJour ? cle(dernierJour) : null;
  const ecritures = actif ? parJour.get(actif) ?? [] : [];

  const bandeRef = useRef<HTMLOListElement | null>(null);
  const listeRef = useRef<HTMLUListElement | null>(null);
  const sens = useRef(0);
  const monte = useRef(false);
  useLayoutEffect(() => {
    if (!monte.current) { monte.current = true; return; }
    if (!animationsEnabled()) return;
    if (bandeRef.current) gsap.fromTo(bandeRef.current.children, { x: 18 * sens.current, opacity: 0.35 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.025, ease: EASE, clearProps: 'transform,opacity' });
  }, [semaine]);
  // Au montage, la liste du jour arrive avec la section (dévoilement au défilement) : seuls les
  // changements de jour suivants l'animent (pas de second effet sur un contenu déjà affiché).
  const listeMontee = useRef(false);
  useLayoutEffect(() => {
    if (!listeMontee.current) { listeMontee.current = true; return; }
    if (!animationsEnabled() || !listeRef.current) return;
    gsap.fromTo(listeRef.current.children, { y: 8, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.32, stagger: 0.04, ease: EASE, clearProps: 'transform,opacity' });
  }, [actif]);

  const aller = (pas: number) => {
    sens.current = pas > 0 ? -1 : 1;
    setJourChoisi(null);
    setIndex((i) => Math.min(Math.max(i + pas, 0), semaines.length - 1));
  };

  return (
    <section aria-labelledby="titre-calendrier" className="carte flex flex-col p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 id="titre-calendrier" className="flex items-center gap-2 font-display text-[15px] font-semibold capitalize text-[var(--color-encre)]">
            <CalendarDays className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
            {semaine ? MOIS_AN.format(new Date(`${semaine}T12:00:00`)) : 'Calendrier'}
          </h2>
          <p className="text-[12px] text-[var(--color-encre-2)]">Écritures du journal, semaine par semaine</p>
        </div>
        <div className="flex items-center gap-1">
          {demo && <span className="pastille-demo mr-1">Démo</span>}
          <button type="button" onClick={() => aller(1)} disabled={index >= semaines.length - 1} aria-label="Semaine précédente avec des écritures"
            className="pressable anneau cible inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-filet)] text-[var(--color-encre)] hover:bg-[var(--color-lavande)] disabled:opacity-40">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => aller(-1)} disabled={index <= 0} aria-label="Semaine suivante avec des écritures"
            className="pressable anneau cible inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-filet)] text-[var(--color-encre)] hover:bg-[var(--color-lavande)] disabled:opacity-40">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {jours.length === 0 ? (
        <p className="mt-4 text-[13px] text-[var(--color-encre-2)]">Aucune écriture sur la période.</p>
      ) : (
        <>
          <ol ref={bandeRef} className="mt-4 grid grid-cols-7 gap-0.5 text-center">
            {jours.map((d) => {
              const k = cle(d);
              const n = parJour.get(k)?.length ?? 0;
              const choisi = k === actif;
              return (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => setJourChoisi(k)}
                    aria-pressed={choisi}
                    className={`pressable anneau cible flex w-full flex-col items-center gap-1 rounded-2xl py-2 ${
                      choisi ? 'bg-[var(--color-noir)] text-white' : 'text-[var(--color-encre)] hover:bg-[var(--color-fond)]'
                    }`}
                  >
                    <span className={`text-[11px] capitalize ${choisi ? 'text-white/80' : 'text-[var(--color-encre-2)]'}`}>{JOUR_COURT.format(d).replace('.', '')}</span>
                    <span className="chiffres font-display text-[15px] font-semibold">{d.getDate()}</span>
                    {/* Nom accessible : le texte visible (jour court, date) suivi du détail. */}
                    <span className="sr-only">
                      {`, ${JOUR_LONG.format(d)} : ${n === 0 ? 'aucune écriture' : `${n} écriture${n > 1 ? 's' : ''}`}`}
                    </span>
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${n > 0 ? (choisi ? 'bg-[var(--color-accent-menu)]' : 'bg-[var(--color-accent)]') : 'bg-transparent'}`} />
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 border-t border-[var(--color-filet)] pt-3">
            <p className="text-[12px] font-semibold first-letter:uppercase text-[var(--color-encre-2)]">
              {actif ? JOUR_LONG.format(new Date(`${actif}T12:00:00`)) : ''}
            </p>
            <ul ref={listeRef} className="mt-2 space-y-2">
              {ecritures.length === 0 ? (
                <li className="text-[13px] text-[var(--color-encre-2)]">Aucune écriture ce jour-là.</li>
              ) : (
                ecritures.map((t) => (
                  <li key={t.id} className="flex items-center gap-2.5 rounded-xl bg-[var(--color-fond)] px-3 py-2">
                    <span aria-hidden="true" className={`h-8 w-1 shrink-0 rounded-full ${t.kind === 'revenue' ? 'bg-[var(--color-serie)]' : 'bg-[var(--color-accent)]'}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-[var(--color-encre)]">{t.label}</span>
                      <span className="block truncate text-[12px] text-[var(--color-encre-2)]">{t.counterparty}</span>
                    </span>
                    <span className={`chiffres shrink-0 text-[13px] font-semibold ${t.kind === 'revenue' ? 'text-[var(--color-positif)]' : 'text-[var(--color-encre)]'}`}>
                      {t.kind === 'revenue' ? '+' : '−'}{money(t.amountCents)}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      )}
      {!compact && (
        <div className="mt-auto pt-3">
          <OfflineNotice module="Calendrier (échéances de commandes)" compact />
        </div>
      )}
    </section>
  );
}
