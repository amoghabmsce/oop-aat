-- ============================================================================
-- Campus Connect DBMS — Stored Procedures
-- Concurrency-safe team member admission with row-level locking.
-- ============================================================================

DELIMITER //

-- Procedure: sp_admit_member
-- Parameters:
--   IN  p_team_post_id INT
--   IN  p_student_id   INT
--   OUT p_new_roster_count INT (total filled slots including host)
-- Behavior:
--   Runs inside a transaction, locks the team_posts row with FOR UPDATE,
--   validates open status, event_date >= CURDATE(), non-host, not already
--   admitted, and remaining capacity, then admits the student.
DROP PROCEDURE IF EXISTS sp_admit_member //
CREATE PROCEDURE sp_admit_member(
  IN p_team_post_id INT,
  IN p_student_id INT,
  OUT p_new_roster_count INT
)
BEGIN
  DECLARE v_host_id INT;
  DECLARE v_team_size INT;
  DECLARE v_event_date DATE;
  DECLARE v_status VARCHAR(20);
  DECLARE v_existing_status VARCHAR(20);
  DECLARE v_admitted_count INT DEFAULT 0;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  START TRANSACTION;

  SELECT host_id, team_size, event_date, status
    INTO v_host_id, v_team_size, v_event_date, v_status
  FROM team_posts
  WHERE team_post_id = p_team_post_id
  FOR UPDATE;

  IF v_host_id IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Team post not found.';
  END IF;

  IF v_status <> 'open' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Team is closed and not admitting new members.';
  END IF;

  IF v_event_date < CURDATE() THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Cannot admit members after the event date has passed.';
  END IF;

  IF p_student_id = v_host_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Team host is already part of the team.';
  END IF;

  SELECT status INTO v_existing_status
  FROM team_members
  WHERE team_post_id = p_team_post_id
    AND student_id = p_student_id
  FOR UPDATE;

  IF v_existing_status = 'member' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Student is already an admitted member of this team.';
  END IF;

  SELECT COUNT(*) INTO v_admitted_count
  FROM team_members
  WHERE team_post_id = p_team_post_id
    AND status = 'member';

  -- Host occupies 1 slot, so total filled slots = 1 + v_admitted_count
  IF (1 + v_admitted_count) >= v_team_size THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Team is already full.';
  END IF;

  IF v_existing_status IS NULL THEN
    INSERT INTO team_members (team_post_id, student_id, status)
    VALUES (p_team_post_id, p_student_id, 'member');
  ELSE
    UPDATE team_members
    SET status = 'member'
    WHERE team_post_id = p_team_post_id
      AND student_id = p_student_id;
  END IF;

  SET p_new_roster_count = 1 + v_admitted_count + 1;

  COMMIT;
END //

DELIMITER ;
