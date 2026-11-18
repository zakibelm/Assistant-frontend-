import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAppWithResources } from './server/app.ts';
import { bootstrapAdminIfNeeded } from './server/auth/userService.ts';
import { DEFAULT_ORGANIZATION_ID } from './server/db/migrations.ts';
import { loadServerConfig } from './server/config/env.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  const config = loadServerConfig();
  const isProduction = config.nodeEnv === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  const { app, sqlite, close } = createAppWithResources({
    mode: isProduction ? 'production' : 'development',
    distDir,
    dbPath: config.sqliteDbPath,
    trustProxy: config.trustProxy,
    orchestratorRateLimitWindowMs: config.orchestratorRateLimitWindowMs,
    orchestratorRateLimitMax: config.orchestratorRateLimitMax,
    healthRateLimitMax: config.healthRateLimitMax,
  });

  const bootstrap = await bootstrapAdminIfNeeded(sqlite.db, {
    organizationId: DEFAULT_ORGANIZATION_ID,
    email: config.adminBootstrapEmail,
    password: config.adminBootstrapPassword,
  });
  if (bootstrap === 'created') {
    console.info('[dept-achat] Premier administrateur créé à partir des variables ADMIN_BOOTSTRAP_*.');
  } else if (bootstrap === 'skipped_not_configured' && sqlite.db) {
    console.warn(
      '[dept-achat] Aucun utilisateur et aucun ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD : connexion impossible. Voir `npm run user:create`.',
    );
  }

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(config.port, config.host, () => {
    console.info(
      `[dept-achat] Serveur B3 prêt sur http://${config.host}:${config.port} (NODE_ENV=${config.nodeEnv}, mode=${isProduction ? 'production' : 'development'}, sqlite=v${sqlite.schemaVersion})`,
    );
  });

  const shutdown = () => {
    server.close(() => {
      close();
      process.exit(0);
    });
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[dept-achat] Échec du démarrage du serveur :', err);
  process.exit(1);
});
