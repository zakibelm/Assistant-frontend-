// @vitest-environment node
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createAppWithResources,
  type DeptAchatAppInstance,
} from '../../server/app.ts';
import { seedAndLogin, type TestSession } from './helpers/auth';
import { setCsrfToken } from '../services/authClient';
import { ApiOrchestratorTransport } from '../services/orchestratorTransport';
import type { OrchestratorResponseContract } from '../types/procurement';

let instance: DeptAchatAppInstance;
let server: http.Server;
let baseUrl = '';
let session: TestSession;

describe('Dept achat — Lot B1 Serveur Express et Contrat API Orchestrateur', () => {
  beforeAll(async () => {
    instance = createAppWithResources({
      dbPath: ':memory:',
      seedDemoFinance: false,
    });
    server = http.createServer(instance.app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const address = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}`;
    session = await seedAndLogin(instance, baseUrl, {
      email: 'admin-b1@example.test',
      role: 'admin',
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    instance.close();
  });

  it('1. GET /api/health : réponse publique minimale ; détails réservés à l’administrateur connecté, sans Gemini', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-powered-by')).toBeNull();
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');

    const publicJson = (await res.json()) as Record<string, unknown>;
    expect(publicJson).toEqual({ status: 'ok', service: 'dept-achat-api' });

    const adminRes = await session.fetch(`${baseUrl}/api/health`);
    const json = (await adminRes.json()) as Record<string, unknown>;
    expect(json.status).toBe('ok');
    expect(json.service).toBe('dept-achat-api');
    expect(json.subLot).toBe('B3');
    expect(json.sqliteConnected).toBe(true);
    expect(json.sqliteSchemaVersion).toBe(2);
    expect(json.authConfigured).toBe(true);
    expect(json.orchestratorMode).toBe('unconnected');
    expect(json.geminiRuntimePresent).toBe(false);
  });

  it('2. GET /api/orchestrator/capabilities retourne les 9 agents sans exposer de secrets', async () => {
    const res = await session.fetch(`${baseUrl}/api/orchestrator/capabilities`);
    expect(res.status).toBe(200);

    const rawText = await res.text();
    expect(rawText).not.toMatch(/GEMINI_API_KEY|apiKey|bearer/i);

    const json = JSON.parse(rawText) as {
      agents: Array<{ id: string }>;
      humanValidationPolicy: { required: boolean; bypassAllowed: boolean };
      geminiRuntimePresent: boolean;
    };
    expect(json.agents).toHaveLength(9);
    expect(json.humanValidationPolicy.required).toBe(true);
    expect(json.humanValidationPolicy.bypassAllowed).toBe(false);
    expect(json.geminiRuntimePresent).toBe(false);
  });

  it('3. POST /api/orchestrator/requests rejette les requêtes invalides, agents inconnus, chevauchements et JSON malformé', async () => {
    const emptyMsgRes = await session.fetch(`${baseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'conv-1',
        message: '   ',
        eligibleAgentIds: ['reach'],
        excludedAgentIds: [],
        contextPage: 'orchestrator',
      }),
    });
    expect(emptyMsgRes.status).toBe(400);
    const emptyBody = (await emptyMsgRes.json()) as OrchestratorResponseContract;
    expect(emptyBody.status).toBe('error');
    expect(emptyBody.error?.code).toBe('INVALID_INPUT');

    const unknownAgentRes = await session.fetch(`${baseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'conv-1',
        message: 'Analyser un devis',
        eligibleAgentIds: ['gemini_secret_agent'],
        excludedAgentIds: [],
        contextPage: 'orchestrator',
      }),
    });
    expect(unknownAgentRes.status).toBe(400);

    const overlapRes = await session.fetch(`${baseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: 'conv-1',
        message: 'Analyser un devis',
        eligibleAgentIds: ['reach'],
        excludedAgentIds: ['reach'],
        contextPage: 'orchestrator',
      }),
    });
    expect(overlapRes.status).toBe(400);

    const malformedRes = await session.fetch(`${baseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    expect(malformedRes.status).toBe(400);
  });

  it('4. POST /api/orchestrator/requests applique l’exclusion serveur et répond honnêtement sans simuler d’IA', async () => {
    setCsrfToken(session.csrfToken);
    const transport = new ApiOrchestratorTransport(baseUrl, (url, init) => {
      const headers = new Headers(init?.headers);
      headers.set('Cookie', session.cookie);
      return fetch(url, { ...init, headers });
    });
    const response = await transport.submitRequest({
      conversationId: 'conv-b1-test',
      message: 'Comparer 3 offres pour 20 postes de travail',
      eligibleAgentIds: ['rag_documents', 'comparateur'],
      excludedAgentIds: ['reach'],
      createdAt: '2026-11-17T12:00:00.000Z',
      contextPage: 'orchestrator',
    });

    expect(response.status).toBe('unavailable');
    expect(response.routingBackend).toBe('unconnected');
    expect(response.executedAgentIds).toEqual([]);
    expect(response.humanValidation.required).toBe(true);
    expect(response.humanValidation.bypassAllowed).toBe(false);
    expect(response.agentStatuses.rag_documents).toBe('non_connecte');
    expect(response.agentStatuses.comparateur).toBe('non_connecte');
    expect(response.agentStatuses.reach).toBe('desactive');
    expect(response.agentStatuses.communication).toBe('desactive');
    expect(response.notice).toMatch(/sous-lot B1/i);
    setCsrfToken('');
  });

  it('5. toute route /api/* inconnue renvoie 404 en JSON sans retomber sur HTML', async () => {
    const res = await session.fetch(`${baseUrl}/api/route-inexistante`);
    expect(res.status).toBe(404);
    expect(res.headers.get('content-type')).toMatch(/application\/json/i);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('NOT_FOUND');
  });
});
