-- ============================================================================
-- Campus Connect DBMS — Reset Script (MANUAL / GUARDED USE ONLY)
-- Never executed automatically. Drops all views, procedures, triggers, tables.
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

DROP VIEW IF EXISTS v_student_activity;
DROP VIEW IF EXISTS v_team_roster;
DROP VIEW IF EXISTS v_open_skill_posts;

DROP PROCEDURE IF EXISTS sp_admit_member;

DROP TRIGGER IF EXISTS trg_skill_post_skills_before_insert;
DROP TRIGGER IF EXISTS trg_skill_sessions_before_insert;
DROP TRIGGER IF EXISTS trg_skill_requests_before_insert;

DROP TABLE IF EXISTS team_members;
DROP TABLE IF EXISTS team_post_skills;
DROP TABLE IF EXISTS team_posts;
DROP TABLE IF EXISTS skill_sessions;
DROP TABLE IF EXISTS skill_requests;
DROP TABLE IF EXISTS skill_post_skills;
DROP TABLE IF EXISTS skill_posts;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS skill_categories;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS departments;

SET FOREIGN_KEY_CHECKS = 1;
