# Feuille de route de l'atelier

Décisions prises sur l'évolution de l'atelier, avec leur raison. Une décision s'ajoute ici le jour où elle
est prise ; elle ne s'efface pas, elle se remplace par une nouvelle entrée datée.

## 2026-11-22 · Document directeur « Assistant Frontend » (studio IA en ligne)

**Ce qu'il propose** : un service en ligne à trois parcours (Bibliothèque, Demande directe, Expert),
multi-clients, avec API, rôles, base transactionnelle, machines isolées, passerelle de modèles d'IA,
journal des effets, et un plan en dix lots (L0 à L9).

**Décision** :

1. **Maintenant : usage personnel.** L'atelier reste un outil de travail dans ce dépôt, piloté par
   Claude Code. On ne construit ni comptes clients, ni rôles, ni API, ni base.
2. **Repris tout de suite** (les deux idées qui manquaient et se vérifient) :
   - **Périmètre vérifié** : `tests/<nom>/perimetre.json` + `outils/perimetre.cjs` ; la CI refuse une
     variante ou une sortie qui touche un fichier protégé. Obligatoire pour une interface à serveur.
     Correspond à la règle du document « modifications limitées aux chemins UI approuvés ».
   - **Statuts honnêtes** : RÉUSSI / ÉCHEC / SANS OBJET / INCONNU dans `ci.json`, `LIVRAISON.md` et
     les rapports ; inconnu = pas de livraison. Correspond à « UNKNOWN = pas de GO ».
3. **Déjà présents sous un autre nom** (rien à ajouter) : version figée de l'existant et travail hors
   production (branches `travaux/<nom>`, `entrees/` intouché) ; validation liée à l'empreinte exacte et
   invalidée si quelque chose change (`approbations/`, `decision.json`) ; trois directions réellement
   distinctes (point de validation 1, `silhouettes.cjs` contre les variantes qui ne changent que la
   couleur) ; preuves produites par des outils et non déclarées par l'agent (`npm run ci` dans GitHub
   Actions, relecteur indépendant) ; vrais services jamais touchés (serveurs de test à faux services,
   servis à tous les outils depuis b066793).
4. **Plus tard : le service en ligne.** L'intention est d'offrir l'atelier comme service. Ce jour-là, le
   document directeur devient la base de travail, en commençant par son lot **L0** (inventaire du
   dépôt réel : il supposait à tort une application Angular et un paquet « v0.1 » qui n'est pas dans ce
   dépôt). Les lots qui n'ont de sens que pour plusieurs clients (L1 rôles et clients, L6 machines
   isolées, passerelle de modèles, journal des effets) attendent cette décision.

## 2026-11-22 · Bac à sable interactif avant validation

**Besoin de l'utilisateur** : voir et manipuler l'interface proposée, de façon interactive et vivante,
avant de valider, corriger ou modifier, y compris depuis son téléphone.

**Ce qui existe** : chaque variante est publiée en page interactive (`outils/publier.cjs` + Artifact),
avec faux services intégrés pour une application à base de données ; `references/<nom>/apercu.html`
en local.

**Chantier suivant** : une page « bac à sable » par point de validation qui réunit les variantes, les
tailles d'écran et les décisions, et d'où l'utilisateur renvoie sa réponse (valider, corriger, modifier)
sans quitter la page. Voir l'entrée qui le décrira une fois construit.
