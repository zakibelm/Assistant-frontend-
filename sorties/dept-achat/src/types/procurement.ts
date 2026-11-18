export type NavSectionId =
  | 'dashboard'
  | 'orchestrator'
  | 'communications'
  | 'orders'
  | 'suppliers'
  | 'inventory'
  | 'kanban'
  | 'calendar'
  | 'analytics'
  | 'settings';

export type PriorityLevel = 'high' | 'medium' | 'low';

export type AgentId =
  | 'reach'
  | 'rag_documents'
  | 'normalisation'
  | 'comparateur'
  | 'analyse'
  | 'planification'
  | 'recommandations'
  | 'commandes'
  | 'communication';

export type AgentStatus =
  | 'disponible'
  | 'desactive'
  | 'non_connecte'
  | 'en_cours'
  | 'termine'
  | 'erreur'
  | 'bloque_permission'
  | 'en_attente_validation';

export const AGENT_STATUS_LABELS: Record<AgentStatus, string> = {
  disponible: 'Disponible',
  desactive: 'Désactivé',
  non_connecte: 'Non connecté',
  en_cours: 'En cours',
  termine: 'Terminé',
  erreur: 'Erreur',
  bloque_permission: 'Bloqué par permission',
  en_attente_validation: 'En attente de validation',
};

export type AiRoutingBackend =
  | 'omniroute_openrouter'
  | 'local_private_engine'
  | 'unconnected';

export interface OrganizationFormattingConfig {
  locale: 'fr-CA';
  timeZone: string;
  currency: string;
}

export const DEFAULT_ORGANIZATION_FORMATTING: OrganizationFormattingConfig = {
  locale: 'fr-CA',
  timeZone: 'America/Toronto',
  currency: 'CAD',
};

export interface AgentDefinition {
  id: AgentId;
  name: string;
  subtitle: string;
  description: string;
  dataScope: 'public_sourcing' | 'common_and_local_rag' | 'procurement_workflow';
  humanValidationRequired: boolean;
  connectedPages: NavSectionId[];
  executionStatus: AgentStatus;
}

export interface NavigationItem {
  id: NavSectionId;
  label: string;
  shortLabel: string;
  statusText: string;
  plannedScope: string;
  plannedAgents: AgentId[];
  notes: string[];
}

export interface OrchestratorRequestPayload {
  conversationId: string;
  message: string;
  eligibleAgentIds: AgentId[];
  excludedAgentIds: AgentId[];
  createdAt: string;
  contextPage: NavSectionId;
}

export type ExecutionStatus =
  | 'idle'
  | 'loading'
  | 'unavailable'
  | 'error'
  | 'awaiting_human_validation'
  | 'completed';

export interface EvidenceItem {
  id: string;
  sourceLabel: string;
  origin: 'common_rag' | 'local_private_rag' | 'supplier_quote' | 'erp_sqlite';
  excerpt: string;
}

export interface ProposedAction {
  id: string;
  type:
    | 'send_email'
    | 'send_acknowledgement'
    | 'send_reminder'
    | 'create_purchase_order'
    | 'request_approval';
  summary: string;
  requiresHumanValidation: true;
  targetDepartmentOrVendor?: string;
}

export interface HumanValidationGate {
  required: boolean;
  reason: string;
  approverRole: string;
  bypassAllowed: false;
}

export interface OrchestratorErrorState {
  code:
    | 'BACKEND_UNCONNECTED'
    | 'PERMISSION_DENIED'
    | 'INVALID_INPUT'
    | 'PROVIDER_UNAVAILABLE'
    | 'RATE_LIMIT_EXCEEDED';
  message: string;
}

export interface OrchestratorResponseContract {
  requestId: string;
  status: ExecutionStatus;
  routingBackend: AiRoutingBackend;
  executedAgentIds: AgentId[];
  agentStatuses: Partial<Record<AgentId, AgentStatus>>;
  evidence: EvidenceItem[];
  proposedActions: ProposedAction[];
  humanValidation: HumanValidationGate;
  notice: string;
  error?: OrchestratorErrorState;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'system';
  content: string;
  createdAt: string;
  eligibleAgentIds: AgentId[];
  excludedAgentIds?: AgentId[];
  status: ExecutionStatus;
  error?: OrchestratorErrorState;
}

export interface ConversationThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface PersistedConversationsEnvelope {
  schemaVersion: 1;
  storageScope: 'browser_local_prototype_only';
  activeThreadId: string;
  threads: ConversationThread[];
}

export interface OrchestratorTransport {
  readonly mode: AiRoutingBackend;
  submitRequest(
    payload: OrchestratorRequestPayload,
  ): Promise<OrchestratorResponseContract>;
}

/**
 * Contrats préparés pour la future intégration SQLite / API (Lot B+, non implémentés ici).
 */
export interface OrganizationContextContract {
  organizationId: string;
  userId: string;
  role: string;
  formatting: OrganizationFormattingConfig;
}

export interface AgentControlPolicyContract {
  organizationId: string;
  agentId: AgentId;
  allowedByServerPolicy: boolean;
  requiresHumanApproval: boolean;
  preferredBackend: Exclude<AiRoutingBackend, 'unconnected'>;
}

export interface ApiConversationRepositoryContract {
  listThreads(organizationId: string, userId: string): Promise<ConversationThread[]>;
  getThread(organizationId: string, threadId: string): Promise<ConversationThread | null>;
  saveMessage(organizationId: string, threadId: string, message: ChatMessage): Promise<void>;
  deleteThread(organizationId: string, threadId: string): Promise<void>;
}
