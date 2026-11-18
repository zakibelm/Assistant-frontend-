import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AuditService } from './audit.ts';
import type { AuthService } from './authService.ts';
import type { UserRole } from './types.ts';

export const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export interface CookieConfig {
  name: string;
  secure: boolean;
}

export function resolveCookieConfig(secure: boolean): CookieConfig {
  // Le préfixe __Host- impose Secure + Path=/ + absence de Domain : meilleure protection en production.
  return { name: secure ? '__Host-da_session' : 'da_session', secure };
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key && !(key in result)) {
      try {
        result[key] = decodeURIComponent(value);
      } catch {
        result[key] = value;
      }
    }
  }
  return result;
}

export function buildSessionCookie(
  config: CookieConfig,
  token: string,
  maxAgeSeconds: number,
): string {
  const parts = [
    `${config.name}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (config.secure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearedSessionCookie(config: CookieConfig): string {
  const parts = [
    `${config.name}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (config.secure) parts.push('Secure');
  return parts.join('; ');
}

export function readSessionToken(req: Request, config: CookieConfig): string {
  return parseCookies(req.headers.cookie)[config.name] ?? '';
}

function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function errorBody(code: string, message: string) {
  return { error: { code, message } };
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createAuthGuards(
  authService: AuthService,
  audit: AuditService,
  cookie: CookieConfig,
) {
  const denyAudit = (req: Request, reason: string): void => {
    audit.record({
      organizationId: req.auth?.organizationId ?? null,
      actorUserId: req.auth?.userId ?? null,
      action: 'access.denied',
      resourceType: 'api',
      metadata: {
        reason,
        method: req.method,
        path: req.path.slice(0, 200),
        ip: clientIp(req),
      },
    });
  };

  /** Attache req.auth si le cookie de session est valide ; ne bloque jamais. */
  const attachSession: RequestHandler = (req, _res, next) => {
    const token = readSessionToken(req, cookie);
    if (token) {
      const auth = authService.resolveSession(token);
      if (auth) req.auth = auth;
    }
    next();
  };

  const requireAuth: RequestHandler = (req, res, next) => {
    if (!req.auth) {
      res
        .status(401)
        .json(errorBody('UNAUTHENTICATED', 'Authentification requise.'));
      return;
    }
    next();
  };

  const requireRole = (...roles: UserRole[]): RequestHandler => {
    return (req, res, next) => {
      if (!req.auth) {
        res
          .status(401)
          .json(errorBody('UNAUTHENTICATED', 'Authentification requise.'));
        return;
      }
      if (!roles.includes(req.auth.role)) {
        denyAudit(req, 'role_insufficient');
        res
          .status(403)
          .json(
            errorBody('FORBIDDEN', 'Votre rôle ne permet pas cette action.'),
          );
        return;
      }
      next();
    };
  };

  /** Jeton CSRF obligatoire sur toute méthode modifiante d'une requête authentifiée. */
  const csrfProtection: RequestHandler = (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (!UNSAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    const provided = req.header('x-csrf-token') ?? '';
    if (!req.auth || !provided || !safeEqual(provided, req.auth.csrfToken)) {
      denyAudit(req, 'csrf_invalid');
      res
        .status(403)
        .json(errorBody('CSRF_INVALID', 'Jeton CSRF absent ou invalide.'));
      return;
    }
    next();
  };

  /** Rejette une requête modifiante dont l'en-tête Origin désigne un autre site. */
  const originCheck: RequestHandler = (req, res, next) => {
    if (!UNSAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    const origin = req.header('origin');
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = '';
      }
      if (!originHost || originHost !== req.headers.host) {
        denyAudit(req, 'origin_mismatch');
        res
          .status(403)
          .json(errorBody('ORIGIN_REJECTED', 'Origine de la requête refusée.'));
        return;
      }
    }
    next();
  };

  return { attachSession, requireAuth, requireRole, csrfProtection, originCheck };
}

export type AuthGuards = ReturnType<typeof createAuthGuards>;
export { clientIp };
