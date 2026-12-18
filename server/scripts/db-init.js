import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { getDbConfig } from '../src/config/db.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlDir = path.resolve(__dirname, '../sql');

export function splitSqlStatements(sqlText) {
  const statements = [];
  let delimiter = ';';
  let buffer = '';

  for (const rawLine of sqlText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (/^DELIMITER\s+(\S+)$/i.test(trimmed)) {
      if (buffer.trim()) {
        statements.push(buffer.trim());
        buffer = '';
      }
      delimiter = trimmed.replace(/^DELIMITER\s+/i, '').trim();
      continue;
    }

    if (trimmed.startsWith('--') || trimmed === '') {
      continue;
    }

    buffer += rawLine + '\n';
    if (buffer.trimEnd().endsWith(delimiter)) {
      const idx = buffer.lastIndexOf(delimiter);
      const stmt = buffer.slice(0, idx).trim();
      if (stmt) statements.push(stmt);
      buffer = '';
    }
  }

  if (buffer.trim()) {
    statements.push(buffer.trim());
  }

  return statements;
}

export async function initDatabase(targetDbName) {
  const cfg = getDbConfig(targetDbName);
  if (!/^[a-zA-Z0-9_]+$/.test(cfg.database)) {
    throw new Error(`Invalid database name: ${cfg.database}`);
  }

  const rootConn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    allowPublicKeyRetrieval: true,
  });

  try {
    await rootConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await rootConn.end();
  }

  const conn = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    allowPublicKeyRetrieval: true,
  });

  try {
    for (const file of ['schema.sql', 'views.sql', 'triggers.sql', 'procedures.sql']) {
      const sqlText = fs.readFileSync(path.join(sqlDir, file), 'utf8');
      const statements = splitSqlStatements(sqlText);
      for (const stmt of statements) {
        await conn.query(stmt);
      }
    }
  } finally {
    await conn.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  initDatabase()
    .then(() => {
      console.log('[db:init] Schema, views, triggers, and procedures applied.');
    })
    .catch((err) => {
      console.error('[db:init] Failed:', err.message);
      process.exitCode = 1;
    });
}
