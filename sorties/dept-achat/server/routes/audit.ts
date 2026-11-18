import { Router } from 'express';
import type { AuditService } from '../auth/audit.ts';
import type { AuthGuards } from '../auth/middleware.ts';

/** Journal d'audit de l'organisation de l'administrateur connecté (jamais d'autres organisations). */
export function createAuditRouter(
  audit: AuditService,
  guards: AuthGuards,
): Router {
  const router = Router();

  router.get('/audit-logs', guards.requireRole('admin'), (req, res) => {
    const limit = Number.parseInt(String(req.query.limit ?? '100'), 10);
    res.status(200).json({
      logs: audit.listForOrganization(
        req.auth!.organizationId,
        Number.isFinite(limit) ? limit : 100,
      ),
    });
  });

  return router;
}
