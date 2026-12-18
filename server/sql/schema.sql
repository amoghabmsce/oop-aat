-- ============================================================================
-- Campus Connect DBMS — Relational Schema (3NF, InnoDB, utf8mb4)
-- MySQL 8.0.16+ required for enforced CHECK constraints.
-- Idempotent: uses CREATE TABLE IF NOT EXISTS (no DROP statements).
-- ============================================================================

-- 1. departments
CREATE TABLE IF NOT EXISTS departments (
  department_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  CONSTRAINT uq_departments_name UNIQUE (name),
  CONSTRAINT chk_departments_name CHECK (CHAR_LENGTH(TRIM(name)) >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. students
CREATE TABLE IF NOT EXISTS students (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  department_id INT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  year_of_study ENUM('1st','2nd','3rd','4th','Postgraduate') NOT NULL,
  headline VARCHAR(200) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_students_email UNIQUE (email),
  CONSTRAINT fk_students_department FOREIGN KEY (department_id)
    REFERENCES departments(department_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_students_name CHECK (CHAR_LENGTH(TRIM(full_name)) >= 2),
  CONSTRAINT chk_students_email CHECK (email LIKE '%@%')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_students_department ON students(department_id);
CREATE INDEX idx_students_name ON students(full_name);

-- 3. skill_categories
CREATE TABLE IF NOT EXISTS skill_categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  CONSTRAINT uq_skill_categories_name UNIQUE (name),
  CONSTRAINT chk_skill_categories_name CHECK (CHAR_LENGTH(TRIM(name)) >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. skills (shared lookup of skill keywords)
CREATE TABLE IF NOT EXISTS skills (
  skill_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  CONSTRAINT uq_skills_name UNIQUE (name),
  CONSTRAINT chk_skills_name CHECK (CHAR_LENGTH(TRIM(name)) >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. skill_posts
CREATE TABLE IF NOT EXISTS skill_posts (
  post_id INT AUTO_INCREMENT PRIMARY KEY,
  author_id INT NOT NULL,
  category_id INT NOT NULL,
  post_type ENUM('teach','learn') NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  availability VARCHAR(160) NOT NULL DEFAULT '',
  status ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_skill_posts_author FOREIGN KEY (author_id)
    REFERENCES students(student_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_skill_posts_category FOREIGN KEY (category_id)
    REFERENCES skill_categories(category_id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_skill_posts_title CHECK (CHAR_LENGTH(TRIM(title)) >= 3),
  CONSTRAINT chk_skill_posts_desc CHECK (CHAR_LENGTH(TRIM(description)) >= 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_skill_posts_author ON skill_posts(author_id);
CREATE INDEX idx_skill_posts_category ON skill_posts(category_id);
CREATE INDEX idx_skill_posts_status_type ON skill_posts(status, post_type);
CREATE INDEX idx_skill_posts_created ON skill_posts(created_at);

-- 6. skill_post_skills (M:N junction, max 5 per post enforced by trigger)
CREATE TABLE IF NOT EXISTS skill_post_skills (
  post_id INT NOT NULL,
  skill_id INT NOT NULL,
  PRIMARY KEY (post_id, skill_id),
  CONSTRAINT fk_sps_post FOREIGN KEY (post_id)
    REFERENCES skill_posts(post_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sps_skill FOREIGN KEY (skill_id)
    REFERENCES skills(skill_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_sps_skill ON skill_post_skills(skill_id);

-- 7. skill_requests
CREATE TABLE IF NOT EXISTS skill_requests (
  request_id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  from_student_id INT NOT NULL,
  message VARCHAR(500) NOT NULL DEFAULT '',
  status ENUM('pending','confirmed','declined','cancelled') NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_request_post_student UNIQUE (post_id, from_student_id),
  CONSTRAINT fk_sr_post FOREIGN KEY (post_id)
    REFERENCES skill_posts(post_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sr_student FOREIGN KEY (from_student_id)
    REFERENCES students(student_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_sr_student_status ON skill_requests(from_student_id, status);
CREATE INDEX idx_sr_status ON skill_requests(status);
CREATE INDEX idx_sr_created ON skill_requests(created_at);

-- 8. skill_sessions (1:1 with confirmed skill_request)
CREATE TABLE IF NOT EXISTS skill_sessions (
  session_id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  place VARCHAR(160) NOT NULL,
  status ENUM('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  CONSTRAINT uq_sessions_request UNIQUE (request_id),
  CONSTRAINT fk_sessions_request FOREIGN KEY (request_id)
    REFERENCES skill_requests(request_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_sessions_time CHECK (end_at > start_at),
  CONSTRAINT chk_sessions_place CHECK (CHAR_LENGTH(TRIM(place)) >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_sessions_status_start ON skill_sessions(status, start_at);

-- 9. team_posts
CREATE TABLE IF NOT EXISTS team_posts (
  team_post_id INT AUTO_INCREMENT PRIMARY KEY,
  host_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  event_name VARCHAR(150) NOT NULL,
  event_date DATE NOT NULL,
  event_location VARCHAR(160) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  team_size TINYINT UNSIGNED NOT NULL,
  apply_by DATE NOT NULL,
  status ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tp_host FOREIGN KEY (host_id)
    REFERENCES students(student_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_tp_size CHECK (team_size BETWEEN 2 AND 10),
  CONSTRAINT chk_tp_dates CHECK (apply_by <= event_date),
  CONSTRAINT chk_tp_title CHECK (CHAR_LENGTH(TRIM(title)) >= 3),
  CONSTRAINT chk_tp_event CHECK (CHAR_LENGTH(TRIM(event_name)) >= 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_tp_host ON team_posts(host_id);
CREATE INDEX idx_tp_status_date ON team_posts(status, event_date);
CREATE INDEX idx_tp_event ON team_posts(event_name);

-- 10. team_post_skills (M:N required skills)
CREATE TABLE IF NOT EXISTS team_post_skills (
  team_post_id INT NOT NULL,
  skill_id INT NOT NULL,
  PRIMARY KEY (team_post_id, skill_id),
  CONSTRAINT fk_tps_team FOREIGN KEY (team_post_id)
    REFERENCES team_posts(team_post_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tps_skill FOREIGN KEY (skill_id)
    REFERENCES skills(skill_id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_tps_skill ON team_post_skills(skill_id);

-- 11. team_members
CREATE TABLE IF NOT EXISTS team_members (
  team_post_id INT NOT NULL,
  student_id INT NOT NULL,
  status ENUM('pending','member','declined') NOT NULL DEFAULT 'pending',
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (team_post_id, student_id),
  CONSTRAINT fk_tm_team FOREIGN KEY (team_post_id)
    REFERENCES team_posts(team_post_id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_tm_student FOREIGN KEY (student_id)
    REFERENCES students(student_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_tm_student_status ON team_members(student_id, status);
