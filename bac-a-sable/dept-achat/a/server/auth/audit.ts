import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export interface AuditEvent {
  organizationId: string | null;
  actorUserId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  /** Ne jamais y placer de mot de passe, de hachage, de jeton de session ou de jeton CSRF. */
  metadata?: Record<string, string | number | boolean | null>;
}

export interface AuditLogRecord {
  id: string;
  organizationId: string | null;
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export class AuditService {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  record(event: AuditEvent): void {
    try {
      this.db
        .prepare(
          `INSERT INTO audit_logs
            (id, organization_id, actor_user_id, action, resource_type, resource_id, metadata_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          randomUUID(),
          event.organizationId,
          event.actorUserId ?? null,
          event.action,
          event.resourceType,
          event.resourceId ?? null,
          JSON.stringify(event.metadata ?? {}),
          new Date().toISOString(),
        );
    } catch (error) {
      // Le journal ne doit jamais faire échouer la requête, mais l'échec est visible côté serveur.
      console.error('[dept-achat] Échec d’écriture du journal d’audit :', error);
    }
  }

  listForOrganization(organizationId: string, limit = 100): AuditLogRecord[] {
    const safeLimit = Math.min(Math.max(Math.trunc(limit) || 100, 1), 500);
    const rows = this.db
      .prepare(
        `SELECT id, organization_id, actor_user_id, action, resource_type, resource_id, metadata_json, created_at
         FROM audit_logs WHERE organization_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?`,
      )
      .all(organizationId, safeLimit) as Array<{
      id: string;
      organization_id: string | null;
      actor_user_id: string | null;
      action: string;
      resource_type: string;
      resource_id: string | null;
      metadata_json: string;
      created_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      organizationId: row.organization_id,
      actorUserId: row.actor_user_id,
      action: row.action,
      resourceType: row.resource_type,
      resourceId: row.resource_id,
      metadata: JSON.parse(row.metadata_json) as Record<string, unknown>,
      createdAt: row.created_at,
    }));
  }
}
