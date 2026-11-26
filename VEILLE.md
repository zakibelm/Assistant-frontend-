# Veille GitHub

Dépôts repérés et mis de côté : on ne les intègre pas, on les garde sous la main.
Une ligne par dépôt : ce que c'est, pourquoi on l'a gardé, quand le ressortir.

| Dépôt | Ce que c'est | Pourquoi on le garde | Quand le ressortir | Ajouté le |
|---|---|---|---|---|
| [trimstray/the-book-of-secret-knowledge](https://github.com/trimstray/the-book-of-secret-knowledge) | Liste de liens et d'aide-mémoire pour l'administration système, le réseau et la sécurité (outils en ligne de commande, durcissement Linux, nginx, TLS, DNS). | Pas utile à l'atelier de refonte. Peut servir à l'exploitation d'un produit déployé sur un serveur. | Avant la mise en ligne d'Assistant Projet sur le VPS : vérification TLS et en-têtes, durcissement, sauvegardes PostgreSQL. | 2026-11-15 |
| [anthropics/claude-code-playground](https://github.com/anthropics/claude-code-playground) | Dépôt d'exemples de l'équipe DevRel d'Anthropic (sans support). Aujourd'hui : 3 mods pour le terminal (blast-radius, replay-theater, token-weather) ; les dossiers hooks, CLAUDE.md, settings et workflows sont encore vides. | Son idée « transformer les règles du CLAUDE.md en hooks » a donné `outils/garde-fous.cjs`. blast-radius (bloque `rm -rf`, `reset --hard`, `push --force` et montre ce qu'ils effaceraient) vaut d'être installé sur le poste local. | Quand ses dossiers hooks et CLAUDE.md seront remplis : comparer avec nos `.claude/` et garde-fous. | 2026-11-26 |
