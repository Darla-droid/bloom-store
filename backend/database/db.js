import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { seed } from './seed.js';

export const databasePath = fileURLToPath(new URL('../../data/bloomstore.db', import.meta.url));

export function transaction(db, callback) {
 db.exec('BEGIN IMMEDIATE');
 try {
  const result = callback();
  db.exec('COMMIT');
  return result;
 } catch (error) {
  db.exec('ROLLBACK');
  throw error;
 }
}

export function openDatabase(path = databasePath) {
 mkdirSync(dirname(path), { recursive: true });
 const db = new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
 transaction(db, () => {
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  seed(db);
 });
 return db;
}
