// Règles de validation d'une dépense (logique métier : ne pas modifier lors d'une refonte).
export const CATEGORIES = ['Repas', 'Transport', 'Hébergement', 'Fournitures'];
export const MONTANT_MAX = 10000;

export const MESSAGES = {
  montantObligatoire: 'Le montant est obligatoire.',
  montantInvalide: 'Le montant doit être un nombre.',
  montantPositif: 'Le montant doit être supérieur à 0.',
  montantMax: 'Le montant ne peut pas dépasser 10 000 €.',
  libelleObligatoire: 'Le libellé est obligatoire.',
  libelleCourt: 'Le libellé doit contenir au moins 3 caractères.',
  libelleLong: 'Le libellé ne peut pas dépasser 80 caractères.',
  dateObligatoire: 'La date est obligatoire.',
  dateInvalide: 'La date est invalide.',
  dateFuture: 'La date ne peut pas être dans le futur.',
  categorieInvalide: 'Choisissez une catégorie parmi Repas, Transport, Hébergement ou Fournitures.',
};

function aujourdhui() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Renvoie un objet { champ: message } ; vide si la dépense est valide.
export function validerDepense({ montant, libelle, date, categorie } = {}) {
  const erreurs = {};

  const m = String(montant ?? '').trim().replace(',', '.');
  if (m === '') erreurs.montant = MESSAGES.montantObligatoire;
  else if (!/^-?\d+(\.\d+)?$/.test(m)) erreurs.montant = MESSAGES.montantInvalide;
  else if (Number(m) <= 0) erreurs.montant = MESSAGES.montantPositif;
  else if (Number(m) > MONTANT_MAX) erreurs.montant = MESSAGES.montantMax;

  const l = String(libelle ?? '').trim();
  if (l === '') erreurs.libelle = MESSAGES.libelleObligatoire;
  else if (l.length < 3) erreurs.libelle = MESSAGES.libelleCourt;
  else if (l.length > 80) erreurs.libelle = MESSAGES.libelleLong;

  const d = String(date ?? '').trim();
  if (d === '') erreurs.date = MESSAGES.dateObligatoire;
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) erreurs.date = MESSAGES.dateInvalide;
  else if (d > aujourdhui()) erreurs.date = MESSAGES.dateFuture;

  if (!CATEGORIES.includes(categorie)) erreurs.categorie = MESSAGES.categorieInvalide;

  return erreurs;
}

// Convertit la saisie du formulaire en dépense prête à enregistrer.
export function normaliserDepense({ montant, libelle, date, categorie }) {
  return {
    montant: Number(String(montant).trim().replace(',', '.')),
    libelle: String(libelle).trim(),
    date: String(date).trim(),
    categorie,
  };
}
