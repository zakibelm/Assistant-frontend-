import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express, { type NextFunction, type Request, type Response } from 'express';
import { AuditService } from './auth/audit.ts';
import { AuthService } from './auth/authService.ts';
import { createAuthGuards, resolveCookieConfig } from './auth/middleware.ts';
import { loadServerConfig } from './config/env.ts';
import { openSqliteDatabase, type SqliteHandle } from './db/sqlite.ts';
import {
  createHealthRateLimiter,
  createLoginRateLimiter,
  createOrchestratorRateLimiter,
} from './middleware/rateLimit.ts';
import { FinanceRepository } from './repositories/financeRepository.ts';
import { createAuditRouter } from './routes/audit.ts';
import {
  createLogoutRouter,
  createPublicAuthRouter,
  createSessionAuthRouter,
} from './routes/auth.ts';
import { createFinanceRouter } from './routes/finance.ts';
import { createHealthRouter } from './routes/health.ts';
import { createOrchestratorRouter } from './routes/orchestrator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DIST_DIR = path.resolve(__dirname, '..', 'dist');

export interface CreateAppOptions {
  mode?: 'development' | 'production';
  distDir?: string;
  dbPath?: string;
  seedDemoFinance?: boolean;
  enableDemoFinanceMutations?: boolean;
  trustProxy?: false | number;
  orchestratorRateLimitWindowMs?: number;
  orchestratorRateLimitMax?: number;
  healthRateLimitMax?: number;
  loginRateLimitMax?: number;
  loginRateLimitWindowMs?: number;
  sessionIdleMs?: number;
  sessionAbsoluteMs?: number;
  lockoutThreshold?: number;
  lockoutDurationMs?: number;
  sessionCookieSecure?: boolean;
}

export interface DeptAchatAppInstance {
  app: express.Express;
  sqlite: SqliteHandle;
  financeRepo: FinanceRepository;
  authService: AuthService;
  audit: AuditService;
  close: () => void;
}

const STATIC_ASSET_EXTENSION_REGEX = /\.[a-zA-Z0-9]{1,8}$/;

function isMissingStaticAssetPath(reqPath: string): boolean {
  if (reqPath === '/' || reqPath === '') return false;
  if (reqPath.startsWith('/assets/')) return true;
  if (reqPath.split('/').some((segment) => segment.startsWith('.'))) {
    return true;
  }
  return STATIC_ASSET_EXTENSION_REGEX.test(reqPath);
}

export function createAppWithResources(
  options: CreateAppOptions = {},
): DeptAchatAppInstance {
  const config = loadServerConfig();
  const mode =
    options.mode ??
    (config.nodeEnv === 'production' ? 'production' : 'development');
  const trustProxy = options.trustProxy ?? config.trustProxy;
  const distDir = options.distDir ?? DEFAULT_DIST_DIR;
  const dbPath = options.dbPath ?? config.sqliteDbPath;

  const sqlite = openSqliteDatabase({
    dbPath,
    seedDefaultOrg: true,
    seedDemoFinance: options.seedDemoFinance ?? true,
  });
  const financeRepo = new FinanceRepository(sqlite.db);

  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );
    next();
  });

  // Compression gzip des réponses (API JSON, index.html, ressources du build) quand le client
  // l'accepte. Seuil de 1 Ko : les petites réponses (santé, erreurs, connexion) partent telles
  // quelles. Les en-têtes (Set-Cookie, CSRF, sécurité) ne sont pas modifiés ; Vary:
  // Accept-Encoding est ajouté pour les caches.
  app.use(compression({ threshold: 1024 }));

  app.use(express.json({ limit: '64kb' }));

  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (
        err instanceof SyntaxError &&
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        (err as { status?: number }).status === 400
      ) {
        res.status(400).json({
          error: {
            code: 'INVALID_INPUT',
            message: 'Le corps JSON transmis est mal formé.',
          },
        });
        return;
      }
      next(err);
    },
  );

  const windowMs =
    options.orchestratorRateLimitWindowMs ??
    config.orchestratorRateLimitWindowMs;

  const orchestratorRateLimiter = createOrchestratorRateLimiter({
    windowMs,
    max: options.orchestratorRateLimitMax ?? config.orchestratorRateLimitMax,
    trustProxy,
  });

  const healthRateLimiter = createHealthRateLimiter({
    windowMs,
    max: options.healthRateLimitMax ?? config.healthRateLimitMax,
    trustProxy,
  });

  const loginRateLimiter = createLoginRateLimiter({
    windowMs: options.loginRateLimitWindowMs ?? config.loginRateLimitWindowMs,
    max: options.loginRateLimitMax ?? config.loginRateLimitMax,
    trustProxy,
  });

  const audit = new AuditService(sqlite.db);
  const authService = new AuthService(sqlite.db, audit, {
    idleTimeoutMs: options.sessionIdleMs ?? config.sessionIdleMinutes * 60_000,
    absoluteTimeoutMs:
      options.sessionAbsoluteMs ?? config.sessionAbsoluteHours * 3_600_000,
    lockoutThreshold: options.lockoutThreshold ?? config.lockoutThreshold,
    lockoutDurationMs:
      options.lockoutDurationMs ?? config.lockoutMinutes * 60_000,
  });
  authService.purgeExpiredSessions();

  const cookie = resolveCookieConfig(
    options.sessionCookieSecure ??
      config.sessionCookieSecureOverride ??
      mode === 'production',
  );
  const guards = createAuthGuards(authService, audit, cookie);
  const authRouterOptions = { authService, audit, cookie, loginRateLimiter };

  // 1) Garde-fous globaux de l'API : origine, puis lecture (non bloquante) de la session.
  app.use('/api', guards.originCheck);
  app.use('/api', guards.attachSession);

  // 2) Routes publiques : santé minimale et connexion uniquement.
  app.use(
    '/api',
    createHealthRouter({
      healthRateLimiter,
      db: sqlite.db,
      schemaVersion: sqlite.schemaVersion,
    }),
  );
  app.use('/api', createPublicAuthRouter(authRouterOptions));

  // 3) Tout le reste exige une session valide, puis un jeton CSRF sur les méthodes modifiantes.
  app.use('/api', guards.requireAuth);
  app.use('/api', createSessionAuthRouter());
  app.use('/api', guards.csrfProtection);
  app.use('/api', createLogoutRouter(authRouterOptions));
  app.use('/api', createAuditRouter(audit, guards));
  app.use(
    '/api',
    createOrchestratorRouter({
      guards,
      orchestratorRateLimiter,
      capabilitiesRateLimiter: healthRateLimiter,
    }),
  );
  app.use(
    '/api',
    createFinanceRouter(financeRepo, {
      guards,
      rateLimiter: healthRateLimiter,
      isProduction: mode === 'production',
      enableDemoFinanceMutations:
        mode !== 'production' &&
        (options.enableDemoFinanceMutations ??
          config.enableDemoFinanceMutations),
    }),
  );

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Point de terminaison API introuvable.',
      },
    });
  });

  if (mode === 'production') {
    const distIndexPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndexPath)) {
      sqlite.close();
      throw new Error(
        `Build production manquant (${distIndexPath} introuvable). Exécutez "npm run build" avant de démarrer en mode production.`,
      );
    }

    app.use(express.static(distDir, { fallthrough: true }));

    // Express 4 wildcard fallback : sert index.html pour les routes SPA (ex. /orchestrateur)
    // mais refuse de masquer les fichiers statiques inexistants en 200 OK.
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api')) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Point de terminaison API introuvable.',
          },
        });
        return;
      }

      if (isMissingStaticAssetPath(req.path)) {
        res.status(404).type('text/plain').send('Ressource statique introuvable.');
        return;
      }

      res.sendFile(distIndexPath);
    });
  }

  return {
    app,
    sqlite,
    financeRepo,
    authService,
    audit,
    close: () => sqlite.close(),
  };
}

export function createApp(options: CreateAppOptions = {}): express.Express {
  return createAppWithResources(options).app;
}
