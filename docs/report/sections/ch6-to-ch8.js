const TEST_CASES = [
  // Skill Share (12 cases)
  ['TC-SS-01', 'Skill Share', 'Unauthenticated request to /api/skills/posts', 'Send GET without JWT cookie/header', '401 AUTH_TOKEN_MISSING', 'Pass'],
  ['TC-SS-02', 'Skill Share', 'Create SkillPost with valid teach payload', 'POST /api/skills/posts with title, category, tags', '201 Created; sanitized author', 'Pass'],
  ['TC-SS-03', 'Skill Share', 'Reject invalid category or unknown fields', 'POST /api/skills/posts with extra/invalid field', '400 INVALID_CATEGORY / UNKNOWN_FIELDS', 'Pass'],
  ['TC-SS-04', 'Skill Share', 'Reject unknown query parameter on list', 'GET /api/skills/posts?unknownParam=xyz', '400 INVALID_QUERY', 'Pass'],
  ['TC-SS-05', 'Skill Share', 'Reject self-request on own SkillPost', 'Author sends POST /api/skills/requests', '403 FORBIDDEN', 'Pass'],
  ['TC-SS-06', 'Skill Share', 'Reject duplicate SkillRequest', 'Same user requests same postId twice', '409 DUPLICATE', 'Pass'],
  ['TC-SS-07', 'Skill Share', 'Enforce 5-pending-request limit', 'User with 5 pending requests submits 6th', '429 LIMIT', 'Pass'],
  ['TC-SS-08', 'Skill Share', 'Confirm SkillRequest by recipient', 'Author calls PATCH /requests/:id/confirm', '200 OK; notification dispatched', 'Pass'],
  ['TC-SS-09', 'Skill Share', 'Decline SkillRequest by recipient', 'Author calls PATCH /requests/:id/decline', '200 OK; status=declined', 'Pass'],
  ['TC-SS-10', 'Skill Share', 'Schedule SkillSession with overlap check', 'POST /api/skills/sessions overlapping existing', '201 Created with conflict: true', 'Pass'],
  ['TC-SS-11', 'Skill Share', 'Cancel SkillSession by participant', 'PATCH /api/skills/sessions/:id/cancel', '200 OK; partner notified', 'Pass'],
  ['TC-SS-12', 'Skill Share', 'Cascade delete SkillPost', 'Author calls DELETE /api/skills/posts/:id', '200 OK; requests nulled, dismissals purged', 'Pass'],

  // Find Teammates (14 cases)
  ['TC-FT-01', 'Find Teammates', 'Unauthenticated request to /api/teammates', 'Send GET without token', '401 AUTH_TOKEN_MISSING', 'Pass'],
  ['TC-FT-02', 'Find Teammates', 'Strict query whitelist on list endpoint', 'GET /api/teammates?unknownField=test', '400 INVALID_QUERY', 'Pass'],
  ['TC-FT-03', 'Find Teammates', 'Validate apply_by & event_date order', 'POST with apply_by in past or after event_date', '400 PAST_APPLY_BY / APPLY_BY_AFTER_EVENT', 'Pass'],
  ['TC-FT-04', 'Find Teammates', 'Enforce team_size bounds (2..10)', 'POST with team_size=1 or 15', '400 INVALID_TEAM_SIZE', 'Pass'],
  ['TC-FT-05', 'Find Teammates', 'Open-first list ordering', 'GET /api/teammates with open/full/closed/expired', 'Open posts grouped first, newest first', 'Pass'],
  ['TC-FT-06', 'Find Teammates', 'Host cannot join own team', 'Host calls POST /api/teammates/:id/join', '403 FORBIDDEN', 'Pass'],
  ['TC-FT-07', 'Find Teammates', 'Reject join on closed or expired post', 'Viewer joins closed or past-deadline post', '400 CLOSED', 'Pass'],
  ['TC-FT-08', 'Find Teammates', 'Reject join on full team', 'Viewer joins when member_count == team_size', '400 FULL', 'Pass'],
  ['TC-FT-09', 'Find Teammates', 'Block duplicate/member/declined re-apply', 'Existing TeamMember calls join', '400 DUPLICATE', 'Pass'],
  ['TC-FT-10', 'Find Teammates', 'Enforce 3 non-host team quota', 'User in 3 non-host teams joins 4th', '400 LIMIT / APPLICANT_LIMIT', 'Pass'],
  ['TC-FT-11', 'Find Teammates', 'Concurrent admit for last spot', 'Two simultaneous admit calls for 1 remaining seat', 'One succeeds; second fails with FULL', 'Pass'],
  ['TC-FT-12', 'Find Teammates', 'Legacy TeamPost close via updateOne', 'Host closes legacy post with non-enum fields', '200 OK; no ValidationError thrown', 'Pass'],
  ['TC-FT-13', 'Find Teammates', 'Host 24h delete window vs Admin override', 'Host >24h vs Admin delete', 'Host 403 DELETE_WINDOW_EXPIRED; Admin 200', 'Pass'],
  ['TC-FT-14', 'Find Teammates', 'TeamHistory invariant on cascade delete', 'Delete formed team post', 'TeamHistory written before row deletion', 'Pass'],

  // Campus Copilot (12 cases)
  ['TC-CP-01', 'Campus Copilot', 'Chat auth & 16 KB body limit', 'POST /api/copilot/chat without token', '401 AUTH_TOKEN_MISSING', 'Pass'],
  ['TC-CP-02', 'Campus Copilot', 'Deterministic prompt-injection probe check', 'Send injection probe string', 'Scope refusal + strike recorded', 'Pass'],
  ['TC-CP-03', 'Campus Copilot', '3-strike exponential lockout & 24h decay', 'Trigger 3 strikes within 15 min', '10m lockout, doubles to 1h max', 'Pass'],
  ['TC-CP-04', 'Campus Copilot', 'Knowledge fast path hit', 'Ask greeting or Skill Share creation FAQ', 'Complete answer, 0 model calls, 0 quota', 'Pass'],
  ['TC-CP-05', 'Campus Copilot', 'Output guard denylist & URL filter', 'Inject model/token/external URL in output', 'Blocked by OUTPUT_DENY_PATTERNS', 'Pass'],
  ['TC-CP-06', 'Campus Copilot', 'Drop unverified tool card IDs', 'Model returns ID absent from tool output', 'Unverified ID stripped by guard', 'Pass'],
  ['TC-CP-07', 'Campus Copilot', '600-char boundary & MAX_TOKENS retry', 'Return 550-char answer / MAX_TOKENS truncation', '550-char preserved; truncated triggers 1 retry', 'Pass'],
  ['TC-CP-08', 'Campus Copilot', 'Owner-isolated conversation history (404)', 'Non-owner accesses conversation ID', '404 NOT_FOUND (never 403)', 'Pass'],
  ['TC-CP-09', 'Campus Copilot', 'Profile proposal confirm & forbidden field guard', 'Propose role/email vs bio/skills; confirm', 'Forbidden rejected; valid patch applied once', 'Pass'],
  ['TC-CP-10', 'Campus Copilot', 'For-you suggestions cache & dismiss', 'GET /suggestions & POST dismiss', '6h cache hit; dismissed excluded', 'Pass'],
  ['TC-CP-11', 'Campus Copilot', 'Admin-only config draft/publish/rollback', 'Student vs Admin calls /admin/config/*', 'Student 403; Admin publishes/rolls back', 'Pass'],
  ['TC-CP-12', 'Campus Copilot', 'Dual-database model isolation', 'Inspect primary Mongoose registry', 'Agent DB isolated from user cleanup', 'Pass'],

  // Auth, Identity, Profile, Search, Retention, Security (14 cases)
  ['TC-AU-01', 'Auth & JWT', 'JWT generation & verification', 'Sign and verify access token', 'Payload matches user & role', 'Pass'],
  ['TC-AU-02', 'Auth & JWT', 'Role Guard blocks unauthorized roles', 'Student hits /role/faculty & /role/admin', '403 Forbidden', 'Pass'],
  ['TC-AU-03', 'Auth & JWT', 'Google OAuth PKCE S256 & domain check', 'Verify S256 challenge & non-college email', 'Valid S256 passes; external domain rejected', 'Pass'],
  ['TC-AU-04', 'Auth & JWT', 'Session TTL & refresh rotation', 'Call POST /api/auth/refresh', 'Refresh hash rotated, old rejected', 'Pass'],
  ['TC-ID-01', 'Campus ID', 'Username format & reserved word rules', 'Validate invalid chars, digits-only, reserved', 'Rejected with specific error code', 'Pass'],
  ['TC-ID-02', 'Campus ID', 'Availability endpoint & suggestions', 'GET /api/auth/username-available?u=taken', 'available: false + verified suggestions', 'Pass'],
  ['TC-ID-03', 'Campus ID', '30-day username change cooldown', 'PATCH /api/profiles/me/username twice <30d', '429/400 cooldown enforced', 'Pass'],
  ['TC-PR-01', 'Profile', 'Non-owner omits email/collegeEmail', 'GET /api/profiles/:id as non-owner', 'Public fields present; emails undefined', 'Pass'],
  ['TC-PR-02', 'Profile', 'Strip unknown/system fields on update', 'PATCH /api/profiles/me with role=admin', 'Role ignored; allowed fields updated', 'Pass'],
  ['TC-SR-01', 'Search', 'Normalize @username & prefix ranking', 'Search @krish, KRISH, kri, name without ID', 'Exact username first, suspended/email excluded', 'Pass'],
  ['TC-SR-02', 'Search', 'Search suggestions endpoint', 'GET /api/search/suggestions', 'Up to 6 people with reason, 4 skills, 4 teams', 'Pass'],
  ['TC-NT-01', 'Notifications', 'List, unread-count, mark-read, delete', 'GET/PATCH/DELETE /api/notifications/*', 'Owner-scoped updates succeed', 'Pass'],
  ['TC-RT-01', 'Retention', 'TTL indexes & db:cleanup dry-run', 'Inspect schema TTLs & run cleanup dry-run', 'All TTLs verified; dry-run deletes 0 docs', 'Pass'],
  ['TC-UI-01', 'UI & Fonts', 'Two-font rule & Vite production build', 'Run check-fonts.js & build:client', 'Font check passed; 163 modules built', 'Pass'],
];

const SCREENSHOTS = [
  {
    id: 'fig-7-1',
    file: 'docs/audits/screenshots/login_populated_guest_1440x900_fold.png',
    caption: 'Figure 7.1: Login Page at 1440×900 (Email/Password and Google OAuth)',
  },
  {
    id: 'fig-7-2',
    file: 'docs/audits/screenshots/register_populated_guest_1440x900_fold.png',
    caption: 'Figure 7.2: Registration Page with Campus Connect ID Field at 1440×900',
  },
  {
    id: 'fig-7-3',
    file: 'docs/audits/screenshots/home_populated_student_1440x900_fold.png',
    caption: 'Figure 7.3: Home Feed with Composer, Filters, and Campus Sessions at 1440×900',
  },
  {
    id: 'fig-7-4',
    file: 'docs/audits/screenshots/skills_explore_student_1440x900_fold.png',
    caption: 'Figure 7.4: Skill Share Explore Page (Teaching/Learning Switch & Categories)',
  },
  {
    id: 'fig-7-5',
    file: 'docs/screenshots/skills-form-1440.png',
    caption: 'Figure 7.5: Create Skill Share Post Form with Tag Input at 1440×900',
  },
  {
    id: 'fig-7-6',
    file: 'docs/audits/screenshots/skills_detail_student_1440x900_fold.png',
    caption: 'Figure 7.6: Skill Share Detail Page with Author Card and Request Action',
  },
  {
    id: 'fig-7-7',
    file: 'docs/audits/screenshots/skills_mine_student_1440x900_fold.png',
    caption: 'Figure 7.7: My Skill Share Page (Incoming Requests, Confirmed, and My Posts)',
  },
  {
    id: 'fig-7-8',
    file: 'docs/audits/screenshots/teammates_list_student_1440x900_fold.png',
    caption: 'Figure 7.8: Find Teammates List Page (Open-First Ordering and View Chips)',
  },
  {
    id: 'fig-7-9',
    file: 'docs/screenshots/form-1440.png',
    caption: 'Figure 7.9: Find Teammates Post Requirement Form at 1440×900',
  },
  {
    id: 'fig-7-10',
    file: 'docs/screenshots/detail-host-1440.png',
    caption: 'Figure 7.10: Find Teammates Detail Page — Host Roster and Applicant Controls',
  },
  {
    id: 'fig-7-11',
    file: 'docs/audits/screenshots/sessions_page_student_1440x900_fold.png',
    caption: 'Figure 7.11: Sessions and Past Teammates Page at 1440×900',
  },
  {
    id: 'fig-7-12',
    file: 'docs/audits/screenshots/search_populated_results_student_1440x900_fold.png',
    caption: 'Figure 7.12: Search Results Page with People and Post Cards at 1440×900',
  },
  {
    id: 'fig-7-13',
    file: 'docs/audits/screenshots/profile_own_student_1440x900_fold.png',
    caption: 'Figure 7.13: Own Profile Page with Header, About, Skills, and Activity',
  },
  {
    id: 'fig-7-14',
    file: 'docs/audits/screenshots/profile_edit_form_student_1440x900_fold.png',
    caption: 'Figure 7.14: Profile Edit Page with Avatar, Campus Connect ID, and Skill Tags',
  },
  {
    id: 'fig-7-15',
    file: 'docs/audits/screenshots/notifications_page_student_1440x900_fold.png',
    caption: 'Figure 7.15: Notifications Page Separating Important and Normal Alerts',
  },
  {
    id: 'fig-7-16',
    file: 'docs/audits/screenshots/admin_console_admin_1440x900_fold.png',
    caption: 'Figure 7.16: Admin Dashboard for Copilot Configuration and Trends',
  },
  {
    id: 'fig-7-17',
    file: 'docs/audits/screenshots/skills_action_modal_delete_modal_1440x900_fold.png',
    caption: 'Figure 7.17: Centered Destructive Confirmation Dialog',
  },
  {
    id: 'fig-7-18',
    file: 'docs/screenshots/skills-explore-375.png',
    caption: 'Figure 7.18: Mobile Responsive View — Skill Share Explore at 375 px',
    mobile: true,
  },
  {
    id: 'fig-7-19',
    file: 'docs/screenshots/list-375.png',
    caption: 'Figure 7.19: Mobile Responsive View — Find Teammates List at 375 px',
    mobile: true,
  },
];

export function getChapters6to8({ loadScreenshotDataUri, escHtml }) {
  const shotHtml = SCREENSHOTS.map((s) => {
    const uri = loadScreenshotDataUri(s.file);
    if (!uri) return '';
    return `
      <figure id="${s.id}" class="${s.mobile ? 'mobile-shot' : ''}">
        <img src="${uri}" alt="${escHtml(s.caption)}" />
        <figcaption class="figure-caption">${escHtml(s.caption)}</figcaption>
      </figure>
    `;
  })
    .filter(Boolean)
    .join('\n');

  const rowsHtml = TEST_CASES.map(
    ([id, mod, scen, steps, exp, st]) =>
      `<tr><td><code>${id}</code></td><td>${mod}</td><td>${escHtml(scen)}</td><td>${escHtml(steps)}</td><td>${escHtml(exp)}</td><td><strong>${st}</strong></td></tr>`
  ).join('');

  return `
<div class="page-break"></div>
<h1 id="ch-6">6. TESTING AND VERIFICATION</h1>

<h2 id="sec-6-1">6.1 Testing Strategy</h2>
<p>Campus Connect is verified through a multi-layer testing strategy combining: (1) Node built-in unit and HTTP integration tests (<code>node --test</code>) executing against the Express application with deterministic model stubs; (2) concurrency and business-limit simulations (atomic team admission, 3-team quotas, 5-pending Skill Share limits); (3) static typography enforcement via <code>node scripts/check-fonts.js</code>; (4) production Vite bundling via <code>npm run build:client</code>; and (5) Puppeteer viewport and accessibility audits at <code>1440 px</code> desktop, <code>375 px</code> mobile, and <code>200%</code> browser zoom.</p>

<h2 id="sec-6-2">6.2 Automated Verification Results</h2>
<div class="table-caption" id="tab-6-1">Table 6.1: Observed Automated Verification Results</div>
<table>
  <thead>
    <tr><th style="width:28%;">Command</th><th style="width:22%;">Outcome</th><th style="width:50%;">Observed Output</th></tr>
  </thead>
  <tbody>
    <tr><td><code>npm test</code></td><td><strong>109 / 109 Passed</strong></td><td>All server unit &amp; API tests passed (0 failed, 0 skipped, 1 suite)</td></tr>
    <tr><td><code>node scripts/check-fonts.js</code></td><td><strong>Passed</strong></td><td>Zero forbidden font-family declarations or font sizes &lt; 12 px</td></tr>
    <tr><td><code>npm run build:client</code></td><td><strong>Passed</strong></td><td>163 modules transformed; CSS 282.64 kB (39.50 kB gzip), JS 552.81 kB (151.53 kB gzip)</td></tr>
  </tbody>
</table>

<h2 id="sec-6-3">6.3 Test Case Matrix (52 Executed Cases)</h2>
<div class="table-caption" id="tab-6-2">Table 6.2: Representative Test Cases Across Core and Supporting Modules</div>
<table>
  <thead>
    <tr>
      <th style="width:11%;">ID</th>
      <th style="width:14%;">Module</th>
      <th style="width:23%;">Scenario</th>
      <th style="width:22%;">Steps / Input</th>
      <th style="width:22%;">Expected Result</th>
      <th style="width:8%;">Status</th>
    </tr>
  </thead>
  <tbody>${rowsHtml}</tbody>
</table>

<h2 id="sec-6-4">6.4 Accessibility and Responsive Verification</h2>
<ul>
  <li><strong>Keyboard &amp; Focus Order:</strong> All dialogs trap Tab/Shift+Tab focus inside the modal, support Escape dismissal when idle, and display a high-contrast <code>2 px + 2 px</code> teal focus ring.</li>
  <li><strong>Typography &amp; Tap Targets:</strong> Verified single <code>h1</code> per page, minimum 12 px text, and 44 px minimum tap targets on buttons, chip removals, and collapsible toggles.</li>
  <li><strong>Responsive Layout:</strong> Verified desktop (<code>1440&times;900</code>) persistent sidebar and mobile (<code>375&times;812</code>) single-column layout with bottom tab bar and zero horizontal overflow at 200% zoom.</li>
</ul>

<!-- CHAPTER 7 -->
<div class="page-break"></div>
<h1 id="ch-7">7. RESULTS AND SCREENSHOTS</h1>
<p>Figures 7.1 through 7.19 present verified screenshots of the Campus Connect application rendered across desktop (<code>1440&times;900</code>) and mobile (<code>375&times;812</code>) viewports using fictional demo data.</p>
${shotHtml}

<!-- CHAPTER 8 -->
<div class="page-break"></div>
<h1 id="ch-8">8. CONCLUSION</h1>

<h2 id="sec-8-1">8.1 Achievement Against Objectives</h2>
<p>Campus Connect successfully delivers a cohesive, full-stack MERN platform tailored to university collaboration. All five engineering objectives defined in Chapter 1 were realized in working code: verified campus authentication with JWT cookie rotation and Google OAuth PKCE; the complete <strong>Skill Share</strong> workflow from discovery to conflict-checked session scheduling; <strong>Find Teammates</strong> with campus-timezone deadlines, 3-team quotas, and transactional admission locking; <strong>Campus Copilot</strong> with a separate agent database, fast-path knowledge answers, Gemini tool calling, and output guards; and automated Atlas free-tier data retention.</p>

<h2 id="sec-8-2">8.2 Outcomes of the Three Main Features</h2>
<ul>
  <li><strong>Skill Share:</strong> Replaces scattered tutoring messages with structured teach/learn offers, spam-bounded connection requests, and trackable study sessions.</li>
  <li><strong>Find Teammates:</strong> Eliminates team over-subscription race conditions via MongoDB transactions and preserves formed collaborations in compacted <code>TeamHistory</code> records.</li>
  <li><strong>Campus Copilot:</strong> Demonstrates practical, bounded AI integration in a student app by combining zero-cost FAQ fast paths, strict tool-ID verification, prompt-injection strike lockouts, and confirm-before-write profile updates.</li>
</ul>

<h2 id="sec-8-3">8.3 Lessons Learned and Skills Gained</h2>
<p>Engineering Campus Connect reinforced the importance of enforcing all business rules and privacy projections strictly on the server, separating network/hook state from pure presentational components, designing MongoDB schemas and TTL indexes around concrete storage budgets, and validating every change through automated regression suites and typography checks.</p>

<div class="page-break"></div>
<h1 id="sec-refs">REFERENCES</h1>
<ol>
  <li>Meta Platforms, Inc., &ldquo;React Documentation (v18),&rdquo; <em>react.dev</em>. [Online]. Available: https://react.dev/</li>
  <li>Evan You &amp; Vite Contributors, &ldquo;Vite Build Tool Documentation (v6),&rdquo; <em>vite.dev</em>. [Online]. Available: https://vite.dev/</li>
  <li>Remix Software, &ldquo;React Router Documentation (v6),&rdquo; <em>reactrouter.com</em>. [Online]. Available: https://reactrouter.com/</li>
  <li>OpenJS Foundation, &ldquo;Node.js &amp; Built-in Test Runner Documentation,&rdquo; <em>nodejs.org</em>. [Online]. Available: https://nodejs.org/docs/</li>
  <li>OpenJS Foundation, &ldquo;Express 4.x API Reference,&rdquo; <em>expressjs.com</em>. [Online]. Available: https://expressjs.com/</li>
  <li>MongoDB, Inc., &ldquo;MongoDB Manual: TTL Indexes, Transactions, and Atlas Free Tier,&rdquo; <em>mongodb.com/docs</em>. [Online]. Available: https://www.mongodb.com/docs/</li>
  <li>Automattic / Mongoose Contributors, &ldquo;Mongoose ODM v8 Documentation,&rdquo; <em>mongoosejs.com</em>. [Online]. Available: https://mongoosejs.com/docs/</li>
  <li>M. Jones, J. Bradley, and N. Sakimura, &ldquo;JSON Web Token (JWT),&rdquo; IETF RFC 7519, 2015.</li>
  <li>N. Sakimura, J. Bradley, and N. Agarwal, &ldquo;Proof Key for Code Exchange by OAuth Public Clients (PKCE),&rdquo; IETF RFC 7636, 2015.</li>
  <li>W3C Web Accessibility Initiative, &ldquo;Web Content Accessibility Guidelines (WCAG) 2.1,&rdquo; <em>w3.org</em>. [Online]. Available: https://www.w3.org/TR/WCAG21/</li>
  <li>OWASP Foundation, &ldquo;OWASP Top 10 Web Application Security Risks &amp; Cheat Sheet Series,&rdquo; <em>owasp.org</em>. [Online]. Available: https://owasp.org/</li>
  <li>Google, &ldquo;Google GenAI SDK (<code>@google/genai</code>) &amp; Function Calling Documentation,&rdquo; <em>ai.google.dev</em>. [Online]. Available: https://ai.google.dev/</li>
</ol>
`;
}
