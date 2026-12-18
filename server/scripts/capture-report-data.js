import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { query, closePool } from '../src/config/db.js';
import { analyticsRepo } from '../src/repositories/analyticsRepo.js';
import { queriesRepo } from '../src/repositories/queriesRepo.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '../../docs/report/live-outputs.json');
fs.mkdirSync(path.dirname(outPath), { recursive: true });

async function main() {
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

  const desc = {};
  const samples = {};
  const counts = {};

  for (const t of tables) {
    desc[t] = await query(`DESC \`${t}\``);
    samples[t] = await query(`SELECT * FROM \`${t}\` LIMIT 5`);
    const [{ cnt }] = await query(`SELECT COUNT(*) AS cnt FROM \`${t}\``);
    counts[t] = cnt;
  }

  const analytics = await analyticsRepo.listAll();
  const queries = await queriesRepo.listAll();

  fs.writeFileSync(
    outPath,
    JSON.stringify({ counts, desc, samples, analytics, queries }, null, 2),
    'utf8'
  );
  console.log(`[capture-report-data] Wrote ${outPath}`);
}

main()
  .catch((err) => {
    console.error('[capture-report-data] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());
