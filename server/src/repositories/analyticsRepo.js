import { query } from '../config/db.js';

export const INSIGHTS = [
  {
    id: 'supply-demand',
    number: 1,
    title: 'Skill Supply vs Demand by Category',
    question: 'Which skill categories have a surplus of mentors versus unmet learner demand?',
    societalLink: 'SDG 4 (Quality Education): Directs campus peer-workshop scheduling toward under-supplied domains like Cloud & DevOps and Data & AI.',
    sdgBadge: 'SDG 4 · Quality Education',
    interpretation:
      'Categories with a negative supply gap have more learners seeking help than peers offering to teach, indicating where senior-led workshops or faculty-supported study jams will have the highest impact.',
    sql: `SELECT
  sc.name AS category_name,
  SUM(CASE WHEN sp.post_type = 'teach' THEN 1 ELSE 0 END) AS teach_posts,
  SUM(CASE WHEN sp.post_type = 'learn' THEN 1 ELSE 0 END) AS learn_posts,
  (SUM(CASE WHEN sp.post_type = 'teach' THEN 1 ELSE 0 END)
   - SUM(CASE WHEN sp.post_type = 'learn' THEN 1 ELSE 0 END)) AS supply_gap
FROM skill_categories sc
LEFT JOIN skill_posts sp ON sp.category_id = sc.category_id
GROUP BY sc.category_id, sc.name
ORDER BY supply_gap ASC, learn_posts DESC`,
  },
  {
    id: 'confirmation-rate',
    number: 2,
    title: 'Request Confirmation Rate by Department & Category',
    question: 'How equitably are peer-learning requests confirmed across departments and categories?',
    societalLink: 'SDG 10 (Reduced Inequalities): Identifies structural bottlenecks in access to peer mentoring across smaller or less connected departments.',
    sdgBadge: 'SDG 10 · Reduced Inequalities',
    interpretation:
      'Groups with lower confirmation rates highlight where learners struggle to secure a mentor match, guiding targeted peer-matching outreach.',
    sql: `SELECT
  d.name AS department_name,
  sc.name AS category_name,
  COUNT(sr.request_id) AS total_requests,
  SUM(CASE WHEN sr.status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_requests,
  ROUND(100.0 * SUM(CASE WHEN sr.status = 'confirmed' THEN 1 ELSE 0 END) / COUNT(sr.request_id), 1) AS confirmation_rate_pct
FROM skill_requests sr
INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
INNER JOIN departments d ON d.department_id = req_s.department_id
INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
GROUP BY d.department_id, d.name, sc.category_id, sc.name
HAVING COUNT(sr.request_id) >= 3
ORDER BY confirmation_rate_pct ASC, total_requests DESC`,
  },
  {
    id: 'unmet-demand',
    number: 3,
    title: 'Unmet Demand (Learn Posts with Zero Confirmed Requests)',
    question: 'Which categories have open learner posts that still have no confirmed mentor?',
    societalLink: 'SDG 4 (Quality Education): Surfaces stranded learners so peer mentors can step in before exam or project deadlines.',
    sdgBadge: 'SDG 4 · Quality Education',
    interpretation:
      'Using NOT EXISTS, this query isolates learner posts with zero confirmed requests, pinpointing exact topic areas needing volunteer mentors.',
    sql: `SELECT
  sc.name AS category_name,
  COUNT(sp.post_id) AS unmet_learn_posts
FROM skill_categories sc
INNER JOIN skill_posts sp ON sp.category_id = sc.category_id
WHERE sp.post_type = 'learn'
  AND NOT EXISTS (
    SELECT 1
    FROM skill_requests sr
    WHERE sr.post_id = sp.post_id
      AND sr.status = 'confirmed'
  )
GROUP BY sc.category_id, sc.name
ORDER BY unmet_learn_posts DESC`,
  },
  {
    id: 'cross-dept-teams',
    number: 4,
    title: 'Cross-Department Collaboration by Event',
    question: 'What share of teams bring together admitted members from more than one department?',
    societalLink: 'SDG 17 (Partnerships for the Goals): Measures interdisciplinary teamwork across engineering, biotech, and design silos.',
    sdgBadge: 'SDG 17 · Partnerships',
    interpretation:
      'Events with high cross-department percentages demonstrate successful interdisciplinary collaboration rather than single-department cliques.',
    sql: `WITH team_dept_counts AS (
  SELECT
    tp.team_post_id,
    tp.event_name,
    COUNT(DISTINCT participants.department_id) AS distinct_departments
  FROM team_posts tp
  INNER JOIN (
    SELECT tp2.team_post_id, h.department_id
    FROM team_posts tp2
    INNER JOIN students h ON h.student_id = tp2.host_id
    UNION ALL
    SELECT tm.team_post_id, m.department_id
    FROM team_members tm
    INNER JOIN students m ON m.student_id = tm.student_id
    WHERE tm.status = 'member'
  ) participants ON participants.team_post_id = tp.team_post_id
  GROUP BY tp.team_post_id, tp.event_name
)
SELECT
  event_name,
  COUNT(*) AS total_teams,
  SUM(CASE WHEN distinct_departments > 1 THEN 1 ELSE 0 END) AS cross_dept_teams,
  ROUND(100.0 * SUM(CASE WHEN distinct_departments > 1 THEN 1 ELSE 0 END) / COUNT(*), 1) AS cross_dept_pct
FROM team_dept_counts
GROUP BY event_name
ORDER BY cross_dept_pct DESC, total_teams DESC`,
  },
  {
    id: 'participation-cohort',
    number: 5,
    title: 'Participation by Department & Year (Privacy-Masked <3)',
    question: 'Which departments or academic years have lower participation in peer learning or teams?',
    societalLink: 'SDG 10 (Reduced Inequalities): Flags under-engaged cohorts for inclusive onboarding without exposing individual student identities.',
    sdgBadge: 'SDG 10 · Inclusive Access',
    interpretation:
      'Cohorts with <3 students are masked as "<3" to preserve anonymity. Lower participation percentages highlight where department-level orientation can help.',
    sql: `SELECT
  department_name,
  year_of_study,
  CASE WHEN COUNT(*) < 3 THEN '<3' ELSE CAST(COUNT(*) AS CHAR) END AS total_students,
  CASE WHEN COUNT(*) < 3 THEN '<3'
       ELSE CAST(SUM(CASE WHEN (posts_count + requests_sent_count + team_apps_count) > 0 THEN 1 ELSE 0 END) AS CHAR)
  END AS active_students,
  ROUND(
    100.0 * SUM(CASE WHEN (posts_count + requests_sent_count + team_apps_count) > 0 THEN 1 ELSE 0 END) / COUNT(*),
    1
  ) AS participation_pct
FROM v_student_activity
GROUP BY department_id, department_name, year_of_study
ORDER BY participation_pct ASC, department_name ASC`,
  },
  {
    id: 'mentoring-flow',
    number: 6,
    title: 'Mentoring Flow Matrix (Requester Year to Author Year)',
    question: 'How does peer knowledge flow between junior and senior academic years?',
    societalLink: 'SDG 4 (Quality Education): Quantifies vertical peer mentoring where senior students support incoming cohorts.',
    sdgBadge: 'SDG 4 · Peer Mentoring',
    interpretation:
      'A self-join on students reveals whether 1st and 2nd year learners are actively connecting with 3rd, 4th, and Postgraduate peers.',
    sql: `SELECT
  req_s.year_of_study AS requester_year,
  auth_s.year_of_study AS author_year,
  COUNT(*) AS request_count,
  SUM(CASE WHEN sr.status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_count
FROM skill_requests sr
INNER JOIN students req_s ON req_s.student_id = sr.from_student_id
INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
INNER JOIN students auth_s ON auth_s.student_id = sp.author_id
GROUP BY req_s.year_of_study, auth_s.year_of_study
ORDER BY
  FIELD(req_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate'),
  FIELD(auth_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate')`,
  },
  {
    id: 'peer-learning-hours',
    number: 7,
    title: 'Peer-Learning Hours & Cumulative Growth',
    question: 'How many hours of free peer-to-peer learning have been delivered across categories?',
    societalLink: 'Sustainability & Community Resource Sharing: Replaces costly private tutoring with reusable, zero-cost campus knowledge exchange.',
    sdgBadge: 'Sustainability · Shared Knowledge',
    interpretation:
      'Tracks completed session hours by category and month with a window running total, demonstrating sustained community-driven learning.',
    sql: `WITH monthly_cat_hours AS (
  SELECT
    DATE_FORMAT(ss.start_at, '%Y-%m') AS session_month,
    sc.name AS category_name,
    COUNT(ss.session_id) AS completed_sessions,
    ROUND(SUM(TIMESTAMPDIFF(MINUTE, ss.start_at, ss.end_at) / 60.0), 2) AS hours_delivered
  FROM skill_sessions ss
  INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
  INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
  INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
  WHERE ss.status = 'completed'
  GROUP BY DATE_FORMAT(ss.start_at, '%Y-%m'), sc.category_id, sc.name
)
SELECT
  session_month,
  category_name,
  completed_sessions,
  hours_delivered,
  ROUND(SUM(hours_delivered) OVER (ORDER BY session_month, category_name), 2) AS cumulative_hours
FROM monthly_cat_hours
ORDER BY session_month, hours_delivered DESC`,
  },
  {
    id: 'team-fill-rate',
    number: 8,
    title: 'Team Fill Rate & Capacity Status by Event Month',
    question: 'How effectively are event teams filling their target sizes before deadlines?',
    societalLink: 'SDG 17 (Partnerships): Helps student organizers balance team capacities and prevent stranded solo applicants.',
    sdgBadge: 'SDG 17 · Team Capacity',
    interpretation:
      'Compares open teams with remaining spots against full and closed teams, showing where recruitment support is needed.',
    sql: `SELECT
  DATE_FORMAT(event_date, '%Y-%m') AS event_month,
  COUNT(*) AS total_teams,
  ROUND(AVG(100.0 * filled_slots / team_size), 1) AS avg_fill_rate_pct,
  SUM(CASE WHEN status = 'open' AND spots_left > 0 THEN 1 ELSE 0 END) AS open_with_spots,
  SUM(CASE WHEN spots_left = 0 THEN 1 ELSE 0 END) AS full_teams,
  SUM(CASE WHEN status = 'closed' AND spots_left > 0 THEN 1 ELSE 0 END) AS closed_partial_teams
FROM v_team_roster
GROUP BY DATE_FORMAT(event_date, '%Y-%m')
ORDER BY event_month`,
  },
  {
    id: 'activity-weekday',
    number: 9,
    title: 'Activity Over Time by Weekday',
    question: 'Which days of the week see peak campus skill-sharing posts and requests?',
    societalLink: 'SDG 4 (Quality Education): Guides optimal scheduling of campus study rooms and peer-mentoring clinics.',
    sdgBadge: 'SDG 4 · Workshop Timing',
    interpretation:
      'Aggregating posts and requests by weekday reveals peak engagement windows for scheduling campus learning spaces efficiently.',
    sql: `SELECT
  DAYNAME(created_at) AS weekday_name,
  DAYOFWEEK(created_at) AS weekday_num,
  SUM(CASE WHEN activity_type = 'post' THEN 1 ELSE 0 END) AS skill_posts_count,
  SUM(CASE WHEN activity_type = 'request' THEN 1 ELSE 0 END) AS skill_requests_count,
  COUNT(*) AS total_actions
FROM (
  SELECT created_at, 'post' AS activity_type FROM skill_posts
  UNION ALL
  SELECT created_at, 'request' AS activity_type FROM skill_requests
) combined_activity
GROUP BY DAYNAME(created_at), DAYOFWEEK(created_at)
ORDER BY weekday_num`,
  },
  {
    id: 'top-skills-dept',
    number: 10,
    title: 'Top 3 Most Requested Skills per Department',
    question: 'What are the top 3 skills each department requests to learn most frequently?',
    societalLink: 'SDG 4 (Quality Education): Aligns department club bootcamps and elective workshops with actual student demand.',
    sdgBadge: 'SDG 4 · Curriculum Alignment',
    interpretation:
      'Uses a CTE and DENSE_RANK() window function partitioned by department to surface each department’s highest-priority learning needs.',
    sql: `WITH dept_skill_requests AS (
  SELECT
    d.department_id,
    d.name AS department_name,
    sk.name AS skill_name,
    COUNT(sr.request_id) AS request_count
  FROM skill_requests sr
  INNER JOIN students st ON st.student_id = sr.from_student_id
  INNER JOIN departments d ON d.department_id = st.department_id
  INNER JOIN skill_post_skills sps ON sps.post_id = sr.post_id
  INNER JOIN skills sk ON sk.skill_id = sps.skill_id
  GROUP BY d.department_id, d.name, sk.skill_id, sk.name
),
ranked_skills AS (
  SELECT
    department_name,
    skill_name,
    request_count,
    DENSE_RANK() OVER (PARTITION BY department_id ORDER BY request_count DESC, skill_name ASC) AS skill_rank
  FROM dept_skill_requests
)
SELECT
  department_name,
  skill_rank,
  skill_name,
  request_count
FROM ranked_skills
WHERE skill_rank <= 3
ORDER BY department_name ASC, skill_rank ASC`,
  },
];

export const analyticsRepo = {
  async listAll() {
    const [summaryRow] = await query(`
      SELECT
        (SELECT COUNT(*) FROM students) AS total_students,
        (SELECT COUNT(*) FROM skill_posts) AS total_skill_posts,
        (SELECT ROUND(COALESCE(SUM(TIMESTAMPDIFF(MINUTE, start_at, end_at) / 60.0), 0), 1)
         FROM skill_sessions WHERE status = 'completed') AS completed_hours,
        (SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN dept_cnt > 1 THEN team_post_id END) / NULLIF(COUNT(*), 0), 1)
         FROM (
           SELECT tp.team_post_id, COUNT(DISTINCT p.department_id) AS dept_cnt
           FROM team_posts tp
           INNER JOIN (
             SELECT tp2.team_post_id, h.department_id FROM team_posts tp2 INNER JOIN students h ON h.student_id = tp2.host_id
             UNION ALL
             SELECT tm.team_post_id, m.department_id FROM team_members tm INNER JOIN students m ON m.student_id = tm.student_id WHERE tm.status = 'member'
           ) p ON p.team_post_id = tp.team_post_id
           GROUP BY tp.team_post_id
         ) t) AS cross_dept_pct
    `);

    const results = await Promise.all(
      INSIGHTS.map(async (insight) => {
        const rows = await query(insight.sql);
        return { ...insight, rows };
      })
    );

    return { summary: summaryRow, insights: results };
  },

  async getById(id) {
    const insight = INSIGHTS.find((item) => item.id === id || String(item.number) === String(id));
    if (!insight) return null;
    const rows = await query(insight.sql);
    return { ...insight, rows };
  },
};
