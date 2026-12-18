import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');
const livePath = path.join(__dirname, 'live-outputs.json');
const outHtml = path.join(__dirname, 'Campus_Connect_DBMS_Report.html');

const live = JSON.parse(fs.readFileSync(livePath, 'utf8'));
const schemaSql = fs.readFileSync(path.join(rootDir, 'server/sql/schema.sql'), 'utf8');

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function imgDataUri(relPath) {
  const full = path.join(rootDir, relPath);
  if (!fs.existsSync(full)) return '';
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:image/png;base64,${b64}`;
}

function renderTable(rows, maxRows = 8) {
  if (!rows || rows.length === 0) return '<p><em>No rows returned.</em></p>';
  const cols = Object.keys(rows[0]);
  const slice = rows.slice(0, maxRows);
  return `
    <table class="data-table">
      <thead>
        <tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${slice
          .map(
            (r) =>
              `<tr>${cols.map((c) => `<td>${esc(r[c])}</td>`).join('')}</tr>`
          )
          .join('')}
      </tbody>
    </table>
    ${rows.length > maxRows ? `<p class="caption-note">Showing ${maxRows} of ${rows.length} rows.</p>` : ''}
  `;
}

const erUri = imgDataUri('docs/ER_DIAGRAM.png');
const schemaUri = imgDataUri('docs/SCHEMA_DIAGRAM.png');

const descTables = ['departments', 'students', 'skill_posts', 'skill_requests', 'skill_sessions', 'team_posts', 'team_members'];
const sampleTables = ['departments', 'students', 'skill_categories', 'skills', 'skill_posts', 'skill_requests', 'skill_sessions', 'team_posts', 'team_members'];

const dbJsSnippet = fs.readFileSync(path.join(rootDir, 'server/src/config/db.js'), 'utf8').trim();
const postInsertSnippet = `async create({ author_id, category_id, post_type, title, description, availability = '', status = 'open', skill_ids = [] }) {
  const insertSql = \`
    INSERT INTO skill_posts (author_id, category_id, post_type, title, description, availability, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  \`;
  const insertParams = [author_id, category_id, post_type, title, description, availability, status];
  const newPostId = await withTransaction(async (conn) => {
    const [res] = await conn.execute(insertSql, insertParams);
    const postId = res.insertId;
    for (const skillId of skill_ids) {
      await conn.execute('INSERT INTO skill_post_skills (post_id, skill_id) VALUES (?, ?)', [postId, skillId]);
    }
    return postId;
  });
  return this.getById(newPostId);
}`;

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Campus Connect DBMS — Micro Project Report (26CS3IPDBM)</title>
<style>
  @page {
    size: A4 portrait;
    margin: 14mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: "Times New Roman", Georgia, serif;
    font-size: 11.5pt;
    line-height: 1.45;
    color: #111111;
    margin: 0;
    padding: 0;
    background: #ffffff;
  }
  .page {
    border: 1.5pt solid #000000;
    padding: 16mm 15mm;
    margin-bottom: 10mm;
    min-height: 262mm;
    page-break-after: always;
    position: relative;
  }
  .page:last-child {
    page-break-after: auto;
  }
  .section-page {
    border: 1.5pt solid #000000;
    padding: 14mm 14mm;
    margin-bottom: 8mm;
  }
  .center { text-align: center; }
  .vtu-title {
    color: #2b3578;
    font-size: 14pt;
    font-weight: bold;
    letter-spacing: 0.4px;
    margin: 0;
  }
  .vtu-sub {
    color: #2b3578;
    font-size: 11pt;
    margin: 2px 0 14px 0;
  }
  .logo-box {
    width: 78px;
    height: 78px;
    margin: 10px auto 14px auto;
    border: 1px solid #999;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 9pt;
    color: #444;
    border-radius: 50%;
  }
  .project-title {
    font-size: 16pt;
    font-weight: bold;
    margin: 8px 0 14px 0;
  }
  .italic { font-style: italic; }
  .members-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin: 16px 0 22px 0;
    font-weight: bold;
    text-align: center;
  }
  .cert-signatures {
    display: flex;
    justify-content: space-between;
    margin-top: 56px;
    font-size: 11pt;
  }
  .examiners-row {
    display: flex;
    justify-content: space-between;
    margin-top: 38px;
    font-size: 11pt;
  }
  h1.section-heading {
    text-align: center;
    font-size: 14pt;
    font-weight: bold;
    text-decoration: underline;
    margin: 0 0 16px 0;
    text-transform: uppercase;
  }
  h2.sub-heading {
    font-size: 12.5pt;
    font-weight: bold;
    margin: 16px 0 8px 0;
  }
  h3.sub-sub {
    font-size: 11.5pt;
    font-weight: bold;
    margin: 12px 0 6px 0;
  }
  p { margin: 0 0 8px 0; text-align: justify; }
  ul, ol { margin: 4px 0 10px 22px; }
  li { margin-bottom: 4px; }
  .toc-table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 14px;
    font-size: 12pt;
  }
  .toc-table td {
    padding: 6px 4px;
    border-bottom: 1px dotted #ccc;
  }
  .toc-table td.num { text-align: right; width: 40px; }
  .toc-indent { padding-left: 26px !important; }
  .diagram-img {
    display: block;
    max-width: 100%;
    height: auto;
    margin: 10px auto;
    border: 1px solid #cbd5e1;
  }
  .fig-caption {
    text-align: center;
    font-size: 10pt;
    font-weight: bold;
    margin: 4px 0 14px 0;
  }
  pre.code-block {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    padding: 8px 10px;
    font-family: Consolas, "Courier New", monospace;
    font-size: 8.5pt;
    line-height: 1.35;
    white-space: pre-wrap;
    word-break: break-word;
    margin: 6px 0 10px 0;
  }
  table.data-table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 8px 0;
    font-size: 8.5pt;
    font-family: Consolas, "Courier New", monospace;
  }
  table.data-table th, table.data-table td {
    border: 1px solid #94a3b8;
    padding: 4px 6px;
    text-align: left;
  }
  table.data-table th {
    background: #e2e8f0;
    font-weight: bold;
  }
  .caption-note {
    font-size: 8.5pt;
    color: #475569;
    margin-bottom: 10px;
  }
  .query-card {
    border: 1px solid #cbd5e1;
    padding: 10px;
    margin-bottom: 12px;
    page-break-inside: avoid;
  }
  .page-break { page-break-before: always; }
</style>
</head>
<body>

<!-- PAGE 1: COVER PAGE -->
<div class="page center">
  <p class="vtu-title">VISVESVARAYA TECHNOLOGICAL UNIVERSITY</p>
  <p class="vtu-sub">“Jnana Sangama”, Belgaum 590014</p>
  <div class="logo-box">VTU<br/>Logo</div>

  <p style="margin-top:10px;">A Micro Project Report On</p>
  <p class="project-title">“Campus Connect: Peer-Learning &amp; Team Formation DBMS”</p>

  <p class="italic">Submitted in partial fulfillment of the requirements for the completion of the course</p>
  <p class="italic" style="font-weight:bold;">Database Management Systems (26CS3IPDBM)</p>
  <p>In</p>
  <p style="font-size:13pt;">Third Semester of Engineering</p>
  <p class="italic">By</p>

  <div class="members-grid">
    <div>Name 1<br/>USN</div>
    <div>Name 2<br/>USN</div>
    <div>Name 3<br/>USN</div>
    <div>Name 4<br/>USN</div>
  </div>

  <p class="italic">Under the guidance of</p>
  <p><strong>Guide Name</strong><br/>Designation, Department of CSE,<br/>BMSCE</p>

  <p class="italic" style="margin-top:14px;">Project carried out at</p>
  <p style="margin-top:12px;">BMS College of Engineering, Bangalore</p>
  <div class="logo-box">BMSCE<br/>Logo</div>

  <p class="vtu-title" style="font-size:12pt; margin-top:10px;">BMS COLLEGE OF ENGINEERING</p>
  <p class="vtu-sub">(Autonomous College under VTU)<br/>Bull Temple Road, Basavanagudi, Bangalore - 560019</p>
</div>

<!-- PAGE 2: CERTIFICATE -->
<div class="page">
  <div class="center">
    <p class="vtu-title" style="font-size:14pt;">B.M.S College of Engineering</p>
    <p class="vtu-title" style="font-size:12pt; margin-top:4px;">Bangalore-560019</p>
    <div class="logo-box">BMSCE<br/>Logo</div>
    <h1 class="section-heading" style="margin-top:18px;">CERTIFICATE</h1>
  </div>

  <p style="margin-top:18px; line-height:1.7;">
    This is to certify that the micro project work entitled <strong>“Campus Connect: Peer-Learning &amp; Team Formation DBMS”</strong>
    carried out by <strong>Name 1 (USN)</strong>, <strong>Name 2 (USN)</strong>, <strong>Name 3 (USN)</strong> and
    <strong>Name 4 (USN)</strong> bona fide students of BMS College of Engineering in partial fulfillment of the
    completion of the course <strong>“Database Management Systems (26CS3IPDBM)”</strong> in <strong>Third Semester of Engineering</strong>
    of BMS College of Engineering during the year <strong>2026-27</strong> is found to be satisfactory.
  </p>

  <div class="cert-signatures">
    <div>Signature of the Guide</div>
    <div>Signature of the HOD</div>
  </div>

  <div class="examiners-row">
    <div>
      Name of the examiners<br/><br/>
      1.<br/><br/>
      2.
    </div>
    <div>Signature with date</div>
  </div>
</div>

<!-- PAGE 3: CONTENT -->
<div class="page">
  <h1 class="section-heading">CONTENT</h1>
  <table class="toc-table">
    <tr><td>1. Problem Statement</td><td class="num">1</td></tr>
    <tr><td>2. Design</td><td class="num">2</td></tr>
    <tr><td class="toc-indent">2.1 ER Diagram</td><td class="num">2</td></tr>
    <tr><td class="toc-indent">2.2 Schema Diagram</td><td class="num">3</td></tr>
    <tr><td class="toc-indent">2.3 Normalization</td><td class="num">4</td></tr>
    <tr><td>3. Implementation</td><td class="num">5</td></tr>
    <tr><td class="toc-indent">3.1 Table Creation (DDL)</td><td class="num">5</td></tr>
    <tr><td class="toc-indent">3.2 Data Insertion (DML)</td><td class="num">8</td></tr>
    <tr><td class="toc-indent">3.3 SQL Queries and Data Analysis</td><td class="num">10</td></tr>
    <tr><td class="toc-indent">3.4 Frontend and Backend</td><td class="num">15</td></tr>
    <tr><td>4. Output</td><td class="num">16</td></tr>
    <tr><td>5. Conclusion</td><td class="num">17</td></tr>
    <tr><td>6. References</td><td class="num">18</td></tr>
  </table>
</div>

<!-- SECTION 1: PROBLEM STATEMENT -->
<div class="page">
  <h1 class="section-heading">1. PROBLEM STATEMENT</h1>
  <p>
    University students frequently struggle to discover peers who can teach specific technical or academic skills,
    coordinate 1-on-1 or small-group learning sessions, and form balanced, interdisciplinary teams for campus hackathons
    and events. Informal chat groups scatter requests, lose track of availability, and fail to match mentor supply with
    learner demand. A relational database management system is required to model these entities with strict referential
    integrity, enforce business rules at the database engine level, and enable structured SQL analytics.
  </p>

  <h2 class="sub-heading">Objectives</h2>
  <ul>
    <li>Design a normalized (3NF) MySQL 8 relational database with 11 tables, foreign keys, <code>CHECK</code> constraints, triggers, views, and a concurrency-safe stored procedure (<code>sp_admit_member</code>).</li>
    <li>Store structured data on departments, students, skill categories, shared skill keywords, skill posts (<code>teach</code>/<code>learn</code>), skill requests, learning sessions, and event team rosters.</li>
    <li>Eliminate ORM abstractions by writing parameterized SQL queries directly in a repository layer (<code>mysql2/promise</code>).</li>
    <li>Derive 10 actionable SQL data analytics insights—linked to societal and sustainability goals (SDG 4 Quality Education, SDG 10 Reduced Inequalities, SDG 17 Partnerships)—to guide campus workshops and equitable peer mentoring.</li>
  </ul>

  <h2 class="sub-heading">Scope &amp; Users</h2>
  <ul>
    <li><strong>Students (Learners &amp; Mentors):</strong> Create skill posts, send and confirm peer-learning requests, schedule learning sessions, and apply to event teams.</li>
    <li><strong>Student Organizers / Club Leads:</strong> Host event teams, admit applicants safely within capacity limits, and review analytics to plan workshops.</li>
    <li><strong>Evaluators / Faculty:</strong> Inspect the ER model, 3NF schema, triggers, stored procedure, and live SQL analytics.</li>
    <li><strong>Data Privacy &amp; Fictional Scope:</strong> All records are fictional (<code>@example.invalid</code> emails); analytics report aggregates only and mask cohorts smaller than 3 students as <code>&lt;3</code>.</li>
  </ul>
</div>

<!-- SECTION 2: DESIGN -->
<div class="section-page">
  <h1 class="section-heading">2. DESIGN</h1>

  <h2 class="sub-heading">2.1 ER Diagram</h2>
  <p>
    The Entity-Relationship model uses standard Chen notation with rectangles for entities, ellipses for attributes
    (primary keys underlined), diamonds for relationships with cardinality ratios (<code>1:N</code>, <code>M:N</code>, <code>1:0..1</code>),
    and double lines for total participation.
  </p>
  ${erUri ? `<img class="diagram-img" src="${erUri}" alt="Chen Notation ER Diagram" />` : '<p><em>ER Diagram not found.</em></p>'}
  <p class="fig-caption">Fig 2.1: Chen Notation ER Diagram for Campus Connect DBMS</p>

  <div class="page-break"></div>
  <h2 class="sub-heading">2.2 Schema Diagram</h2>
  <p>
    Mapping the ER model to relational tables yields 11 normalized relations. Primary keys are underlined, and arrows
    trace every foreign key to the primary key it references.
  </p>
  ${schemaUri ? `<img class="diagram-img" src="${schemaUri}" alt="Relational Schema Diagram" />` : '<p><em>Schema Diagram not found.</em></p>'}
  <p class="fig-caption">Fig 2.2: Relational Schema Diagram (11 Tables, 3NF)</p>

  <div class="page-break"></div>
  <h2 class="sub-heading">2.3 Normalization</h2>
  <p>
    Starting from an unnormalized flat table <code>FlatPost(post_id, title, description, post_type, category_id, category_name, skills_csv, author_id, author_name, author_email, author_year, dept_id, dept_name, requests_csv, session_start, session_end, session_place)</code>:
  </p>
  <h3 class="sub-sub">Functional Dependencies</h3>
  <ul>
    <li><code>post_id &rarr; author_id, category_id, post_type, title, description, availability, status, created_at</code></li>
    <li><code>author_id &rarr; department_id, full_name, email, year_of_study, headline, created_at</code></li>
    <li><code>department_id &rarr; name</code> | <code>category_id &rarr; name</code> | <code>skill_id &rarr; name</code></li>
    <li><code>request_id &rarr; post_id, from_student_id, message, status, created_at</code></li>
  </ul>
  <h3 class="sub-sub">Step-by-Step Normalization</h3>
  <ol>
    <li><strong>1NF (Atomic Values &amp; No Repeating Groups):</strong> Replaced comma-separated <code>skills_csv</code> and <code>requests_csv</code> with junction/associative tables <code>skill_post_skills(post_id, skill_id)</code>, <code>skill_requests(request_id, ...)</code>, <code>team_post_skills</code>, and <code>team_members</code>.</li>
    <li><strong>2NF (No Partial Dependencies):</strong> In composite-key tables (<code>skill_post_skills</code>, <code>team_post_skills</code>), <code>skill_name</code> depends only on <code>skill_id</code> and is stored in <code>skills(skill_id, name)</code>. In <code>team_members(team_post_id, student_id)</code>, <code>status</code> and <code>applied_at</code> depend on the full composite key.</li>
    <li><strong>3NF (No Transitive Dependencies &amp; No Derived Columns):</strong> Separated <code>author_id &rarr; department_id &rarr; dept_name</code> into <code>students</code> and <code>departments</code>, and <code>category_id &rarr; category_name</code> into <code>skill_categories</code>. Derived counts (<code>spots_left</code>, request counts, confirmation rates) are never stored in base tables; they are computed dynamically in SQL views (<code>v_open_skill_posts</code>, <code>v_team_roster</code>, <code>v_student_activity</code>).</li>
  </ol>
</div>

<!-- SECTION 3: IMPLEMENTATION -->
<div class="section-page">
  <h1 class="section-heading">3. IMPLEMENTATION</h1>

  <h2 class="sub-heading">3.1 Table Creation (DDL)</h2>
  <p>All 11 tables are implemented in MySQL 8.4 (InnoDB, <code>utf8mb4_unicode_ci</code>) with enforced <code>PRIMARY KEY</code>, <code>FOREIGN KEY</code>, <code>UNIQUE</code>, and <code>CHECK</code> constraints.</p>
  <pre class="code-block">${esc(schemaSql)}</pre>

  <h3 class="sub-sub">Live Table Structures (DESC Output)</h3>
  ${descTables
    .map(
      (t) => `
      <p><strong>DESC ${t};</strong></p>
      ${renderTable(live.desc[t], 12)}
    `
    )
    .join('')}

  <div class="page-break"></div>
  <h2 class="sub-heading">3.2 Data Insertion (DML)</h2>
  <p>
    A deterministic seed script populated all 11 tables with realistic, uneven fictional data:
    ${Object.entries(live.counts)
      .map(([k, v]) => `<code>${k}</code> (${v})`)
      .join(', ')}.
  </p>
  <pre class="code-block">INSERT INTO departments (department_id, name) VALUES
  (1, 'Computer Science'),
  (2, 'Electronics &amp; Communication'), ...;

INSERT INTO students (student_id, department_id, full_name, email, year_of_study, headline, created_at) VALUES
  (1, 1, 'Kavya Iyer', 'kavya.iyer.1@example.invalid', 'Postgraduate', 'Exploring full-stack projects...', '2026-08-22 13:18:00'), ...;</pre>

  <h3 class="sub-sub">Live Sample Rows (SELECT * FROM table_name LIMIT 5)</h3>
  ${sampleTables
    .map(
      (t) => `
      <p><strong>SELECT * FROM ${t} LIMIT 5;</strong></p>
      ${renderTable(live.samples[t], 5)}
    `
    )
    .join('')}

  <div class="page-break"></div>
  <h2 class="sub-heading">3.3 SQL Queries and Data Analysis</h2>
  <p>
    Below are the 10 analytical insights executed live against MySQL 8.4.9, covering joins, subqueries,
    <code>GROUP BY/HAVING</code>, <code>NOT EXISTS</code>, self-joins, CTEs, and window functions (<code>DENSE_RANK</code>, running <code>SUM</code>).
  </p>

  ${live.analytics.insights
    .map(
      (ins) => `
      <div class="query-card">
        <p><strong>Query ${ins.number}:</strong> ${esc(ins.question)}</p>
        <p><strong>SQL:</strong></p>
        <pre class="code-block">${esc(ins.sql)}</pre>
        <p><strong>Output (Live MySQL Result):</strong></p>
        ${renderTable(ins.rows, 6)}
        <p><strong>Insight:</strong> ${esc(ins.interpretation)} <em>(${esc(ins.societalLink)})</em></p>
      </div>
    `
    )
    .join('')}

  <div class="page-break"></div>
  <h2 class="sub-heading">3.4 Frontend and Backend</h2>
  <ul>
    <li><strong>Backend:</strong> Node.js + Express + <code>mysql2/promise</code> connection pool (<code>server/src/config/db.js</code>). No ORM is used; all SQL queries are hand-written with <code>?</code> placeholders in <code>server/src/repositories/</code>.</li>
    <li><strong>Frontend:</strong> React 18 + Vite single-page application using an in-memory "Acting as" student switcher, REST API layer (<code>client/src/api/dbmsApi.js</code>), and plain SVG bar charts.</li>
    <li><strong>Database Integrity:</strong> Triggers (<code>trg_skill_requests_before_insert</code>, <code>trg_skill_sessions_before_insert</code>) and stored procedure <code>sp_admit_member</code> (<code>SELECT ... FOR UPDATE</code>) enforce rules inside MySQL.</li>
  </ul>
  <h3 class="sub-sub">Database Connection Snippet (server/src/config/db.js)</h3>
  <pre class="code-block">${esc(dbJsSnippet)}</pre>
  <h3 class="sub-sub">Transactional Insert Snippet (server/src/repositories/skillPostRepo.js)</h3>
  <pre class="code-block">${esc(postInsertSnippet)}</pre>
</div>

<!-- SECTION 4: OUTPUT -->
<div class="page">
  <h1 class="section-heading">4. OUTPUT</h1>
  <p>
    The application opens directly on the Dashboard showing live <code>SELECT COUNT(*)</code> metrics for all 11 tables
    and provides full CRUD modules for Students, Skill Share, Skill Requests, Sessions, Teams, Lookups, and SQL Analytics.
  </p>
  <h2 class="sub-heading">Key Application Modules &amp; Live Summary</h2>
  <ul>
    <li><strong>Fig 4.1 — Dashboard (<code>/</code>):</strong> Displays live row counts across all 11 tables (${live.counts.students} students, ${live.counts.skill_posts} skill posts, ${live.counts.skill_requests} requests, ${live.counts.skill_sessions} sessions, ${live.counts.team_posts} teams) and the 5 newest skill and team posts.</li>
    <li><strong>Fig 4.2 — Students &amp; Lookups (<code>/students</code>, <code>/lookups</code>):</strong> Searchable, paginated tables with Create/Edit modal dialogs and <code>ON DELETE RESTRICT</code> protection.</li>
    <li><strong>Fig 4.3 — Skill Share &amp; Requests (<code>/skill-share</code>, <code>/skill-requests</code>):</strong> M:N skill tagging (max 5), self-request prevention via trigger, and session scheduling on confirmed requests.</li>
    <li><strong>Fig 4.4 — Teams &amp; Roster (<code>/teams</code>, <code>/teams/:id</code>):</strong> Live <code>v_team_roster</code> capacity tracking and concurrency-safe admission via <code>CALL sp_admit_member</code>.</li>
    <li><strong>Fig 4.5 — SQL Data Analytics (<code>/analytics</code>):</strong> Displays 4 headline KPIs (${live.analytics.summary?.total_students} students, ${live.analytics.summary?.total_skill_posts} posts, ${live.analytics.summary?.completed_hours}h peer-learning hours, ${live.analytics.summary?.cross_dept_pct}% cross-department teams), 10 SVG-charted insights with SDG badges, and 15 live SQL query demos.</li>
  </ul>
</div>

<!-- SECTION 5: CONCLUSION -->
<div class="page">
  <h1 class="section-heading">5. CONCLUSION</h1>
  <p>
    Campus Connect DBMS successfully models a campus peer-learning and event team-formation platform in a normalized
    3NF MySQL 8.4 relational database. By combining 11 normalized tables, views, triggers, and the concurrency-safe
    <code>sp_admit_member</code> stored procedure with a hand-written <code>mysql2</code> repository layer and a React 18
    frontend, the system guarantees data integrity while demonstrating full CRUD operations and non-trivial SQL analytics.
  </p>
  <p>
    The 10 analytical insights reveal actionable patterns—such as skill supply-demand gaps in Data &amp; AI and Cloud &amp; DevOps,
    cross-department team collaboration rates, and vertical mentoring flows from senior to junior students—directly supporting
    SDG 4 (Quality Education), SDG 10 (Reduced Inequalities), and SDG 17 (Partnerships).
  </p>
  <h2 class="sub-heading">Limitations &amp; Future Enhancements</h2>
  <ul>
    <li>Authentication was intentionally replaced by an "Acting as" student switcher for micro-project demonstration; production deployment would add institutional SSO.</li>
    <li>All dataset records are fictional; future work can integrate real campus club calendars and automated workshop scheduling notifications.</li>
  </ul>
</div>

<!-- SECTION 6: REFERENCES -->
<div class="page">
  <h1 class="section-heading">6. REFERENCES</h1>
  <p>[1] Ramez Elmasri, Shamkant B. Navathe, “Fundamentals of Database Systems”, 7th Edition, Pearson.</p>
  <p>[2] Raghu Ramakrishnan, Johannes Gehrke, “Database Management Systems”, 3rd Edition, McGraw Hill.</p>
  <p>[3] Oracle Corporation, “MySQL 8.4 Reference Manual — InnoDB, Triggers, Stored Procedures &amp; Window Functions”, https://dev.mysql.com/doc/refman/8.4/en/</p>
  <p>[4] Express.js &amp; mysql2 Documentation, https://sidorares.github.io/node-mysql2/docs</p>
  <p>[5] React 18 Documentation, https://react.dev/</p>
</div>

</body>
</html>`;

fs.writeFileSync(outHtml, html, 'utf8');
console.log(`[build-report] Wrote ${outHtml}`);
