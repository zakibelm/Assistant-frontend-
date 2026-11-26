# Livraison : <nom> (création | inspiration)

> Modèle que l'agent expert-frontend remplit dans `sorties/<nom>/LIVRAISON.md` pour une interface
> neuve. Il n'y a pas d'original : pas de colonne « avant », les seuils sont absolus.
> Fidélité du mouvement (Reanimate, usage 1 : variante approuvée → livraison) : écarts dans « Points restants ».

**Page de livraison** : [`references/<nom>/comparaison.html`](../../references/<nom>/comparaison.html)

## Ce qui a été créé

- **Brief** : `entrees/<nom>/BRIEF.md` ; **cahier des charges** : `references/<nom>/cahier.md`
- **Direction validée** : <n — titre> ; **variante validée** : <id — titre> ; options : <…>
- **Pages** : <liste des routes>

## Captures

| Taille | Capture |
| --- | --- |
| Mobile 390 × 844 | `references/<nom>/apres-mobile.png` |
| Tablette 820 × 1180 | `references/<nom>/apres-tablette.png` |
| Bureau 1440 × 900 | `references/<nom>/apres-bureau.png` |

## Notes Lighthouse

| Note | Mobile | Bureau |
| --- | --- | --- |
| Performance | | |
| Accessibilité (≥ 95) | | |
| Bonnes pratiques | | |
| SEO | | |

## Mesures (Lighthouse, mobile)

| Mesure | Budget | Livraison |
| --- | --- | --- |
| LCP | ≤ 2 500 ms | |
| CLS | ≤ 0,1 | |
| TBT | ≤ 200 ms | |
| Poids transféré | ≤ 1,6 Mo | |

## Contrôles

- **Console** : (aucune erreur aux trois tailles / détails)
- **Débordement horizontal** : (aucun / détails)
- **Accessibilité WCAG 2.2** (axe-core) : (aucune violation / détails par impact)
- **Attentes du brief** (`npm run logique <nom>`) : <n> attente(s) respectée(s)
- **Régressions volontaires bloquées** (`npm run preuve <nom>`) : <n>/<n>
- **Relecture indépendante** (`impeccable-finish-reviewer`) : disposition `…` ; corrections appliquées : …

## Inspirations (mode inspiration)

| Référence (fiche `references/<nom>/inspirations/…`) | Repris (principe, ou mouvement d'après sa spécification chiffrée) | Où dans la page | Pas repris |
| --- | --- | --- | --- |
| <n — source> | <principe ou spécification : durées, courbe, décalages> | <section> | <apparence, et ce qui a été adapté pour motion-lint> |

## Construction par passe

0. **Structure, contenu et logique** (commit `…`) :
1. **Hiérarchie et typographie** (commit `…`) :
2. **Espacement** (commit `…`) :
3. **Couleurs** (commit `…`) :
4. **Mouvement** (commit `…`) :
5. **Corrections** (commit `…`) :

## Textes et données

- **Textes rédigés par l'agent** (à relire) :
- **Données d'exemple** (à remplacer) :

## Paquets ajoutés

| Paquet | Version | Licence | Usage |
| --- | --- | --- | --- |
| aucun | | | |

## Système de design

Voir `sorties/<nom>/DESIGN.md` (rédigé par `impeccable-documenter`).

## Points restants

-
