import { withTransaction } from '../config/db.js';
import { escapeLike, parsePagination, pickSort, runSql } from './sqlHelper.js';

const SORT_MAP = {
  newest: 'vr.created_at DESC, vr.team_post_id DESC',
  event_asc: 'vr.event_date ASC, vr.team_post_id ASC',
  spots_desc: 'vr.spots_left DESC, vr.event_date ASC',
};

export const teamPostRepo = {
  async list(queryParams = {}) {
    const { page, limit, offset } = parsePagination(queryParams);
    const orderBy = pickSort(queryParams.sort, SORT_MAP, 'vr.created_at DESC, vr.team_post_id DESC');
    const conditions = [];
    const params = [];

    if (queryParams.search && String(queryParams.search).trim()) {
      const like = `%${escapeLike(queryParams.search.trim())}%`;
      conditions.push('(vr.title LIKE ? OR vr.event_name LIKE ? OR tp.description LIKE ?)');
      params.push(like, like, like);
    }
    if (queryParams.status) {
      conditions.push('vr.status = ?');
      params.push(String(queryParams.status));
    }
    if (queryParams.host_id) {
      conditions.push('vr.host_id = ?');
      params.push(Number(queryParams.host_id));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countSql = `
      SELECT COUNT(*) AS total
      FROM v_team_roster vr
      INNER JOIN team_posts tp ON tp.team_post_id = vr.team_post_id
      ${where}
    `;
    const countRes = await runSql(countSql, params);
    const total = Number(countRes.rows[0]?.total || 0);

    const listSql = `
      SELECT
        vr.team_post_id,
        vr.host_id,
        vr.host_name,
        vr.host_department,
        vr.title,
        vr.event_name,
        vr.event_date,
        vr.event_location,
        tp.description,
        vr.team_size,
        vr.apply_by,
        vr.status,
        vr.created_at,
        vr.admitted_members,
        vr.filled_slots,
        vr.spots_left,
        vr.pending_applicants,
        COALESCE(sk.skill_names, '') AS skills_list
      FROM v_team_roster vr
      INNER JOIN team_posts tp ON tp.team_post_id = vr.team_post_id
      LEFT JOIN (
        SELECT tps.team_post_id, GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS skill_names
        FROM team_post_skills tps
        INNER JOIN skills s ON s.skill_id = tps.skill_id
        GROUP BY tps.team_post_id
      ) sk ON sk.team_post_id = vr.team_post_id
      ${where}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;
    const listRes = await runSql(listSql, [...params, limit, offset]);

    return {
      items: listRes.rows.map((row) => ({
        ...row,
        team_size: Number(row.team_size),
        admitted_members: Number(row.admitted_members),
        filled_slots: Number(row.filled_slots),
        spots_left: Number(row.spots_left),
        pending_applicants: Number(row.pending_applicants),
      })),
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      sqlMeta: { sql: listRes.sql, params: listRes.params },
    };
  },

  async getById(id) {
    const sql = `
      SELECT
        vr.*,
        tp.description
      FROM v_team_roster vr
      INNER JOIN team_posts tp ON tp.team_post_id = vr.team_post_id
      WHERE vr.team_post_id = ?
    `;
    const res = await runSql(sql, [id]);
    const team = res.rows[0];
    if (!team) return { item: null, sqlMeta: { sql: res.sql, params: res.params } };

    const skillsRes = await runSql(
      `SELECT s.skill_id, s.name
       FROM team_post_skills tps
       INNER JOIN skills s ON s.skill_id = tps.skill_id
       WHERE tps.team_post_id = ?
       ORDER BY s.name ASC`,
      [id]
    );
    const membersRes = await runSql(
      `SELECT
         tm.team_post_id, tm.student_id,
         st.full_name, st.email, st.year_of_study,
         d.name AS department_name,
         tm.status, tm.applied_at
       FROM team_members tm
       INNER JOIN students st ON st.student_id = tm.student_id
       INNER JOIN departments d ON d.department_id = st.department_id
       WHERE tm.team_post_id = ?
       ORDER BY FIELD(tm.status, 'member', 'pending', 'declined'), tm.applied_at ASC`,
      [id]
    );

    return {
      item: {
        ...team,
        team_size: Number(team.team_size),
        admitted_members: Number(team.admitted_members),
        filled_slots: Number(team.filled_slots),
        spots_left: Number(team.spots_left),
        pending_applicants: Number(team.pending_applicants),
        skills: skillsRes.rows,
        members: membersRes.rows,
      },
      sqlMeta: { sql: res.sql, params: res.params },
    };
  },

  async create({ host_id, title, event_name, event_date, event_location = '', description, team_size, apply_by, status = 'open', skill_ids = [] }) {
    const insertSql = `
      INSERT INTO team_posts (host_id, title, event_name, event_date, event_location, description, team_size, apply_by, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const insertParams = [host_id, title, event_name, event_date, event_location, description, team_size, apply_by, status];

    const newId = await withTransaction(async (conn) => {
      const [res] = await conn.execute(insertSql, insertParams);
      const teamId = res.insertId;
      for (const skillId of skill_ids) {
        await conn.execute('INSERT INTO team_post_skills (team_post_id, skill_id) VALUES (?, ?)', [
          teamId,
          skillId,
        ]);
      }
      return teamId;
    });

    const created = await this.getById(newId);
    return { item: created.item, sqlMeta: { sql: insertSql, params: insertParams } };
  },

  async update(id, { title, event_name, event_date, event_location = '', description, team_size, apply_by, status = 'open' }) {
    const sql = `
      UPDATE team_posts
      SET title = ?, event_name = ?, event_date = ?, event_location = ?, description = ?, team_size = ?, apply_by = ?, status = ?
      WHERE team_post_id = ?
    `;
    const params = [title, event_name, event_date, event_location, description, team_size, apply_by, status, id];
    const res = await runSql(sql, params);
    if (res.rows.affectedRows === 0) return { item: null, sqlMeta: { sql: res.sql, params } };
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: res.sql, params } };
  },

  async replaceSkills(id, skillIds = []) {
    const insertSql = 'INSERT INTO team_post_skills (team_post_id, skill_id) VALUES (?, ?)';
    await withTransaction(async (conn) => {
      await conn.execute('DELETE FROM team_post_skills WHERE team_post_id = ?', [id]);
      for (const skillId of skillIds) {
        await conn.execute(insertSql, [id, skillId]);
      }
    });
    const updated = await this.getById(id);
    return { item: updated.item, sqlMeta: { sql: insertSql, params: [id, skillIds] } };
  },

  async remove(id) {
    const sql = 'DELETE FROM team_posts WHERE team_post_id = ?';
    const res = await runSql(sql, [id]);
    return { deleted: res.rows.affectedRows > 0, sqlMeta: { sql: res.sql, params: [id] } };
  },
};
