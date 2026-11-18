import type {
  CreateFinancialTransactionInput,
  FinancialOverviewResponse,
  FinancialTransactionRecord,
} from '../types/finance';
import { apiFetch } from './authClient';

export function formatCurrencyFrCA(cents: number, currency = 'CAD'): string {
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatCompactCurrencyFrCA(
  cents: number,
  currency = 'CAD',
): string {
  return new Intl.NumberFormat('fr-CA', {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(cents / 100);
}

export async function fetchFinancialOverview(
  months: 3 | 6 | 12,
  category = 'all',
  baseUrl = '',
): Promise<FinancialOverviewResponse> {
  const params = new URLSearchParams({
    months: String(months),
    category,
  });

  const res = await apiFetch(`${baseUrl}/api/finance/overview?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });

  if (!res.ok) {
    throw new Error(`Erreur serveur (${res.status}) lors du chargement financier.`);
  }

  return (await res.json()) as FinancialOverviewResponse;
}

export async function createFinancialTransaction(
  input: CreateFinancialTransactionInput,
  baseUrl = '',
): Promise<FinancialTransactionRecord> {
  const res = await apiFetch(`${baseUrl}/api/finance/transactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    credentials: 'same-origin',
    body: JSON.stringify(input),
  });

  const payload = (await res.json()) as {
    transaction?: FinancialTransactionRecord;
    error?: { message?: string };
  };

  if (!res.ok || !payload.transaction) {
    throw new Error(
      payload.error?.message ||
        'Impossible d’enregistrer l’écriture financière.',
    );
  }

  return payload.transaction;
}

export async function deleteFinancialTransaction(
  id: string,
  baseUrl = '',
): Promise<void> {
  const res = await apiFetch(
    `${baseUrl}/api/finance/transactions/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    },
  );

  if (!res.ok) {
    throw new Error('Impossible de supprimer cette écriture financière.');
  }
}

export async function clearAllFinancialTransactions(
  baseUrl = '',
): Promise<void> {
  const res = await apiFetch(`${baseUrl}/api/finance/transactions`, {
    method: 'DELETE',
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });
  if (!res.ok) {
    throw new Error('Impossible de vider le journal financier.');
  }
}

export async function resetDemoFinancialTransactions(
  baseUrl = '',
): Promise<void> {
  const res = await apiFetch(`${baseUrl}/api/finance/demo/reset`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });
  if (!res.ok) {
    throw new Error('Impossible de recharger les données de démonstration.');
  }
}
