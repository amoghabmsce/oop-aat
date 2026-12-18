import { escapeLike, parsePagination, pickSort, runSql } from './sqlHelper.js';

const SORT_MAP = {
  soonest: 'ss.start_at ASC, ss.session_id ASC',
  latest: 'ss.start_at DESC, ss.session_id DESC',
};

export const skillSessionRepo = {
  async list(queryParams = {}) {
    const { page, limit, offset } = parsePagination(queryParams);
    const orderBy = pickSort(queryParams.sort, SORT_MAP, 'ss.start_at DESC, ss.session_id DESC');
    const conditions = [];
    const params = [];

    if (queryParams.search && String(queryParams.search).trim()) {
      const like = `%${escapeLike(queryParams.search.trim())}%`;
      conditions.push('(ss.place LIKE ? OR sp.title LIKE ? OR auth_s.full_name LIKE ? OR req_s.full_name LIKE ?)');
      params.push(like, like, like, like);
    }
    if (queryParams.status) {
      conditions.push('ss.status = ?');
      params.push(String(queryParams.status));
    }
    if (queryParams.student_id) {
      const sid = Number(queryParams.student_id);
      conditions.push('(sp.author_id = ? OR sr.from_student_id = ?)');
      params.push(sid, sid);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `
      SELECT COUNT(*) AS total
      FROM skill_sessions ss
      INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
      INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
      INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
      INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
      ${where}
    `;
    const countRes = await runSql(countSql, params);
    const total = Number(countRes.rows[0]?.total || 0);

    const listSql = `
      SELECT
        ss.session_id,
        ss.request_id,
        ss.start_at,
        ss.end_at,
        TIMESTAMPDIFF(MINUTE, ss.start_at, ss.end_at) AS duration_minutes,
        ss.place,
        ss.status,
        sp.post_id,
        sp.title AS post_title,
        sc.name AS category_name,
        sp.author_id,
        auth_s.full_name AS author_name,
        sr.from_student_id,
        req_s.full_name AS requester_name
      FROM skill_sessions ss
      INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
      INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
      INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
      INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
      INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
      ${where}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;
    const listRes = await runSql(listSql, [...params, limit, offset]);

    return {
      items: listRes.rows,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      sqlMeta: { sql: listRes.sql, params: listRes.params },
    };
  },

  async getById(id) {
    const sql = `
      SELECT
        ss.session_id,
        ss.request_id,
        ss.start_at,
        ss.end_at,
        TIMESTAMPDIFF(MINUTE, ss.start_at, ss.end_at) AS duration_minutes,
        ss.place,
        ss.status,
        sp.post_id,
        sp.title AS post_title,
        auth_s.full_name AS author_name,
        req_s.full_name AS requester_name
      FROM skill_sessions ss
      INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
      INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
      INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
      INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
      WHERE ss.session_id = ?
    `;
    const res = await runSql(sql, [id]);
    return { item: res.rows[0] || null, sqlMeta: { sql: res.sql, params: res.params } };
  },

  async create({ request_id, start_at, end_at, place, status = 'scheduled' }) {
    const sql = `
      INSERT INTO skill_sessions (request_id, start_at, end_at, place, status)
      VALUES (?, ?, ?, ?, ?)
    `;
    const params = [request_id, start_at, end_at, place, status];
    const res = await runSql(sql, params);
    const created = await this.getById(res.rows.insertId);
    return { item: created.item, sqlMeta: { sql: res.sql, params } };
  },

  async update(id, { start_at, end_at, place, status }) {
    const sql = `
      UPDATE skill_sessions
      SET start_at = ?, end_at = ?, place = ?, status = ?
      WHERE session_id = ?
    `;
    const params = [start_at, end_at, place, status, id];
    const res = await runSql(sql, params);
    if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params } };
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: res.sql, params } };
  },

  async remove(id) {
    const sql = 'DELETE FROM skill_sessions WHERE session_id = ?';
    const res = await runSql(sql, [id]);
    return { deleted: res.rows.affectedRows > 0, sqlMeta: { sql: res.sql, params: [id] } };
  },
};
