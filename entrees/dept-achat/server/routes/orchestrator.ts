import { randomUUID } from 'node:crypto';
import { Router, type RequestHandler } from 'express';
import { ALL_AGENT_IDS, SPECIALIZED_AGENTS } from '../../src/data/agents.ts';
import type {
  AgentId,
  AgentStatus,
  OrchestratorResponseContract,
} from '../../src/types/procurement.ts';
import type { AuthGuards } from '../auth/middleware.ts';
import { loadServerConfig } from '../config/env.ts';
import { validateOrchestratorRequest } from '../validation/orchestratorSchema.ts';

export interface OrchestratorRouterOptions {
  guards: AuthGuards;
  orchestratorRateLimiter?: RequestHandler;
  capabilitiesRateLimiter?: RequestHandler;
}

export function createOrchestratorRouter(
  options: OrchestratorRouterOptions,
): Router {
  const router = Router();

  const capabilitiesMiddlewares: RequestHandler[] = [];
  if (options.capabilitiesRateLimiter) {
    capabilitiesMiddlewares.push(options.capabilitiesRateLimiter);
  }

  const requestMiddlewares: RequestHandler[] = [];
  if (options.orchestratorRateLimiter) {
    requestMiddlewares.push(options.orchestratorRateLimiter);
  }

  router.get(
    '/orchestrator/capabilities',
    ...capabilitiesMiddlewares,
    (_req, res) => {
      const config = loadServerConfig();

      res.status(200).json({
        service: 'dept-achat-orchestrator',
        subLot: 'B3',
        patchLevel: 'B3.0',
        mode: 'unconnected',
        sqlitePersistenceEnabled: false,
        humanValidationPolicy: {
          required: true,
          bypassAllowed: false,
          approverRole: 'Responsable Achats / Approbateur habilité',
        },
        providers: config.providers,
        geminiRuntimePresent: false,
        agents: SPECIALIZED_AGENTS.map((agent) => ({
          id: agent.id,
          name: agent.name,
          subtitle: agent.subtitle,
          dataScope: agent.dataScope,
          humanValidationRequired: agent.humanValidationRequired,
          executionStatus: agent.executionStatus,
        })),
      });
    },
  );

  router.post(
    '/orchestrator/requests',
    ...requestMiddlewares,
    options.guards.requireRole('admin', 'buyer'),
    (req, res) => {
      const validation = validateOrchestratorRequest(req.body);
      const requestId = `srv-${randomUUID()}`;

      if (!validation.ok) {
        const invalidResponse: OrchestratorResponseContract = {
          requestId,
          status: 'error',
          routingBackend: 'unconnected',
          executedAgentIds: [],
          agentStatuses: {},
          evidence: [],
          proposedActions: [],
          humanValidation: {
            required: true,
            reason:
              'Validation humaine et validation des entrées obligatoires côté serveur.',
            approverRole: 'Responsable Achats / Approbateur habilité',
            bypassAllowed: false,
          },
          notice: 'Requête refusée par la validation serveur.',
          error: {
            code: 'INVALID_INPUT',
            message: validation.message,
          },
        };

        res.status(400).json(invalidResponse);
        return;
      }

      const eligibleSet = new Set<AgentId>(validation.data.eligibleAgentIds);
      const agentStatuses: Partial<Record<AgentId, AgentStatus>> = {};

      for (const id of ALL_AGENT_IDS) {
        agentStatuses[id] = eligibleSet.has(id) ? 'non_connecte' : 'desactive';
      }

      const config = loadServerConfig();
      const anyProviderConfigured =
        config.providers.omnirouteConfigured ||
        config.providers.openrouterConfigured ||
        config.providers.localLlmConfigured;

      const responsePayload: OrchestratorResponseContract = {
        requestId,
        status: 'unavailable',
        routingBackend: 'unconnected',
        executedAgentIds: [],
        agentStatuses,
        evidence: [],
        proposedActions: [],
        humanValidation: {
          required: true,
          reason:
            'Les restrictions RBAC, le cloisonnement multi-entreprise et la validation humaine sont imposés côté serveur.',
          approverRole: 'Responsable Achats / Approbateur habilité',
          bypassAllowed: false,
        },
        notice:
          'Votre demande a été reçue et validée par l’API serveur (sous-lot B1), mais la persistance SQLite et le moteur d’orchestration (OmniRoute / OpenRouter / moteur local) ne sont pas encore activés (prévus en B2–B5).',
        error: {
          code: anyProviderConfigured
            ? 'BACKEND_UNCONNECTED'
            : 'PROVIDER_UNAVAILABLE',
          message: anyProviderConfigured
            ? 'Des variables fournisseur sont présentes, mais le routage orchestrateur serveur et SQLite ne sont pas encore activés dans le sous-lot B1.'
            : 'Sous-lot B1 actif : contrat API validé sans appel LLM, sans simulation d’agent et sans base SQLite connectée.',
        },
      };

      res.status(503).json(responsePayload);
    },
  );

  return router;
}
