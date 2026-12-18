import { getPool } from '../config/db.js';
import { AppError } from '../utils/response.js';
import { runSql } from './sqlHelper.js';

export const teamMemberRepo = {
  async list(queryParams = {}) {
    const conditions = [];
    const params = [];

    if (queryParams.team_post_id) {
      conditions.push('tm.team_post_id = ?');
      params.push(Number(queryParams.team_post_id));
    }
    if (queryParams.student_id) {
      conditions.push('tm.student_id = ?');
      params.push(Number(queryParams.student_id));
    }
    if (queryParams.status) {
      conditions.push('tm.status = ?');
      params.push(String(queryParams.status));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        tm.team_post_id,
        tp.title AS team_title,
        tp.event_name,
        tm.student_id,
        st.full_name AS student_name,
        st.year_of_study,
        d.name AS department_name,
        tm.status,
        tm.applied_at
      FROM team_members tm
      INNER JOIN team_posts tp ON tp.team_post_id = tm.team_post_id
      INNER JOIN students st ON st.student_id = tm.student_id
      INNER JOIN departments d ON d.department_id = st.department_id
      ${where}
      ORDER BY tm.applied_at DESC
    `;
    const res = await runSql(sql, params);
    return { items: res.rows, sqlMeta: { sql: res.sql, params: res.params } };
  },

  async apply({ team_post_id, student_id }) {
    const checkSql = 'SELECT host_id, status FROM team_posts WHERE team_post_id = ?';
    const checkRes = await runSql(checkSql, [team_post_id]);
    const team = checkRes.rows[0];
    if (!team) throw new AppError(404, 'NOT_FOUND', 'Team post not found.');
    if (Number(team.host_id) === Number(student_id)) {
      throw new AppError(409, 'BUSINESS_RULE_VIOLATION', 'Team host cannot apply to their own team.');
    }
    if (team.status !== 'open') {
      throw new AppError(409, 'BUSINESS_RULE_VIOLATION', 'This team is closed for applications.');
    }

    const sql = `
      INSERT INTO team_members (team_post_id, student_id, status)
      VALUES (?, ?, 'pending')
    `;
    await runSql(sql, [team_post_id, student_id]);
    const getRes = await runSql(
      'SELECT * FROM team_members WHERE team_post_id = ? AND student_id = ?',
      [team_post_id, student_id]
    );
    return { item: getRes.rows[0], sqlMeta: { sql, params: [team_post_id, student_id] } };
  },

  async admit({ team_post_id, student_id }) {
    const conn = await getPool().getConnection();
    const callSql = 'CALL sp_admit_member(?, ?, @new_roster_count)';
    try {
      await conn.query(callSql, [team_post_id, student_id]);
      const [[outRow]] = await conn.query('SELECT @new_roster_count AS new_roster_count');
      const [[memberRow]] = await conn.execute(
        'SELECT * FROM team_members WHERE team_post_id = ? AND student_id = ?',
        [team_post_id, student_id]
      );
      return {
        item: { ...memberRow, new_roster_count: Number(outRow?.new_roster_count || 0) },
        sqlMeta: { sql: callSql, params: [team_post_id, student_id] },
      };
    } finally {
      conn.release();
    }
  },

  async decline({ team_post_id, student_id }) {
    const sql = `
      UPDATE team_members
      SET status = 'declined'
      WHERE team_post_id = ? AND student_id = ?
    `;
    const res = await runSql(sql, [team_post_id, student_id]);
    if (res.rows.affectedRows === 0) {
      throw new AppError(404, 'NOT_FOUND', 'Team membership application not found.');
    }
    const getRes = await runSql(
      'SELECT * FROM team_members WHERE team_post_id = ? AND student_id = ?',
      [team_post_id, student_id]
    );
    return { item: getRes.rows[0], sqlMeta: { sql, params: [team_post_id, student_id] } };
  },

  async remove({ team_post_id, student_id }) {
    const sql = 'DELETE FROM team_members WHERE team_post_id = ? AND student_id = ?';
    const res = await runSql(sql, [team_post_id, student_id]);
    return { deleted: res.rows.affectedRows > 0, sqlMeta: { sql, params: [team_post_id, student_id] } };
  },
};
