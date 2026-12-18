-- ============================================================================
-- Campus Connect DBMS — Triggers
-- Enforces cross-row & cross-table integrity rules inside MySQL.
-- ============================================================================

DELIMITER //

-- Trigger 1: trg_skill_requests_before_insert
-- Rules:
--   1. A student cannot request their own skill post.
--   2. A student may have at most 5 pending requests at a time.
DROP TRIGGER IF EXISTS trg_skill_requests_before_insert //
CREATE TRIGGER trg_skill_requests_before_insert
BEFORE INSERT ON skill_requests
FOR EACH ROW
BEGIN
  DECLARE v_author_id INT;
  DECLARE v_pending_count INT;

  SELECT author_id INTO v_author_id
  FROM skill_posts
  WHERE post_id = NEW.post_id;

  IF v_author_id = NEW.from_student_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Cannot submit a skill request on your own post.';
  END IF;

  IF NEW.status = 'pending' THEN
    SELECT COUNT(*) INTO v_pending_count
    FROM skill_requests
    WHERE from_student_id = NEW.from_student_id
      AND status = 'pending';

    IF v_pending_count >= 5 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Maximum of 5 pending skill requests allowed per student.';
    END IF;
  END IF;
END //

-- Trigger 2: trg_skill_sessions_before_insert
-- Rule: A learning session can only be scheduled for a confirmed request.
DROP TRIGGER IF EXISTS trg_skill_sessions_before_insert //
CREATE TRIGGER trg_skill_sessions_before_insert
BEFORE INSERT ON skill_sessions
FOR EACH ROW
BEGIN
  DECLARE v_req_status VARCHAR(20);

  SELECT status INTO v_req_status
  FROM skill_requests
  WHERE request_id = NEW.request_id;

  IF v_req_status IS NULL OR v_req_status <> 'confirmed' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A session can only be scheduled for a confirmed skill request.';
  END IF;
END //

-- Trigger 3: trg_skill_post_skills_before_insert
-- Rule: A skill post can be tagged with at most 5 skills.
DROP TRIGGER IF EXISTS trg_skill_post_skills_before_insert //
CREATE TRIGGER trg_skill_post_skills_before_insert
BEFORE INSERT ON skill_post_skills
FOR EACH ROW
BEGIN
  DECLARE v_skill_count INT;

  SELECT COUNT(*) INTO v_skill_count
  FROM skill_post_skills
  WHERE post_id = NEW.post_id;

  IF v_skill_count >= 5 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A skill post can have at most 5 skills.';
  END IF;
END //

DELIMITER ;
