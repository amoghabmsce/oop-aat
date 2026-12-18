import { query } from '../config/db.js';

export const EXAMPLE_QUERIES = [
  {
    id: 1,
    title: 'Q1: Open Skill Posts with Author & Category',
    concept: 'Multi-table INNER JOIN + ORDER BY + LIMIT',
    sql: `SELECT sp.post_id, sp.post_type, sp.title, st.full_name AS author_name, d.name AS department_name, sc.name AS category_name, sp.created_at
FROM skill_posts sp
INNER JOIN students st ON st.student_id = sp.author_id
INNER JOIN departments d ON d.department_id = st.department_id
INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
WHERE sp.status = 'open'
ORDER BY sp.created_at DESC
LIMIT 15`,
  },
  {
    id: 2,
    title: 'Q2: Skill Usage Count (Including Unused)',
    concept: 'LEFT JOIN + COUNT + GROUP BY',
    sql: `SELECT s.skill_id, s.name AS skill_name, COUNT(sps.post_id) AS post_usage_count
FROM skills s
LEFT JOIN skill_post_skills sps ON sps.skill_id = s.skill_id
GROUP BY s.skill_id, s.name
ORDER BY post_usage_count DESC, s.name ASC`,
  },
  {
    id: 3,
    title: 'Q3: Sessions with Mentor & Learner Details',
    concept: '5-Table INNER JOIN + TIMESTAMPDIFF',
    sql: `SELECT ss.session_id, ss.status AS session_status, ss.place, ss.start_at,
  TIMESTAMPDIFF(MINUTE, ss.start_at, ss.end_at) AS duration_minutes,
  sp.title AS post_title, author.full_name AS author_name, learner.full_name AS requester_name
FROM skill_sessions ss
INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
INNER JOIN students author ON author.student_id = sp.author_id
INNER JOIN students learner ON learner.student_id = sr.from_student_id
ORDER BY ss.start_at DESC
LIMIT 20`,
  },
  {
    id: 4,
    title: 'Q4: Cross-Year Peer Mentoring Direction',
    concept: 'Self-JOIN on students + CASE',
    sql: `SELECT sr.request_id, req_s.full_name AS requester_name, req_s.year_of_study AS requester_year,
  auth_s.full_name AS author_name, auth_s.year_of_study AS author_year,
  CASE
    WHEN FIELD(req_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate')
       < FIELD(auth_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate') THEN 'Junior-to-Senior'
    WHEN FIELD(req_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate')
       > FIELD(auth_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate') THEN 'Senior-to-Junior'
    ELSE 'Same-Year'
  END AS mentoring_direction, sr.status
FROM skill_requests sr
INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
ORDER BY sr.created_at DESC
LIMIT 20`,
  },
  {
    id: 5,
    title: 'Q5: Active Categories (8+ Posts)',
    concept: 'GROUP BY + HAVING + Conditional SUM',
    sql: `SELECT sc.category_id, sc.name AS category_name, COUNT(sp.post_id) AS total_posts,
  SUM(CASE WHEN sp.post_type = 'teach' THEN 1 ELSE 0 END) AS teach_posts,
  SUM(CASE WHEN sp.post_type = 'learn' THEN 1 ELSE 0 END) AS learn_posts
FROM skill_categories sc
INNER JOIN skill_posts sp ON sp.category_id = sc.category_id
GROUP BY sc.category_id, sc.name
HAVING COUNT(sp.post_id) >= 8
ORDER BY total_posts DESC`,
  },
  {
    id: 6,
    title: 'Q6: Team Size Aggregates by Status',
    concept: 'COUNT, SUM, AVG, MIN, MAX',
    sql: `SELECT tp.status, COUNT(*) AS team_count, SUM(tp.team_size) AS total_capacity,
  ROUND(AVG(tp.team_size), 2) AS avg_team_size, MIN(tp.team_size) AS min_team_size, MAX(tp.team_size) AS max_team_size
FROM team_posts tp
GROUP BY tp.status`,
  },
  {
    id: 7,
    title: 'Q7: Above-Average Post Authors',
    concept: 'Scalar Subquery inside HAVING',
    sql: `SELECT st.student_id, st.full_name, d.name AS department_name, COUNT(sp.post_id) AS posts_authored
FROM students st
INNER JOIN departments d ON d.department_id = st.department_id
INNER JOIN skill_posts sp ON sp.author_id = st.student_id
GROUP BY st.student_id, st.full_name, d.name
HAVING COUNT(sp.post_id) > (
  SELECT AVG(cnt) FROM (SELECT COUNT(*) AS cnt FROM skill_posts GROUP BY author_id) avg_tbl
)
ORDER BY posts_authored DESC`,
  },
  {
    id: 8,
    title: 'Q8: Open Teams Requiring Python, SQL, or React',
    concept: 'IN Subquery',
    sql: `SELECT tp.team_post_id, tp.title, tp.event_name, tp.event_date, tp.team_size
FROM team_posts tp
WHERE tp.status = 'open'
  AND tp.team_post_id IN (
    SELECT tps.team_post_id FROM team_post_skills tps
    INNER JOIN skills s ON s.skill_id = tps.skill_id
    WHERE s.name IN ('Python', 'SQL', 'React')
  )
ORDER BY tp.event_date ASC`,
  },
  {
    id: 9,
    title: 'Q9: Skill Posts with Confirmed Requests',
    concept: 'EXISTS Correlated Predicate',
    sql: `SELECT sp.post_id, sp.title, sp.post_type, sc.name AS category_name
FROM skill_posts sp
INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
WHERE EXISTS (
  SELECT 1 FROM skill_requests sr WHERE sr.post_id = sp.post_id AND sr.status = 'confirmed'
)
ORDER BY sp.post_id
LIMIT 20`,
  },
  {
    id: 10,
    title: 'Q10: Open Learn Posts with Zero Confirmed Mentors',
    concept: 'NOT EXISTS Anti-Join',
    sql: `SELECT sp.post_id, sp.title, sc.name AS category_name, st.full_name AS learner_name, sp.created_at
FROM skill_posts sp
INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
INNER JOIN students st ON st.student_id = sp.author_id
WHERE sp.post_type = 'learn' AND sp.status = 'open'
  AND NOT EXISTS (
    SELECT 1 FROM skill_requests sr WHERE sr.post_id = sp.post_id AND sr.status = 'confirmed'
  )
ORDER BY sp.created_at DESC`,
  },
  {
    id: 11,
    title: 'Q11: Department Counts via Correlated Subqueries',
    concept: 'Correlated Subquery in SELECT',
    sql: `SELECT d.department_id, d.name AS department_name,
  (SELECT COUNT(*) FROM students s WHERE s.department_id = d.department_id) AS student_count,
  (SELECT COUNT(*) FROM skill_posts sp INNER JOIN students s ON s.student_id = sp.author_id WHERE s.department_id = d.department_id) AS total_skill_posts
FROM departments d
ORDER BY total_skill_posts DESC`,
  },
  {
    id: 12,
    title: 'Q12: Category Confirmation Rate via Derived Table',
    concept: 'Derived Table in FROM',
    sql: `SELECT cat_stats.category_name, cat_stats.total_requests, cat_stats.confirmed_requests,
  ROUND(100.0 * cat_stats.confirmed_requests / NULLIF(cat_stats.total_requests, 0), 1) AS confirm_pct
FROM (
  SELECT sc.name AS category_name, COUNT(sr.request_id) AS total_requests,
    SUM(CASE WHEN sr.status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_requests
  FROM skill_categories sc
  LEFT JOIN skill_posts sp ON sp.category_id = sc.category_id
  LEFT JOIN skill_requests sr ON sr.post_id = sp.post_id
  GROUP BY sc.category_id, sc.name
) AS cat_stats
ORDER BY confirm_pct DESC`,
  },
  {
    id: 13,
    title: 'Q13: Top Skills Ranked Across Posts & Teams',
    concept: 'CTE (WITH) + ROW_NUMBER() + RANK()',
    sql: `WITH skill_usage AS (
  SELECT s.skill_id, s.name AS skill_name,
    COUNT(DISTINCT sps.post_id) AS skill_post_count,
    COUNT(DISTINCT tps.team_post_id) AS team_post_count,
    (COUNT(DISTINCT sps.post_id) + COUNT(DISTINCT tps.team_post_id)) AS total_mentions
  FROM skills s
  LEFT JOIN skill_post_skills sps ON sps.skill_id = s.skill_id
  LEFT JOIN team_post_skills tps ON tps.skill_id = s.skill_id
  GROUP BY s.skill_id, s.name
)
SELECT ROW_NUMBER() OVER (ORDER BY total_mentions DESC, skill_name ASC) AS row_num,
  RANK() OVER (ORDER BY total_mentions DESC) AS usage_rank,
  skill_name, skill_post_count, team_post_count, total_mentions
FROM skill_usage
ORDER BY total_mentions DESC, skill_name ASC
LIMIT 15`,
  },
  {
    id: 14,
    title: 'Q14: Cumulative Completed Session Hours by Month',
    concept: 'Window Running SUM() OVER + DATE_FORMAT',
    sql: `WITH monthly_hours AS (
  SELECT DATE_FORMAT(ss.start_at, '%Y-%m') AS session_month,
    ROUND(SUM(TIMESTAMPDIFF(MINUTE, ss.start_at, ss.end_at) / 60.0), 2) AS hours_completed
  FROM skill_sessions ss
  WHERE ss.status = 'completed'
  GROUP BY DATE_FORMAT(ss.start_at, '%Y-%m')
)
SELECT session_month, hours_completed,
  ROUND(SUM(hours_completed) OVER (ORDER BY session_month), 2) AS running_total_hours
FROM monthly_hours
ORDER BY session_month`,
  },
  {
    id: 15,
    title: 'Q15: Combined Campus Activity Feed (Latest 10)',
    concept: 'DISTINCT + UNION ALL + ORDER BY + LIMIT',
    sql: `SELECT DISTINCT 'skill_post' AS item_type, sp.post_id AS item_id, sp.title, st.full_name AS actor_name, sp.created_at
FROM skill_posts sp INNER JOIN students st ON st.student_id = sp.author_id
UNION ALL
SELECT DISTINCT 'team_post' AS item_type, tp.team_post_id AS item_id, tp.title, st.full_name AS actor_name, tp.created_at
FROM team_posts tp INNER JOIN students st ON st.student_id = tp.host_id
ORDER BY created_at DESC
LIMIT 10`,
  },
];

export const queriesRepo = {
  async listAll() {
    return Promise.all(
      EXAMPLE_QUERIES.map(async (q) => {
        const rows = await query(q.sql);
        return { ...q, rows };
      })
    );
  },

  async getById(id) {
    const q = EXAMPLE_QUERIES.find((item) => item.id === Number(id));
    if (!q) return null;
    const rows = await query(q.sql);
    return { ...q, rows };
  },
};
