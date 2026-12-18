import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outSvg = path.resolve(__dirname, '../../docs/SCHEMA_DIAGRAM.svg');
fs.mkdirSync(path.dirname(outSvg), { recursive: true });

const W = 1760;
const H = 1120;

const tables = [
  {
    id: 'departments',
    title: 'departments',
    x: 60,
    y: 70,
    w: 250,
    cols: [
      { name: 'department_id', type: 'INT PK', pk: true },
      { name: 'name', type: 'VARCHAR(100) UQ' },
    ],
  },
  {
    id: 'students',
    title: 'students',
    x: 410,
    y: 50,
    w: 290,
    cols: [
      { name: 'student_id', type: 'INT PK', pk: true },
      { name: 'department_id', type: 'INT FK', fk: true },
      { name: 'full_name', type: 'VARCHAR(120)' },
      { name: 'email', type: 'VARCHAR(160) UQ' },
      { name: 'year_of_study', type: 'ENUM' },
      { name: 'headline', type: 'VARCHAR(200)' },
      { name: 'created_at', type: 'DATETIME' },
    ],
  },
  {
    id: 'skill_categories',
    title: 'skill_categories',
    x: 1410,
    y: 70,
    w: 260,
    cols: [
      { name: 'category_id', type: 'INT PK', pk: true },
      { name: 'name', type: 'VARCHAR(80) UQ' },
    ],
  },
  {
    id: 'skill_posts',
    title: 'skill_posts',
    x: 840,
    y: 50,
    w: 290,
    cols: [
      { name: 'post_id', type: 'INT PK', pk: true },
      { name: 'author_id', type: 'INT FK', fk: true },
      { name: 'category_id', type: 'INT FK', fk: true },
      { name: 'post_type', type: 'ENUM(teach,learn)' },
      { name: 'title', type: 'VARCHAR(150)' },
      { name: 'description', type: 'TEXT' },
      { name: 'availability', type: 'VARCHAR(160)' },
      { name: 'status', type: 'ENUM(open,closed)' },
      { name: 'created_at', type: 'DATETIME' },
    ],
  },
  {
    id: 'skills',
    title: 'skills',
    x: 1410,
    y: 430,
    w: 260,
    cols: [
      { name: 'skill_id', type: 'INT PK', pk: true },
      { name: 'name', type: 'VARCHAR(80) UQ' },
    ],
  },
  {
    id: 'skill_post_skills',
    title: 'skill_post_skills',
    x: 1060,
    y: 420,
    w: 250,
    cols: [
      { name: 'post_id', type: 'INT PK, FK', pk: true, fk: true },
      { name: 'skill_id', type: 'INT PK, FK', pk: true, fk: true },
    ],
  },
  {
    id: 'skill_requests',
    title: 'skill_requests',
    x: 410,
    y: 380,
    w: 290,
    cols: [
      { name: 'request_id', type: 'INT PK', pk: true },
      { name: 'post_id', type: 'INT FK', fk: true },
      { name: 'from_student_id', type: 'INT FK', fk: true },
      { name: 'message', type: 'VARCHAR(500)' },
      { name: 'status', type: 'ENUM' },
      { name: 'created_at', type: 'DATETIME' },
    ],
  },
  {
    id: 'skill_sessions',
    title: 'skill_sessions',
    x: 60,
    y: 380,
    w: 270,
    cols: [
      { name: 'session_id', type: 'INT PK', pk: true },
      { name: 'request_id', type: 'INT FK UQ', fk: true },
      { name: 'start_at', type: 'DATETIME' },
      { name: 'end_at', type: 'DATETIME' },
      { name: 'place', type: 'VARCHAR(160)' },
      { name: 'status', type: 'ENUM' },
    ],
  },
  {
    id: 'team_posts',
    title: 'team_posts',
    x: 410,
    y: 690,
    w: 290,
    cols: [
      { name: 'team_post_id', type: 'INT PK', pk: true },
      { name: 'host_id', type: 'INT FK', fk: true },
      { name: 'title', type: 'VARCHAR(150)' },
      { name: 'event_name', type: 'VARCHAR(150)' },
      { name: 'event_date', type: 'DATE' },
      { name: 'event_location', type: 'VARCHAR(160)' },
      { name: 'description', type: 'TEXT' },
      { name: 'team_size', type: 'TINYINT' },
      { name: 'apply_by', type: 'DATE' },
      { name: 'status', type: 'ENUM(open,closed)' },
      { name: 'created_at', type: 'DATETIME' },
    ],
  },
  {
    id: 'team_members',
    title: 'team_members',
    x: 60,
    y: 740,
    w: 270,
    cols: [
      { name: 'team_post_id', type: 'INT PK, FK', pk: true, fk: true },
      { name: 'student_id', type: 'INT PK, FK', pk: true, fk: true },
      { name: 'status', type: 'ENUM' },
      { name: 'applied_at', type: 'DATETIME' },
    ],
  },
  {
    id: 'team_post_skills',
    title: 'team_post_skills',
    x: 1060,
    y: 740,
    w: 250,
    cols: [
      { name: 'team_post_id', type: 'INT PK, FK', pk: true, fk: true },
      { name: 'skill_id', type: 'INT PK, FK', pk: true, fk: true },
    ],
  },
];

const HEADER_H = 34;
const ROW_H = 24;

function getColAnchor(tableId, colName, side) {
  const t = tables.find((tbl) => tbl.id === tableId);
  const idx = t.cols.findIndex((c) => c.name === colName);
  const y = t.y + HEADER_H + idx * ROW_H + ROW_H / 2;
  const x = side === 'left' ? t.x : t.x + t.w;
  return { x, y };
}

// FK -> PK links: [fromTable, fromCol, fromSide, toTable, toCol, toSide]
const fkLinks = [
  ['students', 'department_id', 'left', 'departments', 'department_id', 'right'],
  ['skill_posts', 'author_id', 'left', 'students', 'student_id', 'right'],
  ['skill_posts', 'category_id', 'right', 'skill_categories', 'category_id', 'left'],
  ['skill_post_skills', 'post_id', 'left', 'skill_posts', 'post_id', 'right'],
  ['skill_post_skills', 'skill_id', 'right', 'skills', 'skill_id', 'left'],
  ['skill_requests', 'post_id', 'right', 'skill_posts', 'post_id', 'left'],
  ['skill_requests', 'from_student_id', 'left', 'students', 'student_id', 'left'],
  ['skill_sessions', 'request_id', 'right', 'skill_requests', 'request_id', 'left'],
  ['team_posts', 'host_id', 'left', 'students', 'student_id', 'left'],
  ['team_members', 'team_post_id', 'right', 'team_posts', 'team_post_id', 'left'],
  ['team_members', 'student_id', 'left', 'students', 'student_id', 'left'],
  ['team_post_skills', 'team_post_id', 'left', 'team_posts', 'team_post_id', 'right'],
  ['team_post_skills', 'skill_id', 'right', 'skills', 'skill_id', 'left'],
];

const svg = [];
svg.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
svg.push(`<defs>
  <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M 0 1 L 10 5 L 0 9 z" fill="#16766d" />
  </marker>
</defs>`);
svg.push(`<rect width="${W}" height="${H}" fill="#ffffff" />`);
svg.push(`<text x="60" y="34" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#174c49">Campus Connect DBMS — Relational Schema Diagram (11 Tables, 3NF)</text>`);

// Draw FK -> PK arrows
for (const [fTbl, fCol, fSide, tTbl, tCol, tSide] of fkLinks) {
  const a = getColAnchor(fTbl, fCol, fSide);
  const b = getColAnchor(tTbl, tCol, tSide);
  const midX = fSide === tSide ? (fSide === 'left' ? Math.min(a.x, b.x) - 34 : Math.max(a.x, b.x) + 34) : (a.x + b.x) / 2;
  svg.push(`<path d="M ${a.x} ${a.y} L ${midX} ${a.y} L ${midX} ${b.y} L ${b.x} ${b.y}" fill="none" stroke="#16766d" stroke-width="1.6" marker-end="url(#arrow)" />`);
}

// Draw tables
for (const t of tables) {
  const h = HEADER_H + t.cols.length * ROW_H + 6;
  svg.push(`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${h}" rx="6" fill="#ffffff" stroke="#174c49" stroke-width="1.8" />`);
  svg.push(`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${HEADER_H}" rx="6" fill="#16766d" />`);
  svg.push(`<rect x="${t.x}" y="${t.y + HEADER_H - 6}" width="${t.w}" height="6" fill="#16766d" />`);
  svg.push(`<text x="${t.x + 12}" y="${t.y + 22}" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="#ffffff">${t.title}</text>`);

  t.cols.forEach((col, i) => {
    const cy = t.y + HEADER_H + i * ROW_H + 17;
    const deco = col.pk ? 'text-decoration="underline"' : '';
    const weight = col.pk ? '700' : '500';
    svg.push(`<text x="${t.x + 12}" y="${cy}" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="${weight}" ${deco} fill="#174c49">${col.name}</text>`);
    svg.push(`<text x="${t.x + t.w - 10}" y="${cy}" text-anchor="end" font-family="Inter, Arial, sans-serif" font-size="11" fill="#5b7270">${col.type}</text>`);
  });
}

svg.push('</svg>');
fs.writeFileSync(outSvg, svg.join('\n'), 'utf8');
console.log(`[generate-schema-diagram] Wrote ${outSvg}`);
