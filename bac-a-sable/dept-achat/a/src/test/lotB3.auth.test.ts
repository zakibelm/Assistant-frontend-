// @vitest-environment node
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createAppWithResources,
  type CreateAppOptions,
  type DeptAchatAppInstance,
} from '../../server/app.ts';
import { bootstrapAdminIfNeeded, createUser } from '../../server/auth/userService.ts';
import { DEFAULT_ORGANIZATION_ID } from '../../server/db/migrations.ts';
import {
  extractSessionCookie,
  login,
  randomPassword,
  seedAndLogin,
  seedUser,
  type TestSession,
} from './helpers/auth';

interface Harness {
  instance: DeptAchatAppInstance;
  server: http.Server;
  baseUrl: string;
  close: () => Promise<void>;
}

async function startHarness(options: CreateAppOptions = {}): Promise<Harness> {
  const instance = createAppWithResources({
    mode: 'development',
    dbPath: ':memory:',
    seedDemoFinance: true,
    ...options,
  });
  const server = http.createServer(instance.app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  return {
    instance,
    server,
    baseUrl: `http://127.0.0.1:${port}`,
    close: async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
      instance.close();
    },
  };
}

function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

const VALID_TX = {
  kind: 'expense',
  category: 'Équipement TI',
  label: 'Poste de travail',
  counterparty: 'Fournisseur test',
  amountCents: 125000,
  status: 'posted',
  occurredOn: '2026-11-01',
};

describe('Dept achat — Lot B3 Authentification, sessions, CSRF, rôles et isolation', () => {
  let h: Harness;
  let admin: TestSession;
  let buyer: TestSession;
  let viewer: TestSession;
  let orgBAdmin: TestSession;

  beforeAll(async () => {
    h = await startHarness({ enableDemoFinanceMutations: true });
    h.instance.sqlite.db
      .prepare(
        `INSERT INTO organizations (id, name, slug, created_at) VALUES ('org-b', 'Organisation B', 'org-b', ?)`,
      )
      .run(new Date().toISOString());

    admin = await seedAndLogin(h.instance, h.baseUrl, { email: 'admin@a.test', role: 'admin' });
    buyer = await seedAndLogin(h.instance, h.baseUrl, { email: 'buyer@a.test', role: 'buyer' });
    viewer = await seedAndLogin(h.instance, h.baseUrl, { email: 'viewer@a.test', role: 'viewer' });
    orgBAdmin = await seedAndLogin(h.instance, h.baseUrl, {
      email: 'admin@b.test',
      role: 'admin',
      organizationId: 'org-b',
    });
  });

  afterAll(async () => {
    await h.close();
  });

  it('1. toute route /api protégée répond 401 sans session (y compris les routes inconnues)', async () => {
    const calls: Array<[string, string]> = [
      ['GET', '/api/auth/me'],
      ['GET', '/api/orchestrator/capabilities'],
      ['POST', '/api/orchestrator/requests'],
      ['GET', '/api/finance/overview'],
      ['POST', '/api/finance/transactions'],
      ['DELETE', '/api/finance/transactions'],
      ['POST', '/api/finance/demo/reset'],
      ['GET', '/api/audit-logs'],
      ['POST', '/api/auth/logout'],
      ['GET', '/api/inconnue'],
    ];
    for (const [method, route] of calls) {
      const res = await fetch(`${h.baseUrl}${route}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'GET' ? undefined : '{}',
      });
      expect(res.status, `${method} ${route}`).toBe(401);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('2. la connexion pose un cookie HttpOnly + SameSite=Strict ; le jeton n’est jamais stocké en clair ; aucun secret dans la réponse', async () => {
    const pwd = randomPassword();
    await seedUser(h.instance, { email: 'cookie@a.test', role: 'buyer', password: pwd });
    const res = await postJson(`${h.baseUrl}/api/auth/login`, { email: 'cookie@a.test', password: pwd });
    expect(res.status).toBe(200);

    const setCookie = res.headers.getSetCookie().join('\n');
    expect(setCookie).toMatch(/HttpOnly/);
    expect(setCookie).toMatch(/SameSite=Strict/);
    expect(setCookie).toMatch(/Path=\//);
    expect(res.headers.get('cache-control')).toBe('no-store');

    const raw = await res.text();
    expect(raw).not.toMatch(/password|argon2|hash/i);
    const token = decodeURIComponent(extractSessionCookie(res).split('=')[1]);

    const rows = h.instance.sqlite.db
      .prepare('SELECT token_hash FROM sessions')
      .all() as Array<{ token_hash: string }>;
    expect(rows.some((r) => r.token_hash === token)).toBe(false);
    expect(rows.every((r) => /^[0-9a-f]{64}$/.test(r.token_hash))).toBe(true);
  });

  it('3. les mots de passe sont hachés en Argon2id et la politique impose 12 caractères minimum', async () => {
    const row = h.instance.sqlite.db
      .prepare(`SELECT password_hash FROM users WHERE email = 'admin@a.test'`)
      .get() as { password_hash: string };
    expect(row.password_hash.startsWith('$argon2id$')).toBe(true);

    await expect(
      createUser(h.instance.sqlite.db, {
        organizationId: DEFAULT_ORGANIZATION_ID,
        email: 'court@a.test',
        displayName: 'Court',
        role: 'buyer',
        password: 'trop-court',
      }),
    ).rejects.toThrow(/12 caractères/);
  });

  it('4. écriture sans jeton CSRF ou avec un mauvais jeton → 403 ; avec le bon jeton → 201', async () => {
    const noToken = await fetch(`${h.baseUrl}/api/finance/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: buyer.cookie },
      body: JSON.stringify(VALID_TX),
    });
    expect(noToken.status).toBe(403);
    expect(((await noToken.json()) as { error: { code: string } }).error.code).toBe('CSRF_INVALID');

    const wrongToken = await fetch(`${h.baseUrl}/api/finance/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: buyer.cookie,
        'X-CSRF-Token': 'jeton-invalide',
      },
      body: JSON.stringify(VALID_TX),
    });
    expect(wrongToken.status).toBe(403);

    const ok = await buyer.fetch(`${h.baseUrl}/api/finance/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_TX),
    });
    expect(ok.status).toBe(201);
  });

  it('5. une requête modifiante venant d’une autre origine est refusée (403)', async () => {
    const res = await buyer.fetch(`${h.baseUrl}/api/finance/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://site-malveillant.example' },
      body: JSON.stringify(VALID_TX),
    });
    expect(res.status).toBe(403);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('ORIGIN_REJECTED');

    const loginCross = await postJson(
      `${h.baseUrl}/api/auth/login`,
      { email: 'buyer@a.test', password: 'x' },
      { Origin: 'https://site-malveillant.example' },
    );
    expect(loginCross.status).toBe(403);
  });

  it('6. RBAC : le lecteur lit mais ne peut rien modifier ; l’acheteur écrit mais n’administre pas', async () => {
    const read = await viewer.fetch(`${h.baseUrl}/api/finance/overview`);
    expect(read.status).toBe(200);

    const viewerWrite = await viewer.fetch(`${h.baseUrl}/api/finance/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_TX),
    });
    expect(viewerWrite.status).toBe(403);

    const viewerOrch = await viewer.fetch(`${h.baseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'c',
        message: 'x',
        eligibleAgentIds: ['reach'],
        excludedAgentIds: [],
        contextPage: 'orchestrator',
      }),
    });
    expect(viewerOrch.status).toBe(403);

    for (const [method, route] of [
      ['DELETE', '/api/finance/transactions'],
      ['POST', '/api/finance/demo/reset'],
      ['GET', '/api/audit-logs'],
    ] as const) {
      expect((await viewer.fetch(`${h.baseUrl}${route}`, { method })).status).toBe(403);
      expect((await buyer.fetch(`${h.baseUrl}${route}`, { method })).status).toBe(403);
    }

    expect((await admin.fetch(`${h.baseUrl}/api/audit-logs`)).status).toBe(200);
  });

  it('7. isolation multi-entreprise : l’organisation vient de la session, jamais d’un en-tête ni du corps', async () => {
    const created = await admin.fetch(`${h.baseUrl}/api/finance/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...VALID_TX, label: 'Confidentiel organisation A', organizationId: 'org-b' }),
    });
    expect(created.status).toBe(201);
    const { transaction } = (await created.json()) as { transaction: { id: string } };

    const overviewB = (await (
      await orgBAdmin.fetch(`${h.baseUrl}/api/finance/overview`, {
        headers: { 'x-tenant-id': DEFAULT_ORGANIZATION_ID },
      })
    ).json()) as { organizationId: string; transactions: Array<{ id: string }>; hasDemoData: boolean };
    expect(overviewB.organizationId).toBe('org-b');
    expect(overviewB.transactions.some((t) => t.id === transaction.id)).toBe(false);
    expect(overviewB.hasDemoData).toBe(false);

    const delCross = await orgBAdmin.fetch(
      `${h.baseUrl}/api/finance/transactions/${encodeURIComponent(transaction.id)}`,
      { method: 'DELETE' },
    );
    expect(delCross.status).toBe(404);

    const overviewA = (await (await admin.fetch(`${h.baseUrl}/api/finance/overview`)).json()) as {
      transactions: Array<{ id: string }>;
    };
    expect(overviewA.transactions.some((t) => t.id === transaction.id)).toBe(true);

    const logsB = (await (await orgBAdmin.fetch(`${h.baseUrl}/api/audit-logs`)).json()) as {
      logs: Array<{ organizationId: string }>;
    };
    expect(logsB.logs.every((l) => l.organizationId === 'org-b')).toBe(true);
  });

  it('8. déconnexion : le cookie volé avant la déconnexion est rejeté ensuite', async () => {
    const s = await seedAndLogin(h.instance, h.baseUrl, { email: 'logout@a.test', role: 'buyer' });
    expect((await s.fetch(`${h.baseUrl}/api/auth/me`)).status).toBe(200);

    const stolenCookie = s.cookie;
    const out = await s.fetch(`${h.baseUrl}/api/auth/logout`, { method: 'POST' });
    expect(out.status).toBe(200);
    expect(out.headers.getSetCookie().join(';')).toMatch(/Max-Age=0/);

    const replay = await fetch(`${h.baseUrl}/api/auth/me`, { headers: { Cookie: stolenCookie } });
    expect(replay.status).toBe(401);
  });

  it('9. session expirée (absolue ou inactivité) ou compte désactivé → 401', async () => {
    const db = h.instance.sqlite.db;

    const abs = await seedAndLogin(h.instance, h.baseUrl, { email: 'abs@a.test', role: 'buyer' });
    db.prepare('UPDATE sessions SET expires_at = ? WHERE user_id = ?').run(
      new Date(Date.now() - 1000).toISOString(),
      abs.userId,
    );
    expect((await abs.fetch(`${h.baseUrl}/api/auth/me`)).status).toBe(401);

    const idle = await seedAndLogin(h.instance, h.baseUrl, { email: 'idle@a.test', role: 'buyer' });
    db.prepare('UPDATE sessions SET last_seen_at = ? WHERE user_id = ?').run(
      new Date(Date.now() - 3 * 3_600_000).toISOString(),
      idle.userId,
    );
    expect((await idle.fetch(`${h.baseUrl}/api/auth/me`)).status).toBe(401);

    const disabled = await seedAndLogin(h.instance, h.baseUrl, { email: 'off@a.test', role: 'buyer' });
    db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(disabled.userId);
    expect((await disabled.fetch(`${h.baseUrl}/api/auth/me`)).status).toBe(401);
    expect((await postJson(`${h.baseUrl}/api/auth/login`, { email: 'off@a.test', password: disabled.password })).status).toBe(401);
  });

  it('10. anti-fixation : un cookie fourni avant la connexion n’est jamais adopté et l’ancienne session est détruite', async () => {
    const pwd = randomPassword();
    await seedUser(h.instance, { email: 'fix@a.test', role: 'buyer', password: pwd });
    const first = await login(h.baseUrl, 'fix@a.test', pwd);

    const attackerChosen = 'da_session=valeur-choisie-par-l-attaquant';
    const res = await fetch(`${h.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: attackerChosen },
      body: JSON.stringify({ email: 'fix@a.test', password: pwd }),
    });
    expect(res.status).toBe(200);
    expect(extractSessionCookie(res)).not.toBe(attackerChosen);

    const reLogin = await fetch(`${h.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: first.cookie },
      body: JSON.stringify({ email: 'fix@a.test', password: pwd }),
    });
    expect(reLogin.status).toBe(200);
    expect(
      (await fetch(`${h.baseUrl}/api/auth/me`, { headers: { Cookie: first.cookie } })).status,
    ).toBe(401);
  });

  it('11. compte inconnu et mot de passe erroné donnent exactement la même réponse', async () => {
    const wrong = await postJson(`${h.baseUrl}/api/auth/login`, { email: 'buyer@a.test', password: 'mauvais-mot-de-passe' });
    const unknown = await postJson(`${h.baseUrl}/api/auth/login`, { email: 'inconnu@a.test', password: 'mauvais-mot-de-passe' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(await wrong.text()).toBe(await unknown.text());
  });

  it('12. verrouillage temporaire du compte après 5 échecs, même avec le bon mot de passe', async () => {
    const lock = await startHarness();
    try {
      const pwd = randomPassword();
      await seedUser(lock.instance, { email: 'lock@a.test', role: 'buyer', password: pwd });

      for (let i = 0; i < 5; i += 1) {
        expect((await postJson(`${lock.baseUrl}/api/auth/login`, { email: 'lock@a.test', password: 'erreur-volontaire-1' })).status).toBe(401);
      }
      const goodButLocked = await postJson(`${lock.baseUrl}/api/auth/login`, { email: 'lock@a.test', password: pwd });
      expect(goodButLocked.status).toBe(401);

      lock.instance.sqlite.db.prepare(`UPDATE users SET locked_until = ? WHERE email = 'lock@a.test'`).run(new Date(Date.now() - 1000).toISOString());
      expect((await postJson(`${lock.baseUrl}/api/auth/login`, { email: 'lock@a.test', password: pwd })).status).toBe(200);
    } finally {
      await lock.close();
    }
  });

  it('13. force brute : la limite de débit de connexion répond 429 après 10 échecs depuis une même adresse', async () => {
    const rl = await startHarness({ loginRateLimitMax: 10 });
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 12; i += 1) {
        const res = await postJson(`${rl.baseUrl}/api/auth/login`, { email: `inconnu${i}@a.test`, password: 'erreur-volontaire-1' });
        statuses.push(res.status);
      }
      expect(statuses.slice(0, 10).every((s) => s === 401)).toBe(true);
      expect(statuses[10]).toBe(429);
      expect(statuses[11]).toBe(429);
    } finally {
      await rl.close();
    }
  });

  it('14. aucun mot de passe, hachage ni jeton dans les journaux d’audit ni dans les logs console', async () => {
    const spies = [
      vi.spyOn(console, 'log'),
      vi.spyOn(console, 'info'),
      vi.spyOn(console, 'warn'),
      vi.spyOn(console, 'error'),
    ];
    const pwd = randomPassword();
    await seedUser(h.instance, { email: 'secret@a.test', role: 'buyer', password: pwd });
    const s = await login(h.baseUrl, 'secret@a.test', pwd);
    await postJson(`${h.baseUrl}/api/auth/login`, { email: 'secret@a.test', password: 'mot-de-passe-errone-1' });

    const logs = JSON.stringify(((await (await admin.fetch(`${h.baseUrl}/api/audit-logs?limit=500`)).json()) as { logs: unknown[] }).logs);
    const consoleOutput = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    const token = decodeURIComponent(s.cookie.split('=')[1]);

    for (const secret of [pwd, 'mot-de-passe-errone-1', token, s.csrfToken, '$argon2id']) {
      expect(logs).not.toContain(secret);
      expect(consoleOutput).not.toContain(secret);
    }
    spies.forEach((spy) => spy.mockRestore());
  });

  it('15. le journal d’audit enregistre connexions, échecs, déconnexions et refus d’accès', async () => {
    const logs = (await (await admin.fetch(`${h.baseUrl}/api/audit-logs?limit=500`)).json()) as {
      logs: Array<{ action: string }>;
    };
    const actions = new Set(logs.logs.map((l) => l.action));
    expect(actions.has('auth.login.success')).toBe(true);
    expect(actions.has('auth.login.failure')).toBe(true);
    expect(actions.has('auth.logout')).toBe(true);
    expect(actions.has('access.denied')).toBe(true);
  });

  it('16. le courriel est unique sans tenir compte de la casse (connexion sans ambiguïté entre organisations)', async () => {
    await expect(
      createUser(h.instance.sqlite.db, {
        organizationId: 'org-b',
        email: 'ADMIN@A.TEST',
        displayName: 'Doublon',
        role: 'viewer',
        password: randomPassword(),
      }),
    ).rejects.toThrow();
  });

  it('17. premier administrateur : créé uniquement s’il n’existe aucun utilisateur et si les variables sont fournies', async () => {
    const boot = await startHarness();
    try {
      const db = boot.instance.sqlite.db;
      expect(await bootstrapAdminIfNeeded(db, { organizationId: DEFAULT_ORGANIZATION_ID, email: '', password: '' })).toBe('skipped_not_configured');

      const pwd = randomPassword();
      expect(await bootstrapAdminIfNeeded(db, { organizationId: DEFAULT_ORGANIZATION_ID, email: 'root@a.test', password: pwd })).toBe('created');
      expect(await bootstrapAdminIfNeeded(db, { organizationId: DEFAULT_ORGANIZATION_ID, email: 'autre@a.test', password: pwd })).toBe('skipped_existing_users');

      const s = await login(boot.baseUrl, 'root@a.test', pwd);
      expect((await s.fetch(`${boot.baseUrl}/api/audit-logs`)).status).toBe(200);
    } finally {
      await boot.close();
    }
  });

  it('18. en production le cookie est __Host-…, Secure, HttpOnly, SameSite=Strict ; la santé publique reste minimale', async () => {
    const tmpDist = fs.mkdtempSync(path.join(os.tmpdir(), 'dept-achat-b3-dist-'));
    fs.writeFileSync(path.join(tmpDist, 'index.html'), '<!doctype html><html></html>');
    const prod = await startHarness({ mode: 'production', distDir: tmpDist });
    try {
      const pwd = randomPassword();
      await seedUser(prod.instance, { email: 'prod@a.test', role: 'buyer', password: pwd });
      const res = await postJson(`${prod.baseUrl}/api/auth/login`, { email: 'prod@a.test', password: pwd });
      expect(res.status).toBe(200);
      const cookie = res.headers.getSetCookie().join(';');
      expect(cookie).toMatch(/^__Host-da_session=/);
      expect(cookie).toMatch(/Secure/);
      expect(cookie).toMatch(/HttpOnly/);
      expect(cookie).toMatch(/SameSite=Strict/);

      const health = await fetch(`${prod.baseUrl}/api/health`);
      expect(await health.json()).toEqual({ status: 'ok', service: 'dept-achat-api' });
    } finally {
      await prod.close();
      fs.rmSync(tmpDist, { recursive: true, force: true });
    }
  });
});
