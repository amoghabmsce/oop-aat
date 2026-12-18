process.env.NODE_ENV = 'test';

import http from 'node:http';
import dotenv from 'dotenv';
import app from '../src/app.js';
import { closePool, getPool } from '../src/config/db.js';
import { initDatabase } from '../scripts/db-init.js';
import { seedDatabase } from '../scripts/db-seed.js';

dotenv.config();

let server = null;
let baseUrl = '';
let initialized = false;

export async function startTestServer() {
  if (!initialized) {
    const testDb = process.env.DB_NAME_TEST || 'campus_connect_dbms_test';
    await initDatabase(testDb);
    const [[{ cnt }]] = await getPool().query('SELECT COUNT(*) AS cnt FROM departments');
    if (cnt === 0) {
      await seedDatabase(testDb);
    }
    initialized = true;
  }

  if (!server) {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  }
  return baseUrl;
}

export async function stopTestServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
  await closePool();
}

export async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, body: json };
}
