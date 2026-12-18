import { withTransaction } from '../config/db.js';
import { escapeLike, parsePagination, pickSort, runSql } from './sqlHelper.js';

const SORT_MAP = {
  newest: 'sp.created_at DESC, sp.post_id DESC',
  oldest: 'sp.created_at ASC, sp.post_id ASC',
  title_asc: 'sp.title ASC',
};

export const skillPostRepo = {
  async list(queryParams = {}) {
    const { page, limit, offset } = parsePagination(queryParams);
    const orderBy = pickSort(queryParams.sort, SORT_MAP, 'sp.created_at DESC, sp.post_id DESC');
    const conditions = [];
    const params = [];

    if (queryParams.search && String(queryParams.search).trim()) {
      const like = `%${escapeLike(queryParams.search.trim())}%`;
      conditions.push('(sp.title LIKE ? OR sp.description LIKE ?)');
      params.push(like, like);
    }
    if (queryParams.category_id) {
      conditions.push('sp.category_id = ?');
      params.push(Number(queryParams.category_id));
    }
    if (queryParams.post_type) {
      conditions.push('sp.post_type = ?');
      params.push(String(queryParams.post_type));
    }
    if (queryParams.status) {
      conditions.push('sp.status = ?');
      params.push(String(queryParams.status));
    }
    if (queryParams.author_id) {
      conditions.push('sp.author_id = ?');
      params.push(Number(queryParams.author_id));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `SELECT COUNT(*) AS total FROM skill_posts sp ${where}`;
    const countRes = await runSql(countSql, params);
    const total = Number(countRes.rows[0]?.total || 0);

    const listSql = `
      SELECT
        sp.post_id,
        sp.author_id,
        st.full_name AS author_name,
        st.year_of_study AS author_year,
        d.name AS department_name,
        sp.category_id,
        sc.name AS category_name,
        sp.post_type,
        sp.title,
        sp.description,
        sp.availability,
        sp.status,
        sp.created_at,
        COALESCE(sk.skill_names, '') AS skills_list,
        COALESCE(rq.total_requests, 0) AS total_requests
      FROM skill_posts sp
      INNER JOIN students st ON st.student_id = sp.author_id
      INNER JOIN departments d ON d.department_id = st.department_id
      INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
      LEFT JOIN (
        SELECT sps.post_id, GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS skill_names
        FROM skill_post_skills sps
        INNER JOIN skills s ON s.skill_id = sps.skill_id
        GROUP BY sps.post_id
      ) sk ON sk.post_id = sp.post_id
      LEFT JOIN (
        SELECT post_id, COUNT(*) AS total_requests
        FROM skill_requests
        GROUP BY post_id
      ) rq ON rq.post_id = sp.post_id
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
        sp.post_id,
        sp.author_id,
        st.full_name AS author_name,
        st.year_of_study AS author_year,
        d.name AS department_name,
        sp.category_id,
        sc.name AS category_name,
        sp.post_type,
        sp.title,
        sp.description,
        sp.availability,
        sp.status,
        sp.created_at
      FROM skill_posts sp
      INNER JOIN students st ON st.student_id = sp.author_id
      INNER JOIN departments d ON d.department_id = st.department_id
      INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
      WHERE sp.post_id = ?
    `;
    const res = await runSql(sql, [id]);
    const post = res.rows[0];
    if (!post) return { item: null, sqlMeta: { sql: res.sql, params: res.params } };

    const skillsRes = await runSql(
      `SELECT s.skill_id, s.name
       FROM skill_post_skills sps
       INNER JOIN skills s ON s.skill_id = sps.skill_id
       WHERE sps.post_id = ?
       ORDER BY s.name ASC`,
      [id]
    );
    const reqRes = await runSql(
      `SELECT
         sr.request_id, sr.post_id, sr.from_student_id,
         st.full_name AS requester_name, st.year_of_study AS requester_year,
         d.name AS requester_department,
         sr.message, sr.status, sr.created_at,
         ss.session_id
       FROM skill_requests sr
       INNER JOIN students st ON st.student_id = sr.from_student_id
       INNER JOIN departments d ON d.department_id = st.department_id
       LEFT JOIN skill_sessions ss ON ss.request_id = sr.request_id
       WHERE sr.post_id = ?
       ORDER BY sr.created_at DESC`,
      [id]
    );

    return {
      item: {
        ...post,
        skills: skillsRes.rows,
        requests: reqRes.rows,
      },
      sqlMeta: { sql: res.sql, params: res.params },
    };
  },

  async create({ author_id, category_id, post_type, title, description, availability = '', status = 'open', skill_ids = [] }) {
    const insertSql = `
      INSERT INTO skill_posts (author_id, category_id, post_type, title, description, availability, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const insertParams = [author_id, category_id, post_type, title, description, availability, status];

    const newPostId = await withTransaction(async (conn) => {
      const [res] = await conn.execute(insertSql, insertParams);
      const postId = res.insertId;
      for (const skillId of skill_ids) {
        await conn.execute('INSERT INTO skill_post_skills (post_id, skill_id) VALUES (?, ?)', [
          postId,
          skillId,
        ]);
      }
      return postId;
    });

    const created = await this.getById(newPostId);
    return { item: created.item, sqlMeta: { sql: insertSql, params: insertParams } };
  },

  async update(id, { category_id, post_type, title, description, availability = '', status = 'open' }) {
    const sql = `
      UPDATE skill_posts
      SET category_id = ?, post_type = ?, title = ?, description = ?, availability = ?, status = ?
      WHERE post_id = ?
    `;
    const params = [category_id, post_type, title, description, availability, status, id];
    const res = await runSql(sql, params);
    if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params } };
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: res.sql, params } };
  },

  async replaceSkills(id, skillIds = []) {
    const insertSql = 'INSERT INTO skill_post_skills (post_id, skill_id) VALUES (?, ?)';
    await withTransaction(async (conn) => {
      await conn.execute('DELETE FROM skill_post_skills WHERE post_id = ?', [id]);
      for (const skillId of skillIds) {
        await conn.execute(insertSql, [id, skillId]);
      }
    });
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: insertSql, params: [id, skillIds] } };
  },

  async remove(id) {
    const sql = 'DELETE FROM skill_posts WHERE post_id = ?';
    const res = await runSql(sql, [id]);
    return { deleted: res.rows.affectedRows > 0, sqlMeta: { sql: res.sql, params: [id] } };
  },
};
