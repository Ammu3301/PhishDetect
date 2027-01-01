import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const defaultDbPath = path.resolve('data/phishdetect.db');
const resolvedDbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : defaultDbPath;

fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });

export const db = new DatabaseSync(resolvedDbPath);

db.exec(`PRAGMA journal_mode = WAL;`);
db.exec(`PRAGMA foreign_keys = ON;`);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    bio TEXT NOT NULL DEFAULT '',
    organization TEXT NOT NULL DEFAULT '',
    job_role TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    pin_hash TEXT NOT NULL,
    token_version INTEGER NOT NULL DEFAULT 1,
    failed_pin_attempts INTEGER NOT NULL DEFAULT 0,
    pin_locked_until INTEGER NOT NULL DEFAULT 0,
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    login_locked_until INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS scans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    url TEXT NOT NULL,
    normalized_url TEXT NOT NULL,
    domain TEXT NOT NULL,
    prediction TEXT NOT NULL,
    risk_level TEXT NOT NULL,
    phishing_probability REAL NOT NULL,
    extracted_features_json TEXT NOT NULL,
    indicators_json TEXT NOT NULL,
    threat_intel_json TEXT,
    model_version TEXT NOT NULL,
    inference_engine TEXT NOT NULL,
    scanned_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_scans_user_date ON scans(user_id, scanned_at DESC);
  CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id, used, expires_at);

  CREATE TABLE IF NOT EXISTS contact_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS scan_feedback (
    id TEXT PRIMARY KEY,
    scan_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    url TEXT NOT NULL,
    model_prediction TEXT NOT NULL,
    suggested_label TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_feedback_user_scan ON scan_feedback(user_id, scan_id);
`);

// Safe migration for pre-existing SQLite DB files missing profile columns
const existingCols = new Set(
  (db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>).map((c) => c.name)
);
if (!existingCols.has('bio')) {
  db.exec(`ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT '';`);
}
if (!existingCols.has('organization')) {
  db.exec(`ALTER TABLE users ADD COLUMN organization TEXT NOT NULL DEFAULT '';`);
}
if (!existingCols.has('job_role')) {
  db.exec(`ALTER TABLE users ADD COLUMN job_role TEXT NOT NULL DEFAULT '';`);
}

// Safe migration for pre-existing scans table missing threat_intel_json
const existingScanCols = new Set(
  (db.prepare('PRAGMA table_info(scans)').all() as Array<{ name: string }>).map((c) => c.name)
);
if (!existingScanCols.has('threat_intel_json')) {
  db.exec(`ALTER TABLE scans ADD COLUMN threat_intel_json TEXT;`);
}

export interface UserRow {
  id: string;
  full_name: string;
  email: string;
  bio: string;
  organization: string;
  job_role: string;
  password_hash: string;
  pin_hash: string;
  token_version: number;
  failed_pin_attempts: number;
  pin_locked_until: number;
  failed_login_attempts: number;
  login_locked_until: number;
  created_at: string;
}

export interface ScanRow {
  id: string;
  user_id: string;
  url: string;
  normalized_url: string;
  domain: string;
  prediction: string;
  risk_level: string;
  phishing_probability: number;
  extracted_features_json: string;
  indicators_json: string;
  threat_intel_json?: string | null;
  model_version: string;
  inference_engine: string;
  scanned_at: string;
}
