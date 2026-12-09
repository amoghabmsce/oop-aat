import { checkDiagramLayout } from './layout-checker.js';

const W = 1123;
const H = 794;

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildRowsFromModel(m) {
  const rows = [];
  for (const f of m.fields) {
    const keys = [];
    if (f.name === '_id') keys.push('PK');
    if ((f.ref && f.ref !== '—') || f.implicitRef) keys.push('FK');
    if (f.unique && f.name !== '_id') keys.push('UK');

    const badges = [];
    if (f.indexed) badges.push('IDX');
    if (f.ttl) {
      const ttlIdx = m.indexes.find((ix) => ix.spec[f.name] !== undefined && ix.ttl !== '—');
      badges.push(ttlIdx ? `TTL ${ttlIdx.ttl}` : 'TTL');
    }
    if (f.hidden) badges.push('HID');

    let plainType = 'String';
    if (f.type === 'ObjectId') plainType = 'ObjectId';
    else if (f.type === 'Number') plainType = 'Number';
    else if (f.type === 'Boolean') plainType = 'Boolean';
    else if (f.type === 'Date') plainType = 'Date';
    else if (f.type === 'Enum') plainType = 'Enum';
    else if (f.type.startsWith('Array')) plainType = 'Array';
    else if (f.type === 'Embedded object') plainType = 'Object';

    const req = f.required.startsWith('Yes') || f.required === 'Conditional';
    rows.push({
      k: keys.join(','),
      name: f.name,
      type: plainType,
      req,
      badges,
    });

    // Indented subdocument / array-of-objects rows
    if (m.collection === 'teamposts' && f.name === 'roles') {
      rows.push({ k: '', name: '  [ ] roles.name', type: 'String', req: true, badges: ['<=24'] });
      rows.push({ k: '', name: '  [ ] roles.skills [ ]', type: 'Array', req: false, badges: ['<=5'] });
    } else if (m.collection === 'copilot_messages' && f.name === 'items') {
      rows.push({ k: '', name: '  [ ] kind, id, reason', type: 'Object', req: false, badges: ['<=100'] });
    } else if (m.collection === 'copilot_strikes' && f.name === 'events') {
      rows.push({ k: '', name: '  [ ] at, reason', type: 'Object', req: false, badges: [] });
    } else if (m.collection === 'agent_chips_and_trends' && f.name === 'featured') {
      rows.push({ k: '', name: '  [ ] kind, id, label', type: 'Object', req: false, badges: [] });
    }
  }
  return rows;
}

function renderSchemaCanvas({ id, title, containers = [], tables = [], arrows = [], notes = [], P, rowH = 19 }) {
  const nodes = [];
  const edges = [];
  const labels = [];
  const headerH = 25;

  let svgBody = `<rect x="0" y="0" width="${W}" height="${H}" fill="${P.surface}"/>`;
  svgBody += `<defs>
    <marker id="fkarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.ink}"/>
    </marker>
    <marker id="fkarr-warn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${P.warnText}"/>
    </marker>
  </defs>`;

  svgBody += `<text x="20" y="27" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${P.ink}">${esc(title)}</text>`;
  svgBody += `<line x1="20" y1="35" x2="${W - 20}" y2="35" stroke="${P.teal}" stroke-width="1.5"/>`;

  for (const c of containers) {
    svgBody += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="8" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5"/>`;
    svgBody += `<text x="${c.x + 12}" y="${c.y + 18}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${P.ink}">${esc(c.label)}</text>`;
  }

  const boxMap = {};
  for (const t of tables) {
    const h = headerH + t.rows.length * rowH + 6;
    boxMap[t.id] = { x: t.x, y: t.y, w: t.w, h, rowY: (idx) => t.y + headerH + idx * rowH + 14 };
    nodes.push({ id: t.id, x: t.x, y: t.y, w: t.w, h });
  }

  // Draw FK arrows
  for (const a of arrows) {
    edges.push({ id: a.id, fromId: a.fromId, toId: a.toId, points: a.points });
    const d = a.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const dash = a.dashed ? ' stroke-dasharray="5,4"' : '';
    const stroke = a.dashed ? P.warnText : P.ink;
    const marker = a.dashed ? 'url(#fkarr-warn)' : 'url(#fkarr)';
    svgBody += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="1.4"${dash} marker-end="${marker}"/>`;
    if (a.cFrom) {
      svgBody += `<text x="${a.cFromPos.x}" y="${a.cFromPos.y}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${stroke}">${esc(a.cFrom)}</text>`;
    }
    if (a.cTo) {
      svgBody += `<text x="${a.cToPos.x}" y="${a.cToPos.y}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${stroke}">${esc(a.cTo)}</text>`;
    }
    if (a.label) {
      svgBody += `<rect x="${a.lx - a.label.length * 3.4 - 4}" y="${a.ly - 11}" width="${a.label.length * 6.8 + 8}" height="14" rx="2" fill="${P.surface}" fill-opacity="0.92"/>`;
      svgBody += `<text x="${a.lx}" y="${a.ly}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="600" fill="${stroke}">${esc(a.label)}</text>`;
    }
  }

  // Draw Tables
  for (const t of tables) {
    const b = boxMap[t.id];
    svgBody += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="5" fill="${P.softGreen}" stroke="${P.teal}" stroke-width="1.5"/>`;
    svgBody += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${headerH}" rx="4" fill="${P.teal}"/>`;
    svgBody += `<text x="${b.x + 10}" y="${b.y + 17}" font-family="Arial, Helvetica, sans-serif" font-size="12.5" font-weight="700" fill="${P.surface}">${esc(t.title || t.id)}</text>`;

    t.rows.forEach((r, idx) => {
      const ry = b.rowY(idx);
      if (idx > 0) {
        svgBody += `<line x1="${b.x}" y1="${ry - rowH + 5}" x2="${b.x + b.w}" y2="${ry - rowH + 5}" stroke="${P.border}" stroke-width="0.6"/>`;
      }
      const keyStr = r.k ? `[${r.k}] ` : '';
      const reqStr = r.req ? ' *' : '';
      const badgeStr = r.badges?.length ? ` (${r.badges.join(', ')})` : '';
      svgBody += `<text x="${b.x + 8}" y="${ry}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="${r.k.includes('PK') ? '700' : '400'}" fill="${P.ink}">${esc(keyStr + r.name + reqStr)}</text>`;
      if (r.type || badgeStr) {
        svgBody += `<text x="${b.x + b.w - 8}" y="${ry}" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="${P.muted}">${esc((r.type || '') + badgeStr)}</text>`;
      }
    });
  }

  for (const n of notes) {
    svgBody += `<text x="${n.x}" y="${n.y}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-style="italic" fill="${P.muted}">${esc(n.text)}</text>`;
  }

  // Legend
  svgBody += `<rect x="20" y="${H - 64}" width="${W - 40}" height="50" rx="6" fill="${P.bg}" stroke="${P.borderStrong}" stroke-width="1.2"/>`;
  svgBody += `<text x="32" y="${H - 44}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${P.ink}">SCHEMA LEGEND:</text>`;
  svgBody += `<text x="165" y="${H - 44}" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="${P.ink}">PK = Primary Key  |  FK = Foreign Key  |  UK = Unique  |  * = Required  |  IDX = Indexed  |  TTL = Auto-Expire  |  HID = Hidden</text>`;
  svgBody += `<text x="165" y="${H - 24}" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="${P.ink}">Solid Arrow = FK to Parent PK (1:N / 1:1)  |  Dashed Arrow = Cross-DB / Polymorphic Reference</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">${svgBody}</svg>`;
  const check = checkDiagramLayout({ name: id, width: W, height: H, nodes, edges, labels, minFontPx: 12 });
  return { id, title, svg, check };
}

export function buildAllSchemaDiagrams(modelsByCol, P) {
  const figures = [];
  const rowsOf = (col) => buildRowsFromModel(modelsByCol[col]);

  // =========================================================================
  // FIGURE 11: SCHEMA OVERVIEW (All 23 Tables — PK & FK rows + field counts)
  // =========================================================================
  {
    const ovTables = [
      { id: 'users', title: 'users (28 fields)', x: 26, y: 70, w: 210, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'UK', name: 'email, username', type: 'String', req: true }] },
      { id: 'sessions', title: 'sessions (7 fields)', x: 26, y: 170, w: 210, rows: [{ k: 'PK', name: '_id', type: 'String', req: true }, { k: 'FK', name: 'userId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'oauthattempts', title: 'oauthattempts (4 fields)', x: 26, y: 270, w: 210, rows: [{ k: 'PK', name: '_id (standalone)', type: 'String', req: true }, { k: '', name: 'expiresAt', type: 'Date (TTL 0s)', req: true }] },
      { id: 'posts', title: 'posts (6 fields)', x: 26, y: 370, w: 210, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'authorId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'suggestiondismissals', title: 'suggestiondismissals (4)', x: 26, y: 470, w: 210, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'user_id, dismissed_id', type: 'ObjectId', req: true }] },
      { id: 'notifications', title: 'notifications (12 fields)', x: 26, y: 570, w: 210, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'user_id, ref_id (poly)', type: 'ObjectId', req: true }] },

      { id: 'skillposts', title: 'skillposts (12 fields)', x: 280, y: 70, w: 225, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'authorId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'skillrequests', title: 'skillrequests (9 fields)', x: 280, y: 170, w: 225, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'postId, fromId, toId', type: 'ObjectId', req: true }] },
      { id: 'skillsessions', title: 'skillsessions (11 fields)', x: 280, y: 270, w: 225, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK,UK', name: 'requestId, createdBy', type: 'ObjectId', req: true }] },
      { id: 'teamposts', title: 'teamposts (26 fields)', x: 280, y: 370, w: 225, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'host_id -> users._id', type: 'ObjectId', req: true }] },
      { id: 'teammembers', title: 'teammembers (5 fields)', x: 280, y: 470, w: 225, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'post_id, user_id', type: 'ObjectId', req: true }] },
      { id: 'team_history', title: 'team_history (8 fields)', x: 280, y: 570, w: 225, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'ownerId, postId', type: 'ObjectId', req: true }] },

      { id: 'copilot_conversations', title: 'copilot_conversations (9)', x: 545, y: 70, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'ownerId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'copilot_messages', title: 'copilot_messages (9)', x: 545, y: 162, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'conversationId, ownerId', type: 'ObjectId', req: true }] },
      { id: 'copilot_proposals', title: 'copilot_proposals (11)', x: 545, y: 254, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'ownerId, conversationId', type: 'ObjectId', req: true }] },
      { id: 'copilot_strikes', title: 'copilot_strikes (11)', x: 545, y: 346, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK,UK', name: 'ownerId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'copilot_usages', title: 'copilot_usages (8)', x: 545, y: 438, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'ownerId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'copilot_suggestion_caches', title: 'copilot_suggestion_caches (6)', x: 545, y: 530, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK,UK', name: 'ownerId -> users._id', type: 'ObjectId', req: true }] },
      { id: 'copilot_suggestion_dismissals', title: 'copilot_suggestion_dismissals (5)', x: 545, y: 622, w: 240, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'ownerId, itemId (poly)', type: 'ObjectId', req: true }] },

      { id: 'agent_config_versions', title: 'agent_config_versions (10)', x: 830, y: 90, w: 260, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'updatedBy -> users._id', type: 'ObjectId', req: false }] },
      { id: 'agent_knowledge_entries', title: 'agent_knowledge_entries (11)', x: 830, y: 225, w: 260, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'version -> config.version', type: 'Number', req: true }] },
      { id: 'agent_chips_and_trends', title: 'agent_chips_and_trends (11)', x: 830, y: 360, w: 260, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK,UK', name: 'version -> config.version', type: 'Number', req: true }] },
      { id: 'agent_audit_log', title: 'agent_audit_log (6)', x: 830, y: 495, w: 260, rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true }, { k: 'FK', name: 'adminId -> users._id', type: 'ObjectId', req: true }] },
    ];
    figures.push(
      renderSchemaCanvas({
        id: '11-schema-overview',
        title: 'Figure 11: Campus Connect Relational Schema Overview (All 23 Collections)',
        containers: [
          { x: 14, y: 42, w: 785, h: 676, label: 'Main Database: campus_connect (19 Active Collections)', fill: P.bg, stroke: P.borderStrong },
          { x: 814, y: 42, w: 294, h: 676, label: 'Agent DB: campus_connect_agent (4)', fill: P.skyTint, stroke: P.teal },
        ],
        tables: ovTables,
        notes: [{ x: 830, y: 635, text: 'Detailed FK arrows shown on Figs. 12–20' }],
        P,
        rowH: 18,
      })
    );
  }

  // =========================================================================
  // FIGURE 12: DEDICATED FULL SCHEMA — USERS (28 Fields)
  // =========================================================================
  {
    const allRows = rowsOf('users');
    const leftRows = allRows.slice(0, 14);
    const rightRows = allRows.slice(14);
    figures.push(
      renderSchemaCanvas({
        id: '12-users-full-schema',
        title: 'Figure 12: Dedicated Full Schema — users (All 28 Fields)',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [
          { id: 'users-p1', title: 'users (Fields 1–14)', x: 36, y: 74, w: 510, rows: leftRows },
          { id: 'users-p2', title: 'users (Fields 15–28)', x: 575, y: 74, w: 510, rows: rightRows },
        ],
        notes: [{ x: 36, y: 685, text: 'Note: Fields password and avatarKey are select: false (HID). Legacy read-fallbacks are excluded.' }],
        P,
        rowH: 22,
      })
    );
  }

  // =========================================================================
  // FIGURE 13: USERS & AUTHENTICATION SCHEMA
  // =========================================================================
  {
    const tUsers = {
      id: 'users',
      title: 'users (PK / Key Ref — Full: Fig. 12)',
      x: 34,
      y: 80,
      w: 315,
      rows: [
        { k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] },
        { k: 'UK', name: 'email', type: 'String', req: true, badges: ['IDX'] },
        { k: 'UK', name: 'username', type: 'String', req: false, badges: ['IDX'] },
        { k: 'UK', name: 'googleId', type: 'String', req: false, badges: ['IDX'] },
        { k: '', name: 'role', type: 'Enum', req: false, badges: ['student'] },
      ],
    };
    const tSessions = { id: 'sessions', title: 'sessions (7 fields)', x: 420, y: 80, w: 340, rows: rowsOf('sessions') };
    const tOAuth = { id: 'oauthattempts', title: 'oauthattempts (4 fields — standalone)', x: 420, y: 340, w: 340, rows: rowsOf('oauthattempts') };
    figures.push(
      renderSchemaCanvas({
        id: '13-users-auth-schema',
        title: 'Figure 13: Users & Authentication — Relational Schema Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [tUsers, tSessions, tOAuth],
        arrows: [
          {
            id: 'sa-u',
            fromId: 'sessions',
            toId: 'users',
            points: [{ x: 420, y: 207 }, { x: 382, y: 207 }, { x: 382, y: 118 }, { x: 349, y: 118 }],
            cFrom: 'N',
            cFromPos: { x: 406, y: 200 },
            cTo: '1',
            cToPos: { x: 356, y: 112 },
          },
        ],
        P,
        rowH: 21,
      })
    );
  }

  // =========================================================================
  // FIGURE 14: SKILL SHARE SCHEMA
  // =========================================================================
  {
    const tUsers = {
      id: 'users',
      title: 'users (PK Ref — Full: Fig. 12)',
      x: 26,
      y: 74,
      w: 255,
      rows: [
        { k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] },
        { k: 'UK', name: 'username', type: 'String', req: false, badges: ['IDX'] },
        { k: '', name: 'name', type: 'String', req: true, badges: [] },
      ],
    };
    const tPosts = { id: 'skillposts', title: 'skillposts (12 fields)', x: 345, y: 74, w: 340, rows: rowsOf('skillposts') };
    const tReq = { id: 'skillrequests', title: 'skillrequests (9 fields)', x: 345, y: 395, w: 340, rows: rowsOf('skillrequests') };
    const tSess = { id: 'skillsessions', title: 'skillsessions (11 fields)', x: 750, y: 200, w: 340, rows: rowsOf('skillsessions') };

    figures.push(
      renderSchemaCanvas({
        id: '14-skill-share-schema',
        title: 'Figure 14: Skill Share Module — Relational Schema Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [tUsers, tPosts, tReq, tSess],
        arrows: [
          {
            id: 'ss-a1',
            fromId: 'skillposts',
            toId: 'users',
            points: [{ x: 345, y: 132 }, { x: 281, y: 112 }],
            cFrom: 'N',
            cFromPos: { x: 332, y: 126 },
            cTo: '1',
            cToPos: { x: 290, y: 105 },
          },
          {
            id: 'ss-a2',
            fromId: 'skillrequests',
            toId: 'skillposts',
            points: [{ x: 515, y: 395 }, { x: 515, y: 345 }],
            cFrom: 'N',
            cFromPos: { x: 522, y: 386 },
            cTo: '1',
            cToPos: { x: 522, y: 362 },
          },
          {
            id: 'ss-a3',
            fromId: 'skillrequests',
            toId: 'users',
            points: [{ x: 345, y: 475 }, { x: 150, y: 475 }, { x: 150, y: 165 }],
            cFrom: 'N',
            cFromPos: { x: 332, y: 468 },
            cTo: '1',
            cToPos: { x: 158, y: 184 },
          },
          {
            id: 'ss-a4',
            fromId: 'skillsessions',
            toId: 'skillrequests',
            points: [{ x: 750, y: 395 }, { x: 718, y: 395 }, { x: 718, y: 432 }, { x: 685, y: 432 }],
            cFrom: '1',
            cFromPos: { x: 738, y: 388 },
            cTo: '1',
            cToPos: { x: 694, y: 425 },
          },
        ],
        P,
        rowH: 20,
      })
    );
  }

  // =========================================================================
  // FIGURE 15: DEDICATED FULL SCHEMA — TEAMPOSTS (26 Fields + Embedded Roles)
  // =========================================================================
  {
    const allRows = rowsOf('teamposts');
    const leftRows = allRows.slice(0, 14);
    const rightRows = allRows.slice(14);
    figures.push(
      renderSchemaCanvas({
        id: '15-teamposts-full-schema',
        title: 'Figure 15: Dedicated Full Schema — teamposts (All 26 Fields + Roles)',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [
          { id: 'tp-p1', title: 'teamposts (Fields 1–14)', x: 36, y: 74, w: 510, rows: leftRows },
          { id: 'tp-p2', title: 'teamposts (Fields 15–26 + roles[ ])', x: 575, y: 74, w: 510, rows: rightRows },
        ],
        P,
        rowH: 22,
      })
    );
  }

  // =========================================================================
  // FIGURE 16: FIND TEAMMATES SCHEMA
  // =========================================================================
  {
    const tUsers = {
      id: 'users',
      title: 'users (PK Ref — Fig. 12)',
      x: 26,
      y: 90,
      w: 255,
      rows: [
        { k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] },
        { k: 'UK', name: 'username', type: 'String', req: false, badges: ['IDX'] },
      ],
    };
    const tPosts = {
      id: 'teamposts',
      title: 'teamposts (PK/FK — Full: Fig. 15)',
      x: 26,
      y: 350,
      w: 275,
      rows: [
        { k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] },
        { k: 'FK', name: 'host_id -> users._id', type: 'ObjectId', req: true, badges: ['IDX'] },
        { k: '', name: 'title', type: 'String', req: true, badges: [] },
      ],
    };
    const tMem = { id: 'teammembers', title: 'teammembers (5 fields)', x: 400, y: 80, w: 340, rows: rowsOf('teammembers') };
    const tHist = { id: 'team_history', title: 'team_history (8 fields)', x: 400, y: 350, w: 340, rows: rowsOf('team_history') };

    figures.push(
      renderSchemaCanvas({
        id: '16-find-teammates-schema',
        title: 'Figure 16: Find Teammates & Past Teammates — Relational Schema Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [tUsers, tPosts, tMem, tHist],
        arrows: [
          {
            id: 'ft-a1',
            fromId: 'teamposts',
            toId: 'users',
            points: [{ x: 150, y: 350 }, { x: 150, y: 166 }],
            cFrom: 'N',
            cFromPos: { x: 158, y: 340 },
            cTo: '1',
            cToPos: { x: 158, y: 184 },
          },
          {
            id: 'ft-a2',
            fromId: 'teammembers',
            toId: 'users',
            points: [{ x: 400, y: 174 }, { x: 281, y: 128 }],
            cFrom: 'N',
            cFromPos: { x: 386, y: 168 },
            cTo: '1',
            cToPos: { x: 290, y: 122 },
          },
          {
            id: 'ft-a3',
            fromId: 'teammembers',
            toId: 'teamposts',
            points: [{ x: 400, y: 132 }, { x: 345, y: 132 }, { x: 345, y: 388 }, { x: 301, y: 388 }],
            cFrom: 'N',
            cFromPos: { x: 386, y: 125 },
            cTo: '1',
            cToPos: { x: 309, y: 381 },
          },
          {
            id: 'ft-a4',
            fromId: 'team_history',
            toId: 'teamposts',
            points: [{ x: 400, y: 452 }, { x: 301, y: 392 }],
            cFrom: 'N',
            cFromPos: { x: 386, y: 446 },
            cTo: '1',
            cToPos: { x: 309, y: 386 },
          },
        ],
        P,
        rowH: 21,
      })
    );
  }

  // =========================================================================
  // FIGURE 17: HOME FEED & NOTIFICATIONS SCHEMA
  // =========================================================================
  {
    const tUsers = {
      id: 'users',
      title: 'users (PK Ref — Fig. 12)',
      x: 26,
      y: 260,
      w: 235,
      rows: [
        { k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] },
        { k: '', name: 'name', type: 'String', req: true, badges: [] },
      ],
    };
    const tPosts = { id: 'posts', title: 'posts (6 fields)', x: 345, y: 74, w: 325, rows: rowsOf('posts') };
    const tDis = { id: 'suggestiondismissals', title: 'suggestiondismissals (4 fields)', x: 345, y: 330, w: 325, rows: rowsOf('suggestiondismissals') };
    const tNotif = { id: 'notifications', title: 'notifications (12 fields)', x: 740, y: 120, w: 345, rows: rowsOf('notifications') };

    figures.push(
      renderSchemaCanvas({
        id: '17-home-notifications-schema',
        title: 'Figure 17: Home Feed & Notifications — Relational Schema Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [tUsers, tPosts, tDis, tNotif],
        arrows: [
          {
            id: 'hn-a1',
            fromId: 'posts',
            toId: 'users',
            points: [{ x: 345, y: 132 }, { x: 145, y: 132 }, { x: 145, y: 260 }],
            cFrom: 'N',
            cFromPos: { x: 332, y: 126 },
            cTo: '1',
            cToPos: { x: 153, y: 250 },
          },
          {
            id: 'hn-a2',
            fromId: 'suggestiondismissals',
            toId: 'users',
            points: [{ x: 345, y: 410 }, { x: 145, y: 410 }, { x: 145, y: 336 }],
            cFrom: 'N',
            cFromPos: { x: 332, y: 404 },
            cTo: '1',
            cToPos: { x: 153, y: 352 },
          },
          {
            id: 'hn-a3',
            fromId: 'notifications',
            toId: 'users',
            points: [{ x: 740, y: 492 }, { x: 120, y: 492 }, { x: 120, y: 336 }],
            cFrom: 'N',
            cFromPos: { x: 726, y: 486 },
            cTo: '1',
            cToPos: { x: 128, y: 352 },
          },
        ],
        notes: [
          { x: 345, y: 545, text: 'notifications.ref_id is polymorphic: targets teamposts, skillposts, skillrequests, skillsessions, or users.' },
        ],
        P,
        rowH: 20,
      })
    );
  }

  // =========================================================================
  // FIGURE 18: COPILOT USER DATA — PART 1 SCHEMA
  // =========================================================================
  {
    const tUsers = {
      id: 'users',
      title: 'users (PK Ref — Fig. 12)',
      x: 26,
      y: 260,
      w: 225,
      rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] }],
    };
    const tConv = { id: 'copilot_conversations', title: 'copilot_conversations (9)', x: 320, y: 74, w: 345, rows: rowsOf('copilot_conversations') };
    const tMsg = { id: 'copilot_messages', title: 'copilot_messages (9 + items)', x: 735, y: 74, w: 350, rows: rowsOf('copilot_messages') };
    const tProp = { id: 'copilot_proposals', title: 'copilot_proposals (11)', x: 320, y: 365, w: 345, rows: rowsOf('copilot_proposals') };

    figures.push(
      renderSchemaCanvas({
        id: '18-copilot-user-1-schema',
        title: 'Figure 18: Campus Copilot User Data (Part 1) — Relational Schema Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [tUsers, tConv, tMsg, tProp],
        arrows: [
          {
            id: 'cp-a1',
            fromId: 'copilot_conversations',
            toId: 'users',
            points: [{ x: 320, y: 205 }, { x: 138, y: 205 }, { x: 138, y: 260 }],
            cFrom: 'N',
            cFromPos: { x: 306, y: 198 },
            cTo: '1',
            cToPos: { x: 146, y: 250 },
          },
          {
            id: 'cp-a2',
            fromId: 'copilot_messages',
            toId: 'copilot_conversations',
            points: [{ x: 735, y: 132 }, { x: 665, y: 112 }],
            cFrom: 'N',
            cFromPos: { x: 722, y: 126 },
            cTo: '1',
            cToPos: { x: 673, y: 105 },
          },
          {
            id: 'cp-a3',
            fromId: 'copilot_proposals',
            toId: 'users',
            points: [{ x: 320, y: 505 }, { x: 138, y: 505 }, { x: 138, y: 318 }],
            cFrom: 'N',
            cFromPos: { x: 306, y: 498 },
            cTo: '1',
            cToPos: { x: 146, y: 334 },
          },
        ],
        P,
        rowH: 20,
      })
    );
  }

  // =========================================================================
  // FIGURE 19: COPILOT USER DATA — PART 2 SCHEMA
  // =========================================================================
  {
    const tStr = { id: 'copilot_strikes', title: 'copilot_strikes (11 + events)', x: 30, y: 74, w: 495, rows: rowsOf('copilot_strikes') };
    const tUsg = { id: 'copilot_usages', title: 'copilot_usages (8 fields)', x: 585, y: 74, w: 495, rows: rowsOf('copilot_usages') };
    const tCache = { id: 'copilot_suggestion_caches', title: 'copilot_suggestion_caches (6 fields)', x: 30, y: 430, w: 495, rows: rowsOf('copilot_suggestion_caches') };
    const tDism = { id: 'copilot_suggestion_dismissals', title: 'copilot_suggestion_dismissals (5 fields)', x: 585, y: 430, w: 495, rows: rowsOf('copilot_suggestion_dismissals') };

    figures.push(
      renderSchemaCanvas({
        id: '19-copilot-user-2-schema',
        title: 'Figure 19: Campus Copilot User Data (Part 2) — Relational Schema Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        tables: [tStr, tUsg, tCache, tDism],
        notes: [{ x: 30, y: 690, text: 'All four tables reference users._id via ownerId; copilot_suggestion_dismissals.itemId is polymorphic.' }],
        P,
        rowH: 20,
      })
    );
  }

  // =========================================================================
  // FIGURE 20: COPILOT AGENT DEFINITION DATABASE SCHEMA
  // =========================================================================
  {
    const tUsers = {
      id: 'users',
      title: 'users (admin PK Ref)',
      x: 26,
      y: 260,
      w: 205,
      rows: [{ k: 'PK', name: '_id', type: 'ObjectId', req: true, badges: [] }],
    };
    const tCfg = { id: 'agent_config_versions', title: 'agent_config_versions (10)', x: 295, y: 74, w: 360, rows: rowsOf('agent_config_versions') };
    const tKn = { id: 'agent_knowledge_entries', title: 'agent_knowledge_entries (11)', x: 715, y: 74, w: 370, rows: rowsOf('agent_knowledge_entries') };
    const tCh = { id: 'agent_chips_and_trends', title: 'agent_chips_and_trends (11+)', x: 295, y: 365, w: 360, rows: rowsOf('agent_chips_and_trends') };
    const tAud = { id: 'agent_audit_log', title: 'agent_audit_log (6)', x: 715, y: 380, w: 370, rows: rowsOf('agent_audit_log') };

    figures.push(
      renderSchemaCanvas({
        id: '20-copilot-agent-schema',
        title: 'Figure 20: Copilot Agent Definition Database — Relational Schema Diagram',
        containers: [
          { x: 16, y: 42, w: 225, h: 676, label: 'Main DB: campus_connect', fill: P.bg, stroke: P.borderStrong },
          { x: 260, y: 42, w: 847, h: 676, label: 'Agent Database: campus_connect_agent', fill: P.skyTint, stroke: P.teal },
        ],
        tables: [tUsers, tCfg, tKn, tCh, tAud],
        arrows: [
          {
            id: 'ag-s1',
            fromId: 'agent_config_versions',
            toId: 'users',
            points: [{ x: 295, y: 245 }, { x: 128, y: 245 }, { x: 128, y: 260 }],
            cFrom: 'N',
            cFromPos: { x: 280, y: 238 },
            cTo: '1',
            cToPos: { x: 136, y: 252 },
            dashed: true,
          },
          {
            id: 'ag-s2',
            fromId: 'agent_audit_log',
            toId: 'users',
            points: [{ x: 715, y: 345 }, { x: 128, y: 345 }, { x: 128, y: 318 }],
            cFrom: 'N',
            cFromPos: { x: 702, y: 338 },
            cTo: '1',
            cToPos: { x: 136, y: 334 },
            dashed: true,
          },
        ],
        P,
        rowH: 20,
      })
    );
  }

  return figures;
}
