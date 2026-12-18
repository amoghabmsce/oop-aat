import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outSvg = path.resolve(__dirname, '../../docs/ER_DIAGRAM.svg');

fs.mkdirSync(path.dirname(outSvg), { recursive: true });

const W = 1800;
const H = 1320;

// Colors matching Campus Atlas (Teal & Sky)
const C = {
  bg: '#fafbf5',
  surface: '#ffffff',
  ink: '#174c49',
  primary: '#16766d',
  softGreen: '#e3f1e7',
  sky: '#edf6f8',
  border: '#5b7270',
  amberBg: '#fff4e5',
  amberBorder: '#8a4b08',
};

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Entities (rectangles)
const entities = [
  { id: 'department', label: 'Department', x: 230, y: 220, w: 170, h: 56 },
  { id: 'student', label: 'Student', x: 640, y: 220, w: 170, h: 56 },
  { id: 'category', label: 'SkillCategory', x: 1470, y: 220, w: 180, h: 56 },
  { id: 'skill_post', label: 'SkillPost', x: 1080, y: 500, w: 170, h: 56 },
  { id: 'skill', label: 'Skill', x: 1470, y: 800, w: 150, h: 56 },
  { id: 'team_post', label: 'TeamPost', x: 640, y: 920, w: 170, h: 56 },
  { id: 'skill_session', label: 'SkillSession', x: 185, y: 615, w: 175, h: 56 },
];

// Relationships (diamonds)
const diamonds = [
  { id: 'rel_dept_stud', label: 'HAS', x: 435, y: 220, rx: 62, ry: 36 },
  { id: 'rel_stud_post', label: 'AUTHORS', x: 870, y: 345, rx: 72, ry: 38 },
  { id: 'rel_cat_post', label: 'CLASSIFIES', x: 1295, y: 345, rx: 82, ry: 38 },
  { id: 'rel_stud_req', label: 'REQUESTS', x: 640, y: 465, rx: 78, ry: 40 },
  { id: 'rel_req_sess', label: 'SCHEDULES', x: 390, y: 545, rx: 82, ry: 38 },
  { id: 'rel_post_skill', label: 'TAGGED_WITH', x: 1285, y: 660, rx: 88, ry: 40 },
  { id: 'rel_stud_team', label: 'HOSTS', x: 495, y: 710, rx: 68, ry: 36 },
  { id: 'rel_stud_apply', label: 'APPLIES_TO', x: 780, y: 710, rx: 82, ry: 40 },
  { id: 'rel_team_skill', label: 'REQUIRES', x: 1080, y: 860, rx: 76, ry: 38 },
];

const byId = Object.fromEntries([...entities, ...diamonds].map((n) => [n.id, n]));

// Connectors: [fromId, toId, cardFrom, cardTo, totalFrom, totalTo, customPath]
const links = [
  { a: 'department', b: 'rel_dept_stud', card: '1', total: false, lx: 335, ly: 205 },
  { a: 'student', b: 'rel_dept_stud', card: 'N', total: true, lx: 530, ly: 205 },

  { a: 'student', b: 'rel_stud_post', card: '1', total: false, lx: 745, ly: 268 },
  { a: 'skill_post', b: 'rel_stud_post', card: 'N', total: true, lx: 990, ly: 435 },

  { a: 'category', b: 'rel_cat_post', card: '1', total: false, lx: 1395, ly: 268 },
  { a: 'skill_post', b: 'rel_cat_post', card: 'N', total: true, lx: 1175, ly: 435 },

  { a: 'student', b: 'rel_stud_req', card: 'M', total: false, lx: 655, ly: 340 },
  { a: 'skill_post', b: 'rel_stud_req', card: 'N', total: false, lx: 895, ly: 480 },

  { a: 'rel_stud_req', b: 'rel_req_sess', card: '1', total: false, lx: 515, ly: 495 },
  { a: 'skill_session', b: 'rel_req_sess', card: '0..1', total: true, lx: 295, ly: 575 },

  { a: 'skill_post', b: 'rel_post_skill', card: 'M', total: false, lx: 1175, ly: 580 },
  { a: 'skill', b: 'rel_post_skill', card: 'N', total: false, lx: 1395, ly: 735 },

  { a: 'student', b: 'rel_stud_team', card: '1', total: false, lx: 565, ly: 435 },
  { a: 'team_post', b: 'rel_stud_team', card: 'N', total: true, lx: 545, ly: 805 },

  { a: 'student', b: 'rel_stud_apply', card: 'M', total: false, lx: 715, ly: 440 },
  { a: 'team_post', b: 'rel_stud_apply', card: 'N', total: false, lx: 715, ly: 830 },

  { a: 'team_post', b: 'rel_team_skill', card: 'M', total: false, lx: 850, ly: 880 },
  { a: 'skill', b: 'rel_team_skill', card: 'N', total: false, lx: 1290, ly: 825 },
];

// Attributes attached to entities or relationships (placed in clear outer zones)
const attributes = [
  // Department
  { owner: 'department', label: 'department_id', pk: true, x: 110, y: 120 },
  { owner: 'department', label: 'name', pk: false, x: 260, y: 105 },

  // Student
  { owner: 'student', label: 'student_id', pk: true, x: 480, y: 125 },
  { owner: 'student', label: 'full_name', pk: false, x: 640, y: 125 },
  { owner: 'student', label: 'email', pk: false, x: 795, y: 125 },
  { owner: 'student', label: 'year_of_study', pk: false, x: 915, y: 165 },
  { owner: 'student', label: 'headline', pk: false, x: 915, y: 225 },
  { owner: 'student', label: 'created_at', pk: false, x: 470, y: 170 },

  // SkillCategory
  { owner: 'category', label: 'category_id', pk: true, x: 1380, y: 105 },
  { owner: 'category', label: 'name', pk: false, x: 1570, y: 105 },

  // SkillPost
  { owner: 'skill_post', label: 'post_id', pk: true, x: 1080, y: 270 },
  { owner: 'skill_post', label: 'post_type', pk: false, x: 990, y: 315 },
  { owner: 'skill_post', label: 'title', pk: false, x: 1170, y: 315 },
  { owner: 'skill_post', label: 'description', pk: false, x: 1080, y: 635 },
  { owner: 'skill_post', label: 'availability', pk: false, x: 960, y: 590 },
  { owner: 'skill_post', label: 'status', pk: false, x: 960, y: 660 },
  { owner: 'skill_post', label: 'created_at', pk: false, x: 1080, y: 710 },

  // SkillSession
  { owner: 'skill_session', label: 'session_id', pk: true, x: 130, y: 495 },
  { owner: 'skill_session', label: 'start_at', pk: false, x: 255, y: 495 },
  { owner: 'skill_session', label: 'end_at', pk: false, x: 95, y: 560 },
  { owner: 'skill_session', label: 'place', pk: false, x: 120, y: 715 },
  { owner: 'skill_session', label: 'status', pk: false, x: 250, y: 715 },

  // Skill
  { owner: 'skill', label: 'skill_id', pk: true, x: 1660, y: 760 },
  { owner: 'skill', label: 'name', pk: false, x: 1660, y: 845 },

  // TeamPost
  { owner: 'team_post', label: 'team_post_id', pk: true, x: 380, y: 920 },
  { owner: 'team_post', label: 'title', pk: false, x: 390, y: 995 },
  { owner: 'team_post', label: 'event_name', pk: false, x: 430, y: 1070 },
  { owner: 'team_post', label: 'event_date', pk: false, x: 540, y: 1130 },
  { owner: 'team_post', label: 'event_location', pk: false, x: 690, y: 1130 },
  { owner: 'team_post', label: 'description', pk: false, x: 615, y: 1200 },
  { owner: 'team_post', label: 'team_size', pk: false, x: 850, y: 1070 },
  { owner: 'team_post', label: 'apply_by', pk: false, x: 925, y: 995 },
  { owner: 'team_post', label: 'status', pk: false, x: 880, y: 920 },

  // Relationship attributes: REQUESTS
  { owner: 'rel_stud_req', label: 'request_id', pk: true, x: 485, y: 365 },
  { owner: 'rel_stud_req', label: 'message', pk: false, x: 470, y: 425 },
  { owner: 'rel_stud_req', label: 'status', pk: false, x: 635, y: 565 },
  { owner: 'rel_stud_req', label: 'created_at', pk: false, x: 755, y: 555 },

  // Relationship attributes: APPLIES_TO
  { owner: 'rel_stud_apply', label: 'status', pk: false, x: 935, y: 745 },
  { owner: 'rel_stud_apply', label: 'applied_at', pk: false, x: 920, y: 810 },
];

function drawDoubleLine(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * 3.5;
  const ny = (dx / len) * 3.5;
  return `
    <line x1="${x1 + nx}" y1="${y1 + ny}" x2="${x2 + nx}" y2="${y2 + ny}" stroke="${C.ink}" stroke-width="1.8" />
    <line x1="${x1 - nx}" y1="${y1 - ny}" x2="${x2 - nx}" y2="${y2 - ny}" stroke="${C.ink}" stroke-width="1.8" />
  `;
}

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
out.push(`<rect width="${W}" height="${H}" fill="${C.bg}" />`);

// Title & Legend
out.push(`
  <text x="48" y="52" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="700" fill="${C.ink}">
    Campus Connect DBMS — Chen Notation ER Diagram
  </text>
  <text x="48" y="80" font-family="Inter, Arial, sans-serif" font-size="15" fill="${C.border}">
    MySQL 8 · 3NF Relational Model (7 Core Entities, 4 Associative / M:N Relationships, 11 Physical Tables)
  </text>

  <g transform="translate(1210, 28)">
    <rect x="0" y="0" width="545" height="64" rx="10" fill="${C.surface}" stroke="${C.border}" stroke-width="1.2" />
    <rect x="16" y="16" width="38" height="22" rx="4" fill="${C.softGreen}" stroke="${C.primary}" stroke-width="1.8" />
    <text x="62" y="32" font-family="Inter, Arial, sans-serif" font-size="13" fill="${C.ink}">Entity</text>
    <polygon points="135,14 162,27 135,40 108,27" fill="${C.amberBg}" stroke="${C.amberBorder}" stroke-width="1.6" />
    <text x="170" y="32" font-family="Inter, Arial, sans-serif" font-size="13" fill="${C.ink}">Relationship</text>
    <ellipse cx="288" cy="27" rx="26" ry="13" fill="${C.sky}" stroke="${C.primary}" stroke-width="1.4" />
    <text x="322" y="32" font-family="Inter, Arial, sans-serif" font-size="13" fill="${C.ink}">Attribute (PK underlined)</text>
    <line x1="478" y1="24" x2="516" y2="24" stroke="${C.ink}" stroke-width="1.6" />
    <line x1="478" y1="30" x2="516" y2="30" stroke="${C.ink}" stroke-width="1.6" />
    <text x="478" y="50" font-family="Inter, Arial, sans-serif" font-size="12" fill="${C.ink}">Total Part.</text>
  </g>
`);

// Draw attribute connectors first (behind nodes)
for (const attr of attributes) {
  const owner = byId[attr.owner];
  out.push(
    `<line x1="${owner.x}" y1="${owner.y}" x2="${attr.x}" y2="${attr.y}" stroke="${C.border}" stroke-width="1.2" stroke-dasharray="4 3" />`
  );
}

// Draw entity-relationship connectors
for (const link of links) {
  const a = byId[link.a];
  const b = byId[link.b];
  if (link.total) {
    out.push(drawDoubleLine(a.x, a.y, b.x, b.y));
  } else {
    out.push(
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${C.ink}" stroke-width="1.8" />`
    );
  }
  out.push(
    `<rect x="${link.lx - 18}" y="${link.ly - 13}" width="36" height="22" rx="6" fill="${C.bg}" />`
  );
  out.push(
    `<text x="${link.lx}" y="${link.ly + 3}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${C.primary}">${esc(link.card)}</text>`
  );
}

// Draw attributes (ellipses)
for (const attr of attributes) {
  const rx = Math.max(46, attr.label.length * 4.7 + 16);
  const ry = 18;
  out.push(
    `<ellipse cx="${attr.x}" cy="${attr.y}" rx="${rx}" ry="${ry}" fill="${C.sky}" stroke="${C.primary}" stroke-width="1.5" />`
  );
  out.push(
    `<text x="${attr.x}" y="${attr.y + 5}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="${attr.pk ? '700' : '500'}" ${attr.pk ? 'text-decoration="underline"' : ''} fill="${C.ink}">${esc(attr.label)}</text>`
  );
}

// Draw relationships (diamonds)
for (const d of diamonds) {
  const pts = `${d.x},${d.y - d.ry} ${d.x + d.rx},${d.y} ${d.x},${d.y + d.ry} ${d.x - d.rx},${d.y}`;
  out.push(
    `<polygon points="${pts}" fill="${C.amberBg}" stroke="${C.amberBorder}" stroke-width="2" />`
  );
  out.push(
    `<text x="${d.x}" y="${d.y + 5}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="${C.amberBorder}">${esc(d.label)}</text>`
  );
}

// Draw entities (rectangles)
for (const e of entities) {
  out.push(
    `<rect x="${e.x - e.w / 2}" y="${e.y - e.h / 2}" width="${e.w}" height="${e.h}" rx="8" fill="${C.softGreen}" stroke="${C.primary}" stroke-width="2.4" />`
  );
  out.push(
    `<text x="${e.x}" y="${e.y + 6}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="${C.ink}">${esc(e.label)}</text>`
  );
}

out.push('</svg>');

fs.writeFileSync(outSvg, out.join('\n'), 'utf8');
console.log(`[generate-er-diagram] Wrote ${outSvg}`);
