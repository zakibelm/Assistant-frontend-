import { hash, verify } from '@node-rs/argon2';

/**
 * Argon2id — paramètres recommandés OWASP (minimum) : 19 MiB de mémoire, 2 itérations, 1 voie.
 * Algorithm.Argon2id vaut 2 dans @node-rs/argon2 (const enum, donc valeur numérique ici).
 */
const ARGON2ID = 2 as never;
const ARGON2_OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
};

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

export function validatePasswordPolicy(password: unknown): string | null {
  if (typeof password !== 'string') return 'Le mot de passe est requis.';
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX_LENGTH} caractères.`;
  }
  return null;
}

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
  storedHash: string,
  password: string,
): Promise<boolean> {
  try {
    return await verify(storedHash, password);
  } catch {
    return false;
  }
}

let dummyHashPromise: Promise<string> | null = null;

/**
 * Hachage factice calculé une fois : permet de dépenser le même temps de vérification pour un compte
 * inconnu que pour un compte existant (anti-énumération par temps de réponse).
 */
export function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword('mot-de-passe-factice-anti-enumeration');
  return dummyHashPromise;
}
