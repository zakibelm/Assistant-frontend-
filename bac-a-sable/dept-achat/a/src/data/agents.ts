import type { AgentDefinition, AgentId, AgentStatus } from '../types/procurement';

export const SPECIALIZED_AGENTS: AgentDefinition[] = [
  {
    id: 'reach',
    name: 'Agent Reach',
    subtitle: 'Recherche de fournisseurs',
    description:
      'Identification et repérage de fournisseurs pertinents selon le besoin exprimé.',
    dataScope: 'public_sourcing',
    humanValidationRequired: false,
    connectedPages: ['orchestrator', 'suppliers'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'rag_documents',
    name: 'Agent RAG / Documents',
    subtitle: 'Base documentaire & RAG privé',
    description:
      'Consultation du RAG métier commun et du RAG privé local sans fuite inter-entreprises.',
    dataScope: 'common_and_local_rag',
    humanValidationRequired: false,
    connectedPages: ['orchestrator', 'communications', 'suppliers'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'normalisation',
    name: 'Agent Normalisation',
    subtitle: 'Articles, unités & références',
    description:
      'Structuration homogène des lignes de demande, unités de mesure et libellés articles.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: false,
    connectedPages: ['orchestrator', 'communications', 'inventory'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'comparateur',
    name: 'Agent Comparateur',
    subtitle: 'Comparaison des offres',
    description:
      'Mise en regard objective des devis, délais, conditions et garanties.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: false,
    connectedPages: ['orchestrator', 'suppliers', 'orders', 'analytics'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'analyse',
    name: 'Agent Analyse',
    subtitle: 'Coûts, risques & écarts',
    description:
      'Vérification de cohérence budgétaire et signalement des risques sur dossiers réels.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: false,
    connectedPages: ['orchestrator', 'dashboard', 'orders', 'inventory', 'analytics'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'planification',
    name: 'Agent Planification',
    subtitle: 'Échéances & approvisionnements',
    description:
      'Ordonnancement des jalons d’achat partagés entre Kanban et Calendrier.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: false,
    connectedPages: ['orchestrator', 'dashboard', 'inventory', 'kanban', 'calendar'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'recommandations',
    name: 'Agent Recommandations',
    subtitle: 'Pistes de décision sourcées',
    description:
      'Synthèse argumentée des options avec preuves et renvoi vers l’approbateur humain.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: true,
    connectedPages: ['orchestrator', 'dashboard', 'orders', 'analytics'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'commandes',
    name: 'Agent Commandes',
    subtitle: 'Préparation & suivi des bons',
    description:
      'Préparation des commandes dans le respect strict des circuits d’approbation.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: true,
    connectedPages: ['orchestrator', 'orders', 'kanban'],
    executionStatus: 'non_connecte',
  },
  {
    id: 'communication',
    name: 'Agent Communication',
    subtitle: 'Courriels, accusés & relances',
    description:
      'Rédaction de projets de messages soumis obligatoirement à validation humaine avant envoi.',
    dataScope: 'procurement_workflow',
    humanValidationRequired: true,
    connectedPages: ['orchestrator', 'communications', 'calendar'],
    executionStatus: 'non_connecte',
  },
];

export const ALL_AGENT_IDS: AgentId[] = SPECIALIZED_AGENTS.map((a) => a.id);

export function getAgentDisplayStatus(
  agent: AgentDefinition,
  isSelectedInContext: boolean,
): AgentStatus {
  if (!isSelectedInContext) {
    return 'desactive';
  }
  return agent.executionStatus;
}

export function buildExcludedAgentIds(selectedAgentIds: AgentId[]): AgentId[] {
  return ALL_AGENT_IDS.filter((id) => !selectedAgentIds.includes(id));
}
