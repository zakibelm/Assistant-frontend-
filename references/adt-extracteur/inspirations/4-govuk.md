# Inspiration 4 — GOV.UK Design System, composant Table (et messages d'erreur)

- **URL** : https://design-system.service.gov.uk/components/table/ · consultée le 2026-11-22 (capture `4-govuk-table.png`)
- **Nature** : système de design de services publics réels, utilisé par du personnel administratif.
- **Critères** : (1) lire et comparer des valeurs ✓ ; (2) public administratif, bureau et mobile ✓ ; (3) densité moindre (tableaux courts) ~ ; (4) réel ✓ ; (5) sobriété conforme au brief.
- **Mesures** : en-têtes en gras à 19 px, cellules 19 px, chiffres alignés à droite, aucun fond alterné, filets de 1 px #b1b4b6 ; messages d'erreur : titre + lien vers le champ fautif + action à faire.
- **Licence** : code MIT, contenus OGL v3 ; **rien n'est repris** (ni la police Transport, propriétaire, ni les textes).

## Principes pour ADT
1. **Un message d'erreur dit la cause et l'action suivante** : « Dôme ou ID employé incorrect » doit pointer vers une action qui existe (aujourd'hui il renvoie à un lien « S'inscrire ici » absent).
2. **Heures, numéros de véhicule et d'employé alignés sur des chiffres tabulaires** : la comparaison verticale d'une colonne devient immédiate.
