import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  Database,
  Landmark,
  PackageSearch,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { OfflineNotice } from '../components/dashboard/OfflineNotice';
import { CountUp } from '../components/motion/CountUp';
import { Sparkline } from '../components/dashboard/Sparkline';
import { CategoryBreakdownChart } from '../components/finance/CategoryBreakdownChart';
import { InteractiveRevenueChart } from '../components/finance/InteractiveRevenueChart';
import {
  clearAllFinancialTransactions,
  createFinancialTransaction,
  deleteFinancialTransaction,
  fetchFinancialOverview,
  formatCurrencyFrCA,
  resetDemoFinancialTransactions,
} from '../services/financeClient';
import type {
  FinancialOverviewResponse,
  TransactionKind,
  TransactionStatus,
} from '../types/finance';

const CATEGORY_SUGGESTIONS: Record<TransactionKind, string[]> = {
  revenue: [
    'Dotation budgétaire',
    'Économies négociées',
    'Refacturation interne',
    'Avoir fournisseur',
  ],
  expense: [
    'Équipement TI',
    'Licences & SaaS',
    'Mobilier & Aménagement',
    'Logistique & Transport',
    'Services professionnels',
  ],
};

const STATUS_LABELS: Record<TransactionStatus, string> = {
  posted: 'Comptabilisée',
  approved: 'Approuvée',
  pending: 'En attente',
};

const KANBAN_COLUMNS = [
  'À venir',
  'À faire',
  'En suivi',
  'En attente',
  'À corriger / refaire',
  'Fait',
  'Validé',
] as const;

const SAVINGS_CATEGORY = 'Économies négociées';

function startOfIsoWeek(reference: Date): Date {
  const d = new Date(reference);
  d.setHours(0, 0, 0, 0);
  const weekday = (d.getDay() + 6) % 7; // lundi = 0
  d.setDate(d.getDate() - weekday);
  return d;
}

const DAY_FORMATTER = new Intl.DateTimeFormat('fr-CA', {
  weekday: 'short',
  day: 'numeric',
});

export function FinancialDashboardPage() {
  const [monthsWindow, setMonthsWindow] = useState<3 | 6 | 12>(6);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [kindFilter, setKindFilter] = useState<'all' | TransactionKind>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [overview, setOverview] = useState<FinancialOverviewResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formKind, setFormKind] = useState<TransactionKind>('expense');
  const [formCategory, setFormCategory] = useState('Équipement TI');
  const [formLabel, setFormLabel] = useState('');
  const [formCounterparty, setFormCounterparty] = useState('');
  const [formAmountDollars, setFormAmountDollars] = useState('');
  const [formStatus, setFormStatus] = useState<TransactionStatus>('posted');
  const [formOccurredOn, setFormOccurredOn] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchFinancialOverview(monthsWindow, selectedCategory);
      setOverview(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible de charger les données financières depuis SQLite.',
      );
    } finally {
      setLoading(false);
    }
  }, [monthsWindow, selectedCategory]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredTransactions = useMemo(() => {
    if (!overview) return [];
    const q = searchQuery.trim().toLowerCase();
    return overview.transactions.filter((tx) => {
      if (kindFilter !== 'all' && tx.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        tx.label.toLowerCase().includes(q) ||
        tx.counterparty.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    });
  }, [overview, kindFilter, searchQuery]);

  const handleCreateSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const normalizedAmount = Number.parseFloat(
      formAmountDollars.replace(',', '.'),
    );
    if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
      setFormError('Veuillez saisir un montant positif valide (ex. 1250.50).');
      return;
    }

    setSubmitting(true);
    try {
      await createFinancialTransaction({
        kind: formKind,
        category: formCategory,
        label: formLabel,
        counterparty: formCounterparty,
        amountCents: Math.round(normalizedAmount * 100),
        status: formStatus,
        occurredOn: formOccurredOn,
      });
      setFormLabel('');
      setFormCounterparty('');
      setFormAmountDollars('');
      setShowAddForm(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRow = async (id: string) => {
    try {
      await deleteFinancialTransaction(id);
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Suppression impossible.',
      );
    }
  };

  const handleClearLedger = async () => {
    try {
      await clearAllFinancialTransactions();
      setSelectedCategory('all');
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Action impossible sur SQLite.',
      );
    }
  };

  const handleResetDemo = async () => {
    try {
      await resetDemoFinancialTransactions();
      setSelectedCategory('all');
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Réinitialisation impossible.',
      );
    }
  };

  const currency = overview?.currency ?? 'CAD';

  const derived = useMemo(() => {
    if (!overview) return null;
    const tx = overview.transactions;
    const sum = (rows: typeof tx) =>
      rows.reduce((acc, row) => acc + row.amountCents, 0);
    const expenses = tx.filter((t) => t.kind === 'expense');
    const realisedExpenses = expenses.filter((t) => t.status === 'posted');
    const committedExpenses = expenses.filter((t) => t.status !== 'posted');
    const pendingValidation = expenses.filter((t) => t.status === 'pending');
    const savings = tx.filter(
      (t) => t.kind === 'revenue' && t.category === SAVINGS_CATEGORY,
    );

    const bySupplier = new Map<string, { totalCents: number; count: number }>();
    for (const row of expenses) {
      const entry = bySupplier.get(row.counterparty) ?? {
        totalCents: 0,
        count: 0,
      };
      entry.totalCents += row.amountCents;
      entry.count += 1;
      bySupplier.set(row.counterparty, entry);
    }
    const suppliers = [...bySupplier.entries()]
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.totalCents - a.totalCents)
      .slice(0, 5);

    return {
      realisedCents: sum(realisedExpenses),
      committedCents: sum(committedExpenses),
      pendingValidation,
      savingsConfirmedCents: sum(savings.filter((t) => t.status === 'posted')),
      savingsEstimatedCents: sum(savings.filter((t) => t.status !== 'posted')),
      suppliers,
      maxSupplierCents: suppliers[0]?.totalCents ?? 0,
    };
  }, [overview]);

  const weekDays = useMemo(() => {
    const monday = startOfIsoWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, []);
  const todayKey = new Date().toDateString();

  const money = (cents: number | undefined) =>
    cents === undefined ? '—' : formatCurrencyFrCA(cents, currency);
  const moneyAnimated = (cents: number | undefined) =>
    cents === undefined ? (
      '—'
    ) : (
      <CountUp
        value={cents}
        format={(n) => formatCurrencyFrCA(Math.round(n), currency)}
      />
    );

  return (
    <div className="da-cascade mx-auto max-w-[1500px] space-y-5 p-4 sm:p-6 lg:px-8 lg:pb-10">
      {/* En-tête de page */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--color-ink)] sm:text-4xl">
            Tableau de bord{' '}
            <em className="font-medium text-[var(--color-accent-strong)]">achats</em>
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="da-card inline-flex items-center gap-1.5 !rounded-full px-3 py-1 text-xs font-medium text-slate-800">
              <Database className="h-3.5 w-3.5 text-[var(--color-accent-strong)]" aria-hidden="true" />
              {overview?.hasDemoData
                ? 'Démonstration · jeu de test isolé'
                : 'Écritures réelles'}
            </span>
            <span className="text-xs text-slate-600">
              Budget, engagé et réalisé calculés à partir du journal des écritures.
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Fenêtre temporelle"
            className="da-card inline-flex !rounded-full p-1 text-xs"
          >
            {([3, 6, 12] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonthsWindow(m)}
                aria-pressed={monthsWindow === m}
                className={`rounded-full px-3 py-1.5 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-strong)] ${
                  monthsWindow === m
                    ? 'bg-[var(--color-accent-strong)] text-white'
                    : 'text-slate-700 hover:bg-[var(--color-lavender-soft)]'
                }`}
              >
                {m} mois
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="da-card inline-flex items-center gap-1.5 !rounded-full px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-white disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-strong)]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-accent-strong)] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#4a37c0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent-strong)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Nouvelle écriture</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-900"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <span className="text-xs text-red-700">
            Vérifiez que le serveur API SQLite est démarré sur `/api/finance/overview`.
          </span>
        </div>
      )}

      {/* Collapsible Real SQLite Transaction Creator */}
      {showAddForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="da-card space-y-4 p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Enregistrer une écriture financière dans SQLite
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Fermer
            </button>
          </div>

          {formError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Type
              </label>
              <select
                value={formKind}
                onChange={(e) => {
                  const nextKind = e.target.value as TransactionKind;
                  setFormKind(nextKind);
                  setFormCategory(CATEGORY_SUGGESTIONS[nextKind][0]);
                }}
                className="mt-1 w-full rounded-xl border border-indigo-950/15 bg-white px-3 py-2 text-xs text-slate-900"
              >
                <option value="expense">Dépense / Engagement</option>
                <option value="revenue">Revenu / Dotation</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Catégorie
              </label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-indigo-950/15 bg-white px-3 py-2 text-xs text-slate-900"
              >
                {CATEGORY_SUGGESTIONS[formKind].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Libellé
              </label>
              <input
                type="text"
                required
                value={formLabel}
                onChange={(e) => setFormLabel(e.target.value)}
                placeholder="Ex. Serveurs rack salle blanche"
                className="mt-1 w-full rounded-xl border border-indigo-950/15 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Fournisseur / Source
              </label>
              <input
                type="text"
                required
                value={formCounterparty}
                onChange={(e) => setFormCounterparty(e.target.value)}
                placeholder="Ex. TechnoNord Québec"
                className="mt-1 w-full rounded-xl border border-indigo-950/15 bg-white px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Montant (CAD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={formAmountDollars}
                onChange={(e) => setFormAmountDollars(e.target.value)}
                placeholder="2450.00"
                className="mt-1 w-full rounded-xl border border-indigo-950/15 bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <label className="font-medium text-slate-700">Date :</label>
                <input
                  type="date"
                  required
                  value={formOccurredOn}
                  onChange={(e) => setFormOccurredOn(e.target.value)}
                  className="rounded-xl border border-indigo-950/15 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>

              <div className="flex items-center gap-2 text-xs">
                <label className="font-medium text-slate-700">Statut :</label>
                <select
                  value={formStatus}
                  onChange={(e) =>
                    setFormStatus(e.target.value as TransactionStatus)
                  }
                  className="rounded-xl border border-indigo-950/15 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="posted">Comptabilisée</option>
                  <option value="approved">Approuvée</option>
                  <option value="pending">En attente</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-950 disabled:opacity-60"
            >
              {submitting ? 'Enregistrement...' : 'Enregistrer dans SQLite'}
            </button>
          </div>
        </form>
      )}

      {/* KPI achats */}
      <div data-stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="da-card da-lift p-5">
          <p className="text-[15px] font-semibold text-slate-800">Budgets &amp; entrées</p>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-[var(--color-ink)]">
              {moneyAnimated(overview?.totals.totalRevenueCents)}
            </p>
            <Sparkline values={overview?.monthlySeries.map((m) => m.revenueCents) ?? []} />
          </div>
          <p className="mt-2 text-[13px] text-slate-600">
            Dotations, économies et avoirs · {monthsWindow} mois
          </p>
        </article>

        <article className="da-card da-lift p-5">
          <p className="text-[15px] font-semibold text-slate-800">Dépenses réalisées</p>
          <div className="mt-3 flex items-end justify-between gap-2">
            <p className="font-display text-[28px] font-bold leading-tight tabular-nums text-[var(--color-ink)]">
              {moneyAnimated(derived?.realisedCents)}
            </p>
            <Sparkline
              values={overview?.monthlySeries.map((m) => m.expenseCents) ?? []}
              stroke="#e11d48"
              fill="rgba(225, 29, 72, 0.10)"
            />
          </div>
          <p className="mt-2 text-[13px] text-slate-600">Écritures comptabilisées</p>
        </article>

        <article className="da-card da-lift p-5">
          <p className="text-[15px] font-semibold text-slate-800">Engagé non réalisé</p>
          <p className="mt-3 font-display text-[28px] font-bold leading-tight tabular-nums text-[var(--color-ink)]">
            {moneyAnimated(derived?.committedCents)}
          </p>
          <p className="mt-2 text-[13px] text-slate-600">
            Approuvé ou en attente ·{' '}
            <span className="font-semibold text-amber-800">
              {derived ? derived.pendingValidation.length : '—'} à valider
            </span>
          </p>
        </article>

        <article className="da-card da-lift p-5">
          <p className="text-[15px] font-semibold text-slate-800">Économies négociées</p>
          <p className="mt-3 font-display text-[28px] font-bold leading-tight tabular-nums text-emerald-800">
            {moneyAnimated(derived?.savingsConfirmedCents)}
          </p>
          <p className="mt-2 text-[13px] text-slate-600">
            Confirmées · estimées (non confirmées) :{' '}
            <span className="font-semibold tabular-nums text-slate-800">
              {money(derived?.savingsEstimatedCents)}
            </span>
          </p>
        </article>
      </div>

      {/* Graphique + surveillance */}
      <div data-stagger className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {overview ? (
            <InteractiveRevenueChart
              series={overview.monthlySeries}
              currency={currency}
            />
          ) : (
            <div className="da-card p-6 text-sm text-slate-600">
              {loading ? 'Chargement des écritures…' : 'Aucune donnée à afficher.'}
            </div>
          )}
        </div>

        <section
          aria-label="Surveillance des approvisionnements"
          className="da-panel-dark p-5 lg:col-span-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold">
              <PackageSearch className="h-4 w-4 text-indigo-200" aria-hidden="true" />
              Surveillance des approvisionnements
            </h2>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {['Ruptures prévues', 'Retards', 'Réceptions du jour', 'Alertes critiques'].map(
              (label) => (
                <div key={label} className="rounded-xl bg-white/8 p-3">
                  <p className="text-xs text-indigo-100/85">{label}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-white/70" aria-label={`${label} : non connecté`}>
                    —
                  </p>
                </div>
              ),
            )}
          </div>
          <div className="mt-4">
            <OfflineNotice module="Stocks &amp; Approvisionnements et Commandes" compact dark />
          </div>
        </section>
      </div>

      {/* Répartition, fournisseurs, alertes */}
      <div data-stagger className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          {overview && (
            <CategoryBreakdownChart
              items={overview.categoryBreakdown}
              currency={currency}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          )}
        </div>

        <section className="da-card p-5 lg:col-span-4" aria-label="Dépenses par fournisseur">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-ink)]">
            <Trophy className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
            Dépenses par fournisseur
          </h2>
          {derived && derived.suppliers.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {derived.suppliers.map((sup) => (
                <li key={sup.name}>
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium text-slate-900">{sup.name}</span>
                    <span className="shrink-0 tabular-nums text-slate-700">
                      {money(sup.totalCents)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[var(--color-lavender-soft)]/60" aria-hidden="true">
                    <motion.div
                      className="h-2 rounded-full bg-[var(--color-accent)]"
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.max(4, Math.round((sup.totalCents / (derived.maxSupplierCents || 1)) * 100))}%`,
                      }}
                      transition={{ duration: 1, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {sup.count} écriture{sup.count > 1 ? 's' : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-600">Aucune donnée sur la période.</p>
          )}
          <p className="mt-4 border-t border-[var(--color-lavender-soft)] pt-3 text-xs text-slate-600">
            Délai et qualité fournisseur : non connecté (module Fournisseurs).
          </p>
        </section>

        <section className="da-card p-5 lg:col-span-4" aria-label="Alertes">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-ink)]">
            <Bell className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
            Alertes
          </h2>
          {derived && derived.pendingValidation.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {derived.pendingValidation.slice(0, 4).map((row) => (
                <li
                  key={row.id}
                  className="flex items-start justify-between gap-3 rounded-xl bg-amber-50/80 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-slate-900">
                      Engagement à valider · {row.label}
                    </p>
                    <p className="truncate text-xs text-slate-600">{row.counterparty}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-amber-900">
                    Moyenne · {money(row.amountCents)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-600">
              Aucune alerte sur les écritures de la période.
            </p>
          )}
          <p className="mt-4 border-t border-[var(--color-lavender-soft)] pt-3 text-xs text-slate-600">
            Seuils de stock et échéances de contrat : non connecté.
          </p>
        </section>
      </div>

      {/* Indicateurs calculés */}
      {overview && overview.insights.length > 0 && (
        <section aria-label="Perspectives de performance">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
              Perspectives de performance
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {overview.insights.map((insight) => (
              <div key={insight.id} className="da-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{insight.title}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      insight.tone === 'positive'
                        ? 'bg-emerald-50 text-emerald-800'
                        : insight.tone === 'warning'
                          ? 'bg-amber-50 text-amber-900'
                          : 'bg-[var(--color-lavender-soft)]/60 text-indigo-950'
                    }`}
                  >
                    {insight.metric}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">{insight.detail}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Kanban */}
      <section className="da-card p-5" aria-label="Suivi des opérations">
        <h2 className="font-display text-base font-semibold text-[var(--color-ink)]">
          Suivi des opérations
        </h2>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[56rem] grid-cols-7 gap-3">
            {KANBAN_COLUMNS.map((column) => (
              <div key={column} className="rounded-xl bg-[var(--color-lavender-soft)]/35 p-2.5">
                <p className="text-xs font-semibold text-slate-800">{column}</p>
                <div className="mt-2 rounded-lg border border-dashed border-[var(--color-lavender-soft)] px-2 py-6 text-center text-xs text-slate-600">
                  Aucune carte
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3">
          <OfflineNotice module="Kanban" compact />
        </div>
      </section>

      {/* Calendrier */}
      <section className="da-card p-5" aria-label="Calendrier des achats">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-ink)]">
          <CalendarDays className="h-4 w-4 text-[var(--color-accent-strong)]" aria-hidden="true" />
          Calendrier des achats
        </h2>
        <div className="mt-4 overflow-x-auto">
          <div className="grid min-w-[42rem] grid-cols-7 gap-2 text-center text-xs">
            {weekDays.map((day) => {
              const isToday = day.toDateString() === todayKey;
              return (
                <div
                  key={day.toISOString()}
                  className={`rounded-xl px-2 py-3 font-medium ${
                    isToday
                      ? 'bg-[var(--color-accent-strong)] text-white'
                      : 'bg-[var(--color-lavender-soft)]/35 text-slate-800'
                  }`}
                >
                  {DAY_FORMATTER.format(day)}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-3">
          <OfflineNotice module="Calendrier" compact />
        </div>
      </section>

      {/* Transaction Ledger & Controls */}
      <section className="da-card p-5" aria-label="Journal des écritures">
        <div className="flex flex-col gap-3 border-b border-indigo-950/10 pb-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Journal des écritures
            </h2>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
              >
                Filtre : {selectedCategory} ×
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un libellé ou fournisseur..."
                aria-label="Rechercher une transaction"
                className="rounded-xl border border-indigo-950/15 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="inline-flex rounded-xl border border-indigo-950/10 bg-white/85 p-1 text-xs">
              {(['all', 'revenue', 'expense'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`rounded-lg px-2.5 py-1 font-medium ${
                    kindFilter === k
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {k === 'all' ? 'Toutes' : k === 'revenue' ? 'Revenus' : 'Dépenses'}
                </button>
              ))}
            </div>

            {overview?.demoMutationsEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => void handleResetDemo()}
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-950/10 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Jeu démo</span>
                </button>

                {overview.transactions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearLedger()}
                    className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vider</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Aucune écriture ne correspond aux critères sélectionnés.
          </div>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-indigo-950/10 text-slate-500">
                  <th className="py-2.5 pr-3 font-medium">Date</th>
                  <th className="py-2.5 pr-3 font-medium">Libellé</th>
                  <th className="py-2.5 pr-3 font-medium">Catégorie</th>
                  <th className="py-2.5 pr-3 font-medium">Contrepartie</th>
                  <th className="py-2.5 pr-3 font-medium">Statut</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Montant</th>
                  {overview?.demoMutationsEnabled && (
                    <th className="py-2.5 text-right font-medium">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-950/5">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/60">
                    <td className="py-3 pr-3 font-mono tabular-nums text-slate-500">
                      {tx.occurredOn}
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-900">
                      {tx.label}
                    </td>
                    <td className="py-3 pr-3 text-slate-600">{tx.category}</td>
                    <td className="py-3 pr-3 text-slate-600">
                      {tx.counterparty}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
                          tx.status === 'posted'
                            ? 'bg-emerald-50 text-emerald-700'
                            : tx.status === 'approved'
                              ? 'bg-indigo-50 text-indigo-800'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {STATUS_LABELS[tx.status]}
                      </span>
                    </td>
                    <td
                      className={`py-3 pr-3 text-right font-mono font-semibold tabular-nums ${
                        tx.kind === 'revenue'
                          ? 'text-emerald-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {tx.kind === 'revenue' ? '+' : '−'}
                      {formatCurrencyFrCA(tx.amountCents, tx.currency)}
                    </td>
                    {overview?.demoMutationsEnabled && (
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteRow(tx.id)}
                          aria-label={`Supprimer ${tx.label}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
