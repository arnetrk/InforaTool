import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'infora.db');

let db;

function getDb() {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS forms (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      share_token TEXT UNIQUE,
      approved_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS fields (
      id TEXT PRIMARY KEY,
      form_id TEXT NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      field_type TEXT NOT NULL DEFAULT 'text',
      value TEXT NOT NULL DEFAULT '',
      required INTEGER NOT NULL DEFAULT 0,
      fim_key TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS proposals (
      id TEXT PRIMARY KEY,
      form_id TEXT NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
      field_id TEXT NOT NULL REFERENCES fields(id) ON DELETE CASCADE,
      author TEXT NOT NULL DEFAULT 'Gast',
      suggested_value TEXT NOT NULL DEFAULT '',
      comment TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS proposal_comments (
      id TEXT PRIMARY KEY,
      proposal_id TEXT NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
      author TEXT NOT NULL DEFAULT 'Gast',
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_fields_form ON fields(form_id);
    CREATE INDEX IF NOT EXISTS idx_proposals_form ON proposals(form_id);
    CREATE INDEX IF NOT EXISTS idx_proposals_field ON proposals(field_id);
    CREATE INDEX IF NOT EXISTS idx_comments_proposal ON proposal_comments(proposal_id);
  `);
}

export function query(sql, params = []) {
  return getDb().prepare(sql).all(...params);
}

export function queryOne(sql, params = []) {
  return getDb().prepare(sql).get(...params);
}

export function run(sql, params = []) {
  return getDb().prepare(sql).run(...params);
}

export function getFormWithFields(formId) {
  const form = queryOne('SELECT * FROM forms WHERE id = ?', [formId]);
  if (!form) return null;
  const fields = query(
    'SELECT * FROM fields WHERE form_id = ? ORDER BY position ASC, rowid ASC',
    [formId]
  );
  return { ...form, fields };
}

export function getFormByToken(token) {
  const form = queryOne('SELECT * FROM forms WHERE share_token = ?', [token]);
  if (!form) return null;
  const fields = query(
    'SELECT * FROM fields WHERE form_id = ? ORDER BY position ASC, rowid ASC',
    [form.id]
  );
  const proposals = query(
    `SELECT p.*, f.label AS field_label
     FROM proposals p JOIN fields f ON f.id = p.field_id
     WHERE p.form_id = ? ORDER BY p.created_at ASC`,
    [form.id]
  );
  const comments = query(
    `SELECT c.*, p.field_id FROM proposal_comments c
     JOIN proposals p ON p.id = c.proposal_id
     WHERE p.form_id = ? ORDER BY c.created_at ASC`,
    [form.id]
  );
  return { ...form, fields, proposals, comments };
}
