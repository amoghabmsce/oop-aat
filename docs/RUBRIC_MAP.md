# Grading Rubric Map (25 Marks)

| Rubric Row | Marks | Covered By (Files & Pages) |
| --- | :---: | --- |
| **1. Problem Definition & Requirements Analysis** | 2 | [PROBLEM_DEFINITION.md](./PROBLEM_DEFINITION.md), [README.md](../README.md) |
| **2. ER Model & Database Design** | 4 | [ER_DIAGRAM.svg](./ER_DIAGRAM.svg), [ER_DIAGRAM.png](./ER_DIAGRAM.png), [DATABASE.md](./DATABASE.md) |
| **3. Normalization & Relational Schema** | 3 | [DATABASE.md](./DATABASE.md) (UNF → 1NF → 2NF → 3NF, FDs, ENUMs), [schema.sql](../server/sql/schema.sql) |
| **4. Database Implementation** | 3 | [schema.sql](../server/sql/schema.sql), [views.sql](../server/sql/views.sql), [triggers.sql](../server/sql/triggers.sql), [procedures.sql](../server/sql/procedures.sql), [seed.sql](../server/sql/seed.sql), [db-init.js](../server/scripts/db-init.js) |
| **5. SQL Query Implementation** | 4 | [queries.sql](../server/sql/queries.sql) (15 queries), [queriesRepo.js](../server/src/repositories/queriesRepo.js), `/analytics` (Queries tab), `server/src/repositories/*.js` |
| **6. Data Analytics & Insights** | 7 | [analytics.sql](../server/sql/analytics.sql) (10 insights), [INSIGHTS.md](./INSIGHTS.md), [analyticsRepo.js](../server/src/repositories/analyticsRepo.js), [AnalyticsPage.jsx](../client/src/pages/AnalyticsPage.jsx) |
| **7. Demonstration & Viva** | 2 | [VIVA_GUIDE.md](./VIVA_GUIDE.md), [CRUD_MAP.md](./CRUD_MAP.md), Live App (`Dashboard` → `CRUD` → `Analytics`) |
