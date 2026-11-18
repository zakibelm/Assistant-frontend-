import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { hashPassword, validatePasswordPolicy } from './password.ts';
import { isUserRole, type PublicUser, type UserRole } from './types.ts';

export interface CreateUserInput {
  organizationId: string;
  email: string;
  displayName: string;
  role: UserRole;
  password: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isPlausibleEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_REGEX.test(email);
}

export async function createUser(
  db: DatabaseSync,
  input: CreateUserInput,
): Promise<PublicUser> {
  const email = normalizeEmail(input.email);
  if (!isPlausibleEmail(email)) {
    throw new Error('Adresse courriel invalide.');
  }
  if (!isUserRole(input.role)) {
    throw new Error('Rôle invalide (admin, buyer ou viewer attendu).');
  }
  const displayName = input.displayName.trim();
  if (displayName.length === 0 || displayName.length > 120) {
    throw new Error('Nom affiché invalide (1 à 120 caractères).');
  }
  const policyError = validatePasswordPolicy(input.password);
  if (policyError) {
    throw new Error(policyError);
  }

  const passwordHash = await hashPassword(input.password);
  const id = `usr-${randomUUID()}`;

  db.prepare(
    `INSERT INTO users (id, organization_id, email, display_name, role, password_hash, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
  ).run(
    id,
    input.organizationId,
    email,
    displayName,
    input.role,
    passwordHash,
    new Date().toISOString(),
  );

  return {
    id,
    organizationId: input.organizationId,
    email,
    displayName,
    role: input.role,
  };
}

export function countUsers(db: DatabaseSync): number {
  const row = db.prepare('SELECT COUNT(*) AS total FROM users').get() as {
    total: number;
  };
  return row.total;
}

/**
 * Premier administrateur : créé uniquement si AUCUN utilisateur n'existe encore et si les deux
 * variables d'environnement sont fournies. Aucun mot de passe par défaut n'existe dans le code.
 */
export async function bootstrapAdminIfNeeded(
  db: DatabaseSync,
  options: { organizationId: string; email: string; password: string },
): Promise<'created' | 'skipped_existing_users' | 'skipped_not_configured'> {
  if (!options.email || !options.password) {
    return 'skipped_not_configured';
  }
  if (countUsers(db) > 0) {
    return 'skipped_existing_users';
  }
  await createUser(db, {
    organizationId: options.organizationId,
    email: options.email,
    displayName: 'Administrateur',
    role: 'admin',
    password: options.password,
  });
  return 'created';
}
