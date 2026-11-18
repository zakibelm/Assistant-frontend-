// @vitest-environment node
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createAppWithResources,
  type DeptAchatAppInstance,
} from '../../server/app.ts';
import { DEFAULT_ORGANIZATION_ID } from '../../server/db/migrations.ts';
import { openSqliteDatabase } from '../../server/db/sqlite.ts';
import { FinanceRepository } from '../../server/repositories/financeRepository.ts';
import type { FinancialOverviewResponse } from '../types/finance';
import { seedAndLogin, type TestSession } from './helpers/auth';

describe('Dept achat — Lot B2 SQLite Persistant & Isolation Multi-Entreprise', () => {
  it('1. persiste les données SQLite sur disque (WAL + foreign_keys) entre deux ouvertures de la base', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dept-achat-sqlite-'));
    const dbFile = path.join(tmpDir, 'persist.sqlite');

    const handle1 = openSqliteDatabase({
      dbPath: dbFile,
      seedDefaultOrg: true,
      seedDemoFinance: false,
    });

    const journal = handle1.db
      .prepare('PRAGMA journal_mode;')
      .get() as { journal_mode: string };
    const fk = handle1.db
      .prepare('PRAGMA foreign_keys;')
      .get() as { foreign_keys: number };
    expect(journal.journal_mode.toLowerCase()).toBe('wal');
    expect(fk.foreign_keys).toBe(1);

    const repo1 = new FinanceRepository(handle1.db);
    const created = repo1.createTransaction(
      { organizationId: DEFAULT_ORGANIZATION_ID },
      {
        kind: 'revenue',
        category: 'Dotation budgétaire',
        label: 'Budget persistant B2',
        counterparty: 'Finance Centrale',
        amountCents: 250000,
        status: 'posted',
        occurredOn: new Date().toISOString().slice(0, 10),
      },
    );
    handle1.close();

    // Réouverture du fichier SQLite sur disque
    const handle2 = openSqliteDatabase({
      dbPath: dbFile,
      seedDefaultOrg: true,
      seedDemoFinance: false,
    });
    const repo2 = new FinanceRepository(handle2.db);
    const overview = repo2.getOverview(
      { organizationId: DEFAULT_ORGANIZATION_ID },
      6,
    );

    expect(overview.totals.transactionCount).toBe(1);
    expect(overview.totals.totalRevenueCents).toBe(250000);
    expect(overview.transactions[0].id).toBe(created.id);

    handle2.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('2. impose les clés étrangères et l’isolation stricte entre organisations (multi-tenant)', () => {
    const handle = openSqliteDatabase({
      dbPath: ':memory:',
      seedDefaultOrg: true,
      seedDemoFinance: false,
    });

    handle.db
      .prepare(
        `INSERT INTO organizations (id, name, slug, created_at)
         VALUES ('org-b', 'Organisation B', 'org-b', ?)`,
      )
      .run(new Date().toISOString());

    const repo = new FinanceRepository(handle.db);
    const txOrgB = repo.createTransaction(
      { organizationId: 'org-b' },
      {
        kind: 'expense',
        category: 'Équipement TI',
        label: 'Achat confidentiel Org B',
        counterparty: 'Fournisseur B',
        amountCents: 99000,
        status: 'posted',
        occurredOn: new Date().toISOString().slice(0, 10),
      },
    );

    const overviewDefault = repo.getOverview(
      { organizationId: DEFAULT_ORGANIZATION_ID },
      6,
    );
    expect(overviewDefault.totals.transactionCount).toBe(0);
    expect(
      repo.deleteTransaction(
        { organizationId: DEFAULT_ORGANIZATION_ID },
        txOrgB.id,
      ),
    ).toBe(false);

    expect(() =>
      repo.createTransaction(
        { organizationId: 'org-inexistante' },
        {
          kind: 'revenue',
          category: 'Test',
          label: 'Rejet FK',
          counterparty: 'Test',
          amountCents: 1000,
          status: 'posted',
          occurredOn: new Date().toISOString().slice(0, 10),
        },
      ),
    ).toThrow();

    handle.close();
  });

  describe('API HTTP /api/finance/* adossée à SQLite', () => {
    let instance: DeptAchatAppInstance;
    let server: http.Server;
    let baseUrl = '';
    let session: TestSession;

    beforeAll(async () => {
      instance = createAppWithResources({
        mode: 'development',
        dbPath: ':memory:',
        seedDemoFinance: true,
        enableDemoFinanceMutations: true,
      });
      server = http.createServer(instance.app);
      await new Promise<void>((resolve) => {
        server.listen(0, '127.0.0.1', () => resolve());
      });
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      session = await seedAndLogin(instance, baseUrl, {
        email: 'admin-b2@example.test',
        role: 'admin',
      });
    });

    afterAll(async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      instance.close();
    });

    it('3. retourne l’aperçu financier complet, crée et supprime une écriture (mode démo isolé hors prod) en recalculant les KPIs', async () => {
      const initialRes = await session.fetch(`${baseUrl}/api/finance/overview?months=6`);
      expect(initialRes.status).toBe(200);
      const initial = (await initialRes.json()) as FinancialOverviewResponse;
      expect(initial.hasDemoData).toBe(true);
      expect(initial.demoMutationsEnabled).toBe(true);
      expect(initial.monthlySeries).toHaveLength(6);
      expect(initial.totals.transactionCount).toBeGreaterThan(0);

      const today = new Date().toISOString().slice(0, 10);
      const createRes = await session.fetch(`${baseUrl}/api/finance/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'expense',
          category: 'Équipement TI',
          label: 'Nouvel écran calibrage B2',
          counterparty: 'TechnoNord Québec',
          amountCents: 120000,
          status: 'pending',
          occurredOn: today,
        }),
      });
      expect(createRes.status).toBe(201);
      const createdJson = (await createRes.json()) as {
        transaction: { id: string };
      };

      const afterCreate = (await (
        await session.fetch(`${baseUrl}/api/finance/overview?months=6`)
      ).json()) as FinancialOverviewResponse;
      expect(afterCreate.totals.totalExpenseCents).toBe(
        initial.totals.totalExpenseCents + 120000,
      );
      expect(afterCreate.totals.pendingExpenseCents).toBe(
        initial.totals.pendingExpenseCents + 120000,
      );

      const delRes = await session.fetch(
        `${baseUrl}/api/finance/transactions/${encodeURIComponent(createdJson.transaction.id)}`,
        { method: 'DELETE' },
      );
      expect(delRes.status).toBe(200);

      const delMissingRes = await session.fetch(
        `${baseUrl}/api/finance/transactions/${encodeURIComponent(createdJson.transaction.id)}`,
        { method: 'DELETE' },
      );
      expect(delMissingRes.status).toBe(404);
    });

    it('4. rejette les écritures financières invalides (montant négatif, type inconnu, date invalide)', async () => {
      const badRes = await session.fetch(`${baseUrl}/api/finance/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'crypto',
          category: 'A',
          label: 'X',
          counterparty: 'Y',
          amountCents: -500,
          status: 'posted',
          occurredOn: 'invalid-date',
        }),
      });
      expect(badRes.status).toBe(400);
    });
  });

  it('5. refuse (403) toutes les routes destructrices par défaut et ignore ?demo=true, x-demo-mode et x-tenant-id', async () => {
    const defaultInstance = createAppWithResources({
      mode: 'development',
      dbPath: ':memory:',
      seedDemoFinance: true,
    });
    const srv = http.createServer(defaultInstance.app);
    await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
    const addr = srv.address() as AddressInfo;
    const url = `http://127.0.0.1:${addr.port}`;
    const session = await seedAndLogin(defaultInstance, url, {
      email: 'admin-b2-default@example.test',
      role: 'admin',
    });

    try {
      const overviewRes = await session.fetch(`${url}/api/finance/overview?months=6`);
      const overview = (await overviewRes.json()) as FinancialOverviewResponse;
      expect(overview.demoMutationsEnabled).toBe(false);
      const existingId = overview.transactions[0]?.id ?? 'demo-fin-01';

      const bypassHeaders = {
        'x-demo-mode': 'true',
        'x-tenant-id': 'org-autre-tenant',
        'Content-Type': 'application/json',
      };

      const delRowRes = await session.fetch(
        `${url}/api/finance/transactions/${encodeURIComponent(existingId)}?demo=true`,
        { method: 'DELETE', headers: bypassHeaders },
      );
      expect(delRowRes.status).toBe(403);
      expect(((await delRowRes.json()) as { error: { code: string } }).error.code).toBe(
        'DEMO_MUTATIONS_DISABLED',
      );

      const clearRes = await session.fetch(`${url}/api/finance/transactions?demo=true`, {
        method: 'DELETE',
        headers: bypassHeaders,
      });
      expect(clearRes.status).toBe(403);

      const resetRes = await session.fetch(`${url}/api/finance/demo/reset?demo=true`, {
        method: 'POST',
        headers: bypassHeaders,
        body: JSON.stringify({ demo: true }),
      });
      expect(resetRes.status).toBe(403);

      // Vérifie qu'aucune écriture n'a été supprimée ni altérée
      const afterOverview = (await (
        await session.fetch(`${url}/api/finance/overview?months=6`)
      ).json()) as FinancialOverviewResponse;
      expect(afterOverview.totals.transactionCount).toBe(
        overview.totals.transactionCount,
      );
    } finally {
      await new Promise<void>((resolve, reject) =>
        srv.close((err) => (err ? reject(err) : resolve())),
      );
      defaultInstance.close();
    }
  });

  it('5b. force le blocage (403) de toutes les routes destructrices en production même si enableDemoFinanceMutations=true', async () => {
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'dept-achat-prod-dist-'));
    fs.writeFileSync(path.join(tmpDist, 'index.html'), '<!doctype html><html></html>');

    const prodInstance = createAppWithResources({
      mode: 'production',
      distDir: tmpDist,
      dbPath: ':memory:',
      seedDemoFinance: true,
      enableDemoFinanceMutations: true,
    });
    const srv = http.createServer(prodInstance.app);
    await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
    const addr = srv.address() as AddressInfo;
    const url = `http://127.0.0.1:${addr.port}`;
    const session = await seedAndLogin(prodInstance, url, {
      email: 'admin-b2-prod@example.test',
      role: 'admin',
    });

    try {
      const overview = (await (
        await session.fetch(`${url}/api/finance/overview?months=6`, {
          headers: { 'x-tenant-id': 'tenant-spoof' },
        })
      ).json()) as FinancialOverviewResponse;
      expect(overview.organizationId).toBe(DEFAULT_ORGANIZATION_ID);
      expect(overview.demoMutationsEnabled).toBe(false);

      const targetId = overview.transactions[0]?.id ?? 'demo-fin-01';

      for (const req of [
        session.fetch(`${url}/api/finance/transactions/${encodeURIComponent(targetId)}?demo=true`, {
          method: 'DELETE',
          headers: { 'x-demo-mode': 'true' },
        }),
        session.fetch(`${url}/api/finance/transactions?demo=true`, {
          method: 'DELETE',
          headers: { 'x-demo-mode': 'true' },
        }),
        session.fetch(`${url}/api/finance/demo/reset?demo=true`, {
          method: 'POST',
          headers: { 'x-demo-mode': 'true' },
        }),
      ]) {
        const res = await req;
        expect(res.status).toBe(403);
        const body = (await res.json()) as { error: { code: string } };
        expect(body.error.code).toBe('DESTRUCTIVE_ROUTE_DISABLED_IN_PRODUCTION');
      }
    } finally {
      await new Promise<void>((resolve, reject) =>
        srv.close((err) => (err ? reject(err) : resolve())),
      );
      prodInstance.close();
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });

  it('6. .gitignore, .dockerignore et scripts/export-workspace.sh ancrent /data à la racine sans exclure src/data/', () => {
    const root = process.cwd();
    const gitignore = fs.readFileSync(path.join(root, '.gitignore'), 'utf8');
    const dockerignore = fs.readFileSync(
      path.join(root, '.dockerignore'),
      'utf8',
    );
    const exportScript = fs.readFileSync(
      path.join(root, 'scripts', 'export-workspace.sh'),
      'utf8',
    );

    expect(gitignore.split('\n')).toContain('/data/');
    expect(gitignore.split('\n')).not.toContain('data/');
    expect(dockerignore.split('\n')).toContain('/data');
    expect(dockerignore.split('\n')).not.toContain('data');
    expect(exportScript).toContain("--exclude='./data'");

    expect(fs.existsSync(path.join(root, 'src', 'data', 'agents.ts'))).toBe(
      true,
    );
    expect(
      fs.existsSync(path.join(root, 'src', 'data', 'navigation.ts')),
    ).toBe(true);
  });
});
