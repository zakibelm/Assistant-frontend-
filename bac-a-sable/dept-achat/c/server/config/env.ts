import path from 'node:path';

export interface AiProvidersStatus {
  omnirouteConfigured: boolean;
  openrouterConfigured: boolean;
  localLlmConfigured: boolean;
}

export interface ServerRuntimeConfig {
  port: number;
  host: string;
  nodeEnv: string;
  sqliteDbPath: string;
  enableDemoFinanceMutations: boolean;
  trustProxy: false | number;
  orchestratorRateLimitWindowMs: number;
  orchestratorRateLimitMax: number;
  healthRateLimitMax: number;
  loginRateLimitWindowMs: number;
  loginRateLimitMax: number;
  sessionIdleMinutes: number;
  sessionAbsoluteHours: number;
  /** null = automatique (Secure en production) ; false/true = forçage explicite par SESSION_COOKIE_SECURE. */
  sessionCookieSecureOverride: boolean | null;
  lockoutThreshold: number;
  lockoutMinutes: number;
  adminBootstrapEmail: string;
  adminBootstrapPassword: string;
  omnirouteBaseUrl: string;
  localLlmBaseUrl: string;
  localLlmModel: string;
  providers: AiProvidersStatus;
  geminiRuntimePresent: false;
}

function hasNonEmptyEnv(name: string): boolean {
  const val = process.env[name];
  return typeof val === 'string' && val.trim().length > 0;
}

function parsePositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Politique explicite de proxy inverse :
 * - Par défaut "false" (aucun en-tête X-Forwarded-For client n'est cru).
 * - N'accepte jamais "true" aveuglément : seul un nombre entier de sauts proxy (>= 1) est accepté.
 */
function parseTrustProxyEnv(raw: string | undefined): false | number {
  if (!raw) return false;
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === '' || trimmed === 'false' || trimmed === '0') {
    return false;
  }
  const hops = Number.parseInt(trimmed, 10);
  if (Number.isInteger(hops) && hops > 0 && String(hops) === trimmed) {
    return hops;
  }
  return false;
}

export function loadServerConfig(): ServerRuntimeConfig {
  const port = parsePositiveIntEnv('PORT', 3000);
  const host = process.env.HOST?.trim() || '0.0.0.0';
  const nodeEnv = process.env.NODE_ENV?.trim() || 'development';
  const sqliteDbPath =
    process.env.SQLITE_DB_PATH?.trim() ||
    path.resolve(process.cwd(), 'data', 'dept-achat.sqlite');
  const enableDemoFinanceMutations =
    nodeEnv !== 'production' &&
    process.env.ENABLE_DEMO_FINANCE_MUTATIONS?.trim().toLowerCase() === 'true';
  const trustProxy = parseTrustProxyEnv(process.env.TRUST_PROXY);
  const orchestratorRateLimitWindowMs = parsePositiveIntEnv(
    'ORCHESTRATOR_RATE_LIMIT_WINDOW_MS',
    60_000,
  );
  const orchestratorRateLimitMax = parsePositiveIntEnv(
    'ORCHESTRATOR_RATE_LIMIT_MAX',
    10,
  );
  const healthRateLimitMax = parsePositiveIntEnv('HEALTH_RATE_LIMIT_MAX', 60);
  const loginRateLimitWindowMs = parsePositiveIntEnv(
    'LOGIN_RATE_LIMIT_WINDOW_MS',
    15 * 60_000,
  );
  const loginRateLimitMax = parsePositiveIntEnv('LOGIN_RATE_LIMIT_MAX', 10);
  const sessionIdleMinutes = parsePositiveIntEnv('SESSION_IDLE_MINUTES', 60);
  const sessionAbsoluteHours = parsePositiveIntEnv('SESSION_ABSOLUTE_HOURS', 12);
  const lockoutThreshold = parsePositiveIntEnv('LOCKOUT_THRESHOLD', 5);
  const lockoutMinutes = parsePositiveIntEnv('LOCKOUT_MINUTES', 15);
  // Cookie Secure automatique en production ; SESSION_COOKIE_SECURE=false uniquement pour un test
  // en HTTP sur réseau privé (jamais en ligne).
  const secureEnv = process.env.SESSION_COOKIE_SECURE?.trim().toLowerCase();
  const sessionCookieSecureOverride =
    secureEnv === 'false' ? false : secureEnv === 'true' ? true : null;
  const adminBootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim() || '';
  const adminBootstrapPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD ?? '';

  const omnirouteBaseUrl = process.env.OMNIROUTE_BASE_URL?.trim() || '';
  const localLlmBaseUrl = process.env.LOCAL_LLM_BASE_URL?.trim() || '';
  const localLlmModel = process.env.LOCAL_LLM_MODEL?.trim() || '';

  return {
    port,
    host,
    nodeEnv,
    sqliteDbPath,
    enableDemoFinanceMutations,
    trustProxy,
    orchestratorRateLimitWindowMs,
    orchestratorRateLimitMax,
    healthRateLimitMax,
    loginRateLimitWindowMs,
    loginRateLimitMax,
    sessionIdleMinutes,
    sessionAbsoluteHours,
    sessionCookieSecureOverride,
    lockoutThreshold,
    lockoutMinutes,
    adminBootstrapEmail,
    adminBootstrapPassword,
    omnirouteBaseUrl,
    localLlmBaseUrl,
    localLlmModel,
    providers: {
      omnirouteConfigured:
        omnirouteBaseUrl.length > 0 && hasNonEmptyEnv('OMNIROUTE_API_KEY'),
      openrouterConfigured: hasNonEmptyEnv('OPENROUTER_API_KEY'),
      localLlmConfigured:
        localLlmBaseUrl.length > 0 && localLlmModel.length > 0,
    },
    geminiRuntimePresent: false,
  };
}
