import type { DatabaseSync } from 'node:sqlite';

export const DEFAULT_ORGANIZATION_ID = 'org-dept-achat-default';

export interface MigrationDefinition {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: MigrationDefinition[] = [
  {
    version: 1,
    name: '001_b2_multi_tenant_foundation',
    sql: `
      CREATE TABLE IF NOT EXISTS organizations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        locale TEXT NOT NULL DEFAULT 'fr-CA',
        time_zone TEXT NOT NULL DEFAULT 'America/Toronto',
        currency TEXT NOT NULL DEFAULT 'CAD',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        display_name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'buyer',
        password_hash TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        UNIQUE(organization_id, email)
      );
      CREATE INDEX IF NOT EXISTS idx_users_org_email ON users(organization_id, email);

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_org_user ON sessions(organization_id, user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_conversations_org_updated ON conversations(organization_id, updated_at DESC);

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'system')),
        content TEXT NOT NULL,
        eligible_agent_ids_json TEXT NOT NULL,
        excluded_agent_ids_json TEXT NOT NULL,
        status TEXT NOT NULL,
        error_json TEXT,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_messages_org_conv_created ON messages(organization_id, conversation_id, created_at ASC);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        resource_id TEXT,
        metadata_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_logs_org_created ON audit_logs(organization_id, created_at DESC);

      CREATE TABLE IF NOT EXISTS financial_transactions (
        id TEXT PRIMARY KEY,
        organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('revenue', 'expense')),
        category TEXT NOT NULL,
        label TEXT NOT NULL,
        counterparty TEXT NOT NULL,
        amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
        currency TEXT NOT NULL DEFAULT 'CAD',
        status TEXT NOT NULL CHECK (status IN ('posted', 'approved', 'pending')),
        occurred_on TEXT NOT NULL,
        is_demo INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_finance_org_date ON financial_transactions(organization_id, occurred_on DESC);
      CREATE INDEX IF NOT EXISTS idx_finance_org_kind ON financial_transactions(organization_id, kind);
    `,
  },
  {
    version: 2,
    name: '002_b3_authentication',
    sql: `
      ALTER TABLE users ADD COLUMN failed_login_count INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE users ADD COLUMN locked_until TEXT;
      ALTER TABLE users ADD COLUMN last_login_at TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique ON users(lower(email));

      ALTER TABLE sessions ADD COLUMN csrf_token TEXT NOT NULL DEFAULT '';
      ALTER TABLE sessions ADD COLUMN last_seen_at TEXT NOT NULL DEFAULT '';

      -- organization_id devient facultatif : un échec de connexion sur un compte inconnu n'a pas d'organisation.
      CREATE TABLE audit_logs_b3 (
        id TEXT PRIMARY KEY,
        organization_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
        actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
        action TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        resource_id TEXT,
        metadata_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      INSERT INTO audit_logs_b3 (id, organization_id, actor_user_id, action, resource_type, resource_id, metadata_json, created_at)
        SELECT id, organization_id, actor_user_id, action, resource_type, resource_id, metadata_json, created_at FROM audit_logs;
      DROP TABLE audit_logs;
      ALTER TABLE audit_logs_b3 RENAME TO audit_logs;
      CREATE INDEX IF NOT EXISTS idx_audit_logs_org_created ON audit_logs(organization_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created ON audit_logs(action, created_at DESC);
    `,
  },
];

function formatYearMonthOffset(monthsAgo: number, day: number): string {
  const now = new Date();
  const d = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day),
  );
  return d.toISOString().slice(0, 10);
}

export function getDemoFinancialSeeds(): Array<{
  id: string;
  kind: 'revenue' | 'expense';
  category: string;
  label: string;
  counterparty: string;
  amountCents: number;
  status: 'posted' | 'approved' | 'pending';
  occurredOn: string;
}> {
  return [
    {
      id: 'demo-fin-01',
      kind: 'revenue',
      category: 'Dotation budgétaire',
      label: 'Enveloppe trimestrielle Achats T2',
      counterparty: 'Direction Financière',
      amountCents: 18500000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(5, 3),
    },
    {
      id: 'demo-fin-02',
      kind: 'expense',
      category: 'Équipement TI',
      label: 'Postes de travail ingénierie (lot 1)',
      counterparty: 'TechnoNord Québec',
      amountCents: 6420000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(5, 14),
    },
    {
      id: 'demo-fin-03',
      kind: 'expense',
      category: 'Licences & SaaS',
      label: 'Renouvellement suite ERP achats',
      counterparty: 'CloudOps Canada',
      amountCents: 2150000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(4, 6),
    },
    {
      id: 'demo-fin-04',
      kind: 'revenue',
      category: 'Économies négociées',
      label: 'Ristourne volume contrat annuel',
      counterparty: 'BureauPro Montréal',
      amountCents: 3890000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(4, 19),
    },
    {
      id: 'demo-fin-05',
      kind: 'expense',
      category: 'Mobilier & Aménagement',
      label: 'Chaises ergonomiques certifiées',
      counterparty: 'ErgoEspace Inc.',
      amountCents: 4180000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(3, 8),
    },
    {
      id: 'demo-fin-06',
      kind: 'revenue',
      category: 'Dotation budgétaire',
      label: 'Réallocation projet modernisation',
      counterparty: 'Direction Opérations',
      amountCents: 14200000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(3, 21),
    },
    {
      id: 'demo-fin-07',
      kind: 'expense',
      category: 'Logistique & Transport',
      label: 'Fret et distribution inter-sites',
      counterparty: 'Transit Express Saint-Laurent',
      amountCents: 1940000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(2, 11),
    },
    {
      id: 'demo-fin-08',
      kind: 'revenue',
      category: 'Refacturation interne',
      label: 'Imputation matériel département R&D',
      counterparty: 'Département R&D',
      amountCents: 5640000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(2, 24),
    },
    {
      id: 'demo-fin-09',
      kind: 'expense',
      category: 'Équipement TI',
      label: 'Écrans 27 pouces & stations accueil',
      counterparty: 'TechnoNord Québec',
      amountCents: 4860000,
      status: 'approved',
      occurredOn: formatYearMonthOffset(1, 9),
    },
    {
      id: 'demo-fin-10',
      kind: 'revenue',
      category: 'Dotation budgétaire',
      label: 'Budget opérationnel courant',
      counterparty: 'Direction Financière',
      amountCents: 12900000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(1, 18),
    },
    {
      id: 'demo-fin-11',
      kind: 'expense',
      category: 'Services professionnels',
      label: 'Audit conformité fournisseurs',
      counterparty: 'Cabinet VérifPlus',
      amountCents: 2750000,
      status: 'posted',
      occurredOn: formatYearMonthOffset(0, 4),
    },
    {
      id: 'demo-fin-12',
      kind: 'expense',
      category: 'Licences & SaaS',
      label: 'Extension connecteurs fournisseurs',
      counterparty: 'CloudOps Canada',
      amountCents: 1680000,
      status: 'pending',
      occurredOn: formatYearMonthOffset(0, 12),
    },
    {
      id: 'demo-fin-13',
      kind: 'revenue',
      category: 'Économies négociées',
      label: 'Remise tarifaire renégociation Q4',
      counterparty: 'TechnoNord Québec',
      amountCents: 3120000,
      status: 'approved',
      occurredOn: formatYearMonthOffset(0, 15),
    },
  ];
}

export function seedDemoFinancialLedger(
  db: DatabaseSync,
  organizationId: string,
): void {
  const now = new Date().toISOString();
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO financial_transactions (
      id, organization_id, kind, category, label, counterparty,
      amount_cents, currency, status, occurred_on, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'CAD', ?, ?, 1, ?)
  `);

  for (const row of getDemoFinancialSeeds()) {
    insertStmt.run(
      `${organizationId}:${row.id}`,
      organizationId,
      row.kind,
      row.category,
      row.label,
      row.counterparty,
      row.amountCents,
      row.status,
      row.occurredOn,
      now,
    );
  }
}

export function runMigrations(
  db: DatabaseSync,
  options: { seedDefaultOrg?: boolean; seedDemoFinance?: boolean } = {},
): number {
  const { seedDefaultOrg = true, seedDemoFinance = true } = options;

  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare('SELECT version FROM schema_migrations')
    .all() as Array<{ version: number }>;
  const appliedVersions = new Set(appliedRows.map((r) => r.version));

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
  );

  for (const migration of MIGRATIONS) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    db.exec('BEGIN');
    try {
      db.exec(migration.sql);
      insertMigration.run(
        migration.version,
        migration.name,
        new Date().toISOString(),
      );
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  if (seedDefaultOrg) {
    const now = new Date().toISOString();
    db.prepare(
      `INSERT OR IGNORE INTO organizations (id, name, slug, locale, time_zone, currency, created_at)
       VALUES (?, ?, ?, 'fr-CA', 'America/Toronto', 'CAD', ?)`,
    ).run(
      DEFAULT_ORGANIZATION_ID,
      'Dept achat — Organisation principale',
      'dept-achat-principal',
      now,
    );

    if (seedDemoFinance) {
      const existingCount = db
        .prepare(
          'SELECT COUNT(*) as total FROM financial_transactions WHERE organization_id = ?',
        )
        .get(DEFAULT_ORGANIZATION_ID) as { total: number };
      if (existingCount.total === 0) {
        seedDemoFinancialLedger(db, DEFAULT_ORGANIZATION_ID);
      }
    }
  }

  const maxRow = db
    .prepare('SELECT COALESCE(MAX(version), 0) as version FROM schema_migrations')
    .get() as { version: number };

  return maxRow.version;
}
