import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  ChevronRight,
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
import { OfflineNotice } from '../components/dashboard/OfflineNotice';
import { Jauge } from '../components/finance/Jauge';
import { useVieEcran } from '../components/motion/vie';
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
  const journalEnTableau = useJournalEnTableau();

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
  const pageRef = useRef<HTMLDivElement | null>(null);
  useVieEcran(pageRef, [overview !== null]);
  const demo = overview?.hasDemoData ?? false;
  const Demo = () => (demo ? <span className="pastille-demo">Démo</span> : null);
  const insightVedette = overview
    ? overview.insights.find((i) => i.tone === 'positive') ?? overview.insights[0]
    : undefined;

  return (
    <div ref={pageRef} className="mx-auto max-w-[1440px] space-y-4 px-3 py-4 sm:space-y-5 sm:px-6 lg:px-8 lg:pb-10">
      {/* En-tête : titre, origine des chiffres, période (geste signature), actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
        <div>
          <h1 data-titre className="font-display text-[28px] font-bold leading-tight tracking-tight text-[var(--color-encre)] sm:text-[40px]">
            Tableau de bord achats
          </h1>
          <div data-entree className="mt-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] px-3 py-1 text-[13px] font-semibold text-[var(--color-encre)]">
              <Database className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
              {overview?.hasDemoData
                ? 'Démonstration · jeu de test isolé'
                : 'Écritures réelles'}
            </span>
            {/* Ligne à part : le libellé de l'origine change de longueur au chargement sans rien décaler. */}
            <span className="basis-full text-[13px] text-[var(--color-encre-2)]">
              Budget, engagé et réalisé calculés à partir du journal des écritures.
            </span>
          </div>
        </div>

        {/* Période et actions sur une seule rangée, alignées à droite (sous le titre si la place manque). */}
        <div data-entree className="flex flex-wrap items-center gap-2 lg:ml-auto lg:flex-nowrap lg:justify-end">
          <div
            role="group"
            aria-label="Fenêtre temporelle"
            data-demo
            className="inline-flex rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] p-1 text-[13px]"
          >
            {([3, 6, 12] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonthsWindow(m)}
                aria-pressed={monthsWindow === m}
                className={`pressable anneau cible min-h-9 rounded-full px-3.5 font-semibold ${
                  monthsWindow === m
                    ? 'bg-[var(--color-accent)] text-white'
                    : 'text-[var(--color-encre)] hover:bg-[var(--color-lavande)]'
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
            className="pressable anneau cible inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] px-3.5 text-[13px] font-semibold text-[var(--color-encre)] hover:bg-[var(--color-lavande)] disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddForm((open) => !open)}
            aria-expanded={showAddForm}
            className="pressable anneau cible btn-action inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nouvelle écriture</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-negatif)]/25 bg-[var(--color-negatif-doux)] px-4 py-3 text-sm text-[var(--color-negatif)]"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
          <span className="text-[13px]">
            Vérifiez que le serveur API SQLite est démarré sur `/api/finance/overview`.
          </span>
        </div>
      )}

      {showAddForm && (
        <form onSubmit={handleCreateSubmit} className="carte space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-[15px] font-semibold text-[var(--color-encre)]">
              Enregistrer une écriture financière dans SQLite
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="pressable anneau cible min-h-9 rounded-full px-3 text-[13px] font-semibold text-[var(--color-encre-2)] hover:bg-[var(--color-lavande)] hover:text-[var(--color-encre)]"
            >
              Fermer
            </button>
          </div>

          {formError && (
            <p role="alert" className="rounded-xl border border-[var(--color-negatif)]/25 bg-[var(--color-negatif-doux)] px-3 py-2 text-[13px] font-semibold text-[var(--color-negatif)]">
              {formError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <label htmlFor="ecriture-type" className="block text-[13px] font-semibold text-[var(--color-encre)]">Type</label>
              <select
                id="ecriture-type"
                value={formKind}
                onChange={(e) => {
                  const nextKind = e.target.value as TransactionKind;
                  setFormKind(nextKind);
                  setFormCategory(CATEGORY_SUGGESTIONS[nextKind][0]);
                }}
                className={CHAMP}
              >
                <option value="expense">Dépense / Engagement</option>
                <option value="revenue">Dotation</option>
              </select>
            </div>
            <div>
              <label htmlFor="ecriture-categorie" className="block text-[13px] font-semibold text-[var(--color-encre)]">Catégorie</label>
              <select id="ecriture-categorie" value={formCategory} onChange={(e) => setFormCategory(e.target.value)} className={CHAMP}>
                {CATEGORY_SUGGESTIONS[formKind].map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div className="lg:col-span-2">
              <label htmlFor="ecriture-libelle" className="block text-[13px] font-semibold text-[var(--color-encre)]">Libellé</label>
              <input id="ecriture-libelle" type="text" required value={formLabel} onChange={(e) => setFormLabel(e.target.value)} placeholder="Ex. Serveurs rack salle blanche" className={CHAMP} />
            </div>
            <div>
              <label htmlFor="ecriture-fournisseur" className="block text-[13px] font-semibold text-[var(--color-encre)]">Fournisseur / Source</label>
              <input id="ecriture-fournisseur" type="text" required value={formCounterparty} onChange={(e) => setFormCounterparty(e.target.value)} placeholder="Ex. TechnoNord Québec" className={CHAMP} />
            </div>
            <div>
              <label htmlFor="ecriture-montant" className="block text-[13px] font-semibold text-[var(--color-encre)]">Montant (CAD)</label>
              <input id="ecriture-montant" type="number" inputMode="decimal" step="0.01" min="0.01" required value={formAmountDollars} onChange={(e) => setFormAmountDollars(e.target.value)} placeholder="2450.00" className={`${CHAMP} chiffres`} />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="ecriture-date" className="block text-[13px] font-semibold text-[var(--color-encre)]">Date</label>
                <input id="ecriture-date" type="date" required value={formOccurredOn} onChange={(e) => setFormOccurredOn(e.target.value)} className={CHAMP} />
              </div>
              <div>
                <label htmlFor="ecriture-statut" className="block text-[13px] font-semibold text-[var(--color-encre)]">Statut</label>
                <select id="ecriture-statut" value={formStatus} onChange={(e) => setFormStatus(e.target.value as TransactionStatus)} className={CHAMP}>
                  <option value="posted">Comptabilisée</option>
                  <option value="approved">Approuvée</option>
                  <option value="pending">En attente</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="pressable anneau cible min-h-10 rounded-full bg-[var(--color-encre)] px-4 text-[13px] font-semibold text-white hover:bg-[var(--color-menu-fin)] disabled:opacity-60"
            >
              {submitting ? 'Enregistrement…' : 'Enregistrer dans SQLite'}
            </button>
          </div>
        </form>
      )}

      {/* Cockpit : jauge et chiffres à gauche, surveillance sombre à droite */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1.3fr)]">
        <div className="min-w-0 space-y-4 sm:space-y-5">
          <div data-entree>
            {overview ? (
              <Jauge
                budgetCents={overview.totals.totalRevenueCents}
                realiseCents={derived?.realisedCents ?? 0}
                engageCents={derived?.committedCents ?? 0}
                currency={currency}
                monthsWindow={monthsWindow}
                demo={demo}
              />
            ) : (
              // Place réservée à la hauteur de la jauge : son arrivée ne décale pas les chiffres dessous.
              <div className="carte flex min-h-[362px] items-center justify-center p-6 text-sm text-[var(--color-encre-2)] min-[460px]:min-h-[260px]" aria-busy={loading}>
                {loading ? 'Chargement des écritures…' : 'Aucune donnée à afficher.'}
              </div>
            )}
          </div>

          <div data-entree className="grid grid-cols-2 gap-3 sm:gap-4 min-[1700px]:grid-cols-4">
            <Kpi titre="Dotations" valeur={money(overview?.totals.totalRevenueCents)} detail={`Dotations, économies et avoirs · ${monthsWindow} mois`} demo={demo} />
            <Kpi titre="Dépenses réalisées" valeur={money(derived?.realisedCents)} detail="Écritures comptabilisées" demo={demo} />
            <Kpi titre="Engagé non réalisé" valeur={money(derived?.committedCents)} demo={demo}
              detail={<>Approuvé ou en attente · <span className="font-semibold text-[var(--color-traitement)]">{derived ? derived.pendingValidation.length : '—'} à valider</span></>} />
            <Kpi titre="Économies négociées" valeur={money(derived?.savingsConfirmedCents)} ton="positif" demo={demo}
              detail={<>Confirmées · estimées (non confirmées) : <span className="chiffres font-semibold text-[var(--color-encre)]">{money(derived?.savingsEstimatedCents)}</span></>} />
          </div>
        </div>

        {/* Colonne de droite à sa hauteur naturelle : surveillance, puis engagements à valider. */}
        <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:self-start">
          <section
            data-entree
            aria-label="Surveillance des approvisionnements"
            className="panneau-nuit flex flex-col p-4 sm:p-5"
          >
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-white">
              <PackageSearch className="h-4 w-4 text-[var(--color-accent-menu)]" aria-hidden="true" />
              Surveillance des approvisionnements
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {['Ruptures prévues', 'Retards', 'Réceptions du jour', 'Alertes critiques'].map((label) => (
                <div key={label} className="rounded-xl bg-white/[0.07] p-3">
                  <p className="text-[13px] text-[var(--color-sur-menu)]">{label}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[var(--color-accent-menu)]" aria-label={`${label} : non connecté`}>
                    —
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-auto pt-4">
              <OfflineNotice module="Stocks &amp; Approvisionnements et Commandes" compact dark />
            </div>
          </section>
          <section data-revele className="carte flex flex-col p-4 sm:p-5" aria-label="Alertes">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-encre)]">
                <Bell className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                Engagements à valider
              </h2>
              <Demo />
            </div>
            {derived && derived.pendingValidation.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {derived.pendingValidation.slice(0, 4).map((row) => (
                  <li key={row.id} className="rounded-xl border border-[var(--color-traitement-point)]/30 bg-[var(--color-traitement-doux)] px-3 py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-[13px] font-semibold text-[var(--color-encre)]">
                        Engagement à valider · {row.label}
                      </p>
                      <span className="chiffres shrink-0 text-[13px] font-semibold text-[var(--color-encre)]">{money(row.amountCents)}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--color-encre-2)]">{row.counterparty}</span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-traitement)]">
                        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--color-traitement-point)]" />
                        Priorité moyenne · {STATUS_LABELS[row.status]}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-[var(--color-encre-2)]">Aucune alerte sur les écritures de la période.</p>
            )}
            <p className="mt-4 border-t border-[var(--color-filet)] pt-3 text-[13px] text-[var(--color-encre-2)]">
              Seuils de stock et échéances de contrat : non connecté.
            </p>
          </section>
        </div>
      </div>

      {/* Évolution sur toute la largeur */}
        <div data-revele className="min-w-0">
          {overview ? (
            <InteractiveRevenueChart series={overview.monthlySeries} currency={currency} demo={demo} />
          ) : (
            <div className="carte p-6 text-sm text-[var(--color-encre-2)]">
              {loading ? 'Chargement des écritures…' : 'Aucune donnée à afficher.'}
            </div>
          )}
        </div>


      {/* Répartition, fournisseurs, perspectives */}
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div data-revele className="min-w-0">
          {overview && (
            <CategoryBreakdownChart
              items={overview.categoryBreakdown}
              currency={currency}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              demo={demo}
            />
          )}
        </div>

        <section data-revele className="carte p-4 sm:p-5" aria-label="Dépenses par fournisseur">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-encre)]">
              <Trophy className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              Dépenses par fournisseur
            </h2>
            <Demo />
          </div>
          {derived && derived.suppliers.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {derived.suppliers.map((sup) => (
                <li key={sup.name}>
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className="truncate font-semibold text-[var(--color-encre)]">{sup.name}</span>
                    <span className="chiffres shrink-0 text-[var(--color-encre)]">{money(sup.totalCents)}</span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--color-lavande)]" aria-hidden="true">
                    <div
                      data-barre
                      className="h-2 origin-left rounded-full bg-[var(--color-accent)]"
                      style={{ transform: `scaleX(${Math.max(0.04, sup.totalCents / (derived.maxSupplierCents || 1))})` }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--color-encre-2)]">
                    {sup.count} écriture{sup.count > 1 ? 's' : ''}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[var(--color-encre-2)]">Aucune donnée sur la période.</p>
          )}
          <p className="mt-4 border-t border-[var(--color-filet)] pt-3 text-[13px] text-[var(--color-encre-2)]">
            Délai et qualité fournisseur : non connecté (module Fournisseurs).
          </p>
        </section>

        {overview && overview.insights.length > 0 && (
          <section data-revele aria-label="Perspectives de performance" className="space-y-3 md:col-span-2 xl:col-span-1">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-encre)]">
              <Sparkles className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              Perspectives de performance
            </h2>
            {overview.insights.map((insight) => {
              const vedette = insight === insightVedette;
              return (
                <div key={insight.id} className={vedette ? 'encart p-4' : 'carte p-4'}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[13px] font-semibold ${vedette ? 'text-white' : 'text-[var(--color-encre)]'}`}>{insight.title}</span>
                    <span
                      className={`chiffres rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        vedette
                          ? 'bg-black/20 text-[var(--color-accent-encart)]'
                          : insight.tone === 'positive'
                            ? 'bg-[var(--color-positif-doux)] text-[var(--color-positif)]'
                            : insight.tone === 'warning'
                              ? 'bg-[var(--color-traitement-doux)] text-[var(--color-traitement)]'
                              : 'bg-[var(--color-lavande)] text-[var(--color-accent-fort)]'
                      }`}
                    >
                      {insight.metric}
                    </span>
                  </div>
                  <p className={`mt-2 text-[13px] leading-relaxed ${vedette ? 'text-white/90' : 'text-[var(--color-encre-2)]'}`}>{insight.detail}</p>
                </div>
              );
            })}
          </section>
        )}
      </div>

      {/* Modules non connectés : présentés comme tels */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">
        <section data-revele className="carte min-w-0 p-4 sm:p-5" aria-label="Suivi des opérations">
          <h2 className="font-display text-base font-semibold text-[var(--color-encre)]">Suivi des opérations</h2>
          {/* Étapes du futur Kanban, sans carte inventée : le module n'est pas connecté. */}
          <ol aria-label="Étapes du suivi" className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-[13px]">
            {KANBAN_COLUMNS.map((column, i) => (
              <li key={column} className="inline-flex items-center gap-1.5">
                <span className="rounded-full border border-dashed border-[var(--color-filet)] bg-[var(--color-fond)] px-2.5 py-1 font-semibold text-[var(--color-encre)]">
                  {column}
                </span>
                {i < KANBAN_COLUMNS.length - 1 && (
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--color-encre-2)]" aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
          <div className="mt-3">
            <OfflineNotice module="Kanban" compact />
          </div>
        </section>

        <section data-revele className="carte min-w-0 p-4 sm:p-5" aria-label="Calendrier des achats">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[var(--color-encre)]">
            <CalendarDays className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
            Calendrier des achats
          </h2>
          <div tabIndex={0} aria-label="Semaine du calendrier, défilement horizontal" className="anneau mt-3 overflow-x-auto rounded-xl pb-1">
            <ol className="grid min-w-[30rem] grid-cols-7 gap-2 text-center text-[13px]">
              {weekDays.map((day) => {
                const isToday = day.toDateString() === todayKey;
                return (
                  <li
                    key={day.toISOString()}
                    aria-current={isToday ? 'date' : undefined}
                    className={`rounded-xl px-1 py-3 font-semibold ${
                      isToday ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-fond)] text-[var(--color-encre)]'
                    }`}
                  >
                    {DAY_FORMATTER.format(day)}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="mt-3">
            <OfflineNotice module="Calendrier" compact />
          </div>
        </section>
      </div>

      {/* Journal des écritures */}
      <section data-revele className="carte p-4 sm:p-5" aria-label="Journal des écritures">
        <div className="flex flex-col gap-3 border-b border-[var(--color-filet)] pb-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Landmark className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[var(--color-encre)]">Journal des écritures</h2>
            <Demo />
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className="pressable anneau cible inline-flex min-h-8 items-center gap-1 rounded-full bg-[var(--color-lavande)] px-3 text-[13px] font-semibold text-[var(--color-accent-fort)] hover:bg-[var(--color-lavande-survol)]"
              >
                Filtre : {selectedCategory} ×
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 basis-full sm:basis-auto sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-encre-2)]" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un libellé ou fournisseur…"
                aria-label="Rechercher une transaction"
                className="anneau cible min-h-10 w-full rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] pl-9 pr-3 text-[13px] text-[var(--color-encre)] placeholder:text-[var(--color-encre-2)] sm:w-64"
              />
            </div>

            <div role="group" aria-label="Type d’écriture" className="inline-flex rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] p-1 text-[13px]">
              {(['all', 'revenue', 'expense'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  aria-pressed={kindFilter === k}
                  className={`pressable anneau cible min-h-8 rounded-full px-3 font-semibold ${
                    kindFilter === k ? 'bg-[var(--color-encre)] text-white' : 'text-[var(--color-encre-2)] hover:text-[var(--color-encre)]'
                  }`}
                >
                  {k === 'all' ? 'Toutes' : k === 'revenue' ? 'Dotations' : 'Dépenses'}
                </button>
              ))}
            </div>

            {overview?.demoMutationsEnabled && (
              <>
                <button
                  type="button"
                  onClick={() => void handleResetDemo()}
                  className="pressable anneau cible inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--color-filet)] bg-[var(--color-surface)] px-3 text-[13px] font-semibold text-[var(--color-encre)] hover:bg-[var(--color-lavande)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Jeu démo</span>
                </button>
                {overview.transactions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearLedger()}
                    className="pressable anneau cible inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--color-negatif)]/30 bg-[var(--color-surface)] px-3 text-[13px] font-semibold text-[var(--color-negatif)] hover:bg-[var(--color-negatif-doux)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Vider</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--color-encre-2)]">
            Aucune écriture ne correspond aux critères sélectionnés.
          </div>
        ) : (
          !journalEnTableau ? (
          // Sous 640 px : une ligne empilée par écriture (libellé et montant, puis date · catégorie · statut).
          // Une seule des deux présentations est rendue : le journal n'est jamais lu deux fois.
          <ul className="mt-2 divide-y divide-[var(--color-filet)]">
            {filteredTransactions.map((tx) => (
              <li key={tx.id} className="flex items-start gap-2 py-3 text-[13px]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 font-semibold text-[var(--color-encre)]">{tx.label}</p>
                    <p className={`chiffres shrink-0 font-semibold whitespace-nowrap ${tx.kind === 'revenue' ? 'text-[var(--color-positif)]' : 'text-[var(--color-negatif)]'}`}>
                      {tx.kind === 'revenue' ? '+' : '−'}
                      {formatCurrencyFrCA(tx.amountCents, tx.currency)}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--color-encre-2)]">
                    <span className="chiffres">{tx.occurredOn}</span> · {tx.category} ·{' '}
                    <span className={tx.status === 'posted' ? 'font-semibold text-[var(--color-positif)]' : tx.status === 'approved' ? 'font-semibold text-[var(--color-accent-fort)]' : 'font-semibold text-[var(--color-traitement)]'}>
                      {STATUS_LABELS[tx.status]}
                    </span>
                  </p>
                </div>
                {overview?.demoMutationsEnabled && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteRow(tx.id)}
                    aria-label={`Supprimer ${tx.label}`}
                    className="pressable anneau cible -mr-2 rounded-full p-2 text-[var(--color-encre-2)] hover:bg-[var(--color-negatif-doux)] hover:text-[var(--color-negatif)]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          ) : (
          <div tabIndex={0} aria-label="Journal des écritures, défilement horizontal" className="anneau mt-2 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--color-filet)] text-[var(--color-encre-2)]">
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Date</th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Libellé</th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Catégorie</th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Contrepartie</th>
                  <th scope="col" className="py-2.5 pr-3 font-semibold">Statut</th>
                  <th scope="col" className="py-2.5 pr-3 text-right font-semibold">Montant</th>
                  {overview?.demoMutationsEnabled && <th scope="col" className="py-2.5 text-right font-semibold">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-filet)]">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[var(--color-fond)]">
                    <td className="chiffres py-3 pr-3 text-[var(--color-encre-2)] whitespace-nowrap">{tx.occurredOn}</td>
                    <td className="py-3 pr-3 font-semibold text-[var(--color-encre)]">{tx.label}</td>
                    <td className="py-3 pr-3 text-[var(--color-encre-2)]">{tx.category}</td>
                    <td className="py-3 pr-3 text-[var(--color-encre-2)]">{tx.counterparty}</td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
                          tx.status === 'posted'
                            ? 'bg-[var(--color-positif-doux)] text-[var(--color-positif)]'
                            : tx.status === 'approved'
                              ? 'bg-[var(--color-lavande)] text-[var(--color-accent-fort)]'
                              : 'bg-[var(--color-traitement-doux)] text-[var(--color-traitement)]'
                        }`}
                      >
                        {STATUS_LABELS[tx.status]}
                      </span>
                    </td>
                    <td className={`chiffres py-3 pr-3 text-right font-semibold whitespace-nowrap ${tx.kind === 'revenue' ? 'text-[var(--color-positif)]' : 'text-[var(--color-negatif)]'}`}>
                      {tx.kind === 'revenue' ? '+' : '−'}
                      {formatCurrencyFrCA(tx.amountCents, tx.currency)}
                    </td>
                    {overview?.demoMutationsEnabled && (
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteRow(tx.id)}
                          aria-label={`Supprimer ${tx.label}`}
                          className="pressable anneau cible rounded-full p-2 text-[var(--color-encre-2)] hover:bg-[var(--color-negatif-doux)] hover:text-[var(--color-negatif)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )
        )}
      </section>
    </div>
  );
}

/** Journal en tableau à partir de 640 px (sm), en lignes empilées en dessous. Sans matchMedia : tableau. */
function useJournalEnTableau(): boolean {
  const requete = '(min-width: 640px)';
  const lire = () => (typeof window === 'undefined' || !window.matchMedia ? true : window.matchMedia(requete).matches);
  const [enTableau, setEnTableau] = useState(lire);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(requete);
    const changer = () => setEnTableau(mq.matches);
    changer();
    mq.addEventListener('change', changer);
    return () => mq.removeEventListener('change', changer);
  }, []);
  return enTableau;
}

const CHAMP =
  'anneau mt-1 min-h-10 w-full rounded-xl border border-[var(--color-filet)] bg-[var(--color-surface)] px-3 text-[13px] text-[var(--color-encre)]';

function Kpi({
  titre,
  valeur,
  detail,
  ton,
  demo,
}: {
  titre: string;
  valeur: string;
  detail: ReactNode;
  ton?: 'positif';
  demo: boolean;
}) {
  return (
    <article className="carte flex min-w-0 flex-col p-3.5 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-[var(--color-encre)] sm:text-[15px]">{titre}</p>
        {demo && <span className="pastille-demo">Démo</span>}
      </div>
      {/* Hauteurs réservées (courbe, deux lignes de détail) : l'arrivée des données ne décale rien. */}
      <div className="mt-2 flex items-end justify-between gap-2 sm:mt-3 sm:min-h-9">
        <p className={`chiffres font-display text-[19px] font-bold leading-tight sm:text-[26px] ${ton === 'positif' ? 'text-[var(--color-positif)]' : 'text-[var(--color-encre)]'}`}>
          {valeur}
        </p>
      </div>
      <p className="mt-1.5 min-h-[2lh] text-xs leading-snug text-[var(--color-encre-2)] sm:text-[13px]">{detail}</p>
    </article>
  );
}
