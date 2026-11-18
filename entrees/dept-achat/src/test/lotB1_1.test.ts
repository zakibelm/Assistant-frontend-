// @vitest-environment node
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, createAppWithResources } from '../../server/app.ts';
import { seedAndLogin, type TestSession } from './helpers/auth';
import type { OrchestratorResponseContract } from '../types/procurement';

describe('Dept achat — Lot B1.1 Correctifs Production, Routage SPA et Rate Limiting', () => {
  let tmpDistDir = '';
  let prodServer: http.Server;
  let prodBaseUrl = '';
  let session: TestSession;

  beforeAll(async () => {
    tmpDistDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dept-achat-dist-'));
    fs.mkdirSync(path.join(tmpDistDir, 'assets'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDistDir, 'index.html'),
      '<!doctype html><html lang="fr-CA"><head><title>Dept achat</title></head><body><div id="root"></div></body></html>',
      'utf8',
    );
    fs.writeFileSync(
      path.join(tmpDistDir, 'assets', 'app.js'),
      'console.log("dept-achat-prod");',
      'utf8',
    );

    const instance = createAppWithResources({
      mode: 'production',
      distDir: tmpDistDir,
      dbPath: ':memory:',
      trustProxy: false,
      orchestratorRateLimitWindowMs: 60_000,
      orchestratorRateLimitMax: 3,
      healthRateLimitMax: 20,
    });

    prodServer = http.createServer(instance.app);
    await new Promise<void>((resolve) => {
      prodServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = prodServer.address() as AddressInfo;
    prodBaseUrl = `http://127.0.0.1:${addr.port}`;
    session = await seedAndLogin(instance, prodBaseUrl, {
      email: 'admin-b11@example.test',
      role: 'admin',
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      prodServer.close((err) => (err ? reject(err) : resolve()));
    });
    fs.rmSync(tmpDistDir, { recursive: true, force: true });
  });

  it('1. GET / et GET /orchestrateur retournent HTTP 200 HTML en mode production', async () => {
    const rootRes = await fetch(`${prodBaseUrl}/`);
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers.get('content-type')).toMatch(/text\/html/i);
    expect(await rootRes.text()).toContain('<title>Dept achat</title>');

    const orchRes = await fetch(`${prodBaseUrl}/orchestrateur`);
    expect(orchRes.status).toBe(200);
    expect(orchRes.headers.get('content-type')).toMatch(/text\/html/i);
    expect(await orchRes.text()).toContain('<div id="root"></div>');
  });

  it('2. Le rechargement d’une route métier fonctionne, les fichiers statiques absents et sources internes retournent 404', async () => {
    const reloadRes = await fetch(`${prodBaseUrl}/achats-commandes`);
    expect(reloadRes.status).toBe(200);
    expect(reloadRes.headers.get('content-type')).toMatch(/text\/html/i);

    const existingAsset = await fetch(`${prodBaseUrl}/assets/app.js`);
    expect(existingAsset.status).toBe(200);
    expect(await existingAsset.text()).toContain('dept-achat-prod');

    const missingAsset = await fetch(`${prodBaseUrl}/assets/introuvable.js`);
    expect(missingAsset.status).toBe(404);

    const missingCss = await fetch(`${prodBaseUrl}/styles/missing.css`);
    expect(missingCss.status).toBe(404);

    const leakedSource = await fetch(`${prodBaseUrl}/server.ts`);
    expect(leakedSource.status).toBe(404);

    const leakedEnv = await fetch(`${prodBaseUrl}/.env.example`);
    expect(leakedEnv.status).toBe(404);

    const leakedDotGit = await fetch(`${prodBaseUrl}/.git/HEAD`);
    expect(leakedDotGit.status).toBe(404);

    const leakedDotEnv = await fetch(`${prodBaseUrl}/.env`);
    expect(leakedDotEnv.status).toBe(404);
  });

  it('3. Toute route /api/* inconnue retourne JSON 404 en production également', async () => {
    const res = await session.fetch(`${prodBaseUrl}/api/inconnu-en-prod`);
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/i);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe('NOT_FOUND');
  });

  it('4 & 5 & 6. Applique le rate limiting sur POST /api/orchestrator/requests, retourne 429 avec en-têtes standards et bloque la falsification X-Forwarded-For', async () => {
    const payload = {
      conversationId: 'conv-ratelimit',
      message: 'Tester la limite de débit',
      eligibleAgentIds: ['reach'],
      excludedAgentIds: [],
      contextPage: 'orchestrator',
    };

    // Requêtes 1 à 3 autorisées (retournent 503 honnête du sous-lot B1)
    for (let i = 1; i <= 3; i += 1) {
      const res = await session.fetch(`${prodBaseUrl}/api/orchestrator/requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': `203.0.113.${i}`,
          'X-Real-IP': `198.51.100.${i}`,
        },
        body: JSON.stringify(payload),
      });
      expect(res.status).toBe(503);
      expect(res.headers.get('ratelimit')).toBeTruthy();
      expect(res.headers.get('ratelimit-policy')).toBeTruthy();
      const body = (await res.json()) as OrchestratorResponseContract;
      expect(body.status).toBe('unavailable');
      expect(body.humanValidation.bypassAllowed).toBe(false);
    }

    // Requête 4 avec une nouvelle adresse IP falsifiée dans X-Forwarded-For : doit être bloquée en 429 !
    const blockedRes = await session.fetch(`${prodBaseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '192.0.2.250',
        'X-Real-IP': '192.0.2.251',
        Forwarded: 'for=192.0.2.252',
      },
      body: JSON.stringify(payload),
    });

    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers.get('content-type')).toMatch(/application\/json/i);
    expect(blockedRes.headers.get('ratelimit')).toBeTruthy();

    const blockedText = await blockedRes.text();
    expect(blockedText).not.toMatch(/127\.0\.0\.1|stack|node_modules/i);

    const blockedBody = JSON.parse(blockedText) as OrchestratorResponseContract;
    expect(blockedBody.status).toBe('error');
    expect(blockedBody.error?.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(blockedBody.humanValidation.bypassAllowed).toBe(false);
  });

  it('7. Mode production échoue explicitement si dist/index.html est absent et npm start force NODE_ENV=production', () => {
    const missingDist = path.join(os.tmpdir(), 'dept-achat-absent-dist-dir');
    expect(() =>
      createApp({ mode: 'production', distDir: missingDist }),
    ).toThrow(/Build production manquant/i);

    const pkgRaw = fs.readFileSync(
      path.resolve(process.cwd(), 'package.json'),
      'utf8',
    );
    const pkg = JSON.parse(pkgRaw) as { scripts?: Record<string, string> };
    expect(pkg.scripts?.start).toMatch(/NODE_ENV=production/);
    expect(pkg.scripts?.start).toMatch(/node\s+server\.ts/);
  });
});
