import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animationsEnabled } from '../motion/motionPrefs';
import { EASE, Flip, gsap } from '../motion/vie';
import { formatCurrencyFrCA } from '../../services/financeClient';
import type { FinancialTransactionRecord, MonthlySeriesPoint } from '../../types/finance';
import { Avatar } from './Avatar';

interface BarresPastelProps {
  series: MonthlySeriesPoint[];
  transactions: FinancialTransactionRecord[];
  currency: string;
  demo: boolean;
}

const STATUTS: Record<FinancialTransactionRecord['status'], string> = {
  posted: 'Comptabilisée',
  approved: 'Approuvée',
  pending: 'En attente',
};
const JOUR = new Intl.DateTimeFormat('fr-CA', { day: 'numeric', month: 'short' });
const jour = (iso: string) => JOUR.format(new Date(`${iso}T12:00:00`));

/**
 * Animation signature de la variante C (esprit V18) : les dépenses de la période en barres pastel.
 * Toucher un mois : la pastille noire glisse au-dessus de sa barre avec le montant exact, la barre se
 * remplit d'indigo (scaleY) et les écritures de ce mois remontent en tête de la liste (Flip).
 * Rien n'est recompté : les montants sont écrits tels que le journal les donne.
 */
export function BarresPastel({ series, transactions, currency, demo }: BarresPastelProps) {
  const money = (c: number) => formatCurrencyFrCA(c, currency);
  const max = Math.max(1, ...series.map((m) => m.expenseCents));
  const dernierActif = [...series].reverse().find((m) => m.expenseCents > 0)?.monthKey ?? series[series.length - 1]?.monthKey;
  const [choix, setChoix] = useState<string | undefined>(dernierActif);
  const moisChoisi = series.find((m) => m.monthKey === choix) ?? series[series.length - 1];

  // Une nouvelle période peut ne plus contenir le mois choisi : on revient au dernier mois actif.
  useLayoutEffect(() => {
    if (!series.some((m) => m.monthKey === choix)) setChoix(dernierActif);
  }, [series, choix, dernierActif]);

  const depenses = useMemo(
    () => transactions.filter((t) => t.kind === 'expense').sort((a, b) => b.occurredOn.localeCompare(a.occurredOn)),
    [transactions],
  );
  const duMois = depenses.filter((t) => t.occurredOn.slice(0, 7) === moisChoisi?.monthKey);
  const autres = depenses.filter((t) => t.occurredOn.slice(0, 7) !== moisChoisi?.monthKey);

  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pastilleRef = useRef<HTMLDivElement | null>(null);
  const listeRef = useRef<HTMLUListElement | null>(null);
  const etatListe = useRef<Flip.FlipState | null>(null);
  const premier = useRef(true);

  // Pastille et barre choisie : la pastille glisse vers le mois touché (x, y), la barre se remplit.
  useLayoutEffect(() => {
    const zone = zoneRef.current;
    const pastille = pastilleRef.current;
    if (!zone || !pastille || !moisChoisi) return;
    const barre = zone.querySelector<HTMLElement>(`[data-mois="${moisChoisi.monthKey}"] [data-piste]`);
    if (!barre) return;
    const zr = zone.getBoundingClientRect();
    const br = barre.getBoundingClientRect();
    const ratio = moisChoisi.expenseCents / max;
    const largeur = pastille.offsetWidth;
    const x = Math.min(Math.max(br.left - zr.left + br.width / 2 - largeur / 2, 0), zr.width - largeur);
    const y = br.top - zr.top + br.height * (1 - Math.max(ratio, 0.04)) - pastille.offsetHeight - 8;
    const indigo = barre.querySelector<HTMLElement>('[data-indigo]');
    const anime = animationsEnabled() && !premier.current;
    if (anime) {
      gsap.to(pastille, { x, y, duration: 0.5, ease: 'power3.inOut', overwrite: true });
      if (indigo) gsap.fromTo(indigo, { scaleY: 0 }, { scaleY: Math.max(ratio, 0.04), duration: 0.55, ease: EASE });
    } else {
      gsap.set(pastille, { x, y });
      if (indigo) gsap.set(indigo, { scaleY: Math.max(ratio, 0.04) });
    }
    premier.current = false;
  }, [moisChoisi, max]);

  // Liste : les écritures du mois remontent (Flip), le reste se range dessous.
  useLayoutEffect(() => {
    const liste = listeRef.current;
    const avant = etatListe.current;
    if (liste && avant && animationsEnabled()) {
      Flip.from(avant, {
        targets: liste.querySelectorAll('[data-flip-id]'),
        duration: 0.5,
        ease: 'power3.inOut',
        stagger: 0.02,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0.35, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: EASE }),
      });
      const vedettes = liste.querySelectorAll('[data-vedette="oui"]');
      if (vedettes.length) gsap.fromTo(vedettes, { backgroundColor: '#e2dbff' }, { backgroundColor: '#f4f1ff', duration: 0.9, ease: 'power2.out', delay: 0.25 });
    }
    etatListe.current = liste ? Flip.getState(liste.querySelectorAll('[data-flip-id]')) : null;
  }, [moisChoisi?.monthKey, transactions]);

  const total = moisChoisi?.expenseCents ?? 0;

  return (
    <section aria-labelledby="titre-barres" data-preuve className="carte flex flex-col p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="titre-barres" className="font-display text-[15px] font-semibold text-[var(--color-encre)]">
            Dépenses et engagements par mois
          </h2>
          <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">Touchez un mois pour voir ses écritures.</p>
        </div>
        {demo && <span className="pastille-demo">Démo</span>}
      </div>

      <div className="mt-4 flex items-end gap-3" aria-live="polite">
        <p className="chiffre-fin text-[32px] leading-none text-[var(--color-encre)] sm:text-[44px]" data-total>
          {money(total)}
        </p>
        <p className="pb-1 text-[13px] text-[var(--color-encre-2)]">
          {moisChoisi?.monthLabel} · {duMois.length} écriture{duMois.length > 1 ? 's' : ''}
        </p>
      </div>

      <div ref={zoneRef} className="relative mt-5">
        <div
          ref={pastilleRef}
          aria-hidden="true"
          data-pastille
          className="chiffres pointer-events-none absolute left-0 top-0 z-10 whitespace-nowrap rounded-full bg-[var(--color-noir)] px-2.5 py-1 text-[11px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(20,19,43,0.8)]"
        >
          {money(total)}
        </div>
        <div role="group" aria-label="Mois de la période" data-demo className="flex items-end justify-between gap-1.5 pt-9 sm:gap-3">
          {series.map((m) => {
            const ratio = Math.max(m.expenseCents / max, 0.04);
            const actif = m.monthKey === moisChoisi?.monthKey;
            return (
              <button
                key={m.monthKey}
                type="button"
                data-mois={m.monthKey}
                aria-pressed={actif}
                aria-label={`${m.monthLabel} : ${money(m.expenseCents)}`}
                onClick={() => setChoix(m.monthKey)}
                className="pressable anneau cible group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-2xl pb-1"
              >
                <span data-piste className="barre-piste block h-36 w-full max-w-11 sm:h-40">
                  <span className="barre-remplie bg-[var(--color-pastel)] group-hover:bg-[#b6a6ff]" style={{ transform: `scaleY(${ratio})` }} />
                  <span
                    data-indigo
                    className="barre-remplie bg-[var(--color-accent)]"
                    style={{ transform: `scaleY(${ratio})`, opacity: actif ? 1 : 0 }}
                  />
                </span>
                <span className={`truncate text-[12px] ${actif ? 'font-semibold text-[var(--color-encre)]' : 'text-[var(--color-encre-2)]'}`}>
                  {m.monthLabel.replace(/\s\d+$/, '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <ul ref={listeRef} className="mt-5 space-y-2" aria-label={`Écritures de ${moisChoisi?.monthLabel ?? 'la période'} en tête`}>
        {duMois.length === 0 && (
          <li data-flip-id="vide" className="rounded-2xl bg-[var(--color-fond)] px-3 py-3 text-[13px] text-[var(--color-encre-2)]">
            Aucune dépense ce mois-ci.
          </li>
        )}
        {duMois.map((t) => (
          <Ligne key={t.id} t={t} money={money} vedette />
        ))}
        {autres.length > 0 && (
          <li data-flip-id="separateur" className="pt-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--color-encre-2)]">
            Autres mois de la période
          </li>
        )}
        {autres.slice(0, 4).map((t) => (
          <Ligne key={t.id} t={t} money={money} />
        ))}
      </ul>
    </section>
  );
}

function Ligne({ t, money, vedette = false }: { t: FinancialTransactionRecord; money: (c: number) => string; vedette?: boolean }) {
  return (
    <li
      data-flip-id={t.id}
      data-vedette={vedette ? 'oui' : 'non'}
      className={`flex items-center gap-3 rounded-2xl px-2.5 py-2 ${vedette ? 'bg-[#f4f1ff]' : ''}`}
    >
      <Avatar nom={t.counterparty} taille={38} carre />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-[var(--color-encre)]">{t.label}</p>
        <p className="truncate text-[12px] text-[var(--color-encre-2)]">
          {t.counterparty} · {jour(t.occurredOn)} · {STATUTS[t.status]}
        </p>
      </div>
      <span className="chiffres shrink-0 text-[13px] font-semibold text-[var(--color-encre)]">{money(t.amountCents)}</span>
    </li>
  );
}
