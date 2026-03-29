import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join } from 'path';

const DB_PATH = process.env.DB_PATH || join(__dirname, '../../../data/turnosuy.db');
const SCHEMA_PATH = join(__dirname, 'schema.sql');

export const db: Database.Database = new Database(DB_PATH);

// Initialize database with schema
export function initDatabase() {
  const schema = readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schema);
  console.log('✓ Database initialized');
}

// Helper to generate UUID
export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Generic query helpers
export function run(sql: string, params: any[] = []) {
  return db.prepare(sql).run(...params);
}

export function get<T>(sql: string, params: any[] = []): T | undefined {
  return db.prepare(sql).get(...params) as T | undefined;
}

export function all<T>(sql: string, params: any[] = []): T[] {
  return db.prepare(sql).all(...params) as T[];
}
