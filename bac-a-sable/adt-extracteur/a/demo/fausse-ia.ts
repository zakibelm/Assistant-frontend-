// Fausse IA de la démonstration publiée : quelle que soit l'image importée, elle « lit » les mêmes
// lignes fictives (TCT ou OLYMEL), après un court délai. Aucune requête, aucune clé.
const LIGNES: Record<'TCT' | 'OLYMEL', any[]> = {
  TCT: [
    { tournee: 'T-114', nom: 'Olymel St-Esprit (matin)', debTour: '05:40', finTour: '09:15', clVeh: 'MINI', employe: '2187', nomEmploye: 'Lavoie, Patrick', employeConfirm: '2187', vehicule: '312', changement: '', changementPar: '', clVehAff: 'MINI', autoris: 'Oui', approuve: 'Oui', retour: 'Non', adresseDebut: '1255, boul. des Seigneurs, Terrebonne', adresseFin: '125, rue Saint-Isidore, Saint-Esprit' },
    { tournee: 'T-115', nom: 'Hôpital Pierre-Le Gardeur', debTour: '06:30', finTour: '11:05', clVeh: 'BERL', employe: '1946', nomEmploye: 'Bélanger, Sophie', employeConfirm: '1946', vehicule: '208', changement: 'Oui', changementPar: 'Dôme 405', clVehAff: 'ADAP', autoris: 'Oui', approuve: 'Non', retour: 'Oui', adresseDebut: '911, montée des Pionniers, Terrebonne', adresseFin: '911, montée des Pionniers, Terrebonne' },
    { tournee: 'T-122', nom: 'Gare Mascouche', debTour: '07:10', finTour: '08:40', clVeh: 'BERL', employe: '2302', nomEmploye: 'Nguyen, Thierry', employeConfirm: '', vehicule: '145', changement: '', changementPar: '', clVehAff: 'BERL', autoris: 'Oui', approuve: 'Oui', retour: 'Non', adresseDebut: '3200, chemin Gascon, Terrebonne', adresseFin: '2885, av. de la Gare, Mascouche' },
    { tournee: 'T-131', nom: 'Transport adapté Lachenaie', debTour: '13:00', finTour: '17:45', clVeh: 'ADAP', employe: '1711', nomEmploye: 'Côté, Nadia', employeConfirm: '1711', vehicule: '401', changement: '', changementPar: '', clVehAff: 'ADAP', autoris: 'Non', approuve: '', retour: 'Oui', adresseDebut: '3060, ch. Saint-Charles, Terrebonne', adresseFin: '1000, montée Masson, Terrebonne' },
  ],
  OLYMEL: [
    { semaine: '47', jour: 'Lundi', date: '2026-11-16', debut: '05:30', fin: '14:00', duree: '8 h 30', chauffeur: 'Lavoie, Patrick', vehicule: '312', notes: 'Quai 3' },
    { semaine: '47', jour: 'Lundi', date: '2026-11-16', debut: '14:00', fin: '22:30', duree: '8 h 30', chauffeur: 'Roy, Mathieu', vehicule: '318', notes: '' },
    { semaine: '47', jour: 'Mardi', date: '2026-11-17', debut: '05:30', fin: '14:00', duree: '8 h 30', chauffeur: 'Bélanger, Sophie', vehicule: '208', notes: 'Remplace P. Lavoie' },
    { semaine: '47', jour: 'Mercredi', date: '2026-11-18', debut: '22:30', fin: '07:00', duree: '8 h 30', chauffeur: 'Nguyen, Thierry', vehicule: '145', notes: 'Quart de nuit' },
    { semaine: '47', jour: 'Jeudi', date: '2026-11-19', debut: '05:30', fin: '11:30', duree: '6 h 00', chauffeur: 'Côté, Nadia', vehicule: '401', notes: '' },
  ],
};

export class GoogleGenAI {
  constructor(_options: { apiKey?: string }) {}
  models = {
    async generateContent(parametres: any) {
      await new Promise((r) => setTimeout(r, 1400));
      const type = /OLYMEL/.test(JSON.stringify(parametres?.contents ?? '')) ? 'OLYMEL' : 'TCT';
      return { text: JSON.stringify({ rows: LIGNES[type] }) };
    },
  };
}
