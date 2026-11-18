/** Avatar en initiales, calculé à partir d'un vrai nom (fournisseur, source, utilisateur) : jamais de photo ni de nom inventé. */
const TEINTES = [
  ['#ece8ff', '#4a2fd1'],
  ['#e6f6f1', '#046652'],
  ['#fdecef', '#a3183a'],
  ['#e3f3f8', '#0b5f75'],
  ['#fff1db', '#7a4510'],
  ['var(--color-gris-lavande)', '#2a1a7a'],
] as const;

export function initiales(nom: string): string {
  const mots = nom
    .replace(/[&·,.()-]/g, ' ')
    .split(/\s+/)
    .filter((m) => m.length > 1 || /[A-ZÀ-Ý0-9]/.test(m));
  if (mots.length === 0) return '?';
  const a = mots[0][0] ?? '';
  const b = mots.length > 1 ? (mots[mots.length - 1][0] ?? '') : (mots[0][1] ?? '');
  return (a + b).toUpperCase();
}

function teinte(nom: string) {
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TEINTES[h % TEINTES.length];
}

export function Avatar({ nom, taille = 36, carre = false }: { nom: string; taille?: number; carre?: boolean }) {
  const [fond, encre] = teinte(nom);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-display font-semibold ${carre ? 'rounded-xl' : 'rounded-full'}`}
      style={{ width: taille, height: taille, backgroundColor: fond, color: encre, fontSize: Math.round(taille * 0.36) }}
    >
      {initiales(nom)}
    </span>
  );
}
