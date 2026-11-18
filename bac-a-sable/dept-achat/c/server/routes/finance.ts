import { Router, type Request, type RequestHandler, type Response } from 'express';
import {
  type CreateFinancialTransactionInput,
  FinanceRepository,
  type TransactionKind,
  type TransactionStatus,
} from '../repositories/financeRepository.ts';
import type { AuthGuards } from '../auth/middleware.ts';
import { tenantFromAuth } from '../repositories/tenantContext.ts';

const VALID_KINDS = new Set<TransactionKind>(['revenue', 'expense']);
const VALID_STATUSES = new Set<TransactionStatus>([
  'posted',
  'approved',
  'pending',
]);
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function validateCreateTransactionBody(
  body: unknown,
):
  | { ok: true; data: CreateFinancialTransactionInput }
  | { ok: false; message: string } {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, message: 'Corps JSON invalide.' };
  }

  const record = body as Record<string, unknown>;
  const kind = record.kind;
  if (typeof kind !== 'string' || !VALID_KINDS.has(kind as TransactionKind)) {
    return {
      ok: false,
      message: 'Le type doit être « revenue » ou « expense ».',
    };
  }

  const category =
    typeof record.category === 'string' ? record.category.trim() : '';
  if (category.length < 2 || category.length > 60) {
    return {
      ok: false,
      message: 'La catégorie doit contenir entre 2 et 60 caractères.',
    };
  }

  const label = typeof record.label === 'string' ? record.label.trim() : '';
  if (label.length < 2 || label.length > 120) {
    return {
      ok: false,
      message: 'Le libellé doit contenir entre 2 et 120 caractères.',
    };
  }

  const counterparty =
    typeof record.counterparty === 'string' ? record.counterparty.trim() : '';
  if (counterparty.length < 2 || counterparty.length > 100) {
    return {
      ok: false,
      message: 'La contrepartie doit contenir entre 2 et 100 caractères.',
    };
  }

  const amountCents = record.amountCents;
  if (
    typeof amountCents !== 'number' ||
    !Number.isInteger(amountCents) ||
    amountCents <= 0 ||
    amountCents > 10_000_000_000
  ) {
    return {
      ok: false,
      message:
        'Le montant en cents doit être un entier positif valide.',
    };
  }

  const status = record.status ?? 'posted';
  if (
    typeof status !== 'string' ||
    !VALID_STATUSES.has(status as TransactionStatus)
  ) {
    return {
      ok: false,
      message: 'Statut invalide (posted, approved ou pending attendu).',
    };
  }

  const occurredOn =
    typeof record.occurredOn === 'string' ? record.occurredOn.trim() : '';
  if (!ISO_DATE_REGEX.test(occurredOn) || Number.isNaN(Date.parse(occurredOn))) {
    return {
      ok: false,
      message: 'La date doit respecter le format AAAA-MM-JJ.',
    };
  }

  return {
    ok: true,
    data: {
      kind: kind as TransactionKind,
      category,
      label,
      counterparty,
      amountCents,
      status: status as TransactionStatus,
      occurredOn,
    },
  };
}

export interface FinanceRouterOptions {
  guards: AuthGuards;
  rateLimiter?: RequestHandler;
  isProduction?: boolean;
  enableDemoFinanceMutations?: boolean;
}

export function createFinanceRouter(
  financeRepo: FinanceRepository,
  options: FinanceRouterOptions,
): Router {
  const {
    guards,
    rateLimiter,
    isProduction = false,
    enableDemoFinanceMutations = false,
  } = options;
  const allowDestructiveDemoMutations =
    !isProduction && enableDemoFinanceMutations === true;

  const router = Router();
  const limiters: RequestHandler[] = rateLimiter ? [rateLimiter] : [];

  function denyDestructiveRoute(res: Response): void {
    res.status(403).json({
      error: {
        code: isProduction
          ? 'DESTRUCTIVE_ROUTE_DISABLED_IN_PRODUCTION'
          : 'DEMO_MUTATIONS_DISABLED',
        message: isProduction
          ? 'Les routes financières destructrices sont désactivées en production avant la mise en place de l’authentification B3.'
          : 'Les actions financières destructrices sont désactivées par défaut avant l’authentification B3 (ENABLE_DEMO_FINANCE_MUTATIONS=true requis en environnement démo isolé hors production).',
      },
    });
  }

  router.get('/finance/overview', ...limiters, (req: Request, res: Response) => {
    const rawMonths = Number.parseInt(String(req.query.months ?? '6'), 10);
    const monthsWindow: 3 | 6 | 12 =
      rawMonths === 3 || rawMonths === 12 ? rawMonths : 6;
    const category =
      typeof req.query.category === 'string' && req.query.category.trim()
        ? req.query.category.trim()
        : 'all';

    const ctx = tenantFromAuth(req.auth!);
    const overview = financeRepo.getOverview(ctx, monthsWindow, category);
    res.status(200).json({
      ...overview,
      demoMutationsEnabled: allowDestructiveDemoMutations,
    });
  });

  router.post(
    '/finance/transactions',
    ...limiters,
    guards.requireRole('admin', 'buyer'),
    (req: Request, res: Response) => {
      const validation = validateCreateTransactionBody(req.body);
      if (!validation.ok) {
        res.status(400).json({
          error: {
            code: 'INVALID_INPUT',
            message: validation.message,
          },
        });
        return;
      }

      const ctx = tenantFromAuth(req.auth!);
      const created = financeRepo.createTransaction(ctx, validation.data);
      res.status(201).json({ transaction: created });
    },
  );

  router.delete(
    '/finance/transactions/:id',
    ...limiters,
    guards.requireRole('admin'),
    (req: Request, res: Response) => {
      if (!allowDestructiveDemoMutations) {
        denyDestructiveRoute(res);
        return;
      }

      const id = req.params.id?.trim();
      if (!id) {
        res.status(400).json({
          error: { code: 'INVALID_INPUT', message: 'Identifiant requis.' },
        });
        return;
      }

      const ctx = tenantFromAuth(req.auth!);
      const deleted = financeRepo.deleteTransaction(ctx, id);
      if (!deleted) {
        res.status(404).json({
          error: {
            code: 'NOT_FOUND',
            message: 'Écriture financière introuvable dans cette organisation.',
          },
        });
        return;
      }

      res.status(200).json({ deletedId: id });
    },
  );

  router.delete(
    '/finance/transactions',
    ...limiters,
    guards.requireRole('admin'),
    (req: Request, res: Response) => {
      if (!allowDestructiveDemoMutations) {
        denyDestructiveRoute(res);
        return;
      }

      const ctx = tenantFromAuth(req.auth!);
      const deletedCount = financeRepo.clearAllTransactions(ctx);
      res.status(200).json({ deletedCount });
    },
  );

  router.post(
    '/finance/demo/reset',
    ...limiters,
    guards.requireRole('admin'),
    (req: Request, res: Response) => {
      if (!allowDestructiveDemoMutations) {
        denyDestructiveRoute(res);
        return;
      }

      const ctx = tenantFromAuth(req.auth!);
      financeRepo.resetDemoTransactions(ctx);
      res.status(200).json({ reset: true });
    },
  );

  return router;
}
