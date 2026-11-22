# Livraison : <nom>

> Modèle que l'agent expert-frontend remplit dans `sorties/<nom>/LIVRAISON.md`.

**Comparaison interactive** : [`references/<nom>/comparaison.html`](../../references/<nom>/comparaison.html)

## Avant / après

| Taille | Avant | Après |
| --- | --- | --- |
| Mobile 390 × 844 | `references/<nom>/avant-mobile.png` | `references/<nom>/apres-mobile.png` |
| Tablette 820 × 1180 | `references/<nom>/avant-tablette.png` | `references/<nom>/apres-tablette.png` |
| Bureau 1440 × 900 | `references/<nom>/avant-bureau.png` | `references/<nom>/apres-bureau.png` |

## Notes Lighthouse

| Note | Avant | Après |
| --- | --- | --- |
| Mobile · Accessibilité | | |
| Mobile · Performance | | |
| Bureau · Accessibilité | | |
| … | | |

## Mesures (Lighthouse, mobile)

| Mesure | Budget | Avant | Après |
| --- | --- | --- | --- |
| LCP | ≤ 2 500 ms | | |
| CLS | ≤ 0,1 | | |
| TBT | ≤ 200 ms | | |
| Poids transféré | ≤ 1,6 Mo | | |

## Statut des contrôles

Copié de `references/<nom>/ci.json` (champ `statuts`). Quatre valeurs seulement : **RÉUSSI**, **ÉCHEC**, **SANS OBJET** (exempté, avec la raison écrite dans `tests/<nom>/exemptions.json`), **INCONNU** (pas lancé ou sans résultat). Un INCONNU n'est jamais une réussite : la livraison est refusée tant qu'il en reste un.

| Contrôle | Statut | Preuve |
| --- | --- | --- |
| Logique métier | | `tests/<nom>/resultat-*.json` |
| Périmètre (fichiers protégés) | | `node outils/perimetre.cjs <nom> apres` |
| Approbation | | `approbations/<nom>.json` |
| Régressions bloquées | | `tests/<nom>/regressions.cjs` |
| Captures / Interactions / Accessibilité / Lighthouse / Seuils | | `references/<nom>/` |
| Relecture | | disposition du relecteur |

## Contrôles

- **Console** : (aucune erreur aux trois tailles / détails)
- **Débordement horizontal** : (aucun / détails)
- **Accessibilité WCAG 2.2** (`npm run accessibilite <nom> apres`, axe-core) : (aucune violation / détails par impact)
- **Logique métier** (`npm run logique <nom>`) : (identique / différences)
- **Relecture indépendante** (`impeccable-finish-reviewer`) : disposition `…` ; corrections appliquées : …

## Changements par passe

1. **Hiérarchie et typographie** (commit `…`) :
2. **Espacement** (commit `…`) :
3. **Couleurs** (commit `…`) :
4. **Mouvement** (commit `…`) :
5. **Corrections** (commit `…`) :

## Paquets ajoutés

| Paquet | Version | Licence | Usage |
| --- | --- | --- | --- |
| aucun | | | |

## Modernité du code (Modern Web Guidance)

- Constats de code ancien : original … → refonte … (`references/<nom>/modernite-*.json`) ; motifs ajoutés par la refonte : aucun / … (corrigés ou faux positif justifié).
- Guides qui ont guidé un choix non évident : `<id>` — choix appliqué et piège évité (une ligne chacun).

## Code réutilisé et inspirations

Code repris d'un projet sous licence libre (même modifié) : sa source et sa licence. Le code d'un site ou d'une maquette sans licence n'est jamais repris.

| Source (URL, commit) | Licence | Ce qui est repris | Où dans la livraison |
| --- | --- | --- | --- |
| aucun | | | |

Inspirations retenues (`references/<nom>/inspirations/`) : source et principe tiré, une ligne chacune.
Test de reconnaissance : quelqu'un qui connaît une source la reconnaîtrait-il ici ? (non / oui, retravaillé : …)

## Système de design

Voir `sorties/<nom>/DESIGN.md` (rédigé par `impeccable-documenter`).

## Points restants

-
