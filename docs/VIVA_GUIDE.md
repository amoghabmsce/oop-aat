# Demonstration & Viva Guide (Rubric Row 7)

## 1. 7-Minute Live Demo Script
1. **0:00 – 1:00 | Problem & Schema Overview:** Open [ER_DIAGRAM.png](./ER_DIAGRAM.png) and explain the 11-table 3NF MySQL 8 schema, why there is no ORM, and how the "Acting as" student switcher replaces authentication.
2. **1:00 – 2:00 | Dashboard:** Open `/` (`Dashboard`). Point out live `SELECT COUNT(*)` across all 11 tables and the 5 newest skill posts and team posts.
3. **2:00 – 3:30 | CRUD Walkthrough:**
   - Go to **Lookups** (`/lookups`), create a new Skill, then try deleting a Department in use to demonstrate `ON DELETE RESTRICT` (`409 IN_USE`).
   - Go to **Skill Share** (`/skill-share`), create a post with multiple skills (M:N `skill_post_skills` in a transaction).
4. **3:30 – 5:00 | Trigger & Stored Procedure Demo (Failing + Passing):**
   - Open a Skill Post detail page (`/skill-share/:id`) as its author and try sending a request → **Trigger `trg_skill_requests_before_insert` blocks it** (`409`). Switch "Acting as" to another student → request succeeds (`201`).
   - Open a Team detail page (`/teams/:id`) and click **Admit** → executes `CALL sp_admit_member(?, ?, @new_roster_count)` inside a `TRANSACTION` with `SELECT ... FOR UPDATE`.
5. **5:00 – 7:00 | Analytics & SQL Queries:**
   - Open **Analytics** (`/analytics`). Walk through the 4 headline metrics, show the SVG charts + SDG badges on Insights 1, 3, 6, 7, and toggle **Show SQL**.
   - Switch to the **15 SQL Queries** tab and show `RANK()`, running `SUM()`, `NOT EXISTS`, and self-joins running live.

---

## 2. 25+ Likely Viva Questions & Concise Answers

1. **Why MySQL 8 instead of MongoDB for this project?**
   Relational entities (`students`, `skill_posts`, `skill_requests`, `skill_sessions`, `team_posts`) have strict foreign keys, M:N junctions, `CHECK` constraints (enforced since MySQL 8.0.16), and complex analytical joins/window functions that SQL handles natively.
2. **Why no ORM (like Sequelize or Prisma)?**
   Hand-writing parameterized SQL in `server/src/repositories/` makes every join, index usage, transaction, and stored procedure call transparent and directly inspectable.
3. **How do you prevent SQL injection without an ORM?**
   Every query uses `mysql2` `?` placeholders (`pool.execute(sql, params)`), `LIKE` wildcards are escaped via `escapeLike()`, and `ORDER BY` columns come strictly from a server-side whitelist.
4. **What is a Primary Key vs a Candidate Key?**
   A candidate key uniquely identifies a row (`email`, `student_id`). One candidate key is chosen as the Primary Key (`student_id`); the others get `UNIQUE` constraints.
5. **What referential integrity actions (`ON DELETE`) did you use and why?**
   `ON DELETE RESTRICT` on lookup tables (`departments`, `skill_categories`, `skills`) so referenced lookups cannot be deleted accidentally; `ON DELETE CASCADE` on junction tables and child posts/requests/sessions; `ON UPDATE CASCADE` on all FKs.
6. **Explain 1NF, 2NF, and 3NF in your schema.**
   1NF removed comma-separated skill lists into `skill_post_skills`; 2NF ensured non-key attributes on composite keys (`team_members.status`) depend on the whole key; 3NF removed transitive dependencies (`student -> department -> dept_name`) and avoided storing derived counts.
7. **Is your schema in BCNF?**
   Yes — every determinant in all 11 tables is a superkey (either the surrogate PK or a `UNIQUE` natural key like `students.email` or `(post_id, from_student_id)`).
8. **Why use `ENUM` instead of lookup tables for `status` and `year_of_study`?**
   They are small, closed value sets that rarely change; `ENUM` enforces domain validity at the engine level without extra joins.
9. **Why not store `spots_left` or `requests_count` in `team_posts` or `skill_posts`?**
   Storing derived values violates 3NF and risks update anomalies; we compute them dynamically in `v_team_roster` and `v_open_skill_posts`.
10. **What is the difference between a `VIEW` and a `TABLE`?**
    A view (`v_team_roster`) is a stored `SELECT` query that computes results dynamically without duplicating base data.
11. **What are your two `BEFORE INSERT` triggers and why use `SIGNAL SQLSTATE '45000'`?**
    `trg_skill_requests_before_insert` blocks self-requests and >5 pending requests; `trg_skill_sessions_before_insert` requires a `confirmed` request. `SIGNAL` aborts the insert and sends a clear error message to the API.
12. **How does `sp_admit_member` prevent race conditions when two people admit on the last spot?**
    It starts a `TRANSACTION` and runs `SELECT ... FROM team_posts WHERE team_post_id = ? FOR UPDATE`, acquiring an exclusive row lock so concurrent calls serialize and the second sees `spots_left = 0`.
13. **Explain ACID properties in the context of this app.**
    *Atomicity*: creating a post + skills rolls back if a skill insert fails. *Consistency*: `CHECK` and triggers preserve rules. *Isolation*: `FOR UPDATE` prevents overfilling. *Durability*: InnoDB redo logs persist committed rows.
14. **When do you use `INNER JOIN` vs `LEFT JOIN`?**
    `INNER JOIN` when matching rows must exist on both sides (`skill_posts` -> `students`); `LEFT JOIN` when we want all rows from the left table even with 0 matches (`skills` with 0 posts in Q2).
15. **What is a self-join and where did you use it?**
    Joining `students` twice (`req_s` and `auth_s`) in Insight 6 / Q4 to compare requester year vs author year.
16. **Difference between `WHERE` and `HAVING`?**
    `WHERE` filters individual rows before grouping; `HAVING` filters aggregated groups after `GROUP BY` (e.g., `HAVING COUNT(sp.post_id) >= 8`).
17. **Difference between `EXISTS` and `IN`?**
    `EXISTS` returns true as soon as one correlated match is found (short-circuits, great with `NOT EXISTS` for unmet demand); `IN` compares against a value list.
18. **What is a correlated subquery?**
    A subquery that references a column from the outer query and executes logically per outer row (e.g., Q11 counting students per department).
19. **What is a CTE (`WITH`) and why use it?**
    A named temporary result set within a single query (`WITH dept_skill_requests AS (...)`), making multi-step aggregations like Top-3 skills per department readable.
20. **Difference between `RANK()`, `DENSE_RANK()`, and `ROW_NUMBER()`?**
    `ROW_NUMBER()` assigns unique sequential numbers; `RANK()` leaves gaps after ties; `DENSE_RANK()` assigns consecutive ranks without gaps (used in Insight 10).
21. **How does a running total window function work?**
    `SUM(hours_delivered) OVER (ORDER BY session_month)` accumulates values across ordered rows without collapsing them into a single `GROUP BY` row.
22. **Why add indexes on foreign keys and `status` / `created_at`?**
    Indexes let MySQL locate matching rows in `O(log N)` B-tree lookups instead of full table scans during joins, filtering, and sorting.
23. **How are MySQL errors mapped to HTTP status codes?**
    `ER_DUP_ENTRY (1062)` → `409 DUPLICATE`, `ER_ROW_IS_REFERENCED_2 (1451)` → `409 IN_USE`, `ER_NO_REFERENCED_ROW_2 (1452)` → `400 INVALID_REFERENCE`, `ER_CHECK_CONSTRAINT_VIOLATED (3819)` → `400 CHECK_VIOLATION`, trigger/proc `SIGNAL (1644)` → `409`.
24. **How do you protect student privacy in analytics?**
    Analytics return aggregate counts/rates only (never individual names) and mask cohorts with `< 3` students as `<3`.
25. **Why keep `reset.sql` manual and guarded?**
    `db:reset` refuses to run unless `DB_HOST` is `127.0.0.1`/`localhost`, `DB_NAME` matches, and `--yes` is passed, preventing accidental data loss.
