# Architecture Frontend — Dept achat (Lot A.1)

## Structure des modules

- `src/App.tsx` : coquille principale V35 portant l'état global des conversations (`PersistedConversationsEnvelope`), l'ouverture/fermeture indépendante des deux volets, la sélection persistante des agents et les références de retour de focus (`leftToggleRef`, `rightToggleRef`).
- `src/components/LeftSidebar.tsx` : navigation latérale gauche bleu nuit / violet foncé, rétractable sur ordinateur (`inert` + `aria-hidden` lorsqu'elle est fermée) et en tiroir modal (`role="dialog"`, `aria-modal="true"`, fermeture `Escape`) sur tablette et mobile.
- `src/components/AgentsSidebar.tsx` : volet droit des 9 agents spécialisés, rétractable indépendamment sans perte des cases cochées, avec affichage explicite des statuts typés (`Non connecté` / `Désactivé`).
- `src/components/TopHeader.tsx` : barre supérieure conservant les boutons de commande indépendants des volets et leurs références de focus.
- `src/pages/OrchestratorPage.tsx` : interface conversationnelle centrale adaptative (`100dvh` avec repli `100vh`) incluant l'historique par fil, le changement de conversation locale, l'effacement explicite et l'avertissement sur la portée prototype du stockage navigateur.
- `src/pages/ModulePlaceholderPage.tsx` : vue honnête pour les 9 pages métier non encore connectées au backend.
- `src/services/conversationStorage.ts` : persistance locale versionnée (`dept_achat.conversations.v1`) avec validation de schéma et formatage `fr-CA`.

## Règles d'accessibilité et responsive

1. Tout panneau fermé sur ordinateur reçoit `inert` et `aria-hidden="true"` afin d'empêcher la navigation clavier vers des contrôles invisibles.
2. Sur mobile/tablette (`< 1024px`), les volets s'ouvrent sous forme de tiroirs modaux et restituent le focus au bouton d'ouverture lors de la fermeture (bouton croix, clic sur l'arrière-plan ou touche `Escape`).
3. Les hauteurs utilisent `.v35-viewport-shell` (`100dvh` avec repli `100vh`) et `.v35-orchestrator-height` (`calc(100dvh - 4rem)` avec repli `calc(100vh - 4rem)`) pour préserver l'accès au champ de saisie et au bouton d'envoi.

## Audit `metadata.json`

Le fichier `metadata.json` contient `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]`. L'inspection statique du workspace et de `package.json` confirme qu'il s'agit strictement d'une déclaration plateforme Google AI Studio qui ne déclenche ni dépendance `@google/genai`, ni appel API Gemini dans `Dept achat`.
