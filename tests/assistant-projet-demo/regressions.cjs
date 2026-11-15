// Régressions volontaires sur la démo Assistant Projet : chacune doit être bloquée par outils/logique.cjs.
// Lancées par outils/preuve-regressions.cjs, sur des copies jetables (entrees/ et sorties/ intacts).
module.exports = [
  {
    description: "l'attribut data-act des cartes du point du jour est renommé (« Ou demander à l'assistant » ne fait plus rien)",
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace('data-act="${kind}" data-arg', 'data-action="${kind}" data-arg')); },
  },
  {
    description: "la case « Validé » d'une note est ouverte à un non-chef de projet (case active et garde du gestionnaire retirée), dans l'original ET la refonte",
    cote: 'les-deux',
    appliquer(d, { modifier }) {
      modifier('index.html', (t) => t
        .replace('${t.note.validated ? "checked" : ""} ${!pm ? "disabled" : ""} aria-label', '${t.note.validated ? "checked" : ""} aria-label')
        .replace('if (!isPM(p, ME)) { el.checked = !el.checked; toast("Seul le chef de projet peut valider."); return; }', ''));
    },
  },
  {
    description: 'la clé OpenRouter n\'est plus vérifiée (préfixe « sk-or- » et longueur)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace('!(/^sk-or-/.test(f.key) && f.key.length >= 20)', '!(f.key.length >= 1)')); },
  },
  {
    description: '« Annuler » ne rétablit plus le point réglé (le toast « Annulé. » s\'affiche quand même)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace('if (r?.undo) { r.undo(); delete S.resolved', 'if (r?.undo) { delete S.resolved')); },
  },
  {
    description: '« Plus tard » ne masque plus le point jusqu\'à demain',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace('S.handled.push(b.dataset.later); ', '')); },
  },
];
