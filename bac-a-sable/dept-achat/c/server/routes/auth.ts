import { Router, type RequestHandler } from 'express';
import type { AuthService } from '../auth/authService.ts';
import {
  buildClearedSessionCookie,
  buildSessionCookie,
  clientIp,
  readSessionToken,
  type CookieConfig,
} from '../auth/middleware.ts';
import type { AuditService } from '../auth/audit.ts';

export interface AuthRouterOptions {
  authService: AuthService;
  audit: AuditService;
  cookie: CookieConfig;
  loginRateLimiter?: RequestHandler;
}

/** Routes publiques : uniquement la connexion. */
export function createPublicAuthRouter(options: AuthRouterOptions): Router {
  const router = Router();
  const { authService, cookie } = options;
  const limiters: RequestHandler[] = options.loginRateLimiter
    ? [options.loginRateLimiter]
    : [];

  router.post('/auth/login', ...limiters, async (req, res, next) => {
    try {
      const body = (req.body ?? {}) as { email?: unknown; password?: unknown };

      // Rotation anti-fixation : toute session présentée avant la connexion est détruite.
      const previousToken = readSessionToken(req, cookie);
      if (previousToken) authService.destroySessionByToken(previousToken);

      const result = await authService.login(body.email, body.password, {
        ip: clientIp(req),
      });

      if (!result) {
        res.status(401).json({
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Identifiants invalides.',
          },
        });
        return;
      }

      res.setHeader(
        'Set-Cookie',
        buildSessionCookie(cookie, result.sessionToken, result.maxAgeSeconds),
      );
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({ user: result.user, csrfToken: result.csrfToken });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

/** Routes réservées aux sessions valides (montées après requireAuth). */
export function createSessionAuthRouter(): Router {
  const router = Router();

  router.get('/auth/me', (req, res) => {
    const auth = req.auth!;
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      user: {
        id: auth.userId,
        organizationId: auth.organizationId,
        email: auth.email,
        displayName: auth.displayName,
        role: auth.role,
      },
      csrfToken: auth.csrfToken,
    });
  });

  return router;
}

/** Déconnexion : montée après requireAuth ET csrfProtection. */
export function createLogoutRouter(options: AuthRouterOptions): Router {
  const router = Router();
  const { authService, audit, cookie } = options;

  router.post('/auth/logout', (req, res) => {
    const auth = req.auth!;
    authService.destroySession(auth.sessionId);
    audit.record({
      organizationId: auth.organizationId,
      actorUserId: auth.userId,
      action: 'auth.logout',
      resourceType: 'session',
      resourceId: auth.sessionId,
      metadata: { ip: clientIp(req) },
    });
    res.setHeader('Set-Cookie', buildClearedSessionCookie(cookie));
    res.status(200).json({ loggedOut: true });
  });

  return router;
}
