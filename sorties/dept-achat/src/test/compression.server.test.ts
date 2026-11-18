// @vitest-environment node
import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAppWithResources, type DeptAchatAppInstance } from '../../server/app.ts';
import type { FinancialOverviewResponse } from '../types/finance';
import { seedAndLogin, type TestSession } from './helpers/auth';

interface ReponseBrute {
  status: number;
  headers: http.IncomingHttpHeaders;
  corps: Buffer;
}

/** Requête HTTP brute : fetch décompresse de lui-même, ici on lit les octets et les en-têtes réels. */
function requeteBrute(url: string, entetes: Record<string, string> = {}, methode = 'GET', corps?: string): Promise<ReponseBrute> {
  return new Promise((ok, ko) => {
    const req = http.request(url, { method: methode, headers: entetes }, (res) => {
      const morceaux: Buffer[] = [];
      res.on('data', (m: Buffer) => morceaux.push(m));
      res.on('end', () => ok({ status: res.statusCode ?? 0, headers: res.headers, corps: Buffer.concat(morceaux) }));
    });
    req.on('error', ko);
    if (corps) req.write(corps);
    req.end();
  });
}

const lire = (r: ReponseBrute) =>
  (r.headers['content-encoding'] === 'gzip' ? zlib.gunzipSync(r.corps) : r.corps).toString('utf8');

describe('Dept achat — compression gzip des réponses', () => {
  let instance: DeptAchatAppInstance;
  let serveur: http.Server;
  let url: string;
  let session: TestSession;
  let dist: string;
  // index.html de plus de 1 Ko, comme celui du build (métadonnées, polices, script).
  const indexHtml = `<!doctype html><html lang="fr-CA"><head><title>Dept achat</title></head><body><div id="root"></div>${'<!-- remplissage -->'.repeat(120)}</body></html>`;
  const script = `export const donnees = ${JSON.stringify(Array.from({ length: 200 }, (_, i) => ({ i, libelle: `ligne ${i}` })))};`;

  beforeAll(async () => {
    dist = fs.mkdtempSync(path.join(os.tmpdir(), 'dept-achat-gzip-dist-'));
    fs.mkdirSync(path.join(dist, 'assets'));
    fs.writeFileSync(path.join(dist, 'index.html'), indexHtml);
    fs.writeFileSync(path.join(dist, 'assets', 'index-test.js'), script);
    instance = createAppWithResources({ mode: 'production', distDir: dist, dbPath: ':memory:', seedDemoFinance: true });
    serveur = http.createServer(instance.app);
    await new Promise<void>((ok) => serveur.listen(0, '127.0.0.1', () => ok()));
    url = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
    session = await seedAndLogin(instance, url, { email: 'gzip@example.test', role: 'admin' });
  });

  afterAll(async () => {
    await new Promise<void>((ok) => serveur.close(() => ok()));
    instance.close();
    fs.rmSync(dist, { recursive: true, force: true });
  });

  it('1. compresse index.html, les routes SPA et les ressources du build quand le client accepte gzip', async () => {
    for (const chemin of ['/', '/tableau-de-bord', '/assets/index-test.js']) {
      const r = await requeteBrute(`${url}${chemin}`, { 'Accept-Encoding': 'gzip' });
      expect(r.status, chemin).toBe(200);
      expect(r.headers['content-encoding'], chemin).toBe('gzip');
      expect(String(r.headers.vary), chemin).toMatch(/Accept-Encoding/i);
      expect(r.corps.length, chemin).toBeLessThan(Buffer.byteLength(chemin.endsWith('.js') ? script : indexHtml));
      expect(lire(r), chemin).toBe(chemin.endsWith('.js') ? script : indexHtml);
      // En-têtes de sécurité conservés.
      expect(r.headers['x-content-type-options']).toBe('nosniff');
    }
  });

  it('2. ne compresse ni sans Accept-Encoding, ni les petites réponses (santé, 404 statique, refus de connexion)', async () => {
    const sansGzip = await requeteBrute(`${url}/`);
    expect(sansGzip.headers['content-encoding']).toBeUndefined();
    expect(sansGzip.corps.toString('utf8')).toBe(indexHtml);

    const sante = await requeteBrute(`${url}/api/health`, { 'Accept-Encoding': 'gzip' });
    expect(sante.headers['content-encoding']).toBeUndefined();

    const absent = await requeteBrute(`${url}/assets/absent.js`, { 'Accept-Encoding': 'gzip' });
    expect(absent.status).toBe(404);
    expect(absent.headers['content-encoding']).toBeUndefined();

    const refus = await requeteBrute(
      `${url}/api/auth/login`,
      { 'Accept-Encoding': 'gzip', 'Content-Type': 'application/json' },
      'POST',
      JSON.stringify({ email: 'gzip@example.test', password: 'mauvais-mot-de-passe' }),
    );
    expect(refus.status).toBe(401);
    expect(refus.headers['content-encoding']).toBeUndefined();
  });

  it('3. compresse l’API authentifiée sans toucher au cookie de session ni à la protection CSRF', async () => {
    const apercu = await requeteBrute(`${url}/api/finance/overview?months=6`, { 'Accept-Encoding': 'gzip', Cookie: session.cookie });
    expect(apercu.status).toBe(200);
    expect(apercu.headers['content-encoding']).toBe('gzip');
    const donnees = JSON.parse(lire(apercu)) as FinancialOverviewResponse;
    expect(donnees.transactions.length).toBeGreaterThan(0);

    // Connexion : le cookie de session est posé normalement (réponse courte, non compressée).
    expect(session.cookie).toMatch(/da_session=/);
    expect(session.csrfToken.length).toBeGreaterThan(10);

    // Écriture sans jeton CSRF : toujours refusée ; avec le jeton : acceptée.
    const sansJeton = await requeteBrute(
      `${url}/api/finance/transactions`,
      { 'Accept-Encoding': 'gzip', Cookie: session.cookie, 'Content-Type': 'application/json' },
      'POST',
      JSON.stringify({ kind: 'expense', category: 'Équipement TI', label: 'Test gzip', counterparty: 'Fournisseur', amountCents: 1000, status: 'pending', occurredOn: new Date().toISOString().slice(0, 10) }),
    );
    expect(sansJeton.status).toBe(403);

    const avecJeton = await session.fetch(`${url}/api/finance/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept-Encoding': 'gzip' },
      body: JSON.stringify({ kind: 'expense', category: 'Équipement TI', label: 'Test gzip', counterparty: 'Fournisseur', amountCents: 1000, status: 'pending', occurredOn: new Date().toISOString().slice(0, 10) }),
    });
    expect(avecJeton.status).toBe(201);
  });
});
