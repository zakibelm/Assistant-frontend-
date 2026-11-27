// Couleur : conversions, contraste WCAG et règles d'un SYSTÈME de couleurs (doctrine rendu-startup).
// Fonctions pures, sans navigateur, testées par outils/tests/couleurs.test.cjs.
//
// Palette v2 (directions.json) :
//   fond, surface, texte, texteSecondaire          neutres TEINTÉS (jamais un gris pur)
//   primaire, surPrimaire                          la couleur de marque : action principale, sélection
//   secondaire, surSecondaire                      la couleur d'appui : données, illustrations, sections
//   expressive (facultatif)                        une 3e teinte rare : signature, moment fort, graphiques
//   panneau, surPanneau, accentSurPanneau          (facultatif) section ou volet sombre
//   degrade (facultatif) : { de, vers, role }      dégradé signature (maillage, halo du héros…)
// L'ancienne palette à un seul « accent » (v1) est refusée : elle produisait 9 directions sur 9 en
// « fond gris pâle + cartes blanches + un accent ».

const hex2rgb = (hex) => {
  const h = String(hex).trim().replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(v)) throw new Error(`couleur invalide : ${hex}`);
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
};
const lineaire = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

function luminance(hex) {
  const [r, g, b] = hex2rgb(hex).map(lineaire);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 10) / 10;
}

// sRGB → OKLCH (Björn Ottosson). L ∈ [0,1], C ≈ [0,0.37], H en degrés.
function rgb2oklch([r8, g8, b8]) {
  const [r, g, b] = [r8, g8, b8].map(lineaire);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.hypot(A, B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C, H };
}
const oklch = (hex) => rgb2oklch(hex2rgb(hex));
const ecartTeinte = (h1, h2) => { const d = Math.abs(h1 - h2) % 360; return d > 180 ? 360 - d : d; };

// Familles de teintes, pour nommer et compter (mesures de rendu).
const FAMILLES = [[20, 'rouge'], [50, 'orange'], [85, 'jaune'], [130, 'vert-jaune'], [170, 'vert'], [205, 'sarcelle'], [245, 'cyan-bleu'], [275, 'bleu'], [305, 'indigo-violet'], [340, 'magenta'], [360, 'rouge']];
const famille = (H) => FAMILLES.find(([max]) => H < max)[1];

// Polices « par défaut » des interfaces générées : interdites pour les TITRES (le texte courant peut
// les garder si la marque les impose). Une police de titre doit avoir un caractère choisi.
const POLICES_GENERIQUES = ['inter', 'roboto', 'open sans', 'arial', 'helvetica', 'helvetica neue', 'system-ui', 'segoe ui',
  'lato', 'montserrat', 'poppins', 'dm sans', 'plus jakarta sans', 'manrope', 'nunito', 'nunito sans', 'source sans 3',
  'source sans pro', 'ibm plex sans', 'work sans', 'noto sans', 'raleway', 'figtree', 'outfit', '-apple-system', 'sans-serif'];
const policeGenerique = (famille) => POLICES_GENERIQUES.includes(String(famille || '').toLowerCase().replace(/["']/g, '').trim());

// Paires de contraste vérifiées (premier sur second, minimum).
const PAIRES = [
  ['texte', 'fond', 4.5, 'texte sur fond'],
  ['texte', 'surface', 4.5, 'texte sur surface'],
  ['texteSecondaire', 'fond', 4.5, 'texte secondaire sur fond'],
  ['texteSecondaire', 'surface', 4.5, 'texte secondaire sur surface'],
  ['surPrimaire', 'primaire', 4.5, 'texte sur primaire (boutons)'],
  ['primaire', 'fond', 3, 'primaire sur fond (composants)'],
  ['surSecondaire', 'secondaire', 4.5, 'texte sur secondaire'],
  ['secondaire', 'fond', 3, 'secondaire sur fond (composants, graphiques)'],
  ['expressive', 'fond', 3, 'expressive sur fond'],
  ['surPanneau', 'panneau', 4.5, 'texte sur panneau sombre'],
  ['accentSurPanneau', 'panneau', 3, 'accent sur panneau sombre'],
];

// Contrôle d'une palette v2. Renvoie { contrastes, problemes, notes }.
function verifierPalette(p = {}) {
  const problemes = []; const notes = [];
  if (p.accent && !p.primaire) {
    problemes.push('palette v1 (un seul « accent ») refusée : donner primaire + secondaire (+ expressive facultative), voir outils/couleurs.cjs');
    return { contrastes: [], problemes, notes };
  }
  for (const k of ['fond', 'surface', 'texte', 'texteSecondaire', 'primaire', 'surPrimaire', 'secondaire', 'surSecondaire']) {
    if (!p[k]) problemes.push(`palette : « ${k} » manquant`);
  }
  for (const [k, v] of Object.entries(p)) {
    if (k === 'degrade') continue;
    try { hex2rgb(v); } catch { problemes.push(`palette : « ${k} » n'est pas une couleur hex (${v})`); }
  }
  if (problemes.length) return { contrastes: [], problemes, notes };

  const contrastes = PAIRES.filter(([a, b]) => p[a] && p[b]).map(([a, b, min, lib]) => {
    const valeur = contraste(p[a], p[b]);
    if (valeur < min) problemes.push(`${lib} ${valeur}:1 < ${min}:1`);
    return { lib, valeur, min, ok: valeur >= min };
  });

  // Système de couleurs : deux vraies couleurs, de teintes distinctes.
  const pr = oklch(p.primaire); const se = oklch(p.secondaire);
  if (pr.C < 0.08) problemes.push(`primaire trop terne (chroma OKLCH ${pr.C.toFixed(3)} < 0,08) : la marque doit avoir une couleur`);
  if (se.C < 0.06) problemes.push(`secondaire trop terne (chroma ${se.C.toFixed(3)} < 0,06) : un gris n'est pas une couleur secondaire`);
  const ecart = ecartTeinte(pr.H, se.H);
  if (pr.C >= 0.08 && se.C >= 0.06 && ecart < 30) problemes.push(`primaire et secondaire de même teinte (écart ${Math.round(ecart)}° < 30°) : c'est un camaïeu, pas une combinaison`);
  else notes.push(`harmonie : ${famille(pr.H)} × ${famille(se.H)}, écart ${Math.round(ecart)}° (${ecart >= 150 ? 'complémentaire' : ecart >= 90 ? 'triadique / contraste franc' : 'analogue décalé'})`);
  if (p.expressive) {
    const ex = oklch(p.expressive);
    const min = Math.min(ecartTeinte(ex.H, pr.H), ecartTeinte(ex.H, se.H));
    if (min < 25) problemes.push(`expressive trop proche de primaire ou secondaire (écart ${Math.round(min)}° < 25°)`);
  }
  // Neutres teintés : le fond ne doit pas être un gris mort.
  const fo = oklch(p.fond);
  if (fo.C < 0.004 && fo.L > 0.3) notes.push('fond en gris pur : préférer un neutre teinté vers la primaire ou la secondaire');
  // Dégradé signature : entre deux couleurs de la palette, avec un rôle.
  if (p.degrade) {
    const { de, vers, role } = p.degrade;
    if (!de || !vers || !role) problemes.push('degrade : { de, vers, role } attendus');
    else {
      const a = oklch(de); const b = oklch(vers);
      const violetBleu = (h) => h >= 255 && h <= 310;
      if (violetBleu(a.H) && violetBleu(b.H) && a.C > 0.1 && b.C > 0.1) problemes.push('degrade violet → bleu : le dégradé par défaut des pages générées, refusé');
    }
  }
  return { contrastes, problemes, notes };
}

module.exports = { hex2rgb, luminance, contraste, oklch, rgb2oklch, ecartTeinte, famille, policeGenerique, POLICES_GENERIQUES, PAIRES, verifierPalette };
