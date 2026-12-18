import { escapeLike, parsePagination, pickSort, runSql } from './sqlHelper.js';

const SORT_MAP = {
  newest: 'sr.created_at DESC, sr.request_id DESC',
  oldest: 'sr.created_at ASC, sr.request_id ASC',
};

export const skillRequestRepo = {
  async list(queryParams = {}) {
    const { page, limit, offset } = parsePagination(queryParams);
    const orderBy = pickSort(queryParams.sort, SORT_MAP, 'sr.created_at DESC, sr.request_id DESC');
    const conditions = [];
    const params = [];

    if (queryParams.search && String(queryParams.search).trim()) {
      const like = `%${escapeLike(queryParams.search.trim())}%`;
      conditions.push('(sp.title LIKE ? OR req_s.full_name LIKE ? OR sr.message LIKE ?)');
      params.push(like, like, like);
    }
    if (queryParams.status) {
      conditions.push('sr.status = ?');
      params.push(String(queryParams.status));
    }
    if (queryParams.post_id) {
      conditions.push('sr.post_id = ?');
      params.push(Number(queryParams.post_id));
    }
    if (queryParams.from_student_id) {
      conditions.push('sr.from_student_id = ?');
      params.push(Number(queryParams.from_student_id));
    }
    if (queryParams.author_id) {
      conditions.push('sp.author_id = ?');
      params.push(Number(queryParams.author_id));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `
      SELECT COUNT(*) AS total
      FROM skill_requests sr
      INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
      INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
      ${where}
    `;
    const countRes = await runSql(countSql, params);
    const total = Number(countRes.rows[0]?.total || 0);

    const listSql = `
      SELECT
        sr.request_id,
        sr.post_id,
        sp.title AS post_title,
        sp.post_type,
        sp.author_id,
        auth_s.full_name AS author_name,
        sr.from_student_id,
        req_s.full_name AS requester_name,
        req_s.year_of_study AS requester_year,
        d.name AS requester_department,
        sr.message,
        sr.status,
        sr.created_at,
        ss.session_id
      FROM skill_requests sr
      INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
      INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
      INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
      INNER JOIN departments d ON d.department_id = req_s.department_id
      LEFT JOIN skill_sessions ss ON ss.request_id = sr.request_id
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
        sr.request_id,
        sr.post_id,
        sp.title AS post_title,
        sp.author_id,
        auth_s.full_name AS author_name,
        sr.from_student_id,
        req_s.full_name AS requester_name,
        sr.message,
        sr.status,
        sr.created_at,
        ss.session_id
      FROM skill_requests sr
      INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
      INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
      INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
      LEFT JOIN skill_sessions ss ON ss.request_id = sr.request_id
      WHERE sr.request_id = ?
    `;
    const res = await runSql(sql, [id]);
    return { item: res.rows[0] || null, sqlMeta: { sql: res.sql, params: res.params } };
  },

  async create({ post_id, from_student_id, message = '' }) {
    const sql = `
      INSERT INTO skill_requests (post_id, from_student_id, message, status)
      VALUES (?, ?, ?, 'pending')
    `;
    const params = [post_id, from_student_id, message];
    const res = await runSql(sql, params);
    const created = await this.getById(res.rows.insertId);
    return { item: created.item, sqlMeta: { sql: res.sql, params } };
  },

  async update(id, { message }) {
    const sql = 'UPDATE skill_requests SET message = ? WHERE request_id = ?';
    const res = await runSql(sql, [message, id]);
    if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params: [message, id] } };
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: res.sql, params: [message, id] } };
  },

  async updateStatus(id, status) {
    const sql = 'UPDATE skill_requests SET status = ? WHERE request_id = ?';
    const res = await runSql(sql, [status, id]);
    if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params: [status, id] } };
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: res.sql, params: [status, id] } };
  },

  async remove(id) {
    const sql = 'DELETE FROM skill_requests WHERE request_id = ?';
    const res = await runSql(sql, [id]);
    return { deleted: res.rows.affectedRows > 0, sqlMeta: { sql: res.sql, params: [id] } };
  },
};
