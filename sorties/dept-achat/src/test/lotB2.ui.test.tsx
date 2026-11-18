import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_ORGANIZATION_ID } from '../../server/db/migrations.ts';
import { FinancialDashboardPage } from '../pages/FinancialDashboardPage';
import type { FinancialOverviewResponse } from '../types/finance';

describe('Dept achat — Tableau de bord financier V35', () => {
  it('rend le Tableau de bord financier interactif avec graphiques, filtres et recherche', async () => {
    const mockOverview: FinancialOverviewResponse = {
      organizationId: DEFAULT_ORGANIZATION_ID,
      currency: 'CAD',
      locale: 'fr-CA',
      monthsWindow: 6,
      selectedCategory: 'all',
      hasDemoData: true,
      availableCategories: ['Dotation budgétaire', 'Équipement TI'],
      totals: {
        totalRevenueCents: 1000000,
        totalExpenseCents: 400000,
        netBalanceCents: 600000,
        pendingExpenseCents: 50000,
        savingsRatePct: 60,
        coverageRatio: 2.5,
        transactionCount: 2,
      },
      monthlySeries: [
        {
          monthKey: '2026-10',
          monthLabel: 'oct. 26',
          revenueCents: 1000000,
          expenseCents: 0,
          netCents: 1000000,
          cumulativeBalanceCents: 1000000,
        },
        {
          monthKey: '2026-11',
          monthLabel: 'nov. 26',
          revenueCents: 0,
          expenseCents: 400000,
          netCents: -400000,
          cumulativeBalanceCents: 600000,
        },
      ],
      categoryBreakdown: [
        {
          category: 'Équipement TI',
          kind: 'expense',
          totalCents: 400000,
          sharePct: 100,
          count: 1,
        },
        {
          category: 'Dotation budgétaire',
          kind: 'revenue',
          totalCents: 1000000,
          sharePct: 100,
          count: 1,
        },
      ],
      insights: [
        {
          id: 'margin-health',
          tone: 'positive',
          title: 'Capacité nette positive',
          metric: '60 % de marge nette',
          detail: 'Les dotations couvrent les dépenses.',
        },
      ],
      transactions: [
        {
          id: 'tx-1',
          organizationId: DEFAULT_ORGANIZATION_ID,
          kind: 'revenue',
          category: 'Dotation budgétaire',
          label: 'Budget T4',
          counterparty: 'Direction Financière',
          amountCents: 1000000,
          currency: 'CAD',
          status: 'posted',
          occurredOn: '2026-10-15',
          isDemo: true,
          createdAt: '2026-10-15T10:00:00.000Z',
        },
        {
          id: 'tx-2',
          organizationId: DEFAULT_ORGANIZATION_ID,
          kind: 'expense',
          category: 'Équipement TI',
          label: 'Postes de travail',
          counterparty: 'TechnoNord Québec',
          amountCents: 400000,
          currency: 'CAD',
          status: 'pending',
          occurredOn: '2026-11-10',
          isDemo: true,
          createdAt: '2026-11-10T10:00:00.000Z',
        },
      ],
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(mockOverview), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const user = userEvent.setup();
    render(<FinancialDashboardPage />);

    // Le journal est lu dans sa région : le pipeline des engagements reprend aussi les libellés.
    const journal = () => within(screen.getByRole('region', { name: 'Journal des écritures' }));
    await waitFor(() =>
      expect(journal().getByText('Budget T4')).toBeInTheDocument(),
    );
    expect(journal().getByText('Postes de travail')).toBeInTheDocument();
    // Graphiques : pipeline des engagements par étape et répartition par catégorie.
    const pipeline = within(screen.getByRole('region', { name: 'Pipeline des engagements' }));
    expect(pipeline.getByText('Postes de travail')).toBeInTheDocument();
    expect(screen.getByText('Capacité nette positive')).toBeInTheDocument();

    await user.click(
      within(screen.getByRole('region', { name: 'Analyse par catégorie financière' })).getByRole('button', { name: 'Dotations' }),
    );

    await user.type(
      screen.getByLabelText(/Rechercher une transaction/i),
      'TechnoNord',
    );
    expect(journal().getByText('Postes de travail')).toBeInTheDocument();
    expect(journal().queryByText('Budget T4')).not.toBeInTheDocument();

    // Aucun bouton destructeur exposé lorsque demoMutationsEnabled est désactivé
    expect(screen.queryByRole('button', { name: /Vider/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Jeu démo/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Supprimer/i })).toBeNull();

    fetchSpy.mockRestore();
  });
});
