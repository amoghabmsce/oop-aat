import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { getDbConfig } from '../src/config/db.js';
import { initDatabase, splitSqlStatements } from './db-init.js';
import { seedDatabase } from './db-seed.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const resetPath = path.resolve(__dirname, '../sql/reset.sql');

async function main() {
  const args = process.argv.slice(2);
  const cfg = getDbConfig();
  const allowedHosts = ['127.0.0.1', 'localhost'];

  if (!allowedHosts.includes(cfg.host)) {
    throw new Error(`Refusing db:reset: DB_HOST must be 127.0.0.1 or localhost (got ${cfg.host}).`);
  }

  if (!args.includes('--yes')) {
    throw new Error('Refusing db:reset: pass --yes to confirm resetting the local database.');
  }

  const expectedDb = process.env.DB_NAME || 'campus_connect_dbms';
  if (cfg.database !== expectedDb) {
    throw new Error(`Refusing db:reset: database mismatch (${cfg.database} !== ${expectedDb}).`);
  }

  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    allowPublicKeyRetrieval: true,
  });

  const tables = [
    'departments',
    'students',
    'skill_categories',
    'skills',
    'skill_posts',
    'skill_post_skills',
    'skill_requests',
    'skill_sessions',
    'team_posts',
    'team_post_skills',
    'team_members',
  ];

  try {
    console.log(`[db:reset] Row counts to be removed in ${cfg.database}:`);
    for (const tbl of tables) {
      try {
        const [[{ cnt }]] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${tbl}\``);
        console.log(`  - ${tbl}: ${cnt}`);
      } catch {
        console.log(`  - ${tbl}: (missing)`);
      }
    }

    const sqlText = fs.readFileSync(resetPath, 'utf8');
    for (const stmt of splitSqlStatements(sqlText)) {
      await conn.query(stmt);
    }
  } finally {
    await conn.end();
  }

  await initDatabase(cfg.database);
  await seedDatabase(cfg.database);
  console.log('[db:reset] Reset, re-initialized, and seeded successfully.');
}

main().catch((err) => {
  console.error('[db:reset] Aborted:', err.message);
  process.exitCode = 1;
});
