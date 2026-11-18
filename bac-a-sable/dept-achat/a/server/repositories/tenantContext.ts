import type { AuthContext } from '../auth/types.ts';

/**
 * Contexte multi-entreprise imposé côté serveur à tous les dépôts.
 * Depuis B3, l'organisation provient EXCLUSIVEMENT de la session authentifiée : jamais d'un champ
 * du corps JSON, d'un en-tête ou d'une organisation par défaut.
 */
export interface TenantContext {
  organizationId: string;
  actorUserId?: string;
}

export function tenantFromAuth(auth: AuthContext): TenantContext {
  return {
    organizationId: auth.organizationId,
    actorUserId: auth.userId,
  };
}
