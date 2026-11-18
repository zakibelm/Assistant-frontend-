import { ALL_AGENT_IDS } from '../../src/data/agents.ts';
import { NAVIGATION_ITEMS } from '../../src/data/navigation.ts';
import type {
  AgentId,
  NavSectionId,
  OrchestratorRequestPayload,
} from '../../src/types/procurement.ts';

const VALID_AGENT_SET = new Set<string>(ALL_AGENT_IDS);
const VALID_NAV_SET = new Set<string>(NAVIGATION_ITEMS.map((item) => item.id));

export interface ValidationSuccess {
  ok: true;
  data: OrchestratorRequestPayload;
}

export interface ValidationFailure {
  ok: false;
  message: string;
}

export type OrchestratorValidationResult = ValidationSuccess | ValidationFailure;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseAgentArray(
  value: unknown,
  fieldName: string,
): { ok: true; ids: AgentId[] } | { ok: false; message: string } {
  if (!Array.isArray(value)) {
    return {
      ok: false,
      message: `Le champ « ${fieldName} » doit être un tableau d’identifiants d’agents.`,
    };
  }

  const seen = new Set<AgentId>();
  for (const item of value) {
    if (typeof item !== 'string' || !VALID_AGENT_SET.has(item)) {
      return {
        ok: false,
        message: `Identifiant d’agent invalide dans « ${fieldName} » : ${String(item)}.`,
      };
    }
    seen.add(item as AgentId);
  }

  return { ok: true, ids: Array.from(seen) };
}

export function validateOrchestratorRequest(
  body: unknown,
): OrchestratorValidationResult {
  if (!isRecord(body)) {
    return {
      ok: false,
      message: 'Le corps de la requête doit être un objet JSON valide.',
    };
  }

  const rawConversationId = body.conversationId;
  if (
    typeof rawConversationId !== 'string' ||
    rawConversationId.trim().length === 0 ||
    rawConversationId.trim().length > 120
  ) {
    return {
      ok: false,
      message:
        'Le champ « conversationId » est obligatoire (1 à 120 caractères).',
    };
  }

  const rawMessage = body.message;
  if (typeof rawMessage !== 'string') {
    return {
      ok: false,
      message: 'Le champ « message » doit être une chaîne de caractères.',
    };
  }

  const trimmedMessage = rawMessage.trim();
  if (trimmedMessage.length === 0 || trimmedMessage.length > 8000) {
    return {
      ok: false,
      message:
        'Le champ « message » doit contenir entre 1 et 8 000 caractères non vides.',
    };
  }

  const parsedEligible = parseAgentArray(
    body.eligibleAgentIds,
    'eligibleAgentIds',
  );
  if (!parsedEligible.ok) {
    return parsedEligible;
  }

  const parsedExcluded =
    body.excludedAgentIds === undefined
      ? ({ ok: true, ids: [] as AgentId[] } as const)
      : parseAgentArray(body.excludedAgentIds, 'excludedAgentIds');
  if (!parsedExcluded.ok) {
    return parsedExcluded;
  }

  const eligibleSet = new Set(parsedEligible.ids);
  for (const excludedId of parsedExcluded.ids) {
    if (eligibleSet.has(excludedId)) {
      return {
        ok: false,
        message: `L’agent « ${excludedId} » ne peut pas être simultanément éligible et exclu.`,
      };
    }
  }

  const rawContextPage = body.contextPage ?? 'orchestrator';
  if (typeof rawContextPage !== 'string' || !VALID_NAV_SET.has(rawContextPage)) {
    return {
      ok: false,
      message: `La page de contexte « ${String(rawContextPage)} » est invalide.`,
    };
  }

  const rawCreatedAt = body.createdAt;
  const createdAt =
    typeof rawCreatedAt === 'string' && !Number.isNaN(Date.parse(rawCreatedAt))
      ? rawCreatedAt
      : new Date().toISOString();

  // Côté serveur, la liste d'exclusion autoritaire est recalculée à partir de tous les agents non éligibles.
  const authoritativeExcluded = ALL_AGENT_IDS.filter(
    (id) => !eligibleSet.has(id),
  );

  return {
    ok: true,
    data: {
      conversationId: rawConversationId.trim(),
      message: trimmedMessage,
      eligibleAgentIds: parsedEligible.ids,
      excludedAgentIds: authoritativeExcluded,
      createdAt,
      contextPage: rawContextPage as NavSectionId,
    },
  };
}
