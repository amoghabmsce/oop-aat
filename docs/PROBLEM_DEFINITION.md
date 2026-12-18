# Problem Definition & Requirements Analysis

## 1. Problem Statement
University students frequently struggle to find peers who can teach specific technical or academic skills, coordinate 1-on-1 or small-group learning sessions, and form balanced, interdisciplinary teams for hackathons and campus events. Informal chat groups scatter requests, lose track of availability, and fail to match supply with demand. **Campus Connect DBMS** solves this by modeling peer skill-sharing, session scheduling, and event team formation in a normalized **MySQL 8** relational database, paired with a full-stack CRUD web application and SQL-driven analytics.

## 2. Objectives
1. Design a normalized (3NF) relational schema with strict SQL-level integrity (`PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `CHECK`, `TRIGGER`, `STORED PROCEDURE`).
2. Eliminate ORM abstractions by writing parameterized SQL directly in a dedicated `server/src/repositories/` layer using `mysql2/promise`.
3. Provide complete Create, Read, Update, and Delete (CRUD) workflows across 9 modules using an **"Acting as" student switcher** (no authentication overhead).
4. Derive 10 actionable **SQL Data Analytics** insights—including societal and sustainability impacts (SDG 4, SDG 10, SDG 17)—to guide campus workshops and equitable peer mentoring.

## 3. Scope
- **In Scope:** Departments, students, skill categories, shared skill keywords, skill posts (`teach`/`learn`), M:N post-skill tags (max 5), skill requests, 1:1 learning sessions, event team posts, M:N required team skills, team member applications/admissions (`sp_admit_member`), 15 representative SQL queries, and 10 analytics insights.
- **Out of Scope:** User authentication (JWT/OAuth/passwords), real-time chat/notifications, AI copilot, external payments, and real student PII.

## 4. Target Users
- **Students (Learners & Mentors):** Post skills to teach or learn, send/confirm requests, schedule sessions, and apply to event teams.
- **Student Organizers / Club Leads:** Form event teams, admit applicants safely within capacity, and review analytics to plan workshops.
- **Faculty / Evaluators:** Inspect the 3NF schema, SQL objects, live CRUD operations, and SQL analytics during demonstration.

## 5. Data Requirements
- **Core Entities:** `departments` (6), `students` (60 fictional `@example.invalid` records across 5 academic years), `skill_categories` (8), `skills` (40), `skill_posts` (80), `skill_requests` (150), `skill_sessions` (40), `team_posts` (25), plus M:N junction tables (`skill_post_skills`, `team_post_skills`, `team_members`).
- **Data Integrity:** No derived counts stored in base tables; all counts, fill rates, and confirmation rates are computed dynamically in SQL views and queries.

## 6. Functional Requirements
1. Full CRUD with search, filtering, sorting, and pagination on all 9 modules.
2. Transactional multi-table writes (creating posts with skills; deleting a student with dependents).
3. Database-enforced business rules: no self-requests, max 5 pending requests per student, sessions only for confirmed requests, max 5 skills per post, and concurrency-safe team admission via `SELECT ... FOR UPDATE`.
4. Read-only SQL Analytics dashboard with plain SVG charts, SDG badges, and SQL inspection.

## 7. Assumptions & Limitations
- All data is **fictional** and generated deterministically for demonstration; no sensitive personal attributes (gender, caste, religion, phone, address) are stored.
- Authentication is intentionally omitted in favor of an in-memory "Acting as" student selector.
- Analytics enforce a `<3` privacy masking threshold for small student cohorts.

## 8. Societal Relevance
By quantifying skill supply/demand gaps, cross-department collaboration, and free peer-learning hours, the platform promotes **SDG 4 (Quality Education)**, **SDG 10 (Reduced Inequalities)**, **SDG 17 (Partnerships for the Goals)**, and sustainable **community knowledge sharing** in place of paid private tutoring.
