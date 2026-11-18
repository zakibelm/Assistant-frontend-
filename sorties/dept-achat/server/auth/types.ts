export const USER_ROLES = ['admin', 'buyer', 'viewer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

/** Contexte d'authentification attaché à la requête par le middleware de session. */
export interface AuthContext {
  userId: string;
  organizationId: string;
  email: string;
  displayName: string;
  role: UserRole;
  sessionId: string;
  csrfToken: string;
}

export interface PublicUser {
  id: string;
  organizationId: string;
  email: string;
  displayName: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}
