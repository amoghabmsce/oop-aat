# SQL Data Analytics & Insights

> **Disclaimer:** All data in this project is **fictional and illustrative**, generated deterministically by [generate-seed.js](../server/scripts/generate-seed.js) into [seed.sql](../server/sql/seed.sql). No real students, departments, or institutions are represented.
>
> **Privacy Rule:** All analytics return **aggregates only** (counts, rates, and distributions)—never individual student names or rankings. Cohorts with fewer than 3 distinct students (`COUNT(*) < 3`) display `<3`.

---

## Insight 1: Skill Supply vs Demand per Category
- **Question:** Which skill categories have a surplus of mentors versus unmet learner demand?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 1`)
- **Illustrative Results (from seeded distribution):**
  | Category | Teach Posts | Learn Posts | Supply Gap |
  | --- | :---: | :---: | :---: |
  | Data & AI | ~5 | ~11 | Negative (Under-supplied) |
  | Cloud & DevOps | ~4 | ~9 | Negative (Under-supplied) |
  | Web Development | ~12 | ~4 | Positive (Surplus) |
- **Interpretation:** Learner demand concentrates in Data & AI and Cloud & DevOps, while mentor supply clusters in Web Development and Competitive Coding.
- **Societal / Sustainability Link:** **SDG 4 (Quality Education)** — helps campus organizers allocate peer workshops to high-demand, under-supplied domains.
- **Suggested Campus Action:** Host senior-led peer bootcamps for Docker, Cloud Deployment, and Machine Learning.

## Insight 2: Request Confirmation Rate by Department & Category
- **Question:** How equitably are peer-learning requests confirmed across departments and categories?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 2`)
- **Illustrative Results:** Smaller departments (Biotechnology, Humanities & Design) and under-supplied categories (Cloud & DevOps) show ~25% confirmation rates compared to ~50%+ elsewhere.
- **Interpretation:** Structural bottlenecks exist where learners outside large CS/ECE networks struggle to get requests confirmed.
- **Societal / Sustainability Link:** **SDG 10 (Reduced Inequalities)** — surfaces unequal access to peer mentoring across departments.
- **Suggested Campus Action:** Pair smaller departments with cross-department peer mentor office hours.

## Insight 3: Unmet Demand (Learn Posts with Zero Confirmed Requests)
- **Question:** Which categories have open learner posts that still have zero confirmed mentors?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 3`, `NOT EXISTS`)
- **Illustrative Results:** ~8+ `learn` posts remain unmatched, concentrated in Data & AI and Cloud & DevOps.
- **Interpretation:** Using `NOT EXISTS` isolates stranded learners who have not yet received a single confirmed match.
- **Societal / Sustainability Link:** **SDG 4 (Quality Education)** — prevents learners from dropping out of self-directed study.
- **Suggested Campus Action:** Send weekly digests of unmatched `learn` posts to 4th-year and Postgraduate mentors.

## Insight 4: Cross-Department Collaboration by Event
- **Question:** What share of teams bring together admitted members from multiple departments?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 4`)
- **Illustrative Results:** ~65–75% of teams across the 6 campus events include members from 2+ departments.
- **Interpretation:** Interdisciplinary events (EcoTech Sustainability Challenge, Smart Campus Ideathon) attract broader cross-department rosters than single-domain contests.
- **Societal / Sustainability Link:** **SDG 17 (Partnerships for the Goals)** — measures cross-disciplinary collaboration across campus silos.
- **Suggested Campus Action:** Encourage mixed-department team formation bonuses in campus hackathons.

## Insight 5: Participation by Department & Year of Study (Privacy-Masked `<3`)
- **Question:** Which departments or academic years have lower participation in peer learning or teams?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 5`, `v_student_activity`)
- **Illustrative Results:** Cohorts with fewer than 3 students output `<3` for counts; Humanities & Design and some 1st-year cohorts show lower active participation %.
- **Interpretation:** Combining `v_student_activity` with privacy masking identifies under-engaged cohorts without exposing individuals.
- **Societal / Sustainability Link:** **SDG 10 (Reduced Inequalities)** — guides inclusive onboarding for under-represented cohorts.
- **Suggested Campus Action:** Run department-specific orientation demos during the first month of semester.

## Insight 6: Mentoring Flow Matrix (Requester Year → Author Year)
- **Question:** How does knowledge flow across academic years?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 6`, self-join on `students`)
- **Illustrative Results:** Majority of requests flow from `1st` and `2nd` year students toward `3rd`, `4th`, and `Postgraduate` post authors.
- **Interpretation:** Confirms healthy vertical peer mentoring from senior cohorts to junior cohorts.
- **Societal / Sustainability Link:** **SDG 4 (Quality Education)** — strengthens sustainable, multi-year peer knowledge transfer.
- **Suggested Campus Action:** Recognize active senior mentors with verified peer-mentoring certificates.

## Insight 7: Peer-Learning Hours & Monthly Running Total
- **Question:** How many hours of free peer-to-peer learning have been delivered, and how does it grow over time?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 7`, `SUM() OVER`)
- **Illustrative Results:** 28 completed sessions (~40–45 cumulative hours) across 3 months, growing steadily via the window running total.
- **Interpretation:** Quantifies tangible learning hours delivered through peer exchange without commercial tutoring.
- **Societal / Sustainability Link:** **Sustainability & Community Resource Sharing** — replaces costly private tutoring with zero-cost, reusable campus knowledge sharing.
- **Suggested Campus Action:** Reserve dedicated library study rooms for recurring peer-learning blocks.

## Insight 8: Team Fill Rate & Capacity Status by Event Month
- **Question:** How effectively are teams filling their target sizes before event deadlines?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 8`, `v_team_roster`)
- **Illustrative Results:** Average fill rates range from ~60% to ~85% across event months, with a mix of open, full, and closed-partial teams.
- **Interpretation:** Tracks whether teams reach target size before `apply_by` deadlines.
- **Societal / Sustainability Link:** **SDG 17 (Partnerships)** — helps organizers merge partial teams so no applicant is left without a team.
- **Suggested Campus Action:** Auto-highlight teams with `spots_left = 1` two days before `apply_by`.

## Insight 9: Activity Over Time by Weekday
- **Question:** Which days of the week see peak campus skill-sharing posts and requests?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 9`, `UNION ALL` + `DAYNAME`)
- **Illustrative Results:** Activity spans all 7 weekdays, peaking mid-week when students prepare for lab assignments and weekend hackathons.
- **Interpretation:** Time-series aggregation reveals when students actively seek or offer help.
- **Societal / Sustainability Link:** **SDG 4 (Quality Education)** — aligns campus study-room availability with actual student demand.
- **Suggested Campus Action:** Schedule drop-in peer-mentoring clinics on peak mid-week afternoons.

## Insight 10: Top 3 Most Requested Skills per Department
- **Question:** What are the top 3 skills each department's students request most frequently?
- **SQL Reference:** [analytics.sql](../server/sql/analytics.sql) (`Insight 10`, CTE + `DENSE_RANK()`)
- **Illustrative Results:** Surfaces the top 3 ranked skills per department (e.g., Python/SQL/Docker in CSE, Arduino/MATLAB in ECE/ME, Figma in Humanities & Design).
- **Interpretation:** `DENSE_RANK() OVER (PARTITION BY department_id ...)` cleanly isolates department-specific skill priorities.
- **Societal / Sustainability Link:** **SDG 4 (Quality Education)** — tailors club bootcamps and lab workshops to each department's real needs.
- **Suggested Campus Action:** Share department top-3 skill lists with student clubs at the start of each term.

---

## Conclusion
This analytical suite demonstrates how a normalized 3NF MySQL 8 database can power both day-to-day campus operations and evidence-based decision-making without storing redundant derived columns. Across the 10 insights, SQL features such as conditional aggregation, `NOT EXISTS`, self-joins, CTEs, and window functions (`DENSE_RANK`, running `SUM`) uncover clear supply-demand imbalances, cross-department collaboration patterns, and vertical mentoring flows. Framing these metrics around SDG 4 (Quality Education), SDG 10 (Reduced Inequalities), SDG 17 (Partnerships), and community resource sharing shows how peer-learning data can reduce reliance on paid tutoring while improving equitable access. Combined with `<3` cohort masking and aggregate-only reporting, the platform respects student privacy while delivering actionable campus recommendations. Finally, because all data is fictional and illustrative, the same SQL pipeline can be applied directly to real institutional datasets once deployed.
