/**
 * Scripted inline SVG diagram generator for the Campus Connect Project Report.
 * Every label is derived from the audited codebase and rendered in high-contrast
 * Campus Atlas colors (#16766D teal, #174C49 ink, #EDF6F8 sky, #E3F1E7 mint).
 */

const C = {
  teal: '#16766d',
  tealDark: '#115f58',
  ink: '#174c49',
  muted: '#475569',
  bg: '#ffffff',
  cream: '#fafbf5',
  sky: '#edf6f8',
  mint: '#e3f1e7',
  amberBg: '#fff4e5',
  amberStroke: '#b67a28',
  border: '#7a9692',
  lightBorder: '#cbd5e1',
};

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function box(x, y, w, h, title, sub = '', fill = C.sky, stroke = C.teal) {
  const ty = sub ? y + h / 2 - 6 : y + h / 2 + 4;
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
    <text x="${x + w / 2}" y="${ty}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.ink}">${esc(title)}</text>
    ${sub ? `<text x="${x + w / 2}" y="${ty + 15}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="${C.muted}">${esc(sub)}</text>` : ''}
  `;
}

function arrow(x1, y1, x2, y2, label = '', dashed = false) {
  const dash = dashed ? ' stroke-dasharray="5,4"' : '';
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 - 5;
  return `
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.ink}" stroke-width="1.4" marker-end="url(#arr)"${dash}/>
    ${label ? `<rect x="${mx - label.length * 3.1 - 4}" y="${my - 10}" width="${label.length * 6.2 + 8}" height="14" rx="3" fill="#ffffff" fill-opacity="0.9"/><text x="${mx}" y="${my}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" fill="${C.ink}">${esc(label)}</text>` : ''}
  `;
}

function svgWrap(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px;height:auto;display:block;margin:8px auto;">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="${C.ink}"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff" rx="6"/>
  ${body}
</svg>`;
}

function sequenceDiagram(actors, steps, width = 760) {
  const colW = width / actors.length;
  const topY = 20;
  const boxH = 42;
  const rowH = 46;
  const height = topY + boxH + steps.length * rowH + 45;
  let out = '';

  actors.forEach((a, i) => {
    const cx = colW * i + colW / 2;
    out += box(cx - 64, topY, 128, boxH, a.name, a.sub || '', C.sky, C.teal);
    out += `<line x1="${cx}" y1="${topY + boxH}" x2="${cx}" y2="${height - 25}" stroke="${C.border}" stroke-width="1.2" stroke-dasharray="4,4"/>`;
  });

  steps.forEach((s, idx) => {
    const y = topY + boxH + 30 + idx * rowH;
    const x1 = colW * s.from + colW / 2;
    const x2 = colW * s.to + colW / 2;
    if (s.from === s.to) {
      out += `<path d="M ${x1} ${y - 8} L ${x1 + 42} ${y - 8} L ${x1 + 42} ${y + 12} L ${x1 + 4} ${y + 12}" fill="none" stroke="${C.ink}" stroke-width="1.4" marker-end="url(#arr)"/>`;
      out += `<text x="${x1 + 48}" y="${y + 5}" font-family="Arial, sans-serif" font-size="10" fill="${C.ink}">${esc(s.label)}</text>`;
    } else {
      out += arrow(x1, y, x2, y, s.label, Boolean(s.dashed));
    }
  });

  return svgWrap(width, height, out);
}

export function getDiagrams() {
  const fig1_architecture = svgWrap(760, 390, `
    <rect x="16" y="16" width="190" height="358" rx="10" fill="${C.cream}" stroke="${C.lightBorder}" stroke-width="1.5"/>
    <text x="111" y="38" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.tealDark}">Client Tier (Browser)</text>
    ${box(32, 56, 158, 56, 'React 18 + Vite', '22 Pages, Router v6', C.sky, C.teal)}
    ${box(32, 130, 158, 56, 'Hooks & Context', 'AuthContext, Feature Hooks', C.sky, C.teal)}
    ${box(32, 204, 158, 56, 'API Client Layer', 'credentials: include, Fetch', C.sky, C.teal)}
    ${box(32, 278, 158, 66, 'Campus Atlas UI', 'tokens.css, Dialog, TagInput', C.mint, C.teal)}

    <rect x="245" y="16" width="245" height="358" rx="10" fill="${C.cream}" stroke="${C.lightBorder}" stroke-width="1.5"/>
    <text x="367" y="38" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.tealDark}">Application Tier (Node + Express)</text>
    ${box(263, 56, 209, 54, 'Security & Rate Middleware', 'CORS, Helmet, JWT, RateLimit', C.sky, C.teal)}
    ${box(263, 128, 209, 54, '13 Express Route Modules', '85 REST Endpoints (/api/*)', C.sky, C.teal)}
    ${box(263, 200, 209, 56, 'Domain Controllers', 'Auth, Skills, Teams, Profile, Search', C.sky, C.teal)}
    ${box(263, 274, 209, 70, 'Copilot & Retention Services', 'Fast Path, Guard, Tools, Cascades', C.mint, C.teal)}

    <rect x="530" y="16" width="214" height="358" rx="10" fill="${C.cream}" stroke="${C.lightBorder}" stroke-width="1.5"/>
    <text x="637" y="38" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.tealDark}">Data &amp; External Services</text>
    ${box(548, 58, 178, 64, 'Main MongoDB', 'campus_connect (19 models)', C.mint, C.teal)}
    ${box(548, 140, 178, 64, 'Agent MongoDB', 'campus_connect_agent (Config)', C.mint, C.teal)}
    ${box(548, 222, 178, 58, 'Google OAuth 2.0', 'PKCE + ID Token Verify', C.amberBg, C.amberStroke)}
    ${box(548, 298, 178, 58, 'Google Gemini API', '@google/genai Tool Calling', C.amberBg, C.amberStroke)}

    ${arrow(190, 232, 263, 155, 'HTTPS / Vite Proxy')}
    ${arrow(472, 228, 548, 90, 'Mongoose')}
    ${arrow(472, 295, 548, 172, 'useDb / Agent URI')}
    ${arrow(472, 238, 548, 254, 'OAuth PKCE', true)}
    ${arrow(472, 320, 548, 326, 'JSON Schema', true)}
  `);

  const fig2_sitemap = svgWrap(760, 400, `
    ${box(300, 16, 160, 44, 'App Router (App.jsx)', 'AuthProvider + Layout', C.teal, C.tealDark)}
    <text x="380" y="38" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="700" fill="#ffffff">App Router (App.jsx)</text>

    ${box(24, 95, 195, 128, 'Public & Onboarding', '/login, /register, /about', C.amberBg, C.amberStroke)}
    <text x="121" y="176" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="${C.ink}">/terms, /privacy</text>
    <text x="121" y="194" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="${C.ink}">/choose-id (Protected)</text>

    ${box(245, 95, 290, 192, 'Authenticated Workspace (ProtectedRoute)', 'Primary & Secondary Routes', C.sky, C.teal)}
    <text x="390" y="152" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="${C.ink}">/ (Home Feed)  |  /search (Search &amp; Suggestions)</text>
    <text x="390" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="${C.ink}">/skills, /skills/new, /skills/mine, /skills/:id</text>
    <text x="390" y="196" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="${C.ink}">/find-teammates, /find-teammates/new, /:id</text>
    <text x="390" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="${C.ink}">/sessions (Upcoming &amp; Past Teammates)</text>
    <text x="390" y="240" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="${C.ink}">/notifications  |  /copilot/history</text>
    <text x="390" y="262" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="${C.ink}">/profile, /profile/edit, /profile/:id, /u/:username</text>

    ${box(560, 95, 176, 92, 'Admin Route', '/admin (role: admin)', C.mint, C.teal)}
    <text x="648" y="164" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="${C.ink}">Copilot Config &amp; Trends</text>

    ${box(560, 215, 176, 72, 'Fallback', '* -> NotFoundPage (404)', C.cream, C.border)}

    ${arrow(340, 60, 121, 95)}
    ${arrow(380, 60, 390, 95)}
    ${arrow(430, 60, 648, 95)}
  `);

  const fig3_er_full = svgWrap(760, 440, `
    <rect x="14" y="14" width="520" height="412" rx="8" fill="${C.cream}" stroke="${C.lightBorder}" stroke-width="1.5"/>
    <text x="274" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.tealDark}">Primary Database (campus_connect)</text>

    ${box(28, 50, 148, 52, 'User', 'email, username, role', C.mint, C.teal)}
    ${box(28, 120, 148, 48, 'Session', 'refreshTokenHash, TTL', C.sky, C.teal)}
    ${box(28, 184, 148, 48, 'OAuthAttempt', 'stateHash, pkce, TTL', C.sky, C.teal)}
    ${box(28, 248, 148, 48, 'Notification', 'user_id, priority, TTL 60d', C.sky, C.teal)}
    ${box(28, 312, 148, 48, 'Post &amp; Dismissal', 'Home feed + 90d TTL', C.sky, C.teal)}

    ${box(200, 50, 152, 52, 'SkillPost', 'authorId, type, status', C.mint, C.teal)}
    ${box(200, 120, 152, 52, 'SkillRequest', 'postId, fromId, toId', C.sky, C.teal)}
    ${box(200, 190, 152, 52, 'SkillSession', 'requestId, startAt, endAt', C.sky, C.teal)}

    ${box(200, 268, 152, 52, 'TeamPost', 'host_id, roles, apply_by', C.mint, C.teal)}
    ${box(200, 338, 152, 52, 'TeamMember', 'post_id, user_id, status', C.sky, C.teal)}

    ${box(376, 50, 144, 52, 'TeamHistory', 'ownerId, teammateIds[]', C.sky, C.teal)}
    ${box(376, 120, 144, 52, 'CopilotConversation', 'ownerId, pinned, title', C.mint, C.teal)}
    ${box(376, 190, 144, 52, 'CopilotMessage', 'conversationId, items[]', C.sky, C.teal)}
    ${box(376, 260, 144, 52, 'CopilotProposal', 'ownerId, patch, TTL 7d', C.sky, C.teal)}
    ${box(376, 330, 144, 72, 'CopilotUsage / Strike / Cache', 'TTLs: 6h / 24h / 48h+', C.sky, C.teal)}

    <rect x="550" y="14" width="196" height="412" rx="8" fill="${C.amberBg}" stroke="${C.amberStroke}" stroke-width="1.5"/>
    <text x="648" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.ink}">Agent Database</text>
    <text x="648" y="50" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="${C.muted}">(campus_connect_agent)</text>
    ${box(568, 72, 160, 74, 'CopilotAgentConfig', 'version, status, persona, rules', '#ffffff', C.amberStroke)}
    ${box(568, 168, 160, 74, 'Knowledge &amp; Chips', 'Embedded entries &amp; starter chips', '#ffffff', C.amberStroke)}
    ${box(568, 264, 160, 64, 'Audit &amp; Rollback', 'publishedBy, changelog, history', '#ffffff', C.amberStroke)}

    ${arrow(102, 102, 102, 120)}
    ${arrow(176, 76, 200, 76)}
    ${arrow(276, 102, 276, 120)}
    ${arrow(276, 172, 276, 190)}
    ${arrow(276, 320, 276, 338)}
    ${arrow(448, 172, 448, 190)}
  `);

  const fig4_use_case = svgWrap(760, 360, `
    <rect x="170" y="16" width="420" height="328" rx="10" fill="${C.cream}" stroke="${C.teal}" stroke-width="1.6"/>
    <text x="380" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="${C.tealDark}">Campus Connect System Boundary</text>

    ${box(24, 70, 110, 48, 'Student', 'Primary Actor', C.mint, C.teal)}
    ${box(24, 190, 110, 48, 'Faculty', 'Campus Actor', C.sky, C.teal)}
    ${box(626, 130, 110, 48, 'Admin', 'Governance Actor', C.amberBg, C.amberStroke)}

    ${box(210, 52, 160, 40, 'Authenticate &amp; Choose ID', 'Email / Google PKCE', '#ffffff', C.teal)}
    ${box(395, 52, 170, 40, 'Manage Public Profile', 'Bio, Skills, Avatar', '#ffffff', C.teal)}
    ${box(210, 108, 160, 40, 'Skill Share &amp; Sessions', 'Post, Connect, Schedule', '#ffffff', C.teal)}
    ${box(395, 108, 170, 40, 'Find Teammates', 'Post, Apply, Admit/Decline', '#ffffff', C.teal)}
    ${box(210, 164, 160, 40, 'Use Campus Copilot', 'Chat, Proposals, History', '#ffffff', C.teal)}
    ${box(395, 164, 170, 40, 'Search &amp; Home Feed', '@username, Suggestions', '#ffffff', C.teal)}
    ${box(210, 220, 160, 40, 'View Notifications', 'Important vs Normal', '#ffffff', C.teal)}
    ${box(395, 220, 170, 40, 'Manage Copilot Config', 'Draft, Publish, Rollback', C.amberBg, C.amberStroke)}
    ${box(300, 278, 170, 40, 'View Copilot Trends', 'Category &amp; Fallback Stats', C.amberBg, C.amberStroke)}

    ${arrow(134, 94, 210, 72)}
    ${arrow(134, 94, 210, 128)}
    ${arrow(134, 94, 210, 184)}
    ${arrow(134, 214, 210, 128)}
    ${arrow(134, 214, 210, 240)}
    ${arrow(626, 154, 565, 240)}
    ${arrow(626, 154, 470, 298)}
  `);

  const fig5_seq_jwt = sequenceDiagram(
    [
      { name: 'Browser', sub: 'React Client' },
      { name: 'Auth API', sub: '/api/auth' },
      { name: 'MongoDB', sub: 'User & Session' },
    ],
    [
      { from: 0, to: 1, label: 'POST /api/auth/login (email, password, rememberMe)' },
      { from: 1, to: 2, label: 'Find active User & verify bcrypt hash' },
      { from: 1, to: 2, label: 'Create Session (SHA-256 refreshTokenHash, expiresAt TTL)' },
      { from: 1, to: 0, label: '200 OK + Set-Cookie (accessToken, refreshToken httpOnly)', dashed: true },
      { from: 0, to: 1, label: 'POST /api/auth/refresh (on 401 expiry)' },
      { from: 1, to: 2, label: 'Verify hash, rotate refreshTokenHash, update Session' },
      { from: 1, to: 0, label: '200 OK + rotated httpOnly cookies', dashed: true },
    ]
  );

  const fig6_seq_oauth = sequenceDiagram(
    [
      { name: 'Browser', sub: 'LoginPage' },
      { name: 'Auth API', sub: '/api/auth/google' },
      { name: 'Google OAuth', sub: 'Identity Provider' },
      { name: 'MongoDB', sub: 'OAuthAttempt / User' },
    ],
    [
      { from: 0, to: 1, label: 'GET /api/auth/google' },
      { from: 1, to: 3, label: 'Store OAuthAttempt (stateHash, codeVerifier, 10m TTL)' },
      { from: 1, to: 0, label: '302 Redirect to Google (S256 code_challenge + state)', dashed: true },
      { from: 0, to: 2, label: 'User authenticates & consents' },
      { from: 2, to: 1, label: 'GET /api/auth/google/callback?code&state' },
      { from: 1, to: 2, label: 'Exchange code + code_verifier, verify ID token & domain' },
      { from: 1, to: 3, label: 'Find/create User + Session' },
      { from: 1, to: 0, label: '302 Redirect + httpOnly cookies (/choose-id if no username)', dashed: true },
    ]
  );

  const fig7_dfd0 = svgWrap(760, 220, `
    ${box(36, 76, 150, 64, 'Student / Faculty', 'Campus User', C.sky, C.teal)}
    ${box(290, 56, 180, 104, '0. Campus Connect', 'Web Platform &amp; API', C.teal, C.tealDark)}
    <text x="380" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#ffffff">0. Campus Connect</text>
    <text x="380" y="116" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#edf6f8">MERN Platform</text>
    ${box(574, 34, 150, 56, 'Admin', 'Config &amp; Trends', C.amberBg, C.amberStroke)}
    ${box(574, 126, 150, 62, 'Google OAuth &amp; Gemini', 'External Services', C.mint, C.teal)}

    ${arrow(186, 94, 290, 94, 'Requests, Posts, Queries')}
    ${arrow(290, 124, 186, 124, 'Cards, Sessions, Alerts', true)}
    ${arrow(574, 62, 470, 82, 'Config Draft/Publish')}
    ${arrow(470, 106, 574, 72, 'Trends &amp; Versions', true)}
    ${arrow(470, 144, 574, 156, 'PKCE / Tool Calls')}
    ${arrow(574, 172, 470, 156, 'ID Token / JSON', true)}
  `);

  const fig8_dfd1 = svgWrap(760, 350, `
    ${box(20, 40, 130, 54, '1.0 Auth &amp; ID', 'JWT, OAuth, Username', C.sky, C.teal)}
    ${box(20, 130, 130, 54, '2.0 Skill Share', 'Posts, Req, Sessions', C.sky, C.teal)}
    ${box(20, 220, 130, 54, '3.0 Teammates', 'Posts, Atomic Admit', C.sky, C.teal)}
    ${box(220, 40, 140, 54, '4.0 Search &amp; Profile', 'Public Cards, Posts', C.sky, C.teal)}
    ${box(220, 130, 140, 54, '5.0 Copilot', 'Fast Path, Guard, Tools', C.mint, C.teal)}
    ${box(220, 220, 140, 54, '6.0 Retention', 'TTLs &amp; TeamHistory', C.mint, C.teal)}

    ${box(480, 32, 240, 52, 'D1: Users &amp; Sessions', 'users, sessions, oauthattempts', C.cream, C.border)}
    ${box(480, 102, 240, 52, 'D2: Collaboration', 'skill*, team*, notifications', C.cream, C.border)}
    ${box(480, 172, 240, 52, 'D3: Copilot Runtime', 'copilot_conversations, messages, usage', C.cream, C.border)}
    ${box(480, 242, 240, 52, 'D4: Agent Config DB', 'campus_connect_agent', C.amberBg, C.amberStroke)}

    ${arrow(150, 67, 480, 58)}
    ${arrow(150, 157, 480, 128)}
    ${arrow(150, 247, 480, 136)}
    ${arrow(360, 67, 480, 64)}
    ${arrow(360, 157, 480, 198)}
    ${arrow(360, 167, 480, 268)}
    ${arrow(360, 247, 480, 142)}
  `);

  const fig9_er_skillshare = svgWrap(760, 210, `
    ${box(20, 66, 145, 72, 'User', '_id, name, username, dept', C.mint, C.teal)}
    ${box(205, 24, 165, 72, 'SkillPost', '_id, authorId, type, status', C.sky, C.teal)}
    ${box(205, 118, 165, 72, 'SkillRequest', '_id, postId, fromId, toId', C.sky, C.teal)}
    ${box(420, 118, 165, 72, 'SkillSession', '_id, requestId, startAt, endAt', C.sky, C.teal)}
    ${box(610, 24, 132, 72, 'Notification', 'user_id, type, 60d TTL', C.amberBg, C.amberStroke)}

    ${arrow(165, 86, 205, 60, '1:N')}
    ${arrow(165, 116, 205, 150, '1:N')}
    ${arrow(287, 96, 287, 118, '1:N')}
    ${arrow(370, 154, 420, 154, '1:1..N')}
    ${arrow(370, 60, 610, 60, 'triggers')}
  `);

  const fig10_seq_skillshare = sequenceDiagram(
    [
      { name: 'Requester', sub: 'SkillShareDetail' },
      { name: 'Skill API', sub: '/api/skills' },
      { name: 'MongoDB', sub: 'Tx / Models' },
      { name: 'Author', sub: 'SkillShareMine' },
    ],
    [
      { from: 0, to: 1, label: 'POST /api/skills/requests (postId, message)' },
      { from: 1, to: 2, label: 'Verify not self, open, pending < 5; insert SkillRequest' },
      { from: 1, to: 3, label: 'Notify author (important)', dashed: true },
      { from: 3, to: 1, label: 'PATCH /api/skills/requests/:id/confirm' },
      { from: 1, to: 2, label: 'Update status=confirmed + notify requester' },
      { from: 3, to: 1, label: 'POST /api/skills/sessions (startAt, endAt, place)' },
      { from: 1, to: 2, label: 'Check overlap (non-blocking conflict flag) & save SkillSession' },
      { from: 1, to: 0, label: '201 Created + conflict warning if overlapping', dashed: true },
    ]
  );

  const fig11_er_teammates = svgWrap(760, 210, `
    ${box(20, 66, 145, 72, 'User', '_id, name, username, dept', C.mint, C.teal)}
    ${box(205, 24, 175, 72, 'TeamPost', '_id, host_id, team_size, apply_by', C.sky, C.teal)}
    ${box(205, 118, 175, 72, 'TeamMember', '_id, post_id, user_id, status', C.sky, C.teal)}
    ${box(430, 118, 165, 72, 'TeamHistory', 'ownerId, teammateIds[]', C.mint, C.teal)}
    ${box(430, 24, 165, 72, 'Notification', 'important / normal, TTL 60d', C.amberBg, C.amberStroke)}

    ${arrow(165, 86, 205, 60, 'hosts')}
    ${arrow(165, 118, 205, 152, 'joins')}
    ${arrow(292, 96, 292, 118, '1:N unique')}
    ${arrow(380, 154, 430, 154, 'compacts to')}
    ${arrow(380, 60, 430, 60, 'triggers')}
  `);

  const fig12_seq_teammates = sequenceDiagram(
    [
      { name: 'Applicant', sub: 'DetailPage' },
      { name: 'Teammates API', sub: '/api/teammates' },
      { name: 'MongoDB', sub: 'Transaction' },
      { name: 'Host', sub: 'DetailPage' },
    ],
    [
      { from: 0, to: 1, label: 'POST /api/teammates/:id/join' },
      { from: 1, to: 2, label: 'Check !host, open, !expired, !full, !duplicate, nonHostTeams < 3' },
      { from: 1, to: 3, label: 'Notify host (important)', dashed: true },
      { from: 3, to: 1, label: 'POST /api/teammates/:id/applicants/:userId/admit' },
      { from: 1, to: 2, label: 'Start session Tx -> check member_count < team_size' },
      { from: 1, to: 2, label: 'Set TeamMember status=member + inc TeamPost.member_count' },
      { from: 1, to: 0, label: 'Notify applicant admitted (important)', dashed: true },
    ]
  );

  const fig13_er_copilot = svgWrap(760, 230, `
    ${box(20, 24, 155, 62, 'CopilotConversation', 'ownerId, pinned, lastMessageAt', C.sky, C.teal)}
    ${box(20, 126, 155, 62, 'CopilotMessage', 'conversationId, items[], 600c', C.sky, C.teal)}
    ${box(210, 24, 165, 62, 'CopilotProfileProposal', 'ownerId, patch, 7d TTL', C.sky, C.teal)}
    ${box(210, 126, 165, 62, 'CopilotUsage &amp; Strike', 'ownerId, day, TTLs', C.sky, C.teal)}
    ${box(410, 24, 145, 62, 'SuggestionCache', 'ownerId, itemIds, 6h TTL', C.mint, C.teal)}
    ${box(410, 126, 145, 62, 'SuggestionDismissal', 'ownerId, kind, 90d TTL', C.mint, C.teal)}
    ${box(585, 56, 155, 96, 'CopilotAgentConfig', '(Agent DB) draft/published', C.amberBg, C.amberStroke)}

    ${arrow(97, 86, 97, 126, '1:N (cap 200)')}
  `);

  const fig14_seq_copilot_chat = sequenceDiagram(
    [
      { name: 'User', sub: 'CopilotDrawer' },
      { name: 'Copilot API', sub: '/api/copilot/chat' },
      { name: 'Fast Path / Guard', sub: 'Agent DB &amp; Rules' },
      { name: 'Gemini API', sub: 'Tool Calling' },
    ],
    [
      { from: 0, to: 1, label: 'POST /api/copilot/chat (message, conversationId)' },
      { from: 1, to: 2, label: 'Concurrency + Rate limit + Cooldown + Probe check' },
      { from: 1, to: 2, label: 'Check published Knowledge Fast Path (0 model calls if hit)' },
      { from: 1, to: 3, label: 'If miss: check daily quota, run tool loop (maxOutputTokens 1024)' },
      { from: 3, to: 1, label: 'Structured JSON (answer/results/profile_proposal)', dashed: true },
      { from: 1, to: 2, label: 'Output Guard + drop unverified IDs + cap 600 chars' },
      { from: 1, to: 0, label: '200 OK + persist compact message in MongoDB', dashed: true },
    ]
  );

  const fig15_seq_copilot_proposal = sequenceDiagram(
    [
      { name: 'User', sub: 'CopilotDrawer' },
      { name: 'Copilot API', sub: '/proposals/:id' },
      { name: 'MongoDB', sub: 'Proposal &amp; User' },
    ],
    [
      { from: 0, to: 1, label: 'User asks Copilot to update bio/skills/headline' },
      { from: 1, to: 2, label: 'propose_profile_update creates pending proposal (15m TTL)' },
      { from: 1, to: 0, label: 'Render Proposal Preview Card (Confirm / Cancel)', dashed: true },
      { from: 0, to: 1, label: 'POST /api/copilot/proposals/:id/confirm' },
      { from: 1, to: 2, label: 'Verify owner, status=pending, not expired, stale-field check' },
      { from: 1, to: 2, label: 'Apply whitelisted fields to User &amp; mark status=confirmed' },
      { from: 1, to: 0, label: '200 OK + updated profile fields', dashed: true },
    ]
  );

  return {
    fig1_architecture,
    fig2_sitemap,
    fig3_er_full,
    fig4_use_case,
    fig5_seq_jwt,
    fig6_seq_oauth,
    fig7_dfd0,
    fig8_dfd1,
    fig9_er_skillshare,
    fig10_seq_skillshare,
    fig11_er_teammates,
    fig12_seq_teammates,
    fig13_er_copilot,
    fig14_seq_copilot_chat,
    fig15_seq_copilot_proposal,
  };
}
