import type { DatabaseSync } from 'node:sqlite';
import { Router, type RequestHandler } from 'express';
import { loadServerConfig } from '../config/env.ts';

export interface HealthRouterOptions {
  healthRateLimiter?: RequestHandler;
  db?: DatabaseSync;
  schemaVersion?: number;
}

export function createHealthRouter(options: HealthRouterOptions = {}): Router {
  const router = Router();
  const { healthRateLimiter, db, schemaVersion = 0 } = options;

  const middlewares: RequestHandler[] = [];
  if (healthRateLimiter) {
    middlewares.push(healthRateLimiter);
  }

  router.get('/health', ...middlewares, (req, res) => {
    const config = loadServerConfig();

    let sqliteConnected = false;
    if (db) {
      try {
        const probe = db.prepare('SELECT 1 as ok').get() as
          | { ok?: number }
          | undefined;
        sqliteConnected = probe?.ok === 1;
      } catch {
        sqliteConnected = false;
      }
    }

    const statusCode = sqliteConnected ? 200 : 503;

    // Réponse publique minimale : aucune information interne pour un visiteur non authentifié.
    if (req.auth?.role !== 'admin') {
      res.status(statusCode).json({
        status: sqliteConnected ? 'ok' : 'degraded',
        service: 'dept-achat-api',
      });
      return;
    }

    res.status(statusCode).json({
      status: sqliteConnected ? 'ok' : 'degraded',
      service: 'dept-achat-api',
      subLot: 'B3',
      patchLevel: 'B3.0',
      rateLimitingEnabled: true,
      sqliteConnected,
      sqliteSchemaVersion: schemaVersion,
      authConfigured: true,
      orchestratorMode: 'unconnected',
      providers: config.providers,
      geminiRuntimePresent: config.geminiRuntimePresent,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
