// API simulée de Frais+ (logique métier : ne pas modifier lors d'une refonte).
// Les réponses arrivent après DELAI ms. Ajouter ?erreur=1 à l'URL simule une panne du serveur.
import { CATEGORIES } from './validation.js';

export const DELAI = 600;
export const MESSAGE_ERREUR_SERVEUR = 'Le serveur ne répond pas.';
const CLE_STOCKAGE = 'frais-plus:depenses';

export const DEPENSES_EXEMPLE = [
  { id: 'd1', libelle: 'Déjeuner client Dupont', montant: 48.5, date: '2026-11-03', categorie: 'Repas' },
  { id: 'd2', libelle: 'Train Paris – Lyon', montant: 112, date: '2026-11-05', categorie: 'Transport' },
  { id: 'd3', libelle: 'Hôtel Lyon, deux nuits', montant: 236.8, date: '2026-11-06', categorie: 'Hébergement' },
  { id: 'd4', libelle: 'Cartouches d’imprimante', montant: 39.9, date: '2026-10-28', categorie: 'Fournitures' },
  { id: 'd5', libelle: 'Taxi aéroport', montant: 54, date: '2026-10-21', categorie: 'Transport' },
];

function erreurDemandee() {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('erreur') === '1';
}

function lireStockage() {
  try {
    const brut = window.localStorage.getItem(CLE_STOCKAGE);
    const liste = brut ? JSON.parse(brut) : [];
    return Array.isArray(liste) ? liste : [];
  } catch {
    return [];
  }
}

function ecrireStockage(liste) {
  try { window.localStorage.setItem(CLE_STOCKAGE, JSON.stringify(liste)); } catch { /* stockage indisponible */ }
}

function repondre(fabriquer) {
  return new Promise((resoudre, rejeter) => {
    setTimeout(() => {
      if (erreurDemandee()) rejeter(new Error(MESSAGE_ERREUR_SERVEUR));
      else {
        try { resoudre(fabriquer()); } catch (e) { rejeter(e); }
      }
    }, DELAI);
  });
}

// Toutes les dépenses : les ajoutées (plus récentes d'abord), puis les exemples.
function toutes() {
  return [...lireStockage(), ...DEPENSES_EXEMPLE];
}

export function listerDepenses() {
  return repondre(() => toutes().map((d) => ({ ...d })));
}

export function obtenirDepense(id) {
  return repondre(() => {
    const trouvee = toutes().find((d) => d.id === id);
    return trouvee ? { ...trouvee } : null;
  });
}

export function ajouterDepense(d) {
  return repondre(() => {
    if (!CATEGORIES.includes(d.categorie)) throw new Error('Catégorie inconnue.');
    const nouvelle = {
      id: `n${Date.now().toString(36)}`,
      libelle: String(d.libelle).trim(),
      montant: Math.round(Number(d.montant) * 100) / 100,
      date: d.date,
      categorie: d.categorie,
    };
    ecrireStockage([nouvelle, ...lireStockage()]);
    return nouvelle;
  });
}

// Résumé du mois (année et mois de la date de référence, par défaut aujourd'hui).
export function resumerMois(depenses, reference = new Date()) {
  const prefixe = reference.toISOString().slice(0, 7);
  const duMois = depenses.filter((d) => d.date.startsWith(prefixe));
  const total = Math.round(duMois.reduce((s, d) => s + d.montant, 0) * 100) / 100;
  return { total, nombre: depenses.length, nombreDuMois: duMois.length };
}

// Message affiché sur la liste après un ajout réussi.
export function messageAjout(depense) {
  return `Dépense « ${depense.libelle} » ajoutée.`;
}
