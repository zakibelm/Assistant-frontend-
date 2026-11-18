import type { NavigationItem } from '../types/procurement';

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Tableau de bord',
    shortLabel: 'Tableau de bord',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Centralisera uniquement les priorités, demandes, alertes, approbations en attente et indicateurs calculés à partir de la base réelle.',
    plannedAgents: ['analyse', 'planification', 'recommandations'],
    notes: [
      'Aucun KPI ni graphique artificiel n’est affiché dans le Lot A.',
      'Le contrôle technique des agents est réservé à Paramètres → Administration.',
    ],
  },
  {
    id: 'orchestrator',
    label: 'Assistant IA / Orchestrateur',
    shortLabel: 'Orchestrateur',
    statusText: 'Interface Lot A active · Backend non connecté',
    plannedScope:
      'Espace conversationnel central pilotant les agents autorisés via OmniRoute / OpenRouter ou moteur privé local.',
    plannedAgents: [
      'reach',
      'rag_documents',
      'normalisation',
      'comparateur',
      'analyse',
      'planification',
      'recommandations',
      'commandes',
      'communication',
    ],
    notes: [
      'La sélection d’un agent le rend uniquement éligible dans le contexte.',
      'Les permissions backend et validations humaines auront toujours priorité.',
    ],
  },
  {
    id: 'communications',
    label: 'Demandes & Communications',
    shortLabel: 'Communications',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Réceptionnera les demandes des autres départements, leurs synthèses structurées et les projets de réponses.',
    plannedAgents: ['communication', 'rag_documents', 'normalisation'],
    notes: [
      'Toute réponse par courriel, accusé de réception ou relance exigera une validation humaine avant envoi.',
      'Aucun connecteur messagerie n’est actif durant ce Lot A.',
    ],
  },
  {
    id: 'orders',
    label: 'Achats & Commandes',
    shortLabel: 'Commandes',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Exécutera les moteurs de calcul des achats, les circuits d’approbation et le suivi des bons de commande.',
    plannedAgents: ['commandes', 'comparateur', 'analyse', 'recommandations'],
    notes: [
      'Aucune approbation ne peut être contournée par un agent IA.',
      'Persistance prévue sur SQLite dans Docker avec isolation par entreprise.',
    ],
  },
  {
    id: 'suppliers',
    label: 'Fournisseurs & Sourcing',
    shortLabel: 'Fournisseurs',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Gérera la recherche et la qualification des fournisseurs ainsi que la comparaison des offres.',
    plannedAgents: ['reach', 'rag_documents', 'comparateur'],
    notes: [
      'Appui prévu sur Agent Reach, Agent RAG / Documents et Agent Comparateur.',
      'Aucun fournisseur fictif n’est injecté avant connexion backend.',
    ],
  },
  {
    id: 'inventory',
    label: 'Stocks & Approvisionnements',
    shortLabel: 'Stocks',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Suivra les seuils de réapprovisionnement, disponibilités par département et besoins planifiés.',
    plannedAgents: ['planification', 'analyse', 'normalisation'],
    notes: [
      'Aucune donnée de stock n’est simulée dans le Lot A.',
    ],
  },
  {
    id: 'kanban',
    label: 'Kanban',
    shortLabel: 'Kanban',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Offrira une vue par colonnes des dossiers et tâches d’achat selon leurs statuts et priorités réels.',
    plannedAgents: ['planification', 'commandes'],
    notes: [
      'Partagera ultérieurement les mêmes tâches et événements que la page Calendrier.',
    ],
  },
  {
    id: 'calendar',
    label: 'Calendrier',
    shortLabel: 'Calendrier',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Affichera les échéances de commandes, jalons fournisseurs et validations programmées.',
    plannedAgents: ['planification', 'communication'],
    notes: [
      'Partagera ultérieurement la même source de tâches et événements que la vue Kanban.',
    ],
  },
  {
    id: 'analytics',
    label: 'Analyses & Rapports',
    shortLabel: 'Analyses',
    statusText: 'Module à développer · Aucune donnée connectée',
    plannedScope:
      'Produira des analyses budgétaires et rapports de performance achats exclusivement sur données vérifiées.',
    plannedAgents: ['analyse', 'comparateur', 'recommandations'],
    notes: [
      'Aucune statistique ou série chiffrée artificielle n’est générée dans ce lot.',
    ],
  },
  {
    id: 'settings',
    label: 'Paramètres',
    shortLabel: 'Paramètres',
    statusText: 'Module à développer · Administration technique prévue',
    plannedScope:
      'Regroupera la configuration de l’entreprise, les permissions, les connexions externes autorisées et la sous-section Paramètres → Administration.',
    plannedAgents: [],
    notes: [
      'Le Centre de contrôle technique des agents sera hébergé dans Paramètres → Administration (et jamais dans le Tableau de bord Achats).',
      'Prévu pour configurer OmniRoute / OpenRouter et le moteur privé local sans aucun SDK Gemini.',
    ],
  },
];
