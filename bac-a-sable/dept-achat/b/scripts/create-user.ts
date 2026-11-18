/**
 * Crée un utilisateur (et son organisation si nécessaire).
 * Usage (le mot de passe passe par l'environnement, jamais par un argument de ligne de commande) :
 *   NEW_USER_EMAIL=a@b.ca NEW_USER_PASSWORD='...' NEW_USER_ROLE=admin npm run user:create
 * Variables : NEW_USER_EMAIL, NEW_USER_PASSWORD, NEW_USER_ROLE (admin|buyer|viewer, défaut buyer),
 * NEW_USER_NAME, NEW_USER_ORG_SLUG (défaut : organisation principale), NEW_USER_ORG_NAME.
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { createUser } from '../server/auth/userService.ts';
import { isUserRole } from '../server/auth/types.ts';
import { loadServerConfig } from '../server/config/env.ts';
import { openSqliteDatabase } from '../server/db/sqlite.ts';

async function main(): Promise<void> {
  const email = process.env.NEW_USER_EMAIL?.trim() ?? '';
  const password = process.env.NEW_USER_PASSWORD ?? '';
  const role = process.env.NEW_USER_ROLE?.trim() || 'buyer';
  const displayName = process.env.NEW_USER_NAME?.trim() || email.split('@')[0] || 'Utilisateur';
  const orgSlug = process.env.NEW_USER_ORG_SLUG?.trim() || 'dept-achat-principal';
  const orgName = process.env.NEW_USER_ORG_NAME?.trim() || orgSlug;

  if (!email || !password) {
    throw new Error('NEW_USER_EMAIL et NEW_USER_PASSWORD sont requis.');
  }
  if (!isUserRole(role)) {
    throw new Error('NEW_USER_ROLE doit valoir admin, buyer ou viewer.');
  }

  const config = loadServerConfig();
  const sqlite = openSqliteDatabase({
    dbPath: config.sqliteDbPath,
    seedDefaultOrg: true,
    seedDemoFinance: false,
  });

  try {
    let org = sqlite.db
      .prepare('SELECT id FROM organizations WHERE slug = ?')
      .get(orgSlug) as { id: string } | undefined;
    if (!org) {
      const id = `org-${randomUUID()}`;
      sqlite.db
        .prepare(
          `INSERT INTO organizations (id, name, slug, created_at) VALUES (?, ?, ?, ?)`,
        )
        .run(id, orgName, orgSlug, new Date().toISOString());
      org = { id };
    }

    const user = await createUser(sqlite.db, {
      organizationId: org.id,
      email,
      displayName,
      role,
      password,
    });
    console.info(`Utilisateur créé : ${user.email} (rôle ${user.role}, organisation ${orgSlug}).`);
  } finally {
    sqlite.close();
  }
}

main().catch((error: unknown) => {
  console.error('Échec :', error instanceof Error ? error.message : error);
  process.exit(1);
});
