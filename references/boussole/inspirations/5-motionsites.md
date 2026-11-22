# Inspiration 5 — exemples MotionSites (ambiance seulement)

- Fichiers : .claude/skills/motionsites-web-builder/examples/equilibrium.md (verre liquide), intelligence-layer.md (IA sombre, Manrope), agent-wave.md (produit d'agents). Version installée par `npm run motionsites`, © MotionSites.
- Critères : (1) NON (pages d'accueil cinématiques, pas une console de décision) ; (2) non ; (3) non. Retenus uniquement pour l'ambiance demandée par le brief (« morphism », « effet waouh »), jamais comme gabarit.
- Valeurs relevées : verre `backdrop-filter: blur(4px)` avec bordure en dégradé masqué (`::before` + mask-composite), fond vidéo en boucle ; Manrope comme police d'interface.
- Principes transposés :
  1. Le verre n'a de sens que s'il y a quelque chose DERRIÈRE : un fond vivant mais calme (ici un relief topographique en SVG, pas une vidéo), et du verre seulement sur les panneaux qui flottent (navigation, proposition), jamais sur le texte long.
  2. Bordure lumineuse fine (1 px, dégradé masqué) plutôt qu'une ombre portée floue : le relief sans la boue.

## Bilan des inspirations
Aucune des sources accessibles ne montre l'écran métier équivalent (proposition d'un agent → décision humaine signée) : 4 sources remplissent partiellement le critère 1, aucune complètement. Règle « Quand l'inspiration manque, on crée » : la direction 2 est un nouveau design, construit avec la méthode motionsites-web-builder.
