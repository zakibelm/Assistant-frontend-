import { randomBytes } from 'node:crypto';
import { DEFAULT_ORGANIZATION_ID } from '../../../server/db/migrations.ts';
import { createUser } from '../../../server/auth/userService.ts';
import type { DeptAchatAppInstance } from '../../../server/app.ts';
import type { UserRole } from '../../../server/auth/types.ts';

/** Mot de passe aléatoire propre à chaque exécution : aucun secret fixe dans les tests versionnés. */
export function randomPassword(): string {
  return `${randomBytes(12).toString('base64url')}-Aa1`;
}

export interface TestSession {
  email: string;
  password: string;
  cookie: string;
  csrfToken: string;
  userId: string;
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
}

export async function seedUser(
  instance: DeptAchatAppInstance,
  options: {
    email: string;
    role?: UserRole;
    organizationId?: string;
    password?: string;
  },
) {
  const password = options.password ?? randomPassword();
  const user = await createUser(instance.sqlite.db, {
    organizationId: options.organizationId ?? DEFAULT_ORGANIZATION_ID,
    email: options.email,
    displayName: options.email.split('@')[0],
    role: options.role ?? 'admin',
    password,
  });
  return { user, password };
}

export function extractSessionCookie(response: Response): string {
  const setCookie = response.headers.getSetCookie();
  const raw = setCookie.find((c) => /da_session=/.test(c)) ?? '';
  return raw.split(';')[0];
}

export async function login(
  baseUrl: string,
  email: string,
  password: string,
): Promise<TestSession> {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (response.status !== 200) {
    throw new Error(`Connexion de test refusée (${response.status}).`);
  }
  const cookie = extractSessionCookie(response);
  const body = (await response.json()) as {
    csrfToken: string;
    user: { id: string };
  };

  const session: TestSession = {
    email,
    password,
    cookie,
    csrfToken: body.csrfToken,
    userId: body.user.id,
    fetch: (url, init = {}) => {
      const headers = new Headers(init.headers);
      headers.set('Cookie', cookie);
      const method = (init.method ?? 'GET').toUpperCase();
      if (method !== 'GET' && method !== 'HEAD' && !headers.has('X-CSRF-Token')) {
        headers.set('X-CSRF-Token', body.csrfToken);
      }
      return fetch(url, { ...init, headers });
    },
  };
  return session;
}

export async function seedAndLogin(
  instance: DeptAchatAppInstance,
  baseUrl: string,
  options: { email: string; role?: UserRole; organizationId?: string },
): Promise<TestSession> {
  const { password } = await seedUser(instance, options);
  return login(baseUrl, options.email, password);
}
