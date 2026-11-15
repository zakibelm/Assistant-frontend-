// Mise en forme des valeurs affichées (logique métier : ne pas modifier lors d'une refonte).
const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const dates = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function formaterMontant(montant) {
  // Espaces insécables remplacées par des espaces simples : textes stables pour les tests.
  return euros.format(montant).replace(/[  ]/g, ' ');
}

export function formaterDate(iso) {
  return dates.format(new Date(`${iso}T00:00:00Z`));
}
