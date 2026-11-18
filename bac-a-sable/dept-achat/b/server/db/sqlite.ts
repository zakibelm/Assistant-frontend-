import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations.ts';

export interface SqliteConnectionOptions {
  dbPath: string;
  seedDefaultOrg?: boolean;
  seedDemoFinance?: boolean;
}

export interface SqliteHandle {
  db: DatabaseSync;
  dbPath: string;
  schemaVersion: number;
  close: () => void;
}

export function openSqliteDatabase(
  options: SqliteConnectionOptions,
): SqliteHandle {
  const { dbPath, seedDefaultOrg = true, seedDemoFinance = true } = options;

  if (dbPath !== ':memory:') {
    const parentDir = path.dirname(dbPath);
    fs.mkdirSync(parentDir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA synchronous = NORMAL;');

  const schemaVersion = runMigrations(db, {
    seedDefaultOrg,
    seedDemoFinance,
  });

  return {
    db,
    dbPath,
    schemaVersion,
    close: () => {
      db.close();
    },
  };
}
