# Validation du Lot A / Lot A.1 — Dept achat

## Tests automatisés (Vitest + React Testing Library)

Fichier : `src/test/lotA1.test.tsx` (`npm test` -> `vitest run`).

Scénarios couverts :

1. Navigation entre les 10 pages métier avec affichage d'états honnêtes.
2. Conservation de la conversation lors d'un changement de page et retour sur l'orchestrateur.
3. Persistance locale versionnée (`dept_achat.conversations.v1`), restauration après remontage complet, séparation de fils par identifiant et suppression explicite de l'historique local.
4. Ouverture et fermeture indépendantes des deux sidebars.
5. Application de `inert` et `aria-hidden="true"` sur les volets fermés, gestion du tiroir mobile (`role="dialog"`) et retour du focus sur le bouton d'ouverture.
6. Conservation des agents cochés après fermeture et réouverture du volet droit.
7. Exclusion stricte des agents décochés dans `eligibleAgentIds` et présence dans `excludedAgentIds` lors de l'appel à `OrchestratorTransport.submitRequest`.
8. Impossibilité de produire une fausse réponse IA ou de simuler `En cours` / `Terminé`.
9. Gestion des erreurs de saisie vide et d'indisponibilité du transport backend.

## Vérifications complémentaires requises

- `npm ci` (cohérence `package.json` / `package-lock.json`).
- `npm run lint` (`tsc --noEmit`).
- `npm run build` (`vite build`).
- Inspection statique anti-SDK et anti-clés Gemini.
- Tests navigateur Playwright sur formats ordinateur (`1440×900`), tablette (`768×1024`) et mobile (`390×844`).
