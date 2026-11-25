# Inspiration 1 : landingpageworks.com, la structure (`reprendre: "principes"`)

- **Source** : https://landingpageworks.com/ (entrée `structure-landingpageworks` de `inspirations.json`, choisie par l'utilisateur)
- **Date** : 2026-11-25, captures Playwright 1440 × 900 en mouvement réduit (`1-landingpageworks-sections.png`, une image par section)
- **Accès** : page publique joignable depuis le conteneur (HTTP 200), aucune protection anti-robot rencontrée. Une seule visite, rythme humain.
- **Critères** : (1) même tâche principale : convaincre un acheteur professionnel de demander un échange (devis chez eux, démonstration chez nous) ; (2) public professionnel sur ordinateur, oui ; (3) densité comparable : une page longue, catalogue de services ; (4) produit réel, oui ; (5) contredit le brief sur un point : elle affiche des logos clients (bandeau), ce qui est exclu ici.

## Mesures (calculées sur la page, pas reprises)
- Ordre des sections : premier écran sombre → manifeste sur fond blanc avec 4 piliers `01 / pillar` → « Ten services » en lignes `001 /` à `010 /` dépliables (`+`) → pile technique → réalisations (sections épinglées, longues : ≈ 15 000 px) → « Numbers we sign up to » (4 engagements chiffrés) → FAQ `Q.01`–`Q.07` sur fond crème → contact sombre avec formulaire à pastilles → pied.
- Premier écran : titre de 130,5 px / interligne 112 px (0,86) / approche −6,5 px (−5 %), graisse 700 ; texte courant 17 px. Fond ≈ `rgb(11,16,38)`.
- Alternance des fonds : sombre / blanc / blanc / sombre / sombre / blanc / crème / sombre : le fond change à chaque changement de rôle de la section.
- Formulaire : pastilles « Que vous faut-il ? » et « Budget (facultatif) », puis 4 champs et un message ; mention « seuls nom, courriel et téléphone sont requis ».
- Engagements : la section explique « nous n'affichons ni notes ni nombre de clients que nous ne pouvons prouver » et chiffre des promesses (délai de chargement, jours de retouches offerts, délai de réponse, propriété du code).

## Repris (principes, formulés pour Dept achat)
1. **Numérotation qui sert la lecture** : principes `01–04`, modules `001–010`, questions `Q.01–Q.08`. Où : sections `#principes`, `#modules`, `#faq`. Apport : la page se lit comme un catalogue qu'on parcourt et qu'on cite (« le module 003 »).
2. **Des engagements à la place des résultats** : quand on n'a pas de clients, on chiffre ce qu'on promet, pas ce qu'on aurait obtenu. Où : section `#pilote` (« 0 chiffre inventé », « 100 % des envois validés par une personne », délai de réponse à confirmer). Apport : une preuve honnête, mesurable, compatible avec le brief.
3. **Le fond change quand le rôle change** : premier écran et formulaire sur panneau sombre, catalogue et questions sur fond clair. Où : rythme général de la page. Apport : on sait où l'on est sans lire les titres.
4. **Formulaire à pastilles** : le premier choix (démonstration ou pilote) se fait d'un toucher, avant les champs. Où : `#form-demande`, `name="type"`. Apport : moins de saisie, intention claire.

## Pas repris
- L'apparence : le colibri, les anneaux de mots en rotation, les textes (« Your idea. Our code. Your growth. », etc.), les couleurs (bleu marine `rgb(11,16,38)` et corail), les images, les logos clients, la police Poppins.
- Le **mot d'accent en serif italique** dans chaque titre (Instrument Serif italique) : c'est leur signature typographique ; la reprendre ferait reconnaître la source (test de reconnaissance).
- Le rythme de l'accroche en trois phrases parallèles possessives : l'accroche de Dept achat est construite autrement.
- Le bandeau de logos clients : Dept achat n'a pas de clients (brief).
- Les très longues sections épinglées (≈ 15 000 px) : trop longues pour une page qui doit mener à un formulaire.
