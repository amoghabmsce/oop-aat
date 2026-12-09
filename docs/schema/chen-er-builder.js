import { checkDiagramLayout } from './layout-checker.js';

const W = 1123;
const H = 794;

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderChenCanvas({ id, title, containers = [], entities = [], diamonds = [], attrs = [], links = [], notes = [], P }) {
  const nodes = [];
  const edges = [];
  const labels = [];
  let svgBody = `<rect x="0" y="0" width="${W}" height="${H}" fill="${P.surface}"/>`;

  // Header
  svgBody += `<text x="20" y="27" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="${P.ink}">${esc(title)}</text>`;
  svgBody += `<line x1="20" y1="35" x2="${W - 20}" y2="35" stroke="${P.teal}" stroke-width="1.5"/>`;

  // Containers
  for (const c of containers) {
    svgBody += `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="8" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5"/>`;
    svgBody += `<text x="${c.x + 12}" y="${c.y + 18}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${P.ink}">${esc(c.label)}</text>`;
  }

  const entMap = {};
  for (const e of entities) {
    entMap[e.id] = e;
    nodes.push({ id: e.id, x: e.x, y: e.y, w: e.w, h: e.h });
  }
  const diaMap = {};
  for (const d of diamonds) {
    diaMap[d.id] = d;
    nodes.push({ id: d.id, x: d.cx - d.rx, y: d.cy - d.ry, w: d.rx * 2, h: d.ry * 2 });
  }
  const attrMap = {};
  for (const a of attrs) {
    attrMap[a.id] = a;
    nodes.push({ id: a.id, x: a.cx - a.rx, y: a.cy - a.ry, w: a.rx * 2, h: a.ry * 2, allowTight: true });
  }

  // Attribute connector lines (to entity OR to parent composite attribute)
  let attrLineSvg = '';
  for (const a of attrs) {
    let px, py;
    if (a.parentAttr && attrMap[a.parentAttr]) {
      px = attrMap[a.parentAttr].cx;
      py = attrMap[a.parentAttr].cy;
    } else if (entMap[a.ent]) {
      const e = entMap[a.ent];
      px = e.x + e.w / 2;
      py = e.y + e.h / 2;
    } else if (diaMap[a.ent]) {
      px = diaMap[a.ent].cx;
      py = diaMap[a.ent].cy;
    }
    if (px !== undefined) {
      attrLineSvg += `<line x1="${px}" y1="${py}" x2="${a.cx}" y2="${a.cy}" stroke="${P.borderStrong}" stroke-width="1.1"/>`;
    }
  }

  // Relationship connector lines
  let relLineSvg = '';
  for (const l of links) {
    const pts = l.points;
    edges.push({ id: l.id, fromId: l.fromId, toId: l.toId, points: pts });
    const dash = l.dashed ? ' stroke-dasharray="5,4"' : '';
    const stroke = l.dashed ? P.warnText : P.ink;

    if (l.total) {
      for (let k = 0; k < pts.length - 1; k++) {
        const p1 = pts[k];
        const p2 = pts[k + 1];
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const ox = (-dy / len) * 2.2;
        const oy = (dx / len) * 2.2;
        relLineSvg += `<line x1="${p1.x + ox}" y1="${p1.y + oy}" x2="${p2.x + ox}" y2="${p2.y + oy}" stroke="${stroke}" stroke-width="1.3"${dash}/>`;
        relLineSvg += `<line x1="${p1.x - ox}" y1="${p1.y - oy}" x2="${p2.x - ox}" y2="${p2.y - oy}" stroke="${stroke}" stroke-width="1.3"${dash}/>`;
      }
    } else {
      const dStr = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      relLineSvg += `<path d="${dStr}" fill="none" stroke="${stroke}" stroke-width="1.4"${dash}/>`;
    }

    if (l.card) {
      relLineSvg += `<rect x="${l.cx - 8}" y="${l.cy - 10}" width="16" height="14" rx="2" fill="${P.surface}" fill-opacity="0.92"/>`;
      relLineSvg += `<text x="${l.cx}" y="${l.cy}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${stroke}">${esc(l.card)}</text>`;
      labels.push({ text: l.card, x: l.cx - 8, y: l.cy - 10, w: 16, h: 14, fontSize: 12 });
    }
  }

  svgBody += attrLineSvg + relLineSvg;

  // Draw Attributes
  for (const a of attrs) {
    const dash = a.derived ? ' stroke-dasharray="4,3"' : '';
    svgBody += `<ellipse cx="${a.cx}" cy="${a.cy}" rx="${a.rx}" ry="${a.ry}" fill="${P.surface}" stroke="${P.teal}" stroke-width="1.3"${dash}/>`;
    if (a.multi) {
      svgBody += `<ellipse cx="${a.cx}" cy="${a.cy}" rx="${a.rx - 3.5}" ry="${a.ry - 3}" fill="none" stroke="${P.teal}" stroke-width="1.1"/>`;
    }
    const deco = a.pk ? 'text-decoration="underline"' : '';
    svgBody += `<text x="${a.cx}" y="${a.cy + 4}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="${a.pk ? '700' : '400'}" ${deco} fill="${P.ink}">${esc(a.name)}</text>`;
    if (a.uk) {
      const uw = Math.min(a.rx * 1.5, a.name.length * 6.4);
      svgBody += `<line x1="${a.cx - uw / 2}" y1="${a.cy + 6.5}" x2="${a.cx + uw / 2}" y2="${a.cy + 6.5}" stroke="${P.ink}" stroke-width="1.1" stroke-dasharray="3,2"/>`;
    }
    labels.push({ text: a.name, x: a.cx - a.rx + 4, y: a.cy - 7, w: a.rx * 2 - 8, h: 14, fontSize: 12 });
  }

  // Draw Entities
  for (const e of entities) {
    svgBody += `<rect x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="4" fill="${P.softGreen}" stroke="${P.teal}" stroke-width="2"/>`;
    svgBody += `<text x="${e.x + e.w / 2}" y="${e.y + e.h / 2 + 5}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12.5" font-weight="700" fill="${P.ink}">${esc(e.label)}</text>`;
  }

  // Draw Diamonds
  for (const d of diamonds) {
    const pts = `${d.cx},${d.cy - d.ry} ${d.cx + d.rx},${d.cy} ${d.cx},${d.cy + d.ry} ${d.cx - d.rx},${d.cy}`;
    const dash = d.dashed ? ' stroke-dasharray="5,3"' : '';
    const stroke = d.dashed ? P.warnText : P.teal;
    svgBody += `<polygon points="${pts}" fill="${P.skyTint}" stroke="${stroke}" stroke-width="1.5"${dash}/>`;
    svgBody += `<text x="${d.cx}" y="${d.cy + 4}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${P.ink}">${esc(d.label)}</text>`;
  }

  // Notes
  for (const n of notes) {
    svgBody += `<text x="${n.x}" y="${n.y}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-style="italic" fill="${P.muted}">${esc(n.text)}</text>`;
  }

  // Legend
  svgBody += `<rect x="20" y="${H - 64}" width="${W - 40}" height="50" rx="6" fill="${P.bg}" stroke="${P.borderStrong}" stroke-width="1.2"/>`;
  svgBody += `<text x="32" y="${H - 44}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="700" fill="${P.ink}">CHEN ER LEGEND:</text>`;
  svgBody += `<text x="165" y="${H - 44}" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="${P.ink}">Rectangle = Entity  |  Diamond = Relationship (Dashed = Cross-DB / Polymorphic)  |  Double Line = Total Participation</text>`;
  svgBody += `<text x="165" y="${H - 24}" font-family="Arial, Helvetica, sans-serif" font-size="12" fill="${P.ink}">Underlined = PK  |  Dashed Underline = UK  |  Double Ellipse = Multivalued  |  Dashed Ellipse = Derived</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">${svgBody}</svg>`;
  const check = checkDiagramLayout({ name: id, width: W, height: H, nodes, edges, labels, minFontPx: 12 });
  return { id, title, svg, check };
}

/**
 * Helper to place attributes cleanly in rows/columns around an entity box
 */
function ringAttrs(ent, list, { topY, bottomY, leftX, rightX }) {
  return list.map((item) => ({ ...item, ent: ent.id }));
}

export function buildAllChenErDiagrams(P) {
  const figures = [];

  // =========================================================================
  // FIGURE 1: OVERVIEW CHEN ER DIAGRAM (All 23 Entities + All Relationships)
  // Rectangles & Diamonds only, ordered by module clusters, no attr ellipses.
  // =========================================================================
  {
    const entities = [
      // Cluster 1: Users & Auth (left)
      { id: 'oauthattempts', label: 'oauthattempts', x: 30, y: 76, w: 125, h: 34 },
      { id: 'sessions', label: 'sessions', x: 30, y: 185, w: 115, h: 34 },
      { id: 'users', label: 'users', x: 230, y: 270, w: 105, h: 42 },
      // Cluster 2: Home & Notifications (bottom-left)
      { id: 'posts', label: 'posts', x: 30, y: 405, w: 110, h: 34 },
      { id: 'suggestiondismissals', label: 'suggestiondismissals', x: 30, y: 500, w: 155, h: 34 },
      { id: 'notifications', label: 'notifications', x: 30, y: 605, w: 120, h: 34 },
      // Cluster 3: Skill Share (top-center)
      { id: 'skillposts', label: 'skillposts', x: 495, y: 76, w: 115, h: 34 },
      { id: 'skillrequests', label: 'skillrequests', x: 495, y: 170, w: 120, h: 34 },
      { id: 'skillsessions', label: 'skillsessions', x: 495, y: 265, w: 120, h: 34 },
      // Cluster 4: Find Teammates (bottom-center)
      { id: 'teamposts', label: 'teamposts', x: 495, y: 410, w: 115, h: 34 },
      { id: 'teammembers', label: 'teammembers', x: 495, y: 505, w: 125, h: 34 },
      { id: 'team_history', label: 'team_history', x: 495, y: 605, w: 120, h: 34 },
      // Cluster 5: Copilot User Data (center-right)
      { id: 'copilot_conversations', label: 'copilot_conversations', x: 650, y: 76, w: 165, h: 34 },
      { id: 'copilot_messages', label: 'copilot_messages', x: 650, y: 170, w: 150, h: 34 },
      { id: 'copilot_proposals', label: 'copilot_proposals', x: 650, y: 265, w: 150, h: 34 },
      { id: 'copilot_strikes', label: 'copilot_strikes', x: 650, y: 360, w: 135, h: 34 },
      { id: 'copilot_usages', label: 'copilot_usages', x: 650, y: 455, w: 135, h: 34 },
      { id: 'copilot_suggestion_caches', label: 'copilot_suggestion_caches', x: 650, y: 545, w: 185, h: 34 },
      { id: 'copilot_suggestion_dismissals', label: 'copilot_suggestion_dismissals', x: 650, y: 630, w: 205, h: 34 },
      // Cluster 6: Agent DB (far-right)
      { id: 'agent_config_versions', label: 'agent_config_versions', x: 905, y: 105, w: 175, h: 34 },
      { id: 'agent_knowledge_entries', label: 'agent_knowledge_entries', x: 905, y: 240, w: 185, h: 34 },
      { id: 'agent_chips_and_trends', label: 'agent_chips_and_trends', x: 905, y: 375, w: 180, h: 34 },
      { id: 'agent_audit_log', label: 'agent_audit_log', x: 905, y: 510, w: 155, h: 34 },
    ];

    const diamonds = [
      { id: 'd-sess', label: 'owns', cx: 195, cy: 202, rx: 32, ry: 17 },
      { id: 'd-post', label: 'authors', cx: 195, cy: 422, rx: 36, ry: 17 },
      { id: 'd-sd', label: 'dismisses', cx: 235, cy: 517, rx: 38, ry: 16 },
      { id: 'd-notif', label: 'receives', cx: 235, cy: 622, rx: 38, ry: 17 },
      { id: 'd-sp', label: 'authors', cx: 420, cy: 93, rx: 36, ry: 17 },
      { id: 'd-sr', label: 'sends/targets', cx: 420, cy: 187, rx: 52, ry: 17 },
      { id: 'd-ss', label: 'schedules', cx: 420, cy: 282, rx: 42, ry: 17 },
      { id: 'd-tp', label: 'hosts', cx: 420, cy: 427, rx: 32, ry: 17 },
      { id: 'd-tm', label: 'joins', cx: 420, cy: 522, rx: 30, ry: 17 },
      { id: 'd-th', label: 'archives', cx: 420, cy: 622, rx: 38, ry: 17 },
      { id: 'd-agv', label: 'version', cx: 992, cy: 188, rx: 34, ry: 16 },
    ];

    const links = [
      { id: 'ov1', fromId: 'users', toId: 'd-sess', points: [{ x: 230, y: 280 }, { x: 195, y: 280 }, { x: 195, y: 219 }], card: '1', cx: 218, cy: 268 },
      { id: 'ov2', fromId: 'd-sess', toId: 'sessions', points: [{ x: 163, y: 202 }, { x: 145, y: 202 }], card: 'N', cx: 154, cy: 190, total: true },
      { id: 'ov3', fromId: 'users', toId: 'd-post', points: [{ x: 230, y: 298 }, { x: 195, y: 298 }, { x: 195, y: 405 }], card: '1', cx: 218, cy: 314 },
      { id: 'ov4', fromId: 'd-post', toId: 'posts', points: [{ x: 159, y: 422 }, { x: 140, y: 422 }], card: 'N', cx: 150, cy: 410, total: true },
      { id: 'ov5', fromId: 'users', toId: 'd-sd', points: [{ x: 245, y: 312 }, { x: 245, y: 501 }], card: '1', cx: 233, cy: 332 },
      { id: 'ov6', fromId: 'd-sd', toId: 'suggestiondismissals', points: [{ x: 197, y: 517 }, { x: 185, y: 517 }], card: 'N', cx: 190, cy: 505, total: true },
      { id: 'ov7', fromId: 'users', toId: 'd-notif', points: [{ x: 286, y: 312 }, { x: 286, y: 622 }, { x: 273, y: 622 }], card: '1', cx: 298, cy: 332 },
      { id: 'ov8', fromId: 'd-notif', toId: 'notifications', points: [{ x: 197, y: 622 }, { x: 150, y: 622 }], card: 'N', cx: 164, cy: 610, total: true },

      { id: 'ov9', fromId: 'users', toId: 'd-sp', points: [{ x: 272, y: 270 }, { x: 272, y: 93 }, { x: 384, y: 93 }], card: '1', cx: 260, cy: 256 },
      { id: 'ov10', fromId: 'd-sp', toId: 'skillposts', points: [{ x: 456, y: 93 }, { x: 495, y: 93 }], card: 'N', cx: 478, cy: 82, total: true },
      { id: 'ov11', fromId: 'users', toId: 'd-sr', points: [{ x: 315, y: 270 }, { x: 315, y: 187 }, { x: 368, y: 187 }], card: '1', cx: 328, cy: 256 },
      { id: 'ov12', fromId: 'd-sr', toId: 'skillrequests', points: [{ x: 472, y: 187 }, { x: 495, y: 187 }], card: 'N', cx: 482, cy: 175, total: true },
      { id: 'ov13', fromId: 'users', toId: 'd-ss', points: [{ x: 335, y: 282 }, { x: 378, y: 282 }], card: '1', cx: 356, cy: 270 },
      { id: 'ov14', fromId: 'd-ss', toId: 'skillsessions', points: [{ x: 462, y: 282 }, { x: 495, y: 282 }], card: 'N', cx: 478, cy: 270, total: true },

      { id: 'ov15', fromId: 'users', toId: 'd-tp', points: [{ x: 332, y: 312 }, { x: 332, y: 427 }, { x: 388, y: 427 }], card: '1', cx: 344, cy: 332 },
      { id: 'ov16', fromId: 'd-tp', toId: 'teamposts', points: [{ x: 452, y: 427 }, { x: 495, y: 427 }], card: 'N', cx: 478, cy: 416, total: true },
      { id: 'ov17', fromId: 'users', toId: 'd-tm', points: [{ x: 314, y: 312 }, { x: 314, y: 522 }, { x: 390, y: 522 }], card: '1', cx: 325, cy: 360 },
      { id: 'ov18', fromId: 'd-tm', toId: 'teammembers', points: [{ x: 450, y: 522 }, { x: 495, y: 522 }], card: 'N', cx: 478, cy: 510, total: true },
      { id: 'ov19', fromId: 'users', toId: 'd-th', points: [{ x: 298, y: 312 }, { x: 298, y: 622 }, { x: 382, y: 622 }], card: '1', cx: 308, cy: 390 },
      { id: 'ov20', fromId: 'd-th', toId: 'team_history', points: [{ x: 458, y: 622 }, { x: 495, y: 622 }], card: 'N', cx: 478, cy: 610, total: true },

      { id: 'ov21', fromId: 'agent_config_versions', toId: 'd-agv', points: [{ x: 992, y: 139 }, { x: 992, y: 172 }], card: '1', cx: 1004, cy: 154 },
      { id: 'ov22', fromId: 'd-agv', toId: 'agent_knowledge_entries', points: [{ x: 992, y: 204 }, { x: 992, y: 240 }], card: 'N', cx: 1004, cy: 226, total: true },
    ];

    figures.push(
      renderChenCanvas({
        id: '01-overview-chen-er',
        title: 'Figure 1: Campus Connect Overview — Chen ER Diagram (All 23 Collections)',
        containers: [
          { x: 16, y: 42, w: 865, h: 676, label: 'Main Database: campus_connect (19 Active Collections)', fill: P.bg, stroke: P.borderStrong },
          { x: 890, y: 42, w: 218, h: 676, label: 'campus_connect_agent (4)', fill: P.skyTint, stroke: P.teal },
        ],
        entities,
        diamonds,
        links,
        notes: [
          { x: 30, y: 126, text: 'Standalone PKCE TTL (no user FK)' },
          { x: 470, y: 688, text: 'All 7 copilot_* collections link 1:N / 1:1 to users (Figs. 8–9).' },
          { x: 905, y: 585, text: 'Cross-DB refs -> users (Fig. 10)' },
        ],
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 2: USERS & AUTHENTICATION CHEN ER
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users', x: 145, y: 240, w: 140, h: 44 },
      { id: 'sessions', label: 'sessions', x: 560, y: 240, w: 140, h: 44 },
      { id: 'oauthattempts', label: 'oauthattempts', x: 540, y: 520, w: 160, h: 44 },
    ];
    const diamonds = [{ id: 'd-owns', label: 'owns', cx: 420, cy: 262, rx: 46, ry: 24 }];
    const attrs = [
      // users compact identifying attributes
      { id: 'u-id', ent: 'users', name: '_id', pk: true, cx: 70, cy: 160, rx: 40, ry: 16 },
      { id: 'u-em', ent: 'users', name: 'email', uk: true, cx: 170, cy: 140, rx: 48, ry: 16 },
      { id: 'u-un', ent: 'users', name: 'username', uk: true, cx: 280, cy: 140, rx: 56, ry: 16 },
      { id: 'u-gi', ent: 'users', name: 'googleId', uk: true, cx: 70, cy: 230, rx: 52, ry: 16 },
      { id: 'u-nm', ent: 'users', name: 'name', cx: 70, cy: 300, rx: 44, ry: 16 },
      { id: 'u-rl', ent: 'users', name: 'role', cx: 170, cy: 350, rx: 42, ry: 16 },
      { id: 'u-st', ent: 'users', name: 'status', cx: 275, cy: 350, rx: 46, ry: 16 },

      // sessions (6 non-FK attrs)
      { id: 's-id', ent: 'sessions', name: '_id', pk: true, cx: 520, cy: 130, rx: 40, ry: 16 },
      { id: 's-rl', ent: 'sessions', name: 'role', cx: 625, cy: 130, rx: 42, ry: 16 },
      { id: 's-rm', ent: 'sessions', name: 'remember', cx: 745, cy: 130, rx: 56, ry: 16 },
      { id: 's-ea', ent: 'sessions', name: 'expiresAt', cx: 790, cy: 205, rx: 54, ry: 16 },
      { id: 's-ca', ent: 'sessions', name: 'createdAt', cx: 790, cy: 265, rx: 54, ry: 16 },
      { id: 's-ua', ent: 'sessions', name: 'updatedAt', cx: 790, cy: 325, rx: 56, ry: 16 },

      // oauthattempts (4 standalone attrs)
      { id: 'oa-id', ent: 'oauthattempts', name: '_id', pk: true, cx: 430, cy: 445, rx: 40, ry: 16 },
      { id: 'oa-bi', ent: 'oauthattempts', name: 'bootId', cx: 560, cy: 435, rx: 46, ry: 16 },
      { id: 'oa-ea', ent: 'oauthattempts', name: 'expiresAt', cx: 700, cy: 435, rx: 54, ry: 16 },
      { id: 'oa-ca', ent: 'oauthattempts', name: 'consumedAt', cx: 790, cy: 525, rx: 62, ry: 16 },
    ];
    const links = [
      { id: 'ua1', fromId: 'users', toId: 'd-owns', points: [{ x: 285, y: 262 }, { x: 374, y: 262 }], card: '1', cx: 302, cy: 250 },
      { id: 'ua2', fromId: 'd-owns', toId: 'sessions', points: [{ x: 466, y: 262 }, { x: 560, y: 262 }], card: 'N', cx: 544, cy: 250, total: true },
    ];
    figures.push(
      renderChenCanvas({
        id: '02-users-auth-chen-er',
        title: 'Figure 2: Users & Authentication Module — Chen ER Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        diamonds,
        attrs,
        links,
        notes: [
          { x: 110, y: 405, text: 'All 28 attributes of users: Figure 3' },
          { x: 430, y: 605, text: 'oauthattempts is standalone pre-login PKCE state (no relationship to users).' },
        ],
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 3: DEDICATED ATTRIBUTES — USERS (28 Attributes)
  // =========================================================================
  {
    const entities = [{ id: 'users', label: 'users (All 28 Attributes)', x: 430, y: 340, w: 260, h: 48 }];
    const attrs = [
      // Top arc (10)
      { id: 'u1', ent: 'users', name: '_id', pk: true, cx: 80, cy: 90, rx: 40, ry: 16 },
      { id: 'u2', ent: 'users', name: 'name', cx: 185, cy: 90, rx: 44, ry: 16 },
      { id: 'u3', ent: 'users', name: 'nameLower', derived: true, cx: 305, cy: 90, rx: 56, ry: 16 },
      { id: 'u4', ent: 'users', name: 'email', uk: true, cx: 425, cy: 90, rx: 46, ry: 16 },
      { id: 'u5', ent: 'users', name: 'password', cx: 545, cy: 90, rx: 54, ry: 16 },
      { id: 'u6', ent: 'users', name: 'googleId', uk: true, cx: 665, cy: 90, rx: 50, ry: 16 },
      { id: 'u7', ent: 'users', name: 'role', cx: 775, cy: 90, rx: 42, ry: 16 },
      { id: 'u8', ent: 'users', name: 'status', cx: 880, cy: 90, rx: 46, ry: 16 },
      { id: 'u9', ent: 'users', name: 'emailVerified', cx: 1005, cy: 90, rx: 62, ry: 16 },
      // Mid-upper row (6)
      { id: 'u10', ent: 'users', name: 'username', uk: true, cx: 105, cy: 175, rx: 54, ry: 16 },
      { id: 'u11', ent: 'users', name: 'usernameChangedAt', cx: 265, cy: 175, rx: 84, ry: 16 },
      { id: 'u12', ent: 'users', name: 'department', cx: 440, cy: 175, rx: 58, ry: 16 },
      { id: 'u13', ent: 'users', name: 'yearOfStudy', cx: 600, cy: 175, rx: 62, ry: 16 },
      { id: 'u14', ent: 'users', name: 'gradYear', cx: 755, cy: 175, rx: 52, ry: 16 },
      { id: 'u15', ent: 'users', name: 'pronouns', cx: 910, cy: 175, rx: 54, ry: 16 },
      // Left & Right flanks (4)
      { id: 'u16', ent: 'users', name: 'headline', cx: 145, cy: 295, rx: 52, ry: 16 },
      { id: 'u17', ent: 'users', name: 'location', cx: 145, cy: 385, rx: 50, ry: 16 },
      { id: 'u18', ent: 'users', name: 'cover', cx: 955, cy: 295, rx: 44, ry: 16 },
      { id: 'u19', ent: 'users', name: 'availabilityStatus', cx: 955, cy: 385, rx: 82, ry: 16 },
      // Mid-lower row (5)
      { id: 'u20', ent: 'users', name: 'bio', cx: 115, cy: 520, rx: 40, ry: 16 },
      { id: 'u21', ent: 'users', name: 'avatarUrl', cx: 245, cy: 520, rx: 54, ry: 16 },
      { id: 'u22', ent: 'users', name: 'avatarKey', cx: 390, cy: 520, rx: 56, ry: 16 },
      { id: 'u23', ent: 'users', name: 'avatar', cx: 530, cy: 520, rx: 44, ry: 16 },
      { id: 'u24', ent: 'users', name: 'createdAt', cx: 685, cy: 520, rx: 54, ry: 16 },
      { id: 'u25', ent: 'users', name: 'updatedAt', cx: 845, cy: 520, rx: 56, ry: 16 },
      // Bottom row multivalued (3)
      { id: 'u26', ent: 'users', name: 'interests', multi: true, cx: 240, cy: 625, rx: 58, ry: 18 },
      { id: 'u27', ent: 'users', name: 'skillsITeach', multi: true, cx: 530, cy: 625, rx: 70, ry: 18 },
      { id: 'u28', ent: 'users', name: 'skillsIWantToLearn', multi: true, cx: 830, cy: 625, rx: 94, ry: 18 },
    ];
    figures.push(
      renderChenCanvas({
        id: '03-users-attributes-chen-er',
        title: 'Figure 3: Dedicated Entity Attributes — users (28 Attributes)',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        attrs,
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 4: SKILL SHARE MODULE CHEN ER
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users', x: 185, y: 175, w: 130, h: 44 },
      { id: 'skillposts', label: 'skillposts', x: 735, y: 175, w: 140, h: 44 },
      { id: 'skillrequests', label: 'skillrequests', x: 735, y: 540, w: 150, h: 44 },
      { id: 'skillsessions', label: 'skillsessions', x: 185, y: 540, w: 150, h: 44 },
    ];
    const diamonds = [
      { id: 'd-authors', label: 'authors', cx: 525, cy: 197, rx: 52, ry: 26 },
      { id: 'd-targets', label: 'targets', cx: 805, cy: 380, rx: 52, ry: 26 },
      { id: 'd-sends', label: 'sends', cx: 525, cy: 380, rx: 48, ry: 25 },
      { id: 'd-creates', label: 'creates', cx: 260, cy: 380, rx: 50, ry: 25 },
      { id: 'd-schedules', label: 'schedules', cx: 525, cy: 562, rx: 58, ry: 26 },
    ];
    const attrs = [
      { id: 'u-id', ent: 'users', name: '_id', pk: true, cx: 82, cy: 112, rx: 44, ry: 17 },
      { id: 'u-email', ent: 'users', name: 'email', uk: true, cx: 82, cy: 162, rx: 48, ry: 17 },
      { id: 'u-user', ent: 'users', name: 'username', uk: true, cx: 82, cy: 212, rx: 56, ry: 17 },
      { id: 'u-name', ent: 'users', name: 'name', cx: 250, cy: 96, rx: 46, ry: 17 },

      { id: 'sp-id', ent: 'skillposts', name: '_id', pk: true, cx: 645, cy: 86, rx: 42, ry: 16 },
      { id: 'sp-type', ent: 'skillposts', name: 'type', cx: 745, cy: 86, rx: 44, ry: 16 },
      { id: 'sp-title', ent: 'skillposts', name: 'title', cx: 845, cy: 86, rx: 44, ry: 16 },
      { id: 'sp-tlow', ent: 'skillposts', name: 'titleLower', derived: true, cx: 965, cy: 86, rx: 60, ry: 16 },
      { id: 'sp-cat', ent: 'skillposts', name: 'category', cx: 1015, cy: 136, rx: 54, ry: 16 },
      { id: 'sp-tags', ent: 'skillposts', name: 'tags', multi: true, cx: 1015, cy: 186, rx: 48, ry: 17 },
      { id: 'sp-desc', ent: 'skillposts', name: 'description', cx: 1015, cy: 236, rx: 62, ry: 16 },
      { id: 'sp-avail', ent: 'skillposts', name: 'availability', cx: 1015, cy: 286, rx: 62, ry: 16 },
      { id: 'sp-stat', ent: 'skillposts', name: 'status', cx: 900, cy: 286, rx: 46, ry: 16 },
      { id: 'sp-ca', ent: 'skillposts', name: 'createdAt', cx: 600, cy: 286, rx: 50, ry: 16 },
      { id: 'sp-ua', ent: 'skillposts', name: 'updatedAt', cx: 718, cy: 286, rx: 52, ry: 16 },

      { id: 'sr-id', ent: 'skillrequests', name: '_id', pk: true, cx: 1015, cy: 465, rx: 42, ry: 16 },
      { id: 'sr-pt', ent: 'skillrequests', name: 'postTitle', cx: 1015, cy: 515, rx: 54, ry: 16 },
      { id: 'sr-msg', ent: 'skillrequests', name: 'message', cx: 1015, cy: 565, rx: 54, ry: 16 },
      { id: 'sr-st', ent: 'skillrequests', name: 'status', cx: 1015, cy: 615, rx: 48, ry: 16 },
      { id: 'sr-ca', ent: 'skillrequests', name: 'createdAt', cx: 720, cy: 655, rx: 50, ry: 16 },
      { id: 'sr-ua', ent: 'skillrequests', name: 'updatedAt', cx: 848, cy: 655, rx: 52, ry: 16 },

      { id: 'ss-id', ent: 'skillsessions', name: '_id', pk: true, cx: 82, cy: 470, rx: 42, ry: 16 },
      { id: 'ss-ti', ent: 'skillsessions', name: 'title', cx: 82, cy: 520, rx: 44, ry: 16 },
      { id: 'ss-sa', ent: 'skillsessions', name: 'startAt', cx: 82, cy: 570, rx: 48, ry: 16 },
      { id: 'ss-ea', ent: 'skillsessions', name: 'endAt', cx: 82, cy: 620, rx: 46, ry: 16 },
      { id: 'ss-pl', ent: 'skillsessions', name: 'place', cx: 160, cy: 660, rx: 42, ry: 16 },
      { id: 'ss-no', ent: 'skillsessions', name: 'notes', cx: 255, cy: 660, rx: 42, ry: 16 },
      { id: 'ss-st', ent: 'skillsessions', name: 'status', cx: 350, cy: 660, rx: 44, ry: 16 },
      { id: 'ss-ca', ent: 'skillsessions', name: 'createdAt', cx: 455, cy: 660, rx: 50, ry: 16 },
      { id: 'ss-ua', ent: 'skillsessions', name: 'updatedAt', cx: 575, cy: 660, rx: 52, ry: 16 },
    ];
    const links = [
      { id: 'r1', fromId: 'users', toId: 'd-authors', points: [{ x: 315, y: 197 }, { x: 473, y: 197 }], card: '1', cx: 332, cy: 186 },
      { id: 'r2', fromId: 'd-authors', toId: 'skillposts', points: [{ x: 577, y: 197 }, { x: 735, y: 197 }], card: 'N', cx: 716, cy: 186, total: true },
      { id: 'r3', fromId: 'skillposts', toId: 'd-targets', points: [{ x: 805, y: 219 }, { x: 805, y: 354 }], card: '1', cx: 818, cy: 236 },
      { id: 'r4', fromId: 'd-targets', toId: 'skillrequests', points: [{ x: 805, y: 406 }, { x: 805, y: 540 }], card: 'N', cx: 818, cy: 528 },
      { id: 'r5', fromId: 'users', toId: 'd-sends', points: [{ x: 300, y: 219 }, { x: 495, y: 365 }], card: '1', cx: 324, cy: 236 },
      { id: 'r6', fromId: 'd-sends', toId: 'skillrequests', points: [{ x: 555, y: 395 }, { x: 745, y: 540 }], card: 'N', cx: 715, cy: 528, total: true },
      { id: 'r7', fromId: 'users', toId: 'd-creates', points: [{ x: 260, y: 219 }, { x: 260, y: 355 }], card: '1', cx: 273, cy: 236 },
      { id: 'r8', fromId: 'd-creates', toId: 'skillsessions', points: [{ x: 260, y: 405 }, { x: 260, y: 540 }], card: 'N', cx: 273, cy: 528, total: true },
      { id: 'r9', fromId: 'skillrequests', toId: 'd-schedules', points: [{ x: 735, y: 562 }, { x: 583, y: 562 }], card: '1', cx: 716, cy: 551 },
      { id: 'r10', fromId: 'd-schedules', toId: 'skillsessions', points: [{ x: 467, y: 562 }, { x: 335, y: 562 }], card: '1', cx: 352, cy: 551, total: true },
    ];
    figures.push(
      renderChenCanvas({
        id: '04-skill-share-chen-er',
        title: 'Figure 4: Skill Share Module — Chen ER Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        diamonds,
        attrs,
        links,
        notes: [{ x: 150, y: 238, text: 'All attrs: Fig. 3' }],
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 5: FIND TEAMMATES & PAST TEAMMATES CHEN ER
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users', x: 185, y: 185, w: 130, h: 44 },
      { id: 'teamposts', label: 'teamposts', x: 735, y: 185, w: 145, h: 44 },
      { id: 'teammembers', label: 'teammembers', x: 735, y: 525, w: 150, h: 44 },
      { id: 'team_history', label: 'team_history', x: 185, y: 525, w: 150, h: 44 },
    ];
    const diamonds = [
      { id: 'd-hosts', label: 'hosts', cx: 525, cy: 207, rx: 46, ry: 24 },
      { id: 'd-has', label: 'has', cx: 808, cy: 375, rx: 42, ry: 24 },
      { id: 'd-joins', label: 'joins', cx: 525, cy: 375, rx: 44, ry: 24 },
      { id: 'd-owns', label: 'owns', cx: 260, cy: 375, rx: 44, ry: 24 },
      { id: 'd-compacts', label: 'compacts', cx: 525, cy: 547, rx: 56, ry: 25 },
    ];
    const attrs = [
      // users compact
      { id: 'tu-id', ent: 'users', name: '_id', pk: true, cx: 82, cy: 130, rx: 42, ry: 16 },
      { id: 'tu-un', ent: 'users', name: 'username', uk: true, cx: 82, cy: 185, rx: 54, ry: 16 },
      { id: 'tu-nm', ent: 'users', name: 'name', cx: 250, cy: 105, rx: 44, ry: 16 },
      // teamposts compact
      { id: 'tp-id', ent: 'teamposts', name: '_id', pk: true, cx: 745, cy: 100, rx: 42, ry: 16 },
      { id: 'tp-ti', ent: 'teamposts', name: 'title', cx: 865, cy: 100, rx: 44, ry: 16 },
      { id: 'tp-ev', ent: 'teamposts', name: 'event_name', cx: 990, cy: 155, rx: 62, ry: 16 },
      { id: 'tp-st', ent: 'teamposts', name: 'status', cx: 990, cy: 225, rx: 46, ry: 16 },
      // teammembers (3 non-FK attrs)
      { id: 'tm-id', ent: 'teammembers', name: '_id', pk: true, cx: 1005, cy: 480, rx: 42, ry: 16 },
      { id: 'tm-st', ent: 'teammembers', name: 'status', cx: 1005, cy: 540, rx: 46, ry: 16 },
      { id: 'tm-ca', ent: 'teammembers', name: 'created_at', cx: 1005, cy: 600, rx: 56, ry: 16 },
      // team_history (5 non-FK attrs)
      { id: 'th-id', ent: 'team_history', name: '_id', pk: true, cx: 82, cy: 470, rx: 42, ry: 16 },
      { id: 'th-ti', ent: 'team_history', name: 'title', cx: 82, cy: 530, rx: 44, ry: 16 },
      { id: 'th-en', ent: 'team_history', name: 'eventName', cx: 82, cy: 590, rx: 58, ry: 16 },
      { id: 'th-ed', ent: 'team_history', name: 'eventDate', cx: 185, cy: 650, rx: 54, ry: 16 },
      { id: 'th-ca', ent: 'team_history', name: 'createdAt', cx: 335, cy: 650, rx: 52, ry: 16 },
    ];
    const links = [
      { id: 'ft1', fromId: 'users', toId: 'd-hosts', points: [{ x: 315, y: 207 }, { x: 479, y: 207 }], card: '1', cx: 332, cy: 195 },
      { id: 'ft2', fromId: 'd-hosts', toId: 'teamposts', points: [{ x: 571, y: 207 }, { x: 735, y: 207 }], card: 'N', cx: 716, cy: 195, total: true },
      { id: 'ft3', fromId: 'teamposts', toId: 'd-has', points: [{ x: 808, y: 229 }, { x: 808, y: 351 }], card: '1', cx: 822, cy: 250 },
      { id: 'ft4', fromId: 'd-has', toId: 'teammembers', points: [{ x: 808, y: 399 }, { x: 808, y: 525 }], card: 'N', cx: 822, cy: 512, total: true },
      { id: 'ft5', fromId: 'users', toId: 'd-joins', points: [{ x: 300, y: 229 }, { x: 495, y: 360 }], card: '1', cx: 324, cy: 248 },
      { id: 'ft6', fromId: 'd-joins', toId: 'teammembers', points: [{ x: 555, y: 390 }, { x: 745, y: 525 }], card: 'N', cx: 715, cy: 512, total: true },
      { id: 'ft7', fromId: 'users', toId: 'd-owns', points: [{ x: 260, y: 229 }, { x: 260, y: 351 }], card: 'M', cx: 274, cy: 250 },
      { id: 'ft8', fromId: 'd-owns', toId: 'team_history', points: [{ x: 260, y: 399 }, { x: 260, y: 525 }], card: 'N', cx: 274, cy: 512, total: true },
      { id: 'ft9', fromId: 'teamposts', toId: 'd-compacts', points: [{ x: 735, y: 229 }, { x: 555, y: 528 }], card: '1', cx: 700, cy: 258 },
      { id: 'ft10', fromId: 'd-compacts', toId: 'team_history', points: [{ x: 469, y: 547 }, { x: 335, y: 547 }], card: 'N', cx: 354, cy: 535 },
    ];
    figures.push(
      renderChenCanvas({
        id: '05-find-teammates-chen-er',
        title: 'Figure 5: Find Teammates & Past Teammates — Chen ER Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        diamonds,
        attrs,
        links,
        notes: [
          { x: 145, y: 248, text: 'All attrs: Fig. 3' },
          { x: 890, y: 255, text: 'All 25 attrs: Fig. 6' },
        ],
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 6: DEDICATED ATTRIBUTES — TEAMPOSTS (25 Non-FK Attributes)
  // =========================================================================
  {
    const entities = [{ id: 'teamposts', label: 'teamposts (All 25 Non-FK Attributes)', x: 400, y: 335, w: 300, h: 48 }];
    const attrs = [
      // Top row (8)
      { id: 'tp1', ent: 'teamposts', name: '_id', pk: true, cx: 80, cy: 90, rx: 40, ry: 16 },
      { id: 'tp2', ent: 'teamposts', name: 'title', cx: 185, cy: 90, rx: 42, ry: 16 },
      { id: 'tp3', ent: 'teamposts', name: 'titleLower', derived: true, cx: 305, cy: 90, rx: 56, ry: 16 },
      { id: 'tp4', ent: 'teamposts', name: 'tagline', cx: 430, cy: 90, rx: 48, ry: 16 },
      { id: 'tp5', ent: 'teamposts', name: 'category', cx: 550, cy: 90, rx: 52, ry: 16 },
      { id: 'tp6', ent: 'teamposts', name: 'status', cx: 665, cy: 90, rx: 44, ry: 16 },
      { id: 'tp7', ent: 'teamposts', name: 'team_size', cx: 785, cy: 90, rx: 54, ry: 16 },
      { id: 'tp8', ent: 'teamposts', name: 'apply_by', cx: 915, cy: 90, rx: 52, ry: 16 },
      // Second row (6)
      { id: 'tp9', ent: 'teamposts', name: 'event_name', cx: 105, cy: 175, rx: 60, ry: 16 },
      { id: 'tp10', ent: 'teamposts', name: 'eventNameLower', derived: true, cx: 280, cy: 175, rx: 80, ry: 16 },
      { id: 'tp11', ent: 'teamposts', name: 'event_date', cx: 455, cy: 175, rx: 58, ry: 16 },
      { id: 'tp12', ent: 'teamposts', name: 'event_location', cx: 630, cy: 175, rx: 68, ry: 16 },
      { id: 'tp13', ent: 'teamposts', name: 'event_mode', cx: 805, cy: 175, rx: 60, ry: 16 },
      { id: 'tp14', ent: 'teamposts', name: 'event_mode_note', cx: 985, cy: 175, rx: 78, ry: 16 },
      // Flanks (4)
      { id: 'tp15', ent: 'teamposts', name: 'description', cx: 140, cy: 295, rx: 58, ry: 16 },
      { id: 'tp16', ent: 'teamposts', name: 'progress_so_far', cx: 140, cy: 385, rx: 76, ry: 16 },
      { id: 'tp17', ent: 'teamposts', name: 'next_milestone', cx: 955, cy: 295, rx: 72, ry: 16 },
      { id: 'tp18', ent: 'teamposts', name: 'host_role', cx: 955, cy: 385, rx: 54, ry: 16 },
      // Lower row (5)
      { id: 'tp19', ent: 'teamposts', name: 'prize_pool', cx: 115, cy: 505, rx: 56, ry: 16 },
      { id: 'tp20', ent: 'teamposts', name: 'perks_note', cx: 260, cy: 505, rx: 58, ry: 16 },
      { id: 'tp21', ent: 'teamposts', name: 'project_link', cx: 415, cy: 505, rx: 60, ry: 16 },
      { id: 'tp22', ent: 'teamposts', name: 'created_at', cx: 570, cy: 505, rx: 56, ry: 16 },
      { id: 'tp23', ent: 'teamposts', name: 'updated_at', cx: 720, cy: 505, rx: 58, ry: 16 },
      // Multivalued + Composite roles
      { id: 'tp24', ent: 'teamposts', name: 'skills', multi: true, cx: 240, cy: 615, rx: 48, ry: 18 },
      { id: 'tp25', ent: 'teamposts', name: 'roles (composite)', multi: true, cx: 610, cy: 590, rx: 84, ry: 18 },
      { id: 'tp25a', ent: 'teamposts', parentAttr: 'tp25', name: 'roles.name', cx: 475, cy: 660, rx: 58, ry: 16 },
      { id: 'tp25b', ent: 'teamposts', parentAttr: 'tp25', name: 'roles.skills', multi: true, cx: 745, cy: 660, rx: 62, ry: 17 },
    ];
    figures.push(
      renderChenCanvas({
        id: '06-teamposts-attributes-chen-er',
        title: 'Figure 6: Dedicated Entity Attributes — teamposts (25 Non-FK Attributes)',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        attrs,
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 7: HOME FEED & NOTIFICATIONS CHEN ER
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users', x: 185, y: 315, w: 130, h: 44 },
      { id: 'posts', label: 'posts', x: 665, y: 120, w: 125, h: 44 },
      { id: 'suggestiondismissals', label: 'suggestiondismissals', x: 650, y: 315, w: 175, h: 44 },
      { id: 'notifications', label: 'notifications', x: 665, y: 515, w: 145, h: 44 },
    ];
    const diamonds = [
      { id: 'd-authors', label: 'authors', cx: 455, cy: 142, rx: 48, ry: 24 },
      { id: 'd-dismisses', label: 'dismisses', cx: 455, cy: 337, rx: 54, ry: 24 },
      { id: 'd-notifies', label: 'receives', cx: 455, cy: 537, rx: 50, ry: 24 },
      { id: 'd-poly', label: 'refers to', cx: 455, cy: 438, rx: 52, ry: 22, dashed: true },
    ];
    const attrs = [
      { id: 'hu-id', ent: 'users', name: '_id', pk: true, cx: 82, cy: 270, rx: 42, ry: 16 },
      { id: 'hu-nm', ent: 'users', name: 'name', cx: 82, cy: 335, rx: 44, ry: 16 },
      // posts (5 non-FK attrs)
      { id: 'p-id', ent: 'posts', name: '_id', pk: true, cx: 870, cy: 86, rx: 40, ry: 16 },
      { id: 'p-ty', ent: 'posts', name: 'type', cx: 985, cy: 86, rx: 42, ry: 16 },
      { id: 'p-ds', ent: 'posts', name: 'description', cx: 985, cy: 135, rx: 58, ry: 16 },
      { id: 'p-ca', ent: 'posts', name: 'createdAt', cx: 985, cy: 185, rx: 54, ry: 16 },
      { id: 'p-ua', ent: 'posts', name: 'updatedAt', cx: 860, cy: 210, rx: 56, ry: 16 },
      // suggestiondismissals (2 non-FK attrs)
      { id: 'sd-id', ent: 'suggestiondismissals', name: '_id', pk: true, cx: 970, cy: 300, rx: 40, ry: 16 },
      { id: 'sd-ca', ent: 'suggestiondismissals', name: 'created_at', cx: 970, cy: 355, rx: 56, ry: 16 },
      // notifications (9 non-FK attrs)
      { id: 'n-id', ent: 'notifications', name: '_id', pk: true, cx: 970, cy: 420, rx: 40, ry: 16 },
      { id: 'n-ty', ent: 'notifications', name: 'type', cx: 970, cy: 470, rx: 42, ry: 16 },
      { id: 'n-pr', ent: 'notifications', name: 'priority', cx: 970, cy: 520, rx: 48, ry: 16 },
      { id: 'n-tn', ent: 'notifications', name: 'tone', cx: 970, cy: 570, rx: 42, ry: 16 },
      { id: 'n-rt', ent: 'notifications', name: 'ref_type', cx: 970, cy: 620, rx: 50, ry: 16 },
      { id: 'n-pl', ent: 'notifications', name: 'payload', cx: 830, cy: 650, rx: 48, ry: 16 },
      { id: 'n-dk', ent: 'notifications', name: 'dedupe_key', cx: 700, cy: 650, rx: 60, ry: 16 },
      { id: 'n-ca', ent: 'notifications', name: 'created_at', cx: 565, cy: 650, rx: 54, ry: 16 },
      { id: 'n-ra', ent: 'notifications', name: 'read_at', cx: 445, cy: 650, rx: 46, ry: 16 },
    ];
    const links = [
      { id: 'hn1', fromId: 'users', toId: 'd-authors', points: [{ x: 250, y: 315 }, { x: 250, y: 142 }, { x: 407, y: 142 }], card: '1', cx: 264, cy: 296 },
      { id: 'hn2', fromId: 'd-authors', toId: 'posts', points: [{ x: 503, y: 142 }, { x: 665, y: 142 }], card: 'N', cx: 646, cy: 130, total: true },
      { id: 'hn3', fromId: 'users', toId: 'd-dismisses', points: [{ x: 315, y: 337 }, { x: 401, y: 337 }], card: '1', cx: 332, cy: 325 },
      { id: 'hn4', fromId: 'd-dismisses', toId: 'suggestiondismissals', points: [{ x: 509, y: 337 }, { x: 650, y: 337 }], card: 'N', cx: 632, cy: 325, total: true },
      { id: 'hn5', fromId: 'users', toId: 'd-notifies', points: [{ x: 250, y: 359 }, { x: 250, y: 537 }, { x: 405, y: 537 }], card: '1', cx: 264, cy: 380 },
      { id: 'hn6', fromId: 'd-notifies', toId: 'notifications', points: [{ x: 505, y: 537 }, { x: 665, y: 537 }], card: 'N', cx: 646, cy: 525, total: true },
      { id: 'hn7', fromId: 'notifications', toId: 'd-poly', points: [{ x: 685, y: 515 }, { x: 507, y: 438 }], card: 'N', cx: 645, cy: 482, dashed: true },
      { id: 'hn8', fromId: 'd-poly', toId: 'users', points: [{ x: 403, y: 438 }, { x: 295, y: 359 }], card: '1', cx: 325, cy: 404, dashed: true },
    ];
    figures.push(
      renderChenCanvas({
        id: '07-home-notifications-chen-er',
        title: 'Figure 7: Home Feed & Notifications — Chen ER Diagram',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        diamonds,
        attrs,
        links,
        notes: [
          { x: 175, y: 382, text: 'All attrs: Fig. 3' },
          { x: 45, y: 695, text: 'Polymorphic ref_id targets: team_post (teamposts), skill_post (skillposts), skill_request (skillrequests), skill_session (skillsessions), profile (users).' },
        ],
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 8A: CAMPUS COPILOT USER DATA — PART 1 (Conversations, Messages, Proposals)
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users', x: 160, y: 300, w: 130, h: 44 },
      { id: 'copilot_conversations', label: 'copilot_conversations', x: 530, y: 155, w: 185, h: 44 },
      { id: 'copilot_messages', label: 'copilot_messages', x: 530, y: 390, w: 165, h: 44 },
      { id: 'copilot_proposals', label: 'copilot_proposals', x: 165, y: 540, w: 170, h: 44 },
    ];
    const diamonds = [
      { id: 'd-owns', label: 'owns', cx: 390, cy: 177, rx: 44, ry: 22 },
      { id: 'd-contains', label: 'contains', cx: 612, cy: 288, rx: 52, ry: 23 },
      { id: 'd-proposes', label: 'receives', cx: 225, cy: 430, rx: 48, ry: 22 },
    ];
    const attrs = [
      { id: 'cu-id', ent: 'users', name: '_id', pk: true, cx: 70, cy: 255, rx: 40, ry: 16 },
      { id: 'cu-un', ent: 'users', name: 'username', uk: true, cx: 70, cy: 325, rx: 52, ry: 16 },
      // conversations (8 non-FK attrs)
      { id: 'cc-id', ent: 'copilot_conversations', name: '_id', pk: true, cx: 470, cy: 86, rx: 40, ry: 16 },
      { id: 'cc-ti', ent: 'copilot_conversations', name: 'title', cx: 575, cy: 86, rx: 42, ry: 16 },
      { id: 'cc-pn', ent: 'copilot_conversations', name: 'pinned', cx: 680, cy: 86, rx: 46, ry: 16 },
      { id: 'cc-ct', ent: 'copilot_conversations', name: 'category', cx: 800, cy: 86, rx: 52, ry: 16 },
      { id: 'cc-mc', ent: 'copilot_conversations', name: 'messageCount', derived: true, cx: 840, cy: 145, rx: 70, ry: 16 },
      { id: 'cc-lm', ent: 'copilot_conversations', name: 'lastMessageAt', cx: 840, cy: 195, rx: 72, ry: 16 },
      { id: 'cc-ca', ent: 'copilot_conversations', name: 'createdAt', cx: 840, cy: 245, rx: 52, ry: 16 },
      { id: 'cc-ua', ent: 'copilot_conversations', name: 'updatedAt', cx: 745, cy: 288, rx: 54, ry: 16 },
      // messages (7 non-FK attrs)
      { id: 'cm-id', ent: 'copilot_messages', name: '_id', pk: true, cx: 845, cy: 345, rx: 40, ry: 16 },
      { id: 'cm-rl', ent: 'copilot_messages', name: 'role', cx: 845, cy: 395, rx: 40, ry: 16 },
      { id: 'cm-tx', ent: 'copilot_messages', name: 'text', cx: 845, cy: 445, rx: 40, ry: 16 },
      { id: 'cm-ty', ent: 'copilot_messages', name: 'type', cx: 845, cy: 495, rx: 42, ry: 16 },
      { id: 'cm-ca', ent: 'copilot_messages', name: 'createdAt', cx: 845, cy: 545, rx: 52, ry: 16 },
      { id: 'cm-rc', ent: 'copilot_messages', name: 'refineChips', multi: true, cx: 680, cy: 545, rx: 62, ry: 17 },
      { id: 'cm-it', ent: 'copilot_messages', name: 'items (composite)', multi: true, cx: 500, cy: 545, rx: 82, ry: 17 },
      // proposals (9 non-FK attrs)
      { id: 'cp-id', ent: 'copilot_proposals', name: '_id', pk: true, cx: 70, cy: 475, rx: 40, ry: 16 },
      { id: 'cp-st', ent: 'copilot_proposals', name: 'status', cx: 70, cy: 530, rx: 44, ry: 16 },
      { id: 'cp-cf', ent: 'copilot_proposals', name: 'createdFrom', cx: 80, cy: 585, rx: 60, ry: 16 },
      { id: 'cp-ea', ent: 'copilot_proposals', name: 'expiresAt', cx: 95, cy: 650, rx: 52, ry: 16 },
      { id: 'cp-bf', ent: 'copilot_proposals', name: 'before', cx: 210, cy: 650, rx: 46, ry: 16 },
      { id: 'cp-af', ent: 'copilot_proposals', name: 'after', cx: 315, cy: 650, rx: 42, ry: 16 },
      { id: 'cp-pu', ent: 'copilot_proposals', name: 'profileUpdatedAt', cx: 465, cy: 650, rx: 78, ry: 16 },
      { id: 'cp-ca', ent: 'copilot_proposals', name: 'createdAt', cx: 615, cy: 650, rx: 52, ry: 16 },
      { id: 'cp-ua', ent: 'copilot_proposals', name: 'updatedAt', cx: 735, cy: 650, rx: 54, ry: 16 },
    ];
    const links = [
      { id: 'c1', fromId: 'users', toId: 'd-owns', points: [{ x: 225, y: 300 }, { x: 225, y: 177 }, { x: 346, y: 177 }], card: '1', cx: 238, cy: 282 },
      { id: 'c2', fromId: 'd-owns', toId: 'copilot_conversations', points: [{ x: 434, y: 177 }, { x: 530, y: 177 }], card: 'N', cx: 514, cy: 165, total: true },
      { id: 'c3', fromId: 'copilot_conversations', toId: 'd-contains', points: [{ x: 612, y: 199 }, { x: 612, y: 265 }], card: '1', cx: 625, cy: 218 },
      { id: 'c4', fromId: 'd-contains', toId: 'copilot_messages', points: [{ x: 612, y: 311 }, { x: 612, y: 390 }], card: 'N', cx: 625, cy: 376, total: true },
      { id: 'c5', fromId: 'users', toId: 'd-proposes', points: [{ x: 225, y: 344 }, { x: 225, y: 408 }], card: '1', cx: 238, cy: 364 },
      { id: 'c6', fromId: 'd-proposes', toId: 'copilot_proposals', points: [{ x: 225, y: 452 }, { x: 225, y: 540 }], card: 'N', cx: 238, cy: 526, total: true },
    ];
    figures.push(
      renderChenCanvas({
        id: '08-copilot-user-1-chen-er',
        title: 'Figure 8: Campus Copilot User Data (Part 1: Threads, Messages, Proposals) — Chen ER',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        diamonds,
        attrs,
        links,
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 9: CAMPUS COPILOT USER DATA — PART 2 (Strikes, Usages, Caches, Dismissals)
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users', x: 495, y: 315, w: 130, h: 44 },
      { id: 'copilot_strikes', label: 'copilot_strikes', x: 145, y: 145, w: 150, h: 44 },
      { id: 'copilot_usages', label: 'copilot_usages', x: 805, y: 145, w: 150, h: 44 },
      { id: 'copilot_suggestion_caches', label: 'copilot_suggestion_caches', x: 130, y: 515, w: 205, h: 44 },
      { id: 'copilot_suggestion_dismissals', label: 'copilot_suggestion_dismissals', x: 785, y: 515, w: 225, h: 44 },
    ];
    const diamonds = [
      { id: 'd-st', label: 'tracks', cx: 380, cy: 235, rx: 44, ry: 22 },
      { id: 'd-us', label: 'meters', cx: 745, cy: 235, rx: 46, ry: 22 },
      { id: 'd-ca', label: 'caches', cx: 380, cy: 435, rx: 46, ry: 22 },
      { id: 'd-di', label: 'dismisses', cx: 745, cy: 435, rx: 52, ry: 22 },
    ];
    const attrs = [
      { id: 'cu2-id', ent: 'users', name: '_id', pk: true, cx: 560, cy: 248, rx: 40, ry: 16 },
      // strikes (10 non-FK attrs)
      { id: 'cs-id', ent: 'copilot_strikes', name: '_id', pk: true, cx: 70, cy: 90, rx: 40, ry: 15 },
      { id: 'cs-ct', ent: 'copilot_strikes', name: 'count', cx: 165, cy: 90, rx: 42, ry: 15 },
      { id: 'cs-ws', ent: 'copilot_strikes', name: 'windowStart', cx: 285, cy: 90, rx: 60, ry: 15 },
      { id: 'cs-lu', ent: 'copilot_strikes', name: 'lockedUntil', cx: 420, cy: 90, rx: 58, ry: 15 },
      { id: 'cs-lc', ent: 'copilot_strikes', name: 'lockoutCount24h', cx: 95, cy: 235, rx: 68, ry: 15 },
      { id: 'cs-ll', ent: 'copilot_strikes', name: 'lastLockoutAt', cx: 245, cy: 235, rx: 62, ry: 15 },
      { id: 'cs-ev', ent: 'copilot_strikes', name: 'events', multi: true, cx: 100, cy: 290, rx: 48, ry: 17 },
      { id: 'cs-ea', ent: 'copilot_strikes', name: 'expiresAt', cx: 225, cy: 290, rx: 52, ry: 15 },
      // usages (7 non-FK attrs)
      { id: 'cu-dy', ent: 'copilot_usages', name: 'day', uk: true, cx: 770, cy: 90, rx: 40, ry: 15 },
      { id: 'cu-cc', ent: 'copilot_usages', name: 'chatCount', cx: 880, cy: 90, rx: 54, ry: 15 },
      { id: 'cu-rc', ent: 'copilot_usages', name: 'refreshCount', cx: 1005, cy: 90, rx: 62, ry: 15 },
      { id: 'cu-ea', ent: 'copilot_usages', name: 'expiresAt', cx: 1015, cy: 160, rx: 52, ry: 15 },
      { id: 'cu-ca', ent: 'copilot_usages', name: 'createdAt', cx: 1015, cy: 215, rx: 52, ry: 15 },
      { id: 'cu-ua', ent: 'copilot_usages', name: 'updatedAt', cx: 1015, cy: 270, rx: 54, ry: 15 },
      // caches (5 non-FK attrs)
      { id: 'sc-id', ent: 'copilot_suggestion_caches', name: '_id', pk: true, cx: 80, cy: 465, rx: 40, ry: 15 },
      { id: 'sc-it', ent: 'copilot_suggestion_caches', name: 'items', multi: true, cx: 85, cy: 615, rx: 44, ry: 17 },
      { id: 'sc-ea', ent: 'copilot_suggestion_caches', name: 'expiresAt', cx: 205, cy: 615, rx: 52, ry: 15 },
      { id: 'sc-ca', ent: 'copilot_suggestion_caches', name: 'createdAt', cx: 330, cy: 615, rx: 52, ry: 15 },
      { id: 'sc-ua', ent: 'copilot_suggestion_caches', name: 'updatedAt', cx: 455, cy: 615, rx: 54, ry: 15 },
      // dismissals (3 non-FK attrs)
      { id: 'sd2-id', ent: 'copilot_suggestion_dismissals', name: '_id', pk: true, cx: 790, cy: 615, rx: 40, ry: 15 },
      { id: 'sd2-ik', ent: 'copilot_suggestion_dismissals', name: 'itemKind', cx: 905, cy: 615, rx: 50, ry: 15 },
      { id: 'sd2-ca', ent: 'copilot_suggestion_dismissals', name: 'createdAt', cx: 1025, cy: 615, rx: 52, ry: 15 },
    ];
    const links = [
      { id: 'cp1', fromId: 'users', toId: 'd-st', points: [{ x: 495, y: 315 }, { x: 405, y: 250 }], card: '1', cx: 482, cy: 298 },
      { id: 'cp2', fromId: 'd-st', toId: 'copilot_strikes', points: [{ x: 355, y: 220 }, { x: 265, y: 189 }], card: '1', cx: 295, cy: 196, total: true },
      { id: 'cp3', fromId: 'users', toId: 'd-us', points: [{ x: 625, y: 315 }, { x: 720, y: 250 }], card: '1', cx: 638, cy: 298 },
      { id: 'cp4', fromId: 'd-us', toId: 'copilot_usages', points: [{ x: 770, y: 220 }, { x: 855, y: 189 }], card: 'N', cx: 830, cy: 196, total: true },
      { id: 'cp5', fromId: 'users', toId: 'd-ca', points: [{ x: 495, y: 359 }, { x: 405, y: 420 }], card: '1', cx: 482, cy: 378 },
      { id: 'cp6', fromId: 'd-ca', toId: 'copilot_suggestion_caches', points: [{ x: 355, y: 450 }, { x: 265, y: 515 }], card: '1', cx: 295, cy: 500, total: true },
      { id: 'cp7', fromId: 'users', toId: 'd-di', points: [{ x: 625, y: 359 }, { x: 720, y: 420 }], card: '1', cx: 638, cy: 378 },
      { id: 'cp8', fromId: 'd-di', toId: 'copilot_suggestion_dismissals', points: [{ x: 770, y: 450 }, { x: 865, y: 515 }], card: 'N', cx: 840, cy: 500, total: true },
    ];
    figures.push(
      renderChenCanvas({
        id: '09-copilot-user-2-chen-er',
        title: 'Figure 9: Campus Copilot User Data (Part 2: Strikes, Usages, Caches, Dismissals) — Chen ER',
        containers: [{ x: 16, y: 42, w: 1091, h: 676, label: 'Main Database: campus_connect', fill: P.bg, stroke: P.borderStrong }],
        entities,
        diamonds,
        attrs,
        links,
        notes: [{ x: 525, y: 690, text: 'copilot_suggestion_dismissals.itemId is polymorphic (skill_post, team_post, person).' }],
        P,
      })
    );
  }

  // =========================================================================
  // FIGURE 10: COPILOT AGENT DEFINITION DATABASE CHEN ER
  // =========================================================================
  {
    const entities = [
      { id: 'users', label: 'users (admin)', x: 55, y: 310, w: 135, h: 44 },
      { id: 'agent_config_versions', label: 'agent_config_versions', x: 440, y: 155, w: 185, h: 44 },
      { id: 'agent_knowledge_entries', label: 'agent_knowledge_entries', x: 800, y: 155, w: 200, h: 44 },
      { id: 'agent_chips_and_trends', label: 'agent_chips_and_trends', x: 440, y: 485, w: 195, h: 44 },
      { id: 'agent_audit_log', label: 'agent_audit_log', x: 805, y: 485, w: 165, h: 44 },
    ];
    const diamonds = [
      { id: 'd-upd', label: 'updatedBy', cx: 295, cy: 177, rx: 52, ry: 22, dashed: true },
      { id: 'd-adm', label: 'adminId', cx: 295, cy: 507, rx: 48, ry: 22, dashed: true },
      { id: 'd-kn', label: 'defines', cx: 710, cy: 177, rx: 46, ry: 22 },
      { id: 'd-ct', label: 'configures', cx: 535, cy: 335, rx: 54, ry: 23 },
      { id: 'd-au', label: 'audits', cx: 710, cy: 507, rx: 44, ry: 22 },
    ];
    const attrs = [
      { id: 'au-id', ent: 'users', name: '_id', pk: true, cx: 65, cy: 245, rx: 40, ry: 16 },
      // config versions
      { id: 'ac-id', ent: 'agent_config_versions', name: '_id', pk: true, cx: 405, cy: 86, rx: 40, ry: 15 },
      { id: 'ac-vr', ent: 'agent_config_versions', name: 'version', uk: true, cx: 505, cy: 86, rx: 48, ry: 15 },
      { id: 'ac-st', ent: 'agent_config_versions', name: 'status', cx: 610, cy: 86, rx: 44, ry: 15 },
      { id: 'ac-pr', ent: 'agent_config_versions', name: 'persona', cx: 405, cy: 245, rx: 48, ry: 15 },
      { id: 'ac-ts', ent: 'agent_config_versions', name: 'taskAndScope', cx: 420, cy: 290, rx: 64, ry: 15 },
      { id: 'ac-pa', ent: 'agent_config_versions', name: 'publishedAt', cx: 675, cy: 245, rx: 58, ry: 15 },
      // knowledge entries
      { id: 'ak-id', ent: 'agent_knowledge_entries', name: '_id', pk: true, cx: 790, cy: 86, rx: 40, ry: 15 },
      { id: 'ak-ei', ent: 'agent_knowledge_entries', name: 'entryId', uk: true, cx: 895, cy: 86, rx: 46, ry: 15 },
      { id: 'ak-ti', ent: 'agent_knowledge_entries', name: 'title', cx: 1000, cy: 86, rx: 42, ry: 15 },
      { id: 'ak-tr', ent: 'agent_knowledge_entries', name: 'triggers', multi: true, cx: 1020, cy: 245, rx: 50, ry: 17 },
      { id: 'ak-an', ent: 'agent_knowledge_entries', name: 'answer', cx: 880, cy: 245, rx: 46, ry: 15 },
      // chips and trends
      { id: 'ct-id', ent: 'agent_chips_and_trends', name: '_id', pk: true, cx: 390, cy: 590, rx: 40, ry: 15 },
      { id: 'ct-sc', ent: 'agent_chips_and_trends', name: 'starterChips', multi: true, cx: 515, cy: 590, rx: 64, ry: 17 },
      { id: 'ct-tt', ent: 'agent_chips_and_trends', name: 'trendingTopics', multi: true, cx: 665, cy: 590, rx: 72, ry: 17 },
      { id: 'ct-sw', ent: 'agent_chips_and_trends', name: 'suggestionWeights', cx: 495, cy: 655, rx: 80, ry: 16 },
      { id: 'ct-ft', ent: 'agent_chips_and_trends', name: 'featured', multi: true, cx: 665, cy: 655, rx: 52, ry: 17 },
      // audit log
      { id: 'al-id', ent: 'agent_audit_log', name: '_id', pk: true, cx: 830, cy: 410, rx: 40, ry: 15 },
      { id: 'al-ac', ent: 'agent_audit_log', name: 'action', cx: 950, cy: 410, rx: 44, ry: 15 },
      { id: 'al-sm', ent: 'agent_audit_log', name: 'summary', cx: 1015, cy: 555, rx: 52, ry: 15 },
      { id: 'al-ca', ent: 'agent_audit_log', name: 'createdAt', cx: 885, cy: 590, rx: 52, ry: 15 },
    ];
    const links = [
      { id: 'ag1', fromId: 'users', toId: 'd-upd', points: [{ x: 125, y: 310 }, { x: 125, y: 177 }, { x: 243, y: 177 }], card: '1', cx: 140, cy: 290, dashed: true },
      { id: 'ag2', fromId: 'd-upd', toId: 'agent_config_versions', points: [{ x: 347, y: 177 }, { x: 440, y: 177 }], card: 'N', cx: 422, cy: 165, dashed: true },
      { id: 'ag3', fromId: 'users', toId: 'd-adm', points: [{ x: 125, y: 354 }, { x: 125, y: 507 }, { x: 247, y: 507 }], card: '1', cx: 140, cy: 374, dashed: true },
      { id: 'ag4', fromId: 'd-adm', toId: 'agent_audit_log', points: [{ x: 343, y: 507 }, { x: 415, y: 507 }], card: 'N', cx: 365, cy: 495, dashed: true },
      { id: 'ag5', fromId: 'agent_config_versions', toId: 'd-kn', points: [{ x: 625, y: 177 }, { x: 664, y: 177 }], card: '1', cx: 642, cy: 165 },
      { id: 'ag6', fromId: 'd-kn', toId: 'agent_knowledge_entries', points: [{ x: 756, y: 177 }, { x: 800, y: 177 }], card: 'N', cx: 782, cy: 165, total: true },
      { id: 'ag7', fromId: 'agent_config_versions', toId: 'd-ct', points: [{ x: 535, y: 199 }, { x: 535, y: 312 }], card: '1', cx: 548, cy: 218 },
      { id: 'ag8', fromId: 'd-ct', toId: 'agent_chips_and_trends', points: [{ x: 535, y: 358 }, { x: 535, y: 485 }], card: '1', cx: 548, cy: 470, total: true },
      { id: 'ag9', fromId: 'agent_chips_and_trends', toId: 'd-au', points: [{ x: 635, y: 507 }, { x: 666, y: 507 }], card: '1', cx: 648, cy: 495 },
      { id: 'ag10', fromId: 'd-au', toId: 'agent_audit_log', points: [{ x: 754, y: 507 }, { x: 805, y: 507 }], card: 'N', cx: 786, cy: 495, total: true },
    ];
    figures.push(
      renderChenCanvas({
        id: '10-copilot-agent-chen-er',
        title: 'Figure 10: Copilot Agent Definition Database — Chen ER Diagram',
        containers: [
          { x: 16, y: 42, w: 205, h: 676, label: 'Main DB: campus_connect', fill: P.bg, stroke: P.borderStrong },
          { x: 235, y: 42, w: 872, h: 676, label: 'Agent Database: campus_connect_agent', fill: P.skyTint, stroke: P.teal },
        ],
        entities,
        diamonds,
        attrs,
        links,
        notes: [{ x: 26, y: 695, text: 'Cross-DB logical refs only' }],
        P,
      })
    );
  }

  return figures;
}
