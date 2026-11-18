import { apiFetch } from './authClient';
import { ALL_AGENT_IDS } from '../data/agents';
import type {
  AgentId,
  AgentStatus,
  OrchestratorRequestPayload,
  OrchestratorResponseContract,
  OrchestratorTransport,
} from '../types/procurement';

/**
 * Transport hors-ligne / tests unitaires Lot A.1 :
 * Aucun appel LLM, aucune simulation de réponse d'agent et aucun SDK Gemini.
 */
export class UnconnectedOrchestratorTransport implements OrchestratorTransport {
  public readonly mode = 'unconnected' as const;

  public async submitRequest(
    payload: OrchestratorRequestPayload,
  ): Promise<OrchestratorResponseContract> {
    const allowedSet = new Set(payload.eligibleAgentIds);
    const agentStatuses: Partial<Record<AgentId, AgentStatus>> = {};

    for (const id of ALL_AGENT_IDS) {
      agentStatuses[id] = allowedSet.has(id) ? 'non_connecte' : 'desactive';
    }

    if (!payload.message.trim()) {
      return {
        requestId: `local-${Date.now()}`,
        status: 'error',
        routingBackend: this.mode,
        executedAgentIds: [],
        agentStatuses,
        evidence: [],
        proposedActions: [],
        humanValidation: {
          required: true,
          reason: 'Validation humaine obligatoire avant toute exécution ou envoi.',
          approverRole: 'Responsable Achats / Approbateur habilité',
          bypassAllowed: false,
        },
        notice: 'Le message ne peut pas être vide.',
        error: {
          code: 'INVALID_INPUT',
          message: 'Veuillez saisir une demande avant de l’enregistrer.',
        },
      };
    }

    await new Promise((resolve) => window.setTimeout(resolve, 60));

    return {
      requestId: `local-${Date.now()}`,
      status: 'unavailable',
      routingBackend: this.mode,
      executedAgentIds: [],
      agentStatuses,
      evidence: [],
      proposedActions: [],
      humanValidation: {
        required: true,
        reason:
          'Les restrictions de sécurité, permissions et validations humaines seront appliquées côté serveur.',
        approverRole: 'Approbateur habilité',
        bypassAllowed: false,
      },
      notice:
        'Votre demande est enregistrée localement dans ce navigateur. L’orchestrateur IA serveur n’est pas encore connecté.',
      error: {
        code: 'BACKEND_UNCONNECTED',
        message:
          'Prototype frontend uniquement : aucun serveur, aucun appel OmniRoute/OpenRouter et aucun moteur local n’ont été exécutés.',
      },
    };
  }
}

/**
 * Transport HTTP réel vers le serveur Express (Lot B1+).
 * Appelle POST /api/orchestrator/requests sur la même origine (ou baseUrl configurée).
 */
export class ApiOrchestratorTransport implements OrchestratorTransport {
  public readonly mode = 'unconnected' as const;
  private readonly baseUrl: string;
  private readonly fetchImpl?: typeof fetch;

  constructor(baseUrl = '', fetchImpl?: typeof fetch) {
    this.baseUrl = baseUrl;
    this.fetchImpl = fetchImpl;
  }

  public async submitRequest(
    payload: OrchestratorRequestPayload,
  ): Promise<OrchestratorResponseContract> {
    const response = await apiFetch(`${this.baseUrl}/api/orchestrator/requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    }, this.fetchImpl);

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      throw new Error(
        `Réponse serveur inattendue (${response.status}) sans contenu JSON.`,
      );
    }

    const body = (await response.json()) as OrchestratorResponseContract & {
      error?: { message?: string };
    };
    if (response.status === 401) {
      throw new Error('Session expirée. Reconnectez-vous.');
    }
    if (response.status === 403 && typeof body?.notice !== 'string') {
      throw new Error(body?.error?.message ?? 'Action non autorisée pour votre rôle.');
    }
    if (!body || typeof body.notice !== 'string' || typeof body.status !== 'string') {
      throw new Error('Contrat de réponse orchestrateur invalide.');
    }

    return body;
  }
}

export const lotAOrchestratorTransport: OrchestratorTransport =
  new UnconnectedOrchestratorTransport();

export const apiOrchestratorTransport: OrchestratorTransport =
  new ApiOrchestratorTransport();

export function createDefaultOrchestratorTransport(): OrchestratorTransport {
  if (import.meta.env.MODE === 'test') {
    return lotAOrchestratorTransport;
  }
  return apiOrchestratorTransport;
}
