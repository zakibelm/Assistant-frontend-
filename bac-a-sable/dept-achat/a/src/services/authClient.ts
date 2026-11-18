export type UserRole = 'admin' | 'buyer' | 'viewer';

export interface AuthUser {
  id: string;
  organizationId: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrateur',
  buyer: 'Acheteur',
  viewer: 'Lecteur',
};

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Le jeton CSRF reste en mémoire (jamais dans localStorage) ; il est redemandé via /api/auth/me.
let csrfToken = '';
let unauthorizedHandler: (() => void) | null = null;

export function setCsrfToken(token: string): void {
  csrfToken = token;
}

export function getCsrfToken(): string {
  return csrfToken;
}

export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/**
 * fetch pour l'API protégée : envoie le cookie de session, ajoute le jeton CSRF aux méthodes
 * modifiantes et signale toute réponse 401 (session expirée) à l'application.
 */
export async function apiFetch(
  input: string,
  init: RequestInit = {},
  fetchImpl: typeof fetch = (...args) => globalThis.fetch(...args),
): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (UNSAFE_METHODS.has(method) && csrfToken) {
    headers.set('X-CSRF-Token', csrfToken);
  }

  const response = await fetchImpl(input, {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  if (response.status === 401) {
    unauthorizedHandler?.();
  }
  return response;
}

interface SessionPayload {
  user: AuthUser;
  csrfToken: string;
}

export async function fetchCurrentUser(baseUrl = ''): Promise<AuthUser | null> {
  const response = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(`Erreur serveur (${response.status}) lors de la vérification de la session.`);
  }
  const payload = (await response.json()) as SessionPayload;
  setCsrfToken(payload.csrfToken);
  return payload.user;
}

export type LoginResult =
  | { ok: true; user: AuthUser }
  | { ok: false; message: string };

export async function loginRequest(
  email: string,
  password: string,
  baseUrl = '',
): Promise<LoginResult> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ email, password }),
    });
  } catch {
    return { ok: false, message: 'Serveur injoignable. Vérifiez votre connexion.' };
  }

  if (response.status === 429) {
    return {
      ok: false,
      message: 'Trop de tentatives. Patientez quelques minutes avant de réessayer.',
    };
  }
  if (!response.ok) {
    return { ok: false, message: 'Identifiants invalides.' };
  }

  const payload = (await response.json()) as SessionPayload;
  setCsrfToken(payload.csrfToken);
  return { ok: true, user: payload.user };
}

export async function logoutRequest(baseUrl = ''): Promise<void> {
  try {
    await apiFetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
    });
  } finally {
    setCsrfToken('');
  }
}
