-- ============================================================================
-- Campus Connect DBMS — SQL Views
-- Computes derived attributes dynamically (preserving 3NF in base tables).
-- ============================================================================

-- View 1: v_open_skill_posts
-- Purpose: Lists open skill posts with author, department, category,
-- aggregated skill tags (GROUP_CONCAT), and request counts.
CREATE OR REPLACE VIEW v_open_skill_posts AS
SELECT
  sp.post_id,
  sp.author_id,
  st.full_name AS author_name,
  st.year_of_study AS author_year,
  d.department_id,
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
  COALESCE(rq.total_requests, 0) AS total_requests,
  COALESCE(rq.pending_requests, 0) AS pending_requests,
  COALESCE(rq.confirmed_requests, 0) AS confirmed_requests
FROM skill_posts sp
INNER JOIN students st ON st.student_id = sp.author_id
INNER JOIN departments d ON d.department_id = st.department_id
INNER JOIN skill_categories sc ON sc.category_id = sp.category_id
LEFT JOIN (
  SELECT
    sps.post_id,
    GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS skill_names
  FROM skill_post_skills sps
  INNER JOIN skills s ON s.skill_id = sps.skill_id
  GROUP BY sps.post_id
) sk ON sk.post_id = sp.post_id
LEFT JOIN (
  SELECT
    sr.post_id,
    COUNT(*) AS total_requests,
    SUM(CASE WHEN sr.status = 'pending' THEN 1 ELSE 0 END) AS pending_requests,
    SUM(CASE WHEN sr.status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_requests
  FROM skill_requests sr
  GROUP BY sr.post_id
) rq ON rq.post_id = sp.post_id
WHERE sp.status = 'open';

-- View 2: v_team_roster
-- Purpose: Summarizes each team post with host info, admitted member count
-- (host counts as 1 filled slot), total filled slots, and spots_left.
CREATE OR REPLACE VIEW v_team_roster AS
SELECT
  tp.team_post_id,
  tp.host_id,
  h.full_name AS host_name,
  d.name AS host_department,
  tp.title,
  tp.event_name,
  tp.event_date,
  tp.event_location,
  tp.team_size,
  tp.apply_by,
  tp.status,
  tp.created_at,
  COALESCE(tm_counts.admitted_members, 0) AS admitted_members,
  (1 + COALESCE(tm_counts.admitted_members, 0)) AS filled_slots,
  GREATEST(CAST(tp.team_size AS SIGNED) - (1 + COALESCE(tm_counts.admitted_members, 0)), 0) AS spots_left,
  COALESCE(tm_counts.pending_applicants, 0) AS pending_applicants
FROM team_posts tp
INNER JOIN students h ON h.student_id = tp.host_id
INNER JOIN departments d ON d.department_id = h.department_id
LEFT JOIN (
  SELECT
    tm.team_post_id,
    SUM(CASE WHEN tm.status = 'member' THEN 1 ELSE 0 END) AS admitted_members,
    SUM(CASE WHEN tm.status = 'pending' THEN 1 ELSE 0 END) AS pending_applicants
  FROM team_members tm
  GROUP BY tm.team_post_id
) tm_counts ON tm_counts.team_post_id = tp.team_post_id;

-- View 3: v_student_activity
-- Purpose: Per-student activity summary (posts authored, requests sent,
-- team applications submitted, and sessions participated in).
CREATE OR REPLACE VIEW v_student_activity AS
SELECT
  s.student_id,
  s.full_name,
  s.email,
  s.year_of_study,
  s.department_id,
  d.name AS department_name,
  COALESCE(p.posts_count, 0) AS posts_count,
  COALESCE(r.requests_sent_count, 0) AS requests_sent_count,
  COALESCE(t.team_apps_count, 0) AS team_apps_count,
  COALESCE(ses.sessions_count, 0) AS sessions_count
FROM students s
INNER JOIN departments d ON d.department_id = s.department_id
LEFT JOIN (
  SELECT author_id, COUNT(*) AS posts_count
  FROM skill_posts
  GROUP BY author_id
) p ON p.author_id = s.student_id
LEFT JOIN (
  SELECT from_student_id, COUNT(*) AS requests_sent_count
  FROM skill_requests
  GROUP BY from_student_id
) r ON r.from_student_id = s.student_id
LEFT JOIN (
  SELECT student_id, COUNT(*) AS team_apps_count
  FROM team_members
  GROUP BY student_id
) t ON t.student_id = s.student_id
LEFT JOIN (
  SELECT
    participant_id,
    COUNT(DISTINCT session_id) AS sessions_count
  FROM (
    SELECT ss.session_id, sr.from_student_id AS participant_id
    FROM skill_sessions ss
    INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
    UNION ALL
    SELECT ss.session_id, sp.author_id AS participant_id
    FROM skill_sessions ss
    INNER JOIN skill_requests sr ON sr.request_id = ss.request_id
    INNER JOIN skill_posts sp ON sp.post_id = sr.post_id
  ) all_participants
  GROUP BY participant_id
) ses ON ses.participant_id = s.student_id;
