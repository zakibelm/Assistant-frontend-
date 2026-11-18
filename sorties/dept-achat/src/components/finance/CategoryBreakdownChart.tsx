import { useMemo, useState } from 'react';
import { formatCurrencyFrCA } from '../../services/financeClient';
import type { CategoryBreakdownItem, TransactionKind } from '../../types/finance';

interface CategoryBreakdownChartProps {
  items: CategoryBreakdownItem[];
  currency: string;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  demo?: boolean;
}

// Couleurs du thème, toutes à 3:1 au moins sur le blanc (composants graphiques).
// Teintes des parts : jetons Studio (accent, série, cyan, négatif, traitement, nuit).
const SLICE_COLORS = ['var(--color-accent)', 'var(--color-serie)', 'var(--color-cyan)', 'var(--color-serie-negatif)', 'var(--color-traitement-point)', 'var(--color-nuit)'];

const PART = new Intl.NumberFormat('fr-CA', { maximumFractionDigits: 1 });

export function CategoryBreakdownChart({
  items,
  currency,
  selectedCategory,
  onSelectCategory,
  demo = false,
}: CategoryBreakdownChartProps) {
  const [kindFilter, setKindFilter] = useState<TransactionKind>('expense');

  const filteredItems = useMemo(
    () => items.filter((item) => item.kind === kindFilter),
    [items, kindFilter],
  );

  const totalCents = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.totalCents, 0),
    [filteredItems],
  );

  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let accumulatedPct = 0;
    return filteredItems.map((item, idx) => {
      const pct = totalCents > 0 ? item.totalCents / totalCents : 0;
      const dashLength = pct * circumference;
      const dashOffset = -accumulatedPct * circumference;
      accumulatedPct += pct;

      return {
        ...item,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
        dashLength,
        dashOffset,
      };
    });
  }, [filteredItems, totalCents, circumference]);

  return (
    <section
      aria-label="Analyse par catégorie financière"
      className="carte flex h-full flex-col p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--color-encre)]">
              Répartition analytique
            </h2>
            {demo && <span className="pastille-demo">Démo</span>}
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--color-encre-2)]">
            Touchez une catégorie pour filtrer le journal.
          </p>
        </div>

        <div role="group" aria-label="Type d’écriture" className="inline-flex rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] p-1 text-[13px]">
          {(['expense', 'revenue'] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kindFilter === k}
              onClick={() => setKindFilter(k)}
              className={`pressable anneau cible min-h-8 rounded-full px-3 font-semibold ${
                kindFilter === k ? 'bg-[var(--color-accent)] text-white' : 'text-[var(--color-encre-2)] hover:text-[var(--color-encre)]'
              }`}
            >
              {k === 'expense' ? 'Dépenses et engagements' : 'Dotations'}
            </button>
          ))}
        </div>
      </div>

      {segments.length === 0 ? (
        <div className="my-auto py-10 text-center text-[13px] text-[var(--color-encre-2)]">
          Aucune écriture de type{' '}
          {kindFilter === 'expense' ? 'dépense' : 'dotation'} sur la période.
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
            <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                style={{ stroke: 'var(--color-filet)' }}
                strokeWidth="16"
              />
              {segments.map((seg) => {
                const isSelected =
                  selectedCategory === 'all' ||
                  selectedCategory === seg.category;
                return (
                  <circle
                    key={`${seg.kind}-${seg.category}`}
                    cx="72"
                    cy="72"
                    r={radius}
                    fill="none"
                    style={{ stroke: seg.color }}
                    strokeWidth="16"
                    strokeDasharray={`${seg.dashLength} ${circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    opacity={isSelected ? 1 : 0.35}
                    className="cursor-pointer"
                    onClick={() =>
                      onSelectCategory(
                        selectedCategory === seg.category ? 'all' : seg.category,
                      )
                    }
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              {/* Total de toutes les écritures de dépense (réalisées et engagées), en montant exact. */}
              <span className="max-w-[6.5rem] text-[12px] font-semibold leading-tight text-[var(--color-encre-2)]">
                {kindFilter === 'expense' ? 'Dépenses et engagements' : 'Dotations'}
              </span>
              <span className="chiffres mt-0.5 text-[13px] font-bold text-[var(--color-encre)]">
                {formatCurrencyFrCA(totalCents, currency)}
              </span>
            </div>
          </div>

          <ul className="space-y-2">
            {segments.map((seg) => {
              const isSelected = selectedCategory === seg.category;
              return (
                <li key={`${seg.kind}-${seg.category}`}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectCategory(isSelected ? 'all' : seg.category)
                    }
                    aria-pressed={isSelected}
                    className={`pressable anneau cible flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[13px] ${
                      isSelected
                        ? 'border-[var(--color-accent)]/50 bg-[var(--color-lavande)]'
                        : 'border-[var(--color-filet)] bg-[var(--color-surface)] hover:bg-[var(--color-fond)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-start gap-2">
                      <span
                        className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="min-w-0 break-words font-semibold text-[var(--color-encre)]">
                        {seg.category}
                      </span>
                    </span>
                    <span className="chiffres shrink-0 text-[var(--color-encre)]">
                      {formatCurrencyFrCA(seg.totalCents, currency)}{' '}
                      <span className="text-[var(--color-encre-2)]">({PART.format(seg.sharePct)} %)</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
