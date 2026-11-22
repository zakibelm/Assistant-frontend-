// Scénario de non-régression de la logique métier d'ADT (entrees/adt-extracteur), joué sur le serveur
// de test tests/adt-extracteur/serveur.cjs (faux Supabase local, aucune API d'IA réelle).
//   URL de base (/)       : build « sans clé » : l'extraction échoue comme chez un utilisateur sans clé.
//   /ia-locale/           : même source, clé factice + fausse IA locale aux lignes FIXES : le seul moyen
//                           d'atteindre le tableau de résultats sans appeler une vraie IA.
//
// Sélecteurs : ids des champs (#dome, #employee-id, #auth-form, #source-files, #main-content), rôles et
// noms accessibles qui portent une donnée ou un contrat d'usage. CONTRAT pour la refonte, à garder mot
// pour mot (noms accessibles, pas forcément le texte visible) :
//   navigation : « Documents TCT », « Assignations Olymel », « Déconnexion » ;
//   bouton d'extraction : nom accessible qui commence par « Extraire » ;
//   tableau : « Exporter CSV », « Sauvegarder », « Modifier la ligne N », « Terminer la modification de
//   la ligne N », champs « <Intitulé de colonne>, ligne N » ;
//   aperçus de fichiers : texte alternatif qui contient le nom du fichier.
// Jamais de classes ni de textes décoratifs.
const COMPTE = { dome: '405', motDePasse: 'ADT-2041' };
// Image PNG 1×1 (le contenu n'a pas d'importance : la fausse IA renvoie des lignes fixes).
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==', 'base64');
const fichier = (nom) => ({ name: nom, mimeType: 'image/png', buffer: PNG });

const COLONNES_TCT = ['Nº', 'Document source', 'Tournée', 'Nom', 'Déb tour', 'Fin tour', 'Cl véh', 'Employé', "Nom de l'employé", 'Employé (Confirm)', 'Véhicule', 'Changement', 'Changement par', 'Cl véh aff', 'Autoris', 'Approuvé', 'Retour', 'Adresse de début', 'Adresse de fin', 'Modifier'];
const COLONNES_OLYMEL = ['Nº', 'Document source', 'Semaine', 'Jour', 'Date', 'Début', 'Fin', 'Durée', 'Chauffeur', 'Véhicule', 'Notes', 'Modifier'];

const propre = (t) => (t || '').replace(/\s+/g, ' ').trim();
const boutonExtraire = (page) => page.getByRole('button', { name: /^Extraire/ });
const nav = (page, nom) => page.getByRole('button', { name: nom, exact: true });

async function connexion(page, motDePasse = COMPTE.motDePasse) {
  await page.locator('#dome').fill(COMPTE.dome);
  await page.locator('#employee-id').fill(motDePasse);
  await page.locator('#auth-form').evaluate((f) => f.requestSubmit());
}
async function seConnecter(page) {
  await connexion(page);
  await page.locator('#main-content').waitFor();
}
const apercus = (page, nom) => page.locator(`img[alt*="${nom}"]`).count();
const texteMain = async (page) => propre(await page.locator('#main-content').innerText());
const journal = (page) => page.evaluate(() => fetch('/__atelier/journal').then((r) => r.json()));

async function extraireIaLocale(page, nav1, nomFichier) {
  await nav(page, nav1).click();
  await page.locator('#source-files').setInputFiles(fichier(nomFichier));
  await page.locator(`img[alt*="${nomFichier}"]`).waitFor();
  await boutonExtraire(page).click();
  await page.locator('table').waitFor({ timeout: 15000 });
}
const entetes = (page) => page.locator('table thead th').evaluateAll((ths) => ths.map((t) => t.textContent.replace(/\s+/g, ' ').trim()));
const cellules = (page) => page.locator('table tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.replace(/\s+/g, ' ').trim())));

module.exports = {
  description: "ADT : connexion (refus puis compte de test), changement de type qui réinitialise, import vide refusé, extraction sans clé en erreur (sans faux pourcentage), tableau TCT et OLYMEL (colonnes, édition, export CSV, sauvegarde), déconnexion",

  // Pages publiques (avant connexion) puis pages protégées (après scenario.connexion).
  pagesSansConnexion: ['/'],
  pages: ['/'],
  async connexion(page) { await seConnecter(page); },

  async scenario(page) {
    const obs = {};
    const base = page.url();

    // 1. Connexion refusée avec un mauvais ID employé, puis acceptée avec le compte de test.
    await connexion(page, 'mauvais-id');
    obs.connexionRefusee = propre(await page.getByRole('alert').innerText());
    obs.connecteApresRefus = await page.locator('#main-content').count();
    await seConnecter(page);
    obs.connecte = await page.locator('#main-content').count();
    // Le nom et le dôme viennent de l'utilisateur Supabase (chargé après l'ouverture de l'espace).
    const visible = (t) => page.getByText(t).first().waitFor({ timeout: 6000 }).then(() => true, () => false);
    obs.nomAffiche = await visible('Marie-Ève Gauthier');
    obs.domeAffiche = await visible('Dôme 405');

    // 2. Import sans fichier : le bouton d'extraction est désactivé, rien ne part.
    await nav(page, 'Documents TCT').click();
    obs.typeTct = (await texteMain(page)).includes('TCT');
    obs.extraireSansFichier = await boutonExtraire(page).isDisabled();
    await page.locator('#source-files').setInputFiles([]);
    obs.extraireApresSelectionVide = await boutonExtraire(page).isDisabled();
    obs.apercusSansFichier = await page.locator('img[alt]').count();

    // 3. Choix TCT puis OLYMEL : le contexte est réinitialisé (fichiers retirés, type changé).
    await page.locator('#source-files').setInputFiles(fichier('releve-tct.png'));
    await page.locator('img[alt*="releve-tct.png"]').waitFor();
    obs.apercusTctAvantChangement = await apercus(page, 'releve-tct.png');
    obs.extraireAvecFichier = await boutonExtraire(page).isEnabled();
    await nav(page, 'Assignations Olymel').click();
    obs.apercusApresOlymel = await apercus(page, 'releve-tct.png');
    obs.typeOlymel = (await texteMain(page)).includes('OLYMEL');
    obs.extraireApresOlymel = await boutonExtraire(page).isDisabled();
    await nav(page, 'Documents TCT').click();
    obs.apercusRetourTct = await apercus(page, 'releve-tct.png');

    // 4. Extraction sans clé : un message d'erreur, aucun faux pourcentage, aucune ligne.
    await page.locator('#source-files').setInputFiles(fichier('releve-tct.png'));
    await page.locator('img[alt*="releve-tct.png"]').waitFor();
    await boutonExtraire(page).click();
    const alerte = page.getByRole('alert');
    await alerte.waitFor({ timeout: 15000 });
    obs.erreurSansCle = propre(await alerte.innerText());
    obs.statutFichierSansCle = propre(await page.locator('img[alt*="releve-tct.png"]').locator('xpath=..').innerText()).replace('releve-tct.png', '').trim();
    obs.pourcentageAffiche = /\d+\s?%/.test(await texteMain(page));
    obs.barreDeProgression = await page.locator('[role="progressbar"], progress').count();
    obs.tableauSansCle = await page.locator('table').count();
    obs.extraireRedevientDisponible = await boutonExtraire(page).isEnabled();

    // 5. IA locale : tableau TCT complet, édition d'une ligne, export CSV, sauvegarde.
    await page.goto(new URL('ia-locale/', base).href, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
    await page.locator('#main-content').waitFor();
    await extraireIaLocale(page, 'Documents TCT', 'releve-tct.png');
    obs.colonnesTct = await entetes(page);
    obs.lignesTct = await cellules(page);
    await page.getByRole('button', { name: 'Modifier la ligne 1', exact: true }).click();
    obs.champsEditionLigne1 = await page.locator('table tbody tr').first().locator('input').count();
    await page.getByRole('textbox', { name: 'Tournée, ligne 1', exact: true }).fill('T-114B');
    await page.getByRole('textbox', { name: 'Véhicule, ligne 1', exact: true }).fill('314');
    await page.getByRole('button', { name: 'Terminer la modification de la ligne 1', exact: true }).click();
    obs.ligne1ApresEdition = (await cellules(page))[0];
    obs.champsApresEdition = await page.locator('table tbody input').count();

    // Export CSV : on intercepte le lien de téléchargement créé par le script (nom + contenu).
    await page.evaluate(() => {
      const original = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function clic() {
        if (this.hasAttribute('download')) { window.__csv = { nom: this.getAttribute('download'), contenu: decodeURI(this.getAttribute('href')) }; return undefined; }
        return original.call(this);
      };
    });
    await page.getByRole('button', { name: 'Exporter CSV', exact: true }).click();
    const csv = await page.evaluate(() => window.__csv);
    obs.csvNom = csv && csv.nom.replace(/\d{4}-\d{2}-\d{2}/, 'AAAA-MM-JJ');
    obs.csvPrefixe = csv && csv.contenu.slice(0, csv.contenu.indexOf(',') + 1);
    obs.csvContenu = csv && csv.contenu.slice(obs.csvPrefixe.length).split('\n');

    // Sauvegarde : lignes insérées dans extractions_tct (clés en minuscules, utilisateur), confirmation,
    // puis retour à la vue d'ensemble.
    const avant = (await journal(page)).length;
    await page.getByRole('button', { name: 'Sauvegarder', exact: true }).click();
    await page.getByRole('status').filter({ hasText: /enregistr/i }).first().waitFor({ timeout: 10000 });
    obs.confirmationSauvegarde = propre(await page.getByRole('status').filter({ hasText: /enregistr/i }).first().innerText());
    obs.sauvegarde = (await journal(page)).slice(avant).filter((e) => e.type === 'insertion');
    await page.locator('table').waitFor({ state: 'detached', timeout: 10000 });
    obs.apresSauvegarde = (await texteMain(page)).includes('Quel document');

    // 6. IA locale : tableau OLYMEL (ses propres colonnes, réinitialisation du type).
    await extraireIaLocale(page, 'Assignations Olymel', 'olymel-semaine-47.png');
    obs.colonnesOlymel = await entetes(page);
    obs.lignesOlymel = await cellules(page);

    // 7. Déconnexion : retour à l'écran de connexion.
    await nav(page, 'Déconnexion').click();
    await page.locator('#auth-form').waitFor();
    obs.deconnecte = await page.locator('#main-content').count();
    return obs;
  },

  attentes: {
    connexionRefusee: (t) => /Dôme ou ID employé incorrect/.test(t) || 'un mauvais ID employé doit être refusé avec le message du script',
    connecteApresRefus: 0,
    connecte: 1,
    nomAffiche: true,
    domeAffiche: true,
    typeTct: true,
    extraireSansFichier: true,
    extraireApresSelectionVide: true,
    apercusSansFichier: 0,
    apercusTctAvantChangement: 1,
    extraireAvecFichier: true,
    apercusApresOlymel: (n) => n === 0 || 'passer de TCT à OLYMEL doit retirer les fichiers importés',
    typeOlymel: true,
    extraireApresOlymel: true,
    apercusRetourTct: (n) => n === 0 || 'revenir à TCT doit repartir d\'une session vide',
    erreurSansCle: (t) => t.length > 10 || "l'extraction sans clé doit afficher un message d'erreur",
    statutFichierSansCle: (t) => /Échec/i.test(t) || 'le fichier doit être marqué en échec',
    pourcentageAffiche: (v) => v === false || 'aucun pourcentage de progression ne doit être affiché (faux indicateur)',
    barreDeProgression: 0,
    tableauSansCle: 0,
    extraireRedevientDisponible: true,
    colonnesTct: COLONNES_TCT,
    lignesTct: (l) => (l.length === 4 && l.every((r) => r.length === COLONNES_TCT.length) && l[0][2] === 'T-114' && l[0][1] === 'releve-tct.png') || '4 lignes TCT complètes, fichier source et tournée en place',
    champsEditionLigne1: 17,
    ligne1ApresEdition: (r) => (r[2] === 'T-114B' && r[10] === '314') || "l'édition de la ligne 1 doit être conservée",
    champsApresEdition: 0,
    csvNom: 'extraction_tct_AAAA-MM-JJ.csv',
    csvPrefixe: 'data:text/csv;charset=utf-8,',
    csvContenu: (c) => (c.length === 5 && c[0].startsWith('Tournée,Nom,Déb tour') && c[1].startsWith('"T-114B"') && c[1].includes('"314"')) || 'CSV : en-têtes TCT + 4 lignes, avec la modification',
    confirmationSauvegarde: (t) => /enregistr/i.test(t) || 'la sauvegarde doit être confirmée',
    sauvegarde: (s) => (s.length === 1 && s[0].table === 'extractions_tct' && s[0].lignes.length === 4 && s[0].lignes[0].tournee === 'T-114B' && s[0].lignes[0].debtour === '05:40' && s[0].lignes[0].user_id === 'ad7e0000-0000-4000-8000-000000000405' && s[0].lignes[0].source_file === 'releve-tct.png') || 'une insertion de 4 lignes dans extractions_tct, clés en minuscules, avec la modification et l\'utilisateur',
    apresSauvegarde: true,
    colonnesOlymel: COLONNES_OLYMEL,
    lignesOlymel: (l) => (l.length === 5 && l.every((r) => r.length === COLONNES_OLYMEL.length) && l[0][8] === 'Lavoie, Patrick') || '5 lignes OLYMEL complètes',
    deconnecte: 0,
  },

  // États à capturer (outils/interactions.cjs), après connexion.
  etats: [
    { nom: 'import-tct', async action(page) { await nav(page, 'Documents TCT').click(); await page.locator('#source-files').setInputFiles(fichier('releve-tct.png')); await page.locator('img[alt*="releve-tct.png"]').waitFor(); } },
    {
      nom: 'erreur-sans-cle',
      async action(page) {
        await nav(page, 'Documents TCT').click();
        await page.locator('#source-files').setInputFiles(fichier('releve-tct.png'));
        await page.locator('img[alt*="releve-tct.png"]').waitFor();
        await boutonExtraire(page).click();
        await page.getByRole('alert').waitFor({ timeout: 15000 });
      },
    },
    {
      nom: 'extraction-en-cours',
      async action(page) {
        await page.goto(new URL('ia-locale/', page.url()).href, { waitUntil: 'networkidle' });
        await nav(page, 'Documents TCT').click();
        await page.locator('#source-files').setInputFiles(fichier('releve-tct.png'));
        await page.locator('img[alt*="releve-tct.png"]').waitFor();
        await boutonExtraire(page).click();
      },
    },
    { nom: 'resultats-tct', async action(page) { await page.goto(new URL('ia-locale/', page.url()).href, { waitUntil: 'networkidle' }); await extraireIaLocale(page, 'Documents TCT', 'releve-tct.png'); } },
    {
      nom: 'edition-ligne',
      async action(page) {
        await page.goto(new URL('ia-locale/', page.url()).href, { waitUntil: 'networkidle' });
        await extraireIaLocale(page, 'Documents TCT', 'releve-tct.png');
        await page.getByRole('button', { name: 'Modifier la ligne 2', exact: true }).click();
      },
    },
    { nom: 'resultats-olymel', async action(page) { await page.goto(new URL('ia-locale/', page.url()).href, { waitUntil: 'networkidle' }); await extraireIaLocale(page, 'Assignations Olymel', 'olymel-semaine-47.png'); } },
    { nom: 'parametres', async action(page) { await page.getByRole('button', { name: 'Paramètres', exact: true }).click(); } },
  ],
};
