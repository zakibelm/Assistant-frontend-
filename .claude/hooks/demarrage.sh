#!/bin/sh
# Hook SessionStart : prépare l'atelier dans une session Claude Code dans le cloud.
# Sur un poste local il ne fait rien (les dépendances y sont installées une fois pour toutes).
# Ne bloque jamais la session : toute erreur est signalée puis ignorée.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

if [ ! -d node_modules/playwright ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  if npm ci --no-audit --no-fund --loglevel=error >/dev/null 2>&1; then
    echo "Atelier : dépendances installées (npm ci)."
  else
    echo "Atelier : npm ci a échoué, lancer « npm ci » à la main avant les outils."
  fi
fi
exit 0
