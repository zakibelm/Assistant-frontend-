// Régressions volontaires : chacune doit être bloquée par outils/logique.cjs.
// Lancées par outils/preuve-regressions.cjs, sur des copies jetables (entrees/ et sorties/ intacts).
module.exports = [
  {
    description: 'le champ email est renommé (le formulaire n\'envoie plus « email »)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace('name="email"', 'name="courriel"')); },
  },
  {
    description: 'la formule Pro ne déclenche plus choosePlan()',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace(/\s*onclick="choosePlan\('pro'\)"/, '')); },
  },
  {
    description: 'les champs ne sont plus vidés après l\'envoi',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('app.js', (t) => t.replace('form.reset();', '')); },
  },
  {
    description: 'un formulaire incomplet est accepté, dans l\'original ET la refonte',
    cote: 'les-deux',
    appliquer(d, { modifier }) { modifier('app.js', (t) => t.replace('if (!data.get("email") || !data.get("message"))', 'if (false)')); },
  },
  {
    description: 'le message devient facultatif (un email seul suffit)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('app.js', (t) => t.replace('if (!data.get("email") || !data.get("message"))', 'if (!data.get("email"))')); },
  },
  {
    description: 'l\'email devient facultatif (un message seul suffit)',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('app.js', (t) => t.replace('if (!data.get("email") || !data.get("message"))', 'if (!data.get("message"))')); },
  },
  {
    description: 'un bouton d\'essai gratuit disparaît',
    cote: 'apres',
    appliquer(d, { modifier }) { modifier('index.html', (t) => t.replace(/onclick="startTrial\(\)"/, '')); },
  },
];
