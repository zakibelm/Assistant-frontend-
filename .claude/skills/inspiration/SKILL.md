---
name: inspiration
description: Crée une interface neuve qui s'inspire de références (sites, vidéos, gifs, captures) - leur mouvement est mesuré avec Reanimate pour en tirer une spécification chiffrée, jamais leur apparence reprise. Raccourci de /creation en mode inspiration. À utiliser quand l'utilisateur tape /inspiration, ou demande un nouveau design « comme tel site » ou « avec l'animation de cette vidéo ».
argument-hint: "<nom> | <nom> direction [choix] | <nom> valide [ajustements]"
---

# /inspiration : créer à partir de références

C'est `/creation` en mode **inspiration**. Lis `.claude/skills/creation/SKILL.md` et suis-le avec les mêmes arguments (`$ARGUMENTS`), en écrivant `/inspiration` dans les commandes de validation proposées à l'utilisateur.

Avant de lancer la phase 1, vérifie que le travail est bien en mode inspiration :

- `entrees/<nom>/BRIEF.md` existe (modèle : `modeles/BRIEF-CREATION.md`) ;
- les références sont déposées dans `entrees/<nom>/inspirations/` (vidéos, gifs, captures) et/ou listées dans `entrees/<nom>/inspirations.json` (liens ; modèle : `modeles/inspirations.json`).

S'il n'y a aucune référence, dis-le en une ligne et propose `/creation <nom>` (création à partir du brief seul). Si `entrees/<nom>/` contient déjà une interface (`index.html` ou `atelier.json`), c'est une refonte : bascule sur `/refonte <nom>` ; les inspirations déposées y serviront de références pour les directions.

Un lien vers une page protégée par un mot de passe, YouTube ou Loom ne peut pas être enregistré directement : demande à l'utilisateur un enregistrement d'écran dans `inspirations/`, et continue avec les autres références en attendant.
