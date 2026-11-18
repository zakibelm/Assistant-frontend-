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
  demoMutationsEnabled?: boolean;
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
