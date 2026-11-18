import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { seedDemoFinancialLedger } from '../db/migrations.ts';
import type { TenantContext } from './tenantContext.ts';

export type TransactionKind = 'revenue' | 'expense';
export type TransactionStatus = 'posted' | 'approved' | 'pending';

export interface FinancialTransactionRecord {
  id: string;
  organizationId: string;
  kind: TransactionKind;
  category: string;
  label: string;
  counterparty: string;
  amountCents: number;
  currency: string;
  status: TransactionStatus;
  occurredOn: string;
  isDemo: boolean;
  createdAt: string;
}

export interface MonthlySeriesPoint {
  monthKey: string;
  monthLabel: string;
  revenueCents: number;
  expenseCents: number;
  netCents: number;
  cumulativeBalanceCents: number;
}

export interface CategoryBreakdownItem {
  category: string;
  kind: TransactionKind;
  totalCents: number;
  sharePct: number;
  count: number;
}

export interface FinancialInsightItem {
  id: string;
  tone: 'positive' | 'neutral' | 'warning';
  title: string;
  metric: string;
  detail: string;
}

export interface FinancialOverviewResponse {
  organizationId: string;
  currency: string;
  locale: 'fr-CA';
  monthsWindow: 3 | 6 | 12;
  selectedCategory: string;
  hasDemoData: boolean;
  availableCategories: string[];
  totals: {
    totalRevenueCents: number;
    totalExpenseCents: number;
    netBalanceCents: number;
    pendingExpenseCents: number;
    savingsRatePct: number;
    coverageRatio: number;
    transactionCount: number;
  };
  monthlySeries: MonthlySeriesPoint[];
  categoryBreakdown: CategoryBreakdownItem[];
  insights: FinancialInsightItem[];
  transactions: FinancialTransactionRecord[];
}

export interface CreateFinancialTransactionInput {
  kind: TransactionKind;
  category: string;
  label: string;
  counterparty: string;
  amountCents: number;
  status: TransactionStatus;
  occurredOn: string;
}

// Pourcentages affichés au format fr-CA (virgule décimale, une décimale au plus) : « 58,8 ».
const POURCENTAGE_FR_CA = new Intl.NumberFormat('fr-CA', { maximumFractionDigits: 1 });

function formatMonthLabelFrCA(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number.parseInt(yearStr, 10);
  const month = Number.parseInt(monthStr, 10);
  if (!Number.isFinite(year) || !Number.isFinite(month)) return monthKey;
  const date = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat('fr-CA', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

function buildMonthKeysWindow(months: 3 | 6 | 12): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return keys;
}

export class FinanceRepository {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  public getOverview(
    ctx: TenantContext,
    monthsWindow: 3 | 6 | 12 = 6,
    categoryFilter = 'all',
  ): FinancialOverviewResponse {
    const monthKeys = buildMonthKeysWindow(monthsWindow);
    const minDate = `${monthKeys[0]}-01`;

    const allInWindowRows = this.db
      .prepare(
        `SELECT id, organization_id, kind, category, label, counterparty,
                amount_cents, currency, status, occurred_on, is_demo, created_at
         FROM financial_transactions
         WHERE organization_id = ? AND occurred_on >= ?
         ORDER BY occurred_on DESC, created_at DESC`,
      )
      .all(ctx.organizationId, minDate) as Array<{
      id: string;
      organization_id: string;
      kind: TransactionKind;
      category: string;
      label: string;
      counterparty: string;
      amount_cents: number;
      currency: string;
      status: TransactionStatus;
      occurred_on: string;
      is_demo: number;
      created_at: string;
    }>;

    const categorySet = new Set<string>();
    for (const row of allInWindowRows) {
      categorySet.add(row.category);
    }

    const filteredRows =
      categoryFilter && categoryFilter !== 'all'
        ? allInWindowRows.filter((row) => row.category === categoryFilter)
        : allInWindowRows;

    let totalRevenueCents = 0;
    let totalExpenseCents = 0;
    let pendingExpenseCents = 0;
    let hasDemoData = false;

    const monthlyMap = new Map<
      string,
      { revenueCents: number; expenseCents: number }
    >();
    for (const key of monthKeys) {
      monthlyMap.set(key, { revenueCents: 0, expenseCents: 0 });
    }

    const categoryAgg = new Map<
      string,
      { kind: TransactionKind; totalCents: number; count: number }
    >();

    for (const row of filteredRows) {
      if (row.is_demo === 1) hasDemoData = true;
      if (row.kind === 'revenue') {
        totalRevenueCents += row.amount_cents;
      } else {
        totalExpenseCents += row.amount_cents;
        if (row.status === 'pending') {
          pendingExpenseCents += row.amount_cents;
        }
      }

      const monthKey = row.occurred_on.slice(0, 7);
      const bucket = monthlyMap.get(monthKey);
      if (bucket) {
        if (row.kind === 'revenue') {
          bucket.revenueCents += row.amount_cents;
        } else {
          bucket.expenseCents += row.amount_cents;
        }
      }

      const catKey = `${row.kind}::${row.category}`;
      const existingCat = categoryAgg.get(catKey);
      if (existingCat) {
        existingCat.totalCents += row.amount_cents;
        existingCat.count += 1;
      } else {
        categoryAgg.set(catKey, {
          kind: row.kind,
          totalCents: row.amount_cents,
          count: 1,
        });
      }
    }

    const netBalanceCents = totalRevenueCents - totalExpenseCents;
    const savingsRatePct =
      totalRevenueCents > 0
        ? Math.round((netBalanceCents / totalRevenueCents) * 1000) / 10
        : 0;
    const coverageRatio =
      totalExpenseCents > 0
        ? Math.round((totalRevenueCents / totalExpenseCents) * 100) / 100
        : totalRevenueCents > 0
          ? 9.99
          : 0;

    let cumulative = 0;
    const monthlySeries: MonthlySeriesPoint[] = monthKeys.map((key) => {
      const entry = monthlyMap.get(key) ?? { revenueCents: 0, expenseCents: 0 };
      const netCents = entry.revenueCents - entry.expenseCents;
      cumulative += netCents;
      return {
        monthKey: key,
        monthLabel: formatMonthLabelFrCA(key),
        revenueCents: entry.revenueCents,
        expenseCents: entry.expenseCents,
        netCents,
        cumulativeBalanceCents: cumulative,
      };
    });

    const categoryBreakdown: CategoryBreakdownItem[] = Array.from(
      categoryAgg.entries(),
    )
      .map(([catKey, agg]) => {
        const [, category] = catKey.split('::');
        const base =
          agg.kind === 'revenue' ? totalRevenueCents : totalExpenseCents;
        const sharePct =
          base > 0 ? Math.round((agg.totalCents / base) * 1000) / 10 : 0;
        return {
          category,
          kind: agg.kind,
          totalCents: agg.totalCents,
          sharePct,
          count: agg.count,
        };
      })
      .sort((a, b) => b.totalCents - a.totalCents);

    const insights = this.buildInsights({
      totalRevenueCents,
      totalExpenseCents,
      netBalanceCents,
      pendingExpenseCents,
      savingsRatePct,
      categoryBreakdown,
      monthlySeries,
      transactionCount: filteredRows.length,
    });

    const transactions: FinancialTransactionRecord[] = filteredRows.map((r) => ({
      id: r.id,
      organizationId: r.organization_id,
      kind: r.kind,
      category: r.category,
      label: r.label,
      counterparty: r.counterparty,
      amountCents: r.amount_cents,
      currency: r.currency,
      status: r.status,
      occurredOn: r.occurred_on,
      isDemo: r.is_demo === 1,
      createdAt: r.created_at,
    }));

    return {
      organizationId: ctx.organizationId,
      currency: 'CAD',
      locale: 'fr-CA',
      monthsWindow,
      selectedCategory: categoryFilter || 'all',
      hasDemoData,
      availableCategories: Array.from(categorySet).sort((a, b) =>
        a.localeCompare(b, 'fr-CA'),
      ),
      totals: {
        totalRevenueCents,
        totalExpenseCents,
        netBalanceCents,
        pendingExpenseCents,
        savingsRatePct,
        coverageRatio,
        transactionCount: filteredRows.length,
      },
      monthlySeries,
      categoryBreakdown,
      insights,
      transactions,
    };
  }

  public createTransaction(
    ctx: TenantContext,
    input: CreateFinancialTransactionInput,
  ): FinancialTransactionRecord {
    const id = `fin-${randomUUID()}`;
    const createdAt = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO financial_transactions (
          id, organization_id, kind, category, label, counterparty,
          amount_cents, currency, status, occurred_on, is_demo, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'CAD', ?, ?, 0, ?)`,
      )
      .run(
        id,
        ctx.organizationId,
        input.kind,
        input.category,
        input.label,
        input.counterparty,
        input.amountCents,
        input.status,
        input.occurredOn,
        createdAt,
      );

    return {
      id,
      organizationId: ctx.organizationId,
      kind: input.kind,
      category: input.category,
      label: input.label,
      counterparty: input.counterparty,
      amountCents: input.amountCents,
      currency: 'CAD',
      status: input.status,
      occurredOn: input.occurredOn,
      isDemo: false,
      createdAt,
    };
  }

  public deleteTransaction(ctx: TenantContext, id: string): boolean {
    const result = this.db
      .prepare(
        'DELETE FROM financial_transactions WHERE id = ? AND organization_id = ?',
      )
      .run(id, ctx.organizationId);
    return Number(result.changes) > 0;
  }

  public clearAllTransactions(ctx: TenantContext): number {
    const result = this.db
      .prepare('DELETE FROM financial_transactions WHERE organization_id = ?')
      .run(ctx.organizationId);
    return Number(result.changes);
  }

  public resetDemoTransactions(ctx: TenantContext): void {
    this.db.exec('BEGIN');
    try {
      this.db
        .prepare(
          'DELETE FROM financial_transactions WHERE organization_id = ? AND is_demo = 1',
        )
        .run(ctx.organizationId);
      seedDemoFinancialLedger(this.db, ctx.organizationId);
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private buildInsights(params: {
    totalRevenueCents: number;
    totalExpenseCents: number;
    netBalanceCents: number;
    pendingExpenseCents: number;
    savingsRatePct: number;
    categoryBreakdown: CategoryBreakdownItem[];
    monthlySeries: MonthlySeriesPoint[];
    transactionCount: number;
  }): FinancialInsightItem[] {
    if (params.transactionCount === 0) {
      return [
        {
          id: 'empty-ledger',
          tone: 'neutral',
          title: 'Aucune écriture enregistrée sur la période',
          metric: '0 écriture',
          detail:
            'Ajoutez une écriture financière ou rechargez le jeu de démonstration SQLite pour alimenter l’analyse.',
        },
      ];
    }

    const insights: FinancialInsightItem[] = [];
    const topExpense = params.categoryBreakdown.find(
      (c) => c.kind === 'expense',
    );
    if (topExpense) {
      insights.push({
        id: 'top-expense',
        tone: topExpense.sharePct >= 45 ? 'warning' : 'neutral',
        title: `Poste de dépense principal : ${topExpense.category}`,
        metric: `${POURCENTAGE_FR_CA.format(topExpense.sharePct)} % des sorties`,
        detail: `${topExpense.count} opération(s) comptabilisée(s) sur la période sélectionnée.`,
      });
    }

    insights.push({
      id: 'margin-health',
      tone:
        params.netBalanceCents >= 0
          ? params.savingsRatePct >= 20
            ? 'positive'
            : 'neutral'
          : 'warning',
      title:
        params.netBalanceCents >= 0
          ? 'Capacité nette positive'
          : 'Dépassement des entrées sur la période',
      metric: `${POURCENTAGE_FR_CA.format(params.savingsRatePct)} % de marge nette`,
      detail:
        params.netBalanceCents >= 0
          ? 'Les dotations et économies couvrent intégralement les dépenses engagées.'
          : 'Les sorties dépassent les ressources allouées sur cette fenêtre temporelle.',
    });

    if (params.pendingExpenseCents > 0) {
      const formattedPending = new Intl.NumberFormat('fr-CA', {
        style: 'currency',
        currency: 'CAD',
      }).format(params.pendingExpenseCents / 100);
      insights.push({
        id: 'pending-approvals',
        tone: 'warning',
        title: 'Engagements en attente de validation',
        metric: formattedPending,
        detail:
          'Montant inclus dans la projection des dépenses nécessitant une approbation humaine.',
      });
    } else if (params.monthlySeries.length >= 2) {
      const last = params.monthlySeries[params.monthlySeries.length - 1];
      const prev = params.monthlySeries[params.monthlySeries.length - 2];
      const delta = last.expenseCents - prev.expenseCents;
      const formattedDelta = new Intl.NumberFormat('fr-CA', {
        style: 'currency',
        currency: 'CAD',
        signDisplay: 'always',
      }).format(delta / 100);
      insights.push({
        id: 'mom-expenses',
        tone: delta <= 0 ? 'positive' : 'neutral',
        title: 'Variation mensuelle des dépenses',
        metric: formattedDelta,
        detail: `Comparaison entre ${prev.monthLabel} et ${last.monthLabel}.`,
      });
    }

    return insights;
  }
}
