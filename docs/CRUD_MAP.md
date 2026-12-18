# CRUD Map: UI Action → HTTP Route → SQL Statement

| UI Module & Action | HTTP Route | SQL Statement / Object |
| --- | --- | --- |
| **Dashboard**: Load counts & newest | `GET /api/dashboard` | `SELECT COUNT(*) ...` across 11 tables + `LIMIT 5` on `skill_posts` & `v_team_roster` |
| **Lookups**: List/Search | `GET /api/{departments\|skill-categories\|skills}` | `SELECT ... FROM <table> WHERE name LIKE ? ORDER BY ... LIMIT ? OFFSET ?` |
| **Lookups**: Create / Update / Delete | `POST / PUT / DELETE /api/{departments\|skill-categories\|skills}/:id` | `INSERT INTO ...` / `UPDATE ... SET name = ?` / `DELETE FROM ...` (`RESTRICT` if in use) |
| **Students**: List / Filter / Detail | `GET /api/students` & `GET /api/students/:id` | `INNER JOIN departments` + `v_student_activity` |
| **Students**: Create / Update / Delete | `POST / PUT / DELETE /api/students/:id` | `INSERT` / `UPDATE` / `DELETE` inside `withTransaction` |
| **Skill Share**: List / Filter | `GET /api/skill-posts` | `SELECT` with `GROUP_CONCAT` skills & request count subquery |
| **Skill Share**: Create / Update / Tags | `POST / PUT /api/skill-posts/:id` & `PUT /:id/skills` | Transactional `INSERT` + `skill_post_skills` (`trg_skill_post_skills_before_insert`) |
| **Skill Share**: Delete | `DELETE /api/skill-posts/:id` | `DELETE FROM skill_posts WHERE post_id = ?` (`CASCADE`) |
| **Skill Requests**: Create | `POST /api/skill-requests` | `INSERT INTO skill_requests` (`trg_skill_requests_before_insert`) |
| **Skill Requests**: Confirm / Decline | `PATCH /api/skill-requests/:id/status` | `UPDATE skill_requests SET status = ? WHERE request_id = ?` |
| **Sessions**: Create / Update / Delete | `POST / PUT / DELETE /api/skill-sessions/:id` | `INSERT INTO skill_sessions` (`trg_skill_sessions_before_insert` + `CHECK end_at > start_at`) |
| **Teams**: List / Detail | `GET /api/team-posts` & `GET /api/team-posts/:id` | `SELECT ... FROM v_team_roster` + skills & `team_members` |
| **Teams**: Create / Update / Skills | `POST / PUT /api/team-posts/:id` & `PUT /:id/skills` | Transactional `INSERT` + `team_post_skills` (`CHECK team_size BETWEEN 2 AND 10`) |
| **Team Members**: Apply | `POST /api/team-members` | `INSERT INTO team_members (team_post_id, student_id, status) VALUES (?, ?, 'pending')` |
| **Team Members**: Admit | `PATCH /api/team-members/status` (`admit`) | `CALL sp_admit_member(?, ?, @new_roster_count)` (`SELECT ... FOR UPDATE`) |
| **Team Members**: Decline / Remove | `PATCH /api/team-members/status` / `DELETE` | `UPDATE team_members SET status = 'declined'` / `DELETE FROM team_members` |
| **Analytics & Queries** | `GET /api/analytics` & `GET /api/queries` | Executes fixed predefined SQL statements in `analyticsRepo.js` & `queriesRepo.js` |
