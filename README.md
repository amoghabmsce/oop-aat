# Campus Connect — MySQL 8 DBMS Micro Project

A peer-learning and event team-formation platform converted into a **MySQL 8 DBMS micro project** using React 18 + Vite, Express, and `mysql2` with hand-written parameterized SQL (no ORM, no authentication, "Acting as" student switcher, full CRUD modules, and 10 SQL Data Analytics insights).

## Tech Stack
- **Database:** MySQL 8.0.16+ (`InnoDB`, `utf8mb4_unicode_ci`, enforced `CHECK` constraints, Views, Triggers, Stored Procedure `sp_admit_member`)
- **Backend:** Node.js + Express + `mysql2/promise` (repositories in `server/src/repositories/`)
- **Frontend:** React 18 + Vite (Campus Atlas Teal & Sky tokens, plain SVG charts)

## Setup Instructions
1. **Install MySQL 8.0.16+** locally and ensure the MySQL service is running on `127.0.0.1:3306`.
2. **Configure environment files:**
   - Copy `.env.example` values into `server/.env` (set `DB_USER`, `DB_PASSWORD`, `DB_NAME=campus_connect_dbms`, `DB_NAME_TEST=campus_connect_dbms_test`) and `client/.env` (`VITE_API_URL=http://localhost:5000/api`).
3. **Install dependencies:**
   ```bash
   npm install
   ```
4. **Initialize database (creates DB, tables, views, triggers, procedures):**
   ```bash
   npm run db:init
   ```
5. **Load deterministic fictional seed data:**
   ```bash
   npm run db:seed
   ```
6. **Start development servers (Express on `:5000`, Vite on `:5173`):**
   ```bash
   npm run dev
   ```

## Available Scripts
- `npm run dev` — Run backend and frontend concurrently
- `npm run build:client` — Production Vite build
- `npm test` — Run `node --test` suite against `DB_NAME_TEST`
- `npm run lint` — Prettier check + `node scripts/check-fonts.js`
- `npm run db:init` — Idempotent schema/views/triggers/procedures setup
- `npm run db:seed` — Seed empty database from `server/sql/seed.sql`
- `npm run db:seed:generate` — Regenerate deterministic `server/sql/seed.sql`
- `npm run db:reset -- --yes` — Guarded local-only reset + init + seed

## Demo Path & Documentation
- [Problem Definition](./docs/PROBLEM_DEFINITION.md)
- [Database Design, ER & 3NF Normalization](./docs/DATABASE.md) | [ER Diagram (PNG)](./docs/ER_DIAGRAM.png)
- [SQL Data Analytics & Insights](./docs/INSIGHTS.md)
- [CRUD Map](./docs/CRUD_MAP.md)
- [Viva Guide & 7-Minute Demo Script](./docs/VIVA_GUIDE.md)
- [Rubric Map](./docs/RUBRIC_MAP.md)
