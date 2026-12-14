import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function openDatabase(customPath) {
  const dbPath =
    customPath ||
    process.env.MERRYME_DB_PATH ||
    path.join(__dirname, 'data', 'merryme.sqlite');

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS greetings (
      slug TEXT PRIMARY KEY,
      card_json TEXT NOT NULL,
      admin_token_hash TEXT NOT NULL,
      is_public INTEGER NOT NULL DEFAULT 0,
      passcode_hash TEXT,
      group_enabled INTEGER NOT NULL DEFAULT 1,
      group_locked INTEGER NOT NULL DEFAULT 0,
      show_contributor_names INTEGER NOT NULL DEFAULT 1,
      require_moderation INTEGER NOT NULL DEFAULT 0,
      reports_count INTEGER NOT NULL DEFAULT 0,
      is_flagged INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS group_contributions (
      id TEXT PRIMARY KEY,
      greeting_slug TEXT NOT NULL REFERENCES greetings(slug) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      show_name INTEGER NOT NULL DEFAULT 1,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_contrib_slug ON group_contributions(greeting_slug, created_at);

    CREATE TABLE IF NOT EXISTS scheduled_deliveries (
      id TEXT PRIMARY KEY,
      greeting_slug TEXT NOT NULL REFERENCES greetings(slug) ON DELETE CASCADE,
      admin_token_hash TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT,
      delivery_channel TEXT NOT NULL DEFAULT 'link',
      timezone TEXT NOT NULL,
      deliver_at_utc INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'scheduled',
      status_detail TEXT,
      delivered_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sched_due ON scheduled_deliveries(status, deliver_at_utc);

    CREATE TABLE IF NOT EXISTS abuse_reports (
      id TEXT PRIMARY KEY,
      greeting_slug TEXT NOT NULL REFERENCES greetings(slug) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  return db;
}
