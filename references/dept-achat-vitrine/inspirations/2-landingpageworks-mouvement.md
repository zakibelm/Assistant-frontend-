# Inspiration 2 : landingpageworks.com, le mouvement (`reprendre: "mouvement"`)

- **Source** : https://landingpageworks.com/ (entrée `bandeaux-landingpageworks`, moment : chargement de la page, et bandeaux qui défilent)
- **Date** : 2026-11-25
- **Outil** : skill `reanimate`, **usage 2 seulement** (spécification chiffrée, aucune reconstruction). Captures :
  - `capture.ts --trigger load --duration 4000 --fps 10` (horloge réelle : rendu logiciel lent, 3 s de page blanche, inutilisable pour les durées) ;
  - `capture.ts --trigger load --duration 2600 --fps 20 --clock virtual --track "span.w__i, p.hero__sub, div.hero__actions, p.speed"` (horloge virtuelle : images exactes) → planche `2-landingpageworks-entree.png` (une image sur trois, 0 à 2,55 s) ;
  - mesures complémentaires par Playwright : `getAnimations()`, styles calculés (`transition-*`), position du bandeau toutes les 500 ms, réaction à la molette.
  - Dossier de travail : `.reanimate/lpw/` (non versionné).
- **Accès** : réseau ouvert, aucune estimation nécessaire : les valeurs ci-dessous sont **mesurées** (déclarées par le navigateur), sauf mention « estimé ».

## Spécification chiffrée : entrée du premier écran
| Élément | Déclencheur | Départ | Fin | Durée | Retard | Courbe |
|---|---|---|---|---|---|---|
| Lignes du titre (un mot ou un groupe par masque, `overflow: hidden`) | chargement (classe ajoutée quand les polices sont prêtes) | `translateY` ≈ +102 % de la hauteur de ligne (114,6 px pour 112,2 px), opacité 1 | 0 | 1 150 ms | 0, 55, 110, 165, 220 ms (pas de **55 ms**) | `cubic-bezier(0.16, 1, 0.3, 1)` (sortie exponentielle) |
| Mot final mis en valeur | même | même montée | 0 | 1 600 ms | 0 | même |
| Paragraphe | même | opacité 0, `translateY(30px)` | 1, 0 | opacité 1 000 ms, déplacement 1 200 ms | 450 ms | même |
| Actions (2 boutons) | même | opacité 0, `translateY(30px)` | 1, 0 | 1 000 / 1 200 ms | 600 ms | même |
| Ligne de vitesse (pied du premier écran) | même | opacité 0, `translateY(8px)` | 1, 0 | 800 ms | après les actions | même |
| Révélations au défilement (sections) | entrée dans la vue | opacité 0, décalage vertical | 1, 0 | opacité 1 000 ms, déplacement 1 200 ms | 0 | même |

Lecture image par image (planche) : à 0,15 s la première ligne est à moitié sortie de son masque ; à 0,45 s les trois lignes sont lisibles ; à 0,75 s le paragraphe et les actions sont en place ; tout est immobile à ≈ 1,8 s. Ordre : titre ligne à ligne → paragraphe → actions → ligne de pied.

## Spécification chiffrée : bandeaux
| Mesure | Valeur |
|---|---|
| Structure | 2 jeux de contenu identiques côte à côte (`.marquee__set` × 2), translation de −50 % puis reprise sans couture |
| Vitesse au repos | ≈ **30 px/s** vers la gauche (15 px par 500 ms, 6 relevés réguliers, viewport 1440 px) |
| Couplage au défilement | un coup de molette de 400 px ajoute ≈ 116 px en 250 ms (≈ 465 px/s), puis retour à la vitesse de repos : piloté en JavaScript (aucune `@keyframes` sur le bandeau) |
| Bords | masque horizontal en dégradé : transparent → opaque de 0 à 8 % et de 92 à 100 % de la largeur |
| Hors écran | les murs animés en boucle sont en `playState: paused` quand ils ne sont pas visibles |
| Durées des boucles CSS voisines (murs de captures, anneaux) | 70 à 96 s pour un demi-cycle des murs, 42 à 150 s par tour d'anneau, toutes linéaires : un mouvement lent, presque imperceptible |
| Mouvement réduit | toutes les durées ramenées à 0,001 ms, révélations affichées d'emblée, murs animés masqués (`display: none`) |

## Repris (spécification, à réécrire avec nos propres outils)
1. **Entrée par lignes masquées** : montée de ≈ 100 % de la hauteur de ligne, pas de 55 ms, 1 150 ms, sortie exponentielle ; puis paragraphe à +450 ms et actions à +600 ms (déplacement 30 px). Traduction prévue : CSS natif (`@starting-style` ou classe posée au chargement) ou GSAP SplitText par lignes ; transformations et opacité seulement ; **le texte est visible sans JavaScript** (règle de l'atelier : l'état de départ n'est jamais un bloc invisible qui attend un script).
2. **Bandeau à vitesse lente, accéléré par le défilement** : 30 px/s au repos, accélération proportionnelle à la vitesse de défilement, retour en ≈ 250 ms ; masque de bord 8 % ; arrêt hors écran.
3. **Courbe unique pour toute la page** : une seule famille (sortie exponentielle) donne une signature cohérente.

## Adaptations imposées par l'atelier (les règles de `motion-site` l'emportent)
- Bouton pause visible sur le bandeau (WCAG 2.2.2 : mouvement de plus de 5 s), pause au survol et au focus, arrêt complet sous `prefers-reduced-motion` (bandeau figé, pas masqué : les mots restent lisibles).
- Durée de l'entrée raccourcie si besoin pour que les actions soient utilisables avant 700 ms (le brief vise des demandes de démonstration).
- Pas de boucle sur du contenu à lire (brief) : le bandeau ne porte que des mots-clés doublés (`aria-hidden`), l'information réelle est dans la liste des modules.

## Pas repris
Le colibri et ses battements d'ailes (`hbird-beat`, 200 ms en boucle), les anneaux de texte en rotation, les murs de captures, le bouton WhatsApp et son anneau, le flou d'apparition (`filter: blur`, non conforme à la règle « transform et opacité seulement »), toutes les couleurs, polices, textes et images.
