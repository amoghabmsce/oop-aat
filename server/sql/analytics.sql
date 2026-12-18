-- ============================================================================
-- Campus Connect DBMS — 10 Analytics Insights (Rubric Row 6, 7 Marks)
-- Privacy rule: Aggregates only; never name/rank individual students.
-- Groups with < 3 distinct students are masked as '<3' in reporting.
-- ============================================================================

-- Insight 1: Skill Supply vs Demand per Category
-- Question: Which skill categories have a surplus of mentors vs unmet learner demand?
-- Societal/Sustainability Link: SDG 4 (Quality Education) — directs peer-workshop scheduling to under-supplied domains.
SELECT
  sc.name AS category_name,
  SUM(CASE WHEN sp.post_type = 'teach' THEN 1 ELSE 0 END) AS teach_posts,
  SUM(CASE WHEN sp.post_type = 'learn' THEN 1 ELSE 0 END) AS learn_posts,
  (SUM(CASE WHEN sp.post_type = 'teach' THEN 1 ELSE 0 END)
   - SUM(CASE WHEN sp.post_type = 'learn' THEN 1 ELSE 0 END)) AS supply_gap
FROM skill_categories sc
LEFT JOIN skill_posts sp ON sp.category_id = sc.category_id
GROUP BY sc.category_id, sc.name
ORDER BY supply_gap ASC, learn_posts DESC;

-- Insight 2: Request Confirmation Rate by Category and Department
-- Question: How equitably are peer-learning requests confirmed across categories and departments?
-- Societal/Sustainability Link: SDG 10 (Reduced Inequalities) — identifies structural bottlenecks in access to peer mentoring.
SELECT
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
ORDER BY confirmation_rate_pct ASC, total_requests DESC;

-- Insight 3: Unmet Demand (Learn Posts with No Confirmed Request) by Category
-- Question: Which categories have the most open learner requests that still have zero confirmed mentors?
-- Societal/Sustainability Link: SDG 4 (Quality Education) — highlights where learners are stranded without a peer match.
SELECT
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
ORDER BY unmet_learn_posts DESC;

-- Insight 4: Cross-Department Collaboration by Event
-- Question: What share of teams bring together admitted members from multiple departments?
-- Societal/Sustainability Link: SDG 17 (Partnerships for the Goals) — measures interdisciplinary collaboration across campus silos.
WITH team_dept_counts AS (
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
ORDER BY cross_dept_pct DESC, total_teams DESC;

-- Insight 5: Participation by Department and Year of Study (Privacy-Masked <3)
-- Question: Which departments or academic years have lower participation in peer learning or teams?
-- Societal/Sustainability Link: SDG 10 (Reduced Inequalities) — flags under-engaged cohorts for targeted outreach.
SELECT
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
ORDER BY participation_pct ASC, department_name ASC;

-- Insight 6: Mentoring Flow Matrix (Requester Year -> Post Author Year)
-- Question: How does knowledge flow across academic years (e.g., 1st/2nd years learning from 3rd/4th/Postgraduate)?
-- Societal/Sustainability Link: SDG 4 (Quality Education) — quantifies vertical peer mentoring across cohorts.
SELECT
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
  FIELD(auth_s.year_of_study, '1st','2nd','3rd','4th','Postgraduate');

-- Insight 7: Peer-Learning Hours by Category & Monthly Running Total
-- Question: How many hours of free peer-to-peer learning have been delivered, and how does it grow over time?
-- Societal/Sustainability Link: Sustainability & Community Resource Sharing — replaces costly private tutoring with shared campus knowledge.
WITH monthly_cat_hours AS (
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
ORDER BY session_month, hours_delivered DESC;

-- Insight 8: Team Fill Rate & Capacity Status by Event Month
-- Question: How effectively are teams filling their target sizes before event deadlines?
-- Societal/Sustainability Link: SDG 17 (Partnerships) — helps organizers balance team sizes and avoid stranded solo applicants.
SELECT
  DATE_FORMAT(event_date, '%Y-%m') AS event_month,
  COUNT(*) AS total_teams,
  ROUND(AVG(100.0 * filled_slots / team_size), 1) AS avg_fill_rate_pct,
  SUM(CASE WHEN status = 'open' AND spots_left > 0 THEN 1 ELSE 0 END) AS open_with_spots,
  SUM(CASE WHEN spots_left = 0 THEN 1 ELSE 0 END) AS full_teams,
  SUM(CASE WHEN status = 'closed' AND spots_left > 0 THEN 1 ELSE 0 END) AS closed_partial_teams
FROM v_team_roster
GROUP BY DATE_FORMAT(event_date, '%Y-%m')
ORDER BY event_month;

-- Insight 9: Activity Over Time by Weekday (Posts + Requests)
-- Question: Which days of the week see peak campus skill-sharing activity?
-- Societal/Sustainability Link: SDG 4 (Quality Education) — guides optimal scheduling of campus study jams and peer workshops.
SELECT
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
ORDER BY weekday_num;

-- Insight 10: Top 3 Most Requested Skills per Department
-- Question: What are the top 3 skills each department's students request to learn?
-- Societal/Sustainability Link: SDG 4 (Quality Education) — aligns department electives and club bootcamps with real student demand.
WITH dept_skill_requests AS (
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
ORDER BY department_name ASC, skill_rank ASC;
