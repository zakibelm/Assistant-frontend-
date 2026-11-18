import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AuditService } from './audit.ts';
import { getDummyHash, verifyPassword } from './password.ts';
import { isPlausibleEmail, normalizeEmail } from './userService.ts';
import { isUserRole, type AuthContext, type PublicUser } from './types.ts';

export interface AuthServiceOptions {
  idleTimeoutMs: number;
  absoluteTimeoutMs: number;
  lockoutThreshold: number;
  lockoutDurationMs: number;
}

export const DEFAULT_AUTH_OPTIONS: AuthServiceOptions = {
  idleTimeoutMs: 60 * 60 * 1000,
  absoluteTimeoutMs: 12 * 60 * 60 * 1000,
  lockoutThreshold: 5,
  lockoutDurationMs: 15 * 60 * 1000,
};

export interface LoginSuccess {
  user: PublicUser;
  sessionToken: string;
  csrfToken: string;
  maxAgeSeconds: number;
}

interface UserRow {
  id: string;
  organization_id: string;
  email: string;
  display_name: string;
  role: string;
  password_hash: string;
  is_active: number;
  failed_login_count: number;
  locked_until: string | null;
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function shortEmailFingerprint(email: string): string {
  return createHash('sha256').update(email).digest('hex').slice(0, 16);
}

export class AuthService {
  private readonly db: DatabaseSync;
  private readonly audit: AuditService;
  private readonly options: AuthServiceOptions;

  constructor(
    db: DatabaseSync,
    audit: AuditService,
    options: Partial<AuthServiceOptions> = {},
  ) {
    this.db = db;
    this.audit = audit;
    this.options = { ...DEFAULT_AUTH_OPTIONS, ...options };
  }

  get maxAgeSeconds(): number {
    return Math.floor(this.options.absoluteTimeoutMs / 1000);
  }

  /**
   * Tente une connexion. Retourne null pour TOUT échec (compte inconnu, mot de passe erroné, compte
   * verrouillé ou désactivé) afin que la réponse HTTP reste identique dans tous les cas.
   */
  async login(
    rawEmail: unknown,
    rawPassword: unknown,
    context: { ip: string },
  ): Promise<LoginSuccess | null> {
    const email = typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';
    const password = typeof rawPassword === 'string' ? rawPassword : '';

    const wellFormed =
      isPlausibleEmail(email) && password.length > 0 && password.length <= 1024;

    const user = wellFormed
      ? (this.db
          .prepare(
            `SELECT id, organization_id, email, display_name, role, password_hash, is_active,
                    failed_login_count, locked_until
             FROM users WHERE lower(email) = ?`,
          )
          .get(email) as UserRow | undefined)
      : undefined;

    // Temps de vérification équivalent pour tous les cas (anti-énumération).
    const hashToCheck = user?.password_hash ?? (await getDummyHash());
    const passwordOk = wellFormed
      ? await verifyPassword(hashToCheck, password)
      : false;

    const now = new Date();

    if (!user || !isUserRole(user.role)) {
      this.audit.record({
        organizationId: null,
        action: 'auth.login.failure',
        resourceType: 'session',
        metadata: {
          reason: 'unknown_account_or_invalid_input',
          emailFingerprint: wellFormed ? shortEmailFingerprint(email) : null,
          ip: context.ip,
        },
      });
      return null;
    }

    const lockedUntilMs = user.locked_until ? Date.parse(user.locked_until) : 0;
    if (user.is_active !== 1 || lockedUntilMs > now.getTime()) {
      this.audit.record({
        organizationId: user.organization_id,
        actorUserId: user.id,
        action: 'auth.login.failure',
        resourceType: 'session',
        metadata: {
          reason: user.is_active !== 1 ? 'account_disabled' : 'account_locked',
          ip: context.ip,
        },
      });
      return null;
    }

    if (!passwordOk) {
      const failures = user.failed_login_count + 1;
      const lockNow = failures >= this.options.lockoutThreshold;
      this.db
        .prepare(
          'UPDATE users SET failed_login_count = ?, locked_until = ? WHERE id = ?',
        )
        .run(
          lockNow ? 0 : failures,
          lockNow
            ? new Date(now.getTime() + this.options.lockoutDurationMs).toISOString()
            : null,
          user.id,
        );
      this.audit.record({
        organizationId: user.organization_id,
        actorUserId: user.id,
        action: lockNow ? 'auth.account.locked' : 'auth.login.failure',
        resourceType: 'session',
        metadata: { reason: 'invalid_password', ip: context.ip },
      });
      return null;
    }

    this.db
      .prepare(
        'UPDATE users SET failed_login_count = 0, locked_until = NULL, last_login_at = ? WHERE id = ?',
      )
      .run(now.toISOString(), user.id);

    const session = this.createSession(user.id, user.organization_id, now);

    this.audit.record({
      organizationId: user.organization_id,
      actorUserId: user.id,
      action: 'auth.login.success',
      resourceType: 'session',
      resourceId: session.sessionId,
      metadata: { ip: context.ip },
    });

    return {
      user: {
        id: user.id,
        organizationId: user.organization_id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
      },
      sessionToken: session.token,
      csrfToken: session.csrfToken,
      maxAgeSeconds: this.maxAgeSeconds,
    };
  }

  private createSession(userId: string, organizationId: string, now: Date) {
    const token = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(32).toString('base64url');
    const sessionId = `ses-${randomUUID()}`;
    const expiresAt = new Date(now.getTime() + this.options.absoluteTimeoutMs);

    this.db
      .prepare(
        `INSERT INTO sessions (id, organization_id, user_id, token_hash, expires_at, created_at, csrf_token, last_seen_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        sessionId,
        organizationId,
        userId,
        hashSessionToken(token),
        expiresAt.toISOString(),
        now.toISOString(),
        csrfToken,
        now.toISOString(),
      );

    return { sessionId, token, csrfToken };
  }

  /** Retourne le contexte authentifié, ou null si la session est absente, expirée ou inactive. */
  resolveSession(token: string): AuthContext | null {
    if (!token || token.length > 256) return null;

    const row = this.db
      .prepare(
        `SELECT s.id AS session_id, s.expires_at, s.last_seen_at, s.csrf_token,
                u.id AS user_id, u.organization_id, u.email, u.display_name, u.role, u.is_active
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?`,
      )
      .get(hashSessionToken(token)) as
      | {
          session_id: string;
          expires_at: string;
          last_seen_at: string;
          csrf_token: string;
          user_id: string;
          organization_id: string;
          email: string;
          display_name: string;
          role: string;
          is_active: number;
        }
      | undefined;

    if (!row) return null;

    const nowMs = Date.now();
    const expired =
      Date.parse(row.expires_at) <= nowMs ||
      nowMs - Date.parse(row.last_seen_at) > this.options.idleTimeoutMs;

    if (expired || row.is_active !== 1 || !isUserRole(row.role)) {
      this.destroySession(row.session_id);
      return null;
    }

    // Écriture limitée à une fois par minute pour éviter une écriture SQLite à chaque requête.
    if (nowMs - Date.parse(row.last_seen_at) > 60_000) {
      this.db
        .prepare('UPDATE sessions SET last_seen_at = ? WHERE id = ?')
        .run(new Date(nowMs).toISOString(), row.session_id);
    }

    return {
      userId: row.user_id,
      organizationId: row.organization_id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      sessionId: row.session_id,
      csrfToken: row.csrf_token,
    };
  }

  destroySession(sessionId: string): void {
    this.db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
  }

  destroySessionByToken(token: string): void {
    this.db
      .prepare('DELETE FROM sessions WHERE token_hash = ?')
      .run(hashSessionToken(token));
  }

  purgeExpiredSessions(): number {
    const result = this.db
      .prepare('DELETE FROM sessions WHERE expires_at <= ?')
      .run(new Date().toISOString());
    return Number(result.changes);
  }
}
