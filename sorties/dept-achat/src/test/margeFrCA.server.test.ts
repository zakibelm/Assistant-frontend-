// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_ORGANIZATION_ID } from '../../server/db/migrations.ts';
import { openSqliteDatabase } from '../../server/db/sqlite.ts';
import { FinanceRepository } from '../../server/repositories/financeRepository.ts';

describe('Dept achat — pourcentages des perspectives au format fr-CA', () => {
  const ctx = { organizationId: DEFAULT_ORGANIZATION_ID };
  const aujourdhui = new Date().toISOString().slice(0, 10);

  function perspective(id: string, revenusCents: number, depenses: { cents: number; categorie: string }[]): string | undefined {
    const handle = openSqliteDatabase({ dbPath: ':memory:', seedDefaultOrg: true, seedDemoFinance: false });
    try {
      const repo = new FinanceRepository(handle.db);
      repo.createTransaction(ctx, { kind: 'revenue', category: 'Dotation budgétaire', label: 'Budget', counterparty: 'Finance', amountCents: revenusCents, status: 'posted', occurredOn: aujourdhui });
      for (const d of depenses) {
        repo.createTransaction(ctx, { kind: 'expense', category: d.categorie, label: 'Achat', counterparty: 'Fournisseur', amountCents: d.cents, status: 'posted', occurredOn: aujourdhui });
      }
      return repo.getOverview(ctx, 6).insights.find((i) => i.id === id)?.metric;
    } finally {
      handle.close();
    }
  }

  const marge = (revenusCents: number, depensesCents: number) =>
    perspective('margin-health', revenusCents, [{ cents: depensesCents, categorie: 'Équipement TI' }]);

  it('écrit la décimale avec une virgule (58,8 % et non 58.8 %)', () => {
    expect(marge(1_000_000, 412_000)).toBe('58,8 % de marge nette');
  });

  it('garde les valeurs entières et négatives lisibles', () => {
    expect(marge(1_000_000, 400_000)).toBe('60 % de marge nette');
    expect(marge(1_000_000, 1_250_000)).toBe('-25 % de marge nette');
  });

  it('écrit la part du premier poste de dépense avec une virgule (47,2 % des sorties)', () => {
    const insights = (depenses: { cents: number; categorie: string }[]) => {
      const handle = openSqliteDatabase({ dbPath: ':memory:', seedDefaultOrg: true, seedDemoFinance: false });
      try {
        const repo = new FinanceRepository(handle.db);
        repo.createTransaction(ctx, { kind: 'revenue', category: 'Dotation budgétaire', label: 'Budget', counterparty: 'Finance', amountCents: 1_000_000, status: 'posted', occurredOn: aujourdhui });
        for (const d of depenses) {
          repo.createTransaction(ctx, { kind: 'expense', category: d.categorie, label: 'Achat', counterparty: 'Fournisseur', amountCents: d.cents, status: 'posted', occurredOn: aujourdhui });
        }
        return repo.getOverview(ctx, 6).insights.map((i) => i.metric);
      } finally {
        handle.close();
      }
    };
    const metriques = insights([
      { cents: 472_000, categorie: 'Équipement TI' },
      { cents: 528_000 - 300_000, categorie: 'Licences & SaaS' },
      { cents: 300_000, categorie: 'Mobilier & Aménagement' },
    ]);
    expect(metriques).toContain('47,2 % des sorties');
    expect(metriques.some((m) => /\d\.\d %/.test(m))).toBe(false);
  });
});
