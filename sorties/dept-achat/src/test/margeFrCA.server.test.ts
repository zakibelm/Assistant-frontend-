// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_ORGANIZATION_ID } from '../../server/db/migrations.ts';
import { openSqliteDatabase } from '../../server/db/sqlite.ts';
import { FinanceRepository } from '../../server/repositories/financeRepository.ts';

describe('Dept achat — marge nette au format fr-CA', () => {
  const ctx = { organizationId: DEFAULT_ORGANIZATION_ID };
  const aujourdhui = new Date().toISOString().slice(0, 10);

  function marge(revenusCents: number, depensesCents: number): string | undefined {
    const handle = openSqliteDatabase({ dbPath: ':memory:', seedDefaultOrg: true, seedDemoFinance: false });
    try {
      const repo = new FinanceRepository(handle.db);
      repo.createTransaction(ctx, { kind: 'revenue', category: 'Dotation budgétaire', label: 'Budget', counterparty: 'Finance', amountCents: revenusCents, status: 'posted', occurredOn: aujourdhui });
      repo.createTransaction(ctx, { kind: 'expense', category: 'Équipement TI', label: 'Postes', counterparty: 'Fournisseur', amountCents: depensesCents, status: 'posted', occurredOn: aujourdhui });
      return repo.getOverview(ctx, 6).insights.find((i) => i.id === 'margin-health')?.metric;
    } finally {
      handle.close();
    }
  }

  it('écrit la décimale avec une virgule (58,8 % et non 58.8 %)', () => {
    expect(marge(1_000_000, 412_000)).toBe('58,8 % de marge nette');
  });

  it('garde les valeurs entières et négatives lisibles', () => {
    expect(marge(1_000_000, 400_000)).toBe('60 % de marge nette');
    expect(marge(1_000_000, 1_250_000)).toBe('-25 % de marge nette');
  });
});
