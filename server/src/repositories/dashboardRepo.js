import { runSql } from './sqlHelper.js';

export const dashboardRepo = {
  async getSummary() {
    const countsSql = `
      SELECT
        (SELECT COUNT(*) FROM departments) AS departments,
        (SELECT COUNT(*) FROM students) AS students,
        (SELECT COUNT(*) FROM skill_categories) AS skill_categories,
        (SELECT COUNT(*) FROM skills) AS skills,
        (SELECT COUNT(*) FROM skill_posts) AS skill_posts,
        (SELECT COUNT(*) FROM skill_post_skills) AS skill_post_skills,
        (SELECT COUNT(*) FROM skill_requests) AS skill_requests,
        (SELECT COUNT(*) FROM skill_sessions) AS skill_sessions,
        (SELECT COUNT(*) FROM team_posts) AS team_posts,
        (SELECT COUNT(*) FROM team_post_skills) AS team_post_skills,
        (SELECT COUNT(*) FROM team_members) AS team_members
    `;
    const countsRes = await runSql(countsSql);

    const newestSkillPostsSql = `
      SELECT
        sp.post_id,
        sp.post_type,
        sp.title,
        sp.status,
        sp.created_at,
        st.full_name AS author_name,
        sc.name AS category_name
      FROM skill_posts sp
      INNER JOIN students st ON st.student_id = sp.author_id
      INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
      ORDER BY sp.created_at DESC, sp.post_id DESC
      LIMIT 5
    `;
    const newestSkillPostsRes = await runSql(newestSkillPostsSql);

    const newestTeamPostsSql = `
      SELECT
        vr.team_post_id,
        vr.title,
        vr.event_name,
        vr.event_date,
        vr.status,
        vr.filled_slots,
        vr.team_size,
        vr.spots_left,
        vr.host_name
      FROM v_team_roster vr
      ORDER BY vr.created_at DESC, vr.team_post_id DESC
      LIMIT 5
    `;
    const newestTeamPostsRes = await runSql(newestTeamPostsSql);

    return {
      counts: countsRes.rows[0],
      newestSkillPosts: newestSkillPostsRes.rows,
      newestTeamPosts: newestTeamPostsRes.rows,
      sqlMeta: { sql: countsRes.sql, params: [] },
    };
  },
};
