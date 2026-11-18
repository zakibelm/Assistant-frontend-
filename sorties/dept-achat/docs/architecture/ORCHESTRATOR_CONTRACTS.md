# Contrats de l'Orchestrateur et Préparation Backend — Dept achat

Les interfaces TypeScript sont définies dans `src/types/procurement.ts` et `src/services/orchestratorTransport.ts`.

## Statuts typés des agents (`AgentStatus`)

Huit états explicites sont modélisés :

- `disponible` (`Disponible`)
- `desactive` (`Désactivé`)
- `non_connecte` (`Non connecté`)
- `en_cours` (`En cours`)
- `termine` (`Terminé`)
- `erreur` (`Erreur`)
- `bloque_permission` (`Bloqué par permission`)
- `en_attente_validation` (`En attente de validation`)

Dans le Lot A.1, aucun moteur serveur n'étant connecté, les agents cochés portent le statut `non_connecte` et les agents décochés le statut `desactive`. Aucun statut `en_cours` ou `termine` n'est jamais simulé.

## Contrat de requête et sélection des agents

`OrchestratorRequestPayload` transmet explicitement :

- `conversationId` : identifiant du fil de discussion.
- `message` : texte saisi par l'utilisateur.
- `eligibleAgentIds` : liste des agents cochés localement.
- `excludedAgentIds` : liste complémentaire des agents décochés.
- `contextPage` : vue d'origine.

**Note de sécurité** : le contrôle frontend des agents décochés ne constitue pas une barrière de sécurité. Lors du développement du serveur (Lot B+), le backend devra vérifier l'identité, l'entreprise (isolation multi-tenant), les permissions RBAC (`AgentControlPolicyContract`) et les approbations humaines obligatoires (`HumanValidationGate` avec `bypassAllowed: false`).

## Préparation SQLite / API (Lot B+, non implémentée)

Les interfaces suivantes préparent l'intégration future sans démarrer le Lot B :

- `OrganizationContextContract` (`organizationId`, `userId`, `role`, `formatting` en `fr-CA` configurable).
- `AgentControlPolicyContract` (règles serveur et choix du routage `omniroute_openrouter` ou `local_private_engine`).
- `ApiConversationRepositoryContract` (persistance sécurisée par organisation et utilisateur dans SQLite/Docker).
