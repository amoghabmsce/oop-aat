import { withTransaction } from '../config/db.js';
import { escapeLike, parsePagination, pickSort, runSql } from './sqlHelper.js';

const SORT_MAP = {
  name_asc: 's.full_name ASC',
  name_desc: 's.full_name DESC',
  newest: 's.created_at DESC, s.student_id DESC',
  oldest: 's.created_at ASC, s.student_id ASC',
};

export const studentRepo = {
  async list(queryParams = {}) {
    const { page, limit, offset } = parsePagination(queryParams);
    const orderBy = pickSort(queryParams.sort, SORT_MAP, 's.full_name ASC');
    const conditions = [];
    const params = [];

    if (queryParams.search && String(queryParams.search).trim()) {
      const like = `%${escapeLike(queryParams.search.trim())}%`;
      conditions.push('(s.full_name LIKE ? OR s.email LIKE ? OR s.headline LIKE ?)');
      params.push(like, like, like);
    }
    if (queryParams.department_id) {
      conditions.push('s.department_id = ?');
      params.push(Number(queryParams.department_id));
    }
    if (queryParams.year_of_study) {
      conditions.push('s.year_of_study = ?');
      params.push(String(queryParams.year_of_study));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) AS total FROM students s ${where}`;
    const countRes = await runSql(countSql, params);
    const total = Number(countRes.rows[0]?.total || 0);

    const listSql = `
      SELECT
        s.student_id,
        s.department_id,
        d.name AS department_name,
        s.full_name,
        s.email,
        s.year_of_study,
        s.headline,
        s.created_at
      FROM students s
      INNER JOIN departments d ON d.department_id = s.department_id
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
        va.student_id,
        va.full_name,
        va.email,
        va.year_of_study,
        va.department_id,
        va.department_name,
        s.headline,
        s.created_at,
        va.posts_count,
        va.requests_sent_count,
        va.team_apps_count,
        va.sessions_count
      FROM v_student_activity va
      INNER JOIN students s ON s.student_id = va.student_id
      WHERE va.student_id = ?
    `;
    const res = await runSql(sql, [id]);
    return { item: res.rows[0] || null, sqlMeta: { sql: res.sql, params: res.params } };
  },

  async create({ department_id, full_name, email, year_of_study, headline = '' }) {
    const sql = `
      INSERT INTO students (department_id, full_name, email, year_of_study, headline)
      VALUES (?, ?, ?, ?, ?)
    `;
    const params = [department_id, full_name, email, year_of_study, headline];
    const res = await runSql(sql, params);
    const created = await this.getById(res.rows.insertId);
    return { item: created.item, sqlMeta: { sql: res.sql, params } };
  },

  async update(id, { department_id, full_name, email, year_of_study, headline = '' }) {
    const sql = `
      UPDATE students
      SET department_id = ?, full_name = ?, email = ?, year_of_study = ?, headline = ?
      WHERE student_id = ?
    `;
    const params = [department_id, full_name, email, year_of_study, headline, id];
    const res = await runSql(sql, params);
    if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params } };
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: res.sql, params } };
  },

  async remove(id) {
    const deleteSql = 'DELETE FROM students WHERE student_id = ?';
    const deleted = await withTransaction(async (conn) => {
      await conn.execute('DELETE FROM team_members WHERE student_id = ?', [id]);
      await conn.execute('DELETE FROM skill_requests WHERE from_student_id = ?', [id]);
      const [res] = await conn.execute(deleteSql, [id]);
      return res.affectedRows > 0;
    });
    return { deleted, sqlMeta: { sql: deleteSql, params: [id] } };
  },
};
