import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { ipKeyGenerator, rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import type { OrchestratorResponseContract } from '../../src/types/procurement.ts';

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  trustProxy: false | number;
}

function resolveClientIpKey(req: Request): string {
  const rawIp = req.ip || req.socket.remoteAddress || 'unknown';
  return ipKeyGenerator(rawIp);
}

/**
 * Limitation de débit pour POST /api/orchestrator/requests.
 * Note d'architecture MVP : utilise le MemoryStore mono-processus par défaut.
 * Si plusieurs instances/réplicas sont déployées, un stockage partagé (SQLite partagé ou Redis)
 * sera nécessaire pour maintenir un compteur global cohérent.
 */
export function createOrchestratorRateLimiter(
  options: RateLimiterOptions,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipFailedRequests: false,
    skipSuccessfulRequests: false,
    keyGenerator: resolveClientIpKey,
    validate: {
      xForwardedForHeader: options.trustProxy !== false,
      forwardedHeader: false,
    },
    handler: (_req: Request, res: Response) => {
      const payload: OrchestratorResponseContract = {
        requestId: `rate-limit-${randomUUID()}`,
        status: 'error',
        routingBackend: 'unconnected',
        executedAgentIds: [],
        agentStatuses: {},
        evidence: [],
        proposedActions: [],
        humanValidation: {
          required: true,
          reason:
            'Limitation de débit active côté serveur. Validation humaine obligatoire.',
          approverRole: 'Responsable Achats / Approbateur habilité',
          bypassAllowed: false,
        },
        notice:
          'Limite de requêtes atteinte pour cet endpoint. Veuillez patienter avant de réessayer.',
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message:
            'Trop de requêtes envoyées vers l’orchestrateur dans la fenêtre autorisée.',
        },
      };

      res.status(429).json(payload);
    },
  });
}

/**
 * Politique distincte et plus souple pour les endpoints de santé et de capacités.
 */
export function createHealthRateLimiter(
  options: RateLimiterOptions,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: resolveClientIpKey,
    validate: {
      xForwardedForHeader: options.trustProxy !== false,
      forwardedHeader: false,
    },
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message:
            'Trop de requêtes de vérification reçues. Veuillez patienter avant de réessayer.',
        },
      });
    },
  });
}

/**
 * Limite stricte pour POST /api/auth/login : seuls les échecs comptent (skipSuccessfulRequests),
 * pour freiner la force brute sans pénaliser les connexions légitimes.
 */
export function createLoginRateLimiter(
  options: RateLimiterOptions,
): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: resolveClientIpKey,
    validate: {
      xForwardedForHeader: options.trustProxy !== false,
      forwardedHeader: false,
    },
    handler: (_req: Request, res: Response) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message:
            'Trop de tentatives de connexion. Veuillez patienter avant de réessayer.',
        },
      });
    },
  });
}
