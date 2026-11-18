import { useMemo, useState } from 'react';
import { formatCompactCurrencyFrCA, formatCurrencyFrCA } from '../../services/financeClient';
import type { CategoryBreakdownItem, TransactionKind } from '../../types/finance';

interface CategoryBreakdownChartProps {
  items: CategoryBreakdownItem[];
  currency: string;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const SLICE_COLORS = [
  '#4f46e5',
  '#0d9488',
  '#7c3aed',
  '#e11d48',
  '#d97706',
  '#2563eb',
];

export function CategoryBreakdownChart({
  items,
  currency,
  selectedCategory,
  onSelectCategory,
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
      className="v35-glass flex flex-col rounded-2xl border border-indigo-950/10 p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Répartition analytique
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Cliquez sur une catégorie pour filtrer le tableau.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-indigo-950/10 bg-white/80 p-1 text-xs">
          <button
            type="button"
            onClick={() => setKindFilter('expense')}
            className={`rounded-lg px-2.5 py-1 font-medium ${
              kindFilter === 'expense'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dépenses
          </button>
          <button
            type="button"
            onClick={() => setKindFilter('revenue')}
            className={`rounded-lg px-2.5 py-1 font-medium ${
              kindFilter === 'revenue'
                ? 'bg-[var(--color-accent-strong)] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Revenus
          </button>
        </div>
      </div>

      {segments.length === 0 ? (
        <div className="my-auto py-10 text-center text-xs text-slate-500">
          Aucune écriture de type{' '}
          {kindFilter === 'expense' ? 'dépense' : 'revenu'} sur la période.
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-4">
          <div className="relative mx-auto flex h-40 w-40 items-center justify-center">
            <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
              <circle
                cx="72"
                cy="72"
                r={radius}
                fill="none"
                stroke="rgba(30, 27, 75, 0.08)"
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
                    stroke={seg.color}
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
              <span className="text-[11px] font-medium text-slate-500">
                {kindFilter === 'expense' ? 'Sorties' : 'Entrées'}
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                {formatCompactCurrencyFrCA(totalCents, currency)}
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
                    className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs ${
                      isSelected
                        ? 'border-indigo-400 bg-indigo-50/90'
                        : 'border-indigo-950/10 bg-white/75 hover:bg-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="truncate font-medium text-slate-800">
                        {seg.category}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-slate-700">
                      {formatCurrencyFrCA(seg.totalCents, currency)}{' '}
                      <span className="text-slate-400">({seg.sharePct}%)</span>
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
