import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { getDbConfig } from '../src/config/db.js';
import { splitSqlStatements } from './db-init.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedPath = path.resolve(__dirname, '../sql/seed.sql');

export async function seedDatabase(targetDbName) {
  const cfg = getDbConfig(targetDbName);
  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    allowPublicKeyRetrieval: true,
  });

  try {
    const [[{ cnt: deptCount }]] = await conn.query('SELECT COUNT(*) AS cnt FROM departments');
    const [[{ cnt: studCount }]] = await conn.query('SELECT COUNT(*) AS cnt FROM students');
    if (deptCount > 0 || studCount > 0) {
      throw new Error('Tables are not empty. Refusing to seed non-empty database.');
    }

    const sqlText = fs.readFileSync(seedPath, 'utf8');
    const statements = splitSqlStatements(sqlText);
    for (const stmt of statements) {
      await conn.query(stmt);
    }
  } finally {
    await conn.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDatabase()
    .then(() => {
      console.log('[db:seed] Seed data loaded successfully.');
    })
    .catch((err) => {
      console.error('[db:seed] Failed:', err.message);
      process.exitCode = 1;
    });
}
