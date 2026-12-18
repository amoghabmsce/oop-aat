import { query } from '../config/db.js';

export function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

export function parsePagination(q = {}) {
  const page = Math.max(1, Number.parseInt(q.page, 10) || 1);
  const rawLimit = Number.parseInt(q.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

export function pickSort(sortKey, whitelist, fallback) {
  if (sortKey && Object.prototype.hasOwnProperty.call(whitelist, sortKey)) {
    return whitelist[sortKey];
  }
  return fallback;
}

export async function runSql(sql, params = []) {
  const rows = await query(sql, params);
  return { rows, sql: sql.trim(), params };
}
