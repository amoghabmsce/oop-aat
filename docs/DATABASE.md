# Database Design, ER Model & Normalization

## 1. ER Model Description
See [ER_DIAGRAM.svg](./ER_DIAGRAM.svg) and [ER_DIAGRAM.png](./ER_DIAGRAM.png) for the Chen-notation diagram.

- **Entities (7 core):**
  - `Department` (`department_id` PK, `name`)
  - `Student` (`student_id` PK, `full_name`, `email`, `year_of_study`, `headline`, `created_at`)
  - `SkillCategory` (`category_id` PK, `name`)
  - `SkillPost` (`post_id` PK, `post_type`, `title`, `description`, `availability`, `status`, `created_at`)
  - `Skill` (`skill_id` PK, `name`)
  - `SkillSession` (`session_id` PK, `start_at`, `end_at`, `place`, `status`)
  - `TeamPost` (`team_post_id` PK, `title`, `event_name`, `event_date`, `event_location`, `description`, `team_size`, `apply_by`, `status`, `created_at`)
- **Relationships & Cardinalities:**
  - `Department` (1) `HAS` (N) `Student` — total participation on `Student`.
  - `Student` (1) `AUTHORS` (N) `SkillPost` — total participation on `SkillPost`.
  - `SkillCategory` (1) `CLASSIFIES` (N) `SkillPost` — total participation on `SkillPost`.
  - `SkillPost` (M) `TAGGED_WITH` (N) `Skill` — M:N junction `skill_post_skills` (max 5).
  - `Student` (M) `REQUESTS` (N) `SkillPost` — associative entity/table `skill_requests` (`request_id` PK, `message`, `status`, `created_at`).
  - `REQUESTS` (1) `SCHEDULES` (0..1) `SkillSession` — total participation on `SkillSession`.
  - `Student` (1) `HOSTS` (N) `TeamPost` — total participation on `TeamPost`.
  - `TeamPost` (M) `REQUIRES` (N) `Skill` — M:N junction `team_post_skills`.
  - `Student` (M) `APPLIES_TO` (N) `TeamPost` — M:N `team_members` (`status`, `applied_at`).

---

## 2. Relational Schema (11 Tables)
- `departments(department_id PK, name UNIQUE)`
- `students(student_id PK, department_id FK, full_name, email UNIQUE, year_of_study, headline, created_at)`
- `skill_categories(category_id PK, name UNIQUE)`
- `skills(skill_id PK, name UNIQUE)`
- `skill_posts(post_id PK, author_id FK, category_id FK, post_type, title, description, availability, status, created_at)`
- `skill_post_skills(post_id FK, skill_id FK, PRIMARY KEY(post_id, skill_id))`
- `skill_requests(request_id PK, post_id FK, from_student_id FK, message, status, created_at, UNIQUE(post_id, from_student_id))`
- `skill_sessions(session_id PK, request_id FK UNIQUE, start_at, end_at, place, status)`
- `team_posts(team_post_id PK, host_id FK, title, event_name, event_date, event_location, description, team_size, apply_by, status, created_at)`
- `team_post_skills(team_post_id FK, skill_id FK, PRIMARY KEY(team_post_id, skill_id))`
- `team_members(team_post_id FK, student_id FK, status, applied_at, PRIMARY KEY(team_post_id, student_id))`

---

## 3. Normalization (UNF → 1NF → 2NF → 3NF)
### Starting Unnormalized Form (UNF)
Consider a flat sheet capturing a skill post with author, category, comma-separated skills, requests, and session details:
`FlatPost(post_id, title, description, post_type, category_id, category_name, skills_csv, author_id, author_name, author_email, author_year, dept_id, dept_name, requests_csv, session_start, session_end, session_place)`

- **Candidate Keys (after decomposition):** Surrogate integer PKs (`post_id`, `student_id`, `request_id`, etc.) plus natural candidate keys (`students.email`, `departments.name`, `skill_categories.name`, `skills.name`, `(post_id, from_student_id)` on `skill_requests`).
- **Functional Dependencies (FDs):**
  - `post_id -> author_id, category_id, post_type, title, description, availability, status, created_at`
  - `author_id -> dept_id, full_name, email, year_of_study, headline`
  - `dept_id -> dept_name`
  - `category_id -> category_name`
  - `skill_id -> skill_name`
  - `request_id -> post_id, from_student_id, message, status, created_at`

### Step 1: First Normal Form (1NF)
- **Rule:** Eliminate repeating groups and ensure atomic column values.
- **Action:** Replaced `skills_csv` with `skill_post_skills(post_id, skill_id)` and `team_post_skills(team_post_id, skill_id)`. Replaced `requests_csv` with `skill_requests(request_id, post_id, from_student_id, ...)`. Separated `skill_sessions` (1:1 with `skill_requests`) and `team_members(team_post_id, student_id)`.

### Step 2: Second Normal Form (2NF)
- **Rule:** In tables with composite primary keys, every non-key attribute must depend on the *entire* composite key (no partial dependencies).
- **Action:** In `skill_post_skills(post_id, skill_id)` and `team_post_skills(team_post_id, skill_id)`, `skill_name` depends only on `skill_id` — so it is stored in `skills(skill_id, name)`. In `team_members(team_post_id, student_id)`, `status` and `applied_at` depend on the full `(team_post_id, student_id)` pair.

### Step 3: Third Normal Form (3NF)
- **Rule:** No transitive dependencies (`NonKey -> NonKey`) and no derived columns stored.
- **Action:**
  - `author_id -> dept_id -> dept_name` is split into `students` and `departments`.
  - `category_id -> category_name` is split into `skill_posts` and `skill_categories`.
  - **No Derived Values Stored:** Request counts, admitted member counts, `spots_left`, and confirmation rates are never stored in base tables; they are computed dynamically via SQL views (`v_open_skill_posts`, `v_team_roster`, `v_student_activity`) and queries.
  - **ENUM Justification:** `year_of_study`, `post_type`, and `status` use MySQL `ENUM` because they represent small, fixed domain sets enforced at the storage level without unnecessary lookup joins.

---

## 4. Constraints, Keys & Indexes
- **Foreign Keys:** All FKs use `ON UPDATE CASCADE`. Lookups (`departments`, `skill_categories`, `skills`) use `ON DELETE RESTRICT` so referenced lookups cannot be silently deleted. Owned child records (`skill_posts`, `skill_requests`, `skill_sessions`, `team_posts`, junction tables) use `ON DELETE CASCADE`.
- **CHECK Constraints (MySQL 8.0.16+):** `team_size BETWEEN 2 AND 10`, `apply_by <= event_date`, `end_at > start_at`, minimum trimmed string lengths on names, titles, descriptions, and places.
- **Indexes:** B-tree indexes on all foreign keys, `status` + `post_type`, `created_at`, `event_date`, `full_name`, and `event_name` to accelerate filtered list queries and analytics joins.

---

## 5. Views, Triggers & Stored Procedure
- **Views (`server/sql/views.sql`):**
  - `v_open_skill_posts`: Open posts with author, category, `GROUP_CONCAT` skills, and request counts.
  - `v_team_roster`: Team posts with `admitted_members`, `filled_slots` (`1 + admitted_members`), and `spots_left`.
  - `v_student_activity`: Per-student counts of posts, requests sent, team applications, and sessions.
- **Triggers (`server/sql/triggers.sql`):**
  - `trg_skill_requests_before_insert`: Blocks requesting your own post and caps pending requests at 5 per student via `SIGNAL SQLSTATE '45000'`.
  - `trg_skill_sessions_before_insert`: Blocks scheduling a session unless the referenced request has `status = 'confirmed'`.
  - `trg_skill_post_skills_before_insert`: Enforces at most 5 skills per `skill_post`.
- **Stored Procedure (`server/sql/procedures.sql`):**
  - `sp_admit_member(IN p_team_post_id, IN p_student_id, OUT p_new_roster_count)`: Runs in a `TRANSACTION` with `SELECT ... FOR UPDATE` on `team_posts` and `team_members` to prevent race-condition overfilling.
