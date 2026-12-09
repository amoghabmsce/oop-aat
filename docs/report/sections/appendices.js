export function getAppendices() {
  return `
<div class="page-break"></div>
<h1 id="app-a">APPENDIX A: COMPLETE API ENDPOINT REFERENCE</h1>
<p>All 85 endpoints are mounted under <code>/api</code> via <code>server/src/routes/index.js</code>.</p>
<div class="table-caption" id="tab-a-1">Table A.1: Complete REST API Endpoint Inventory</div>
<table>
  <thead>
    <tr><th style="width:18%;">Module</th><th style="width:10%;">Count</th><th style="width:72%;">Endpoints (Method &amp; Path)</th></tr>
  </thead>
  <tbody>
    <tr><td>Health</td><td>1</td><td><code>GET /api/health</code></td></tr>
    <tr><td>Auth</td><td>10</td><td><code>GET /username-available</code>, <code>GET /google</code>, <code>GET /google/callback</code>, <code>POST /register</code>, <code>POST /login</code>, <code>POST /refresh</code>, <code>POST /logout</code>, <code>GET /me</code>, <code>GET /role/student</code>, <code>GET /role/faculty</code>, <code>GET /role/admin</code> (11 total)</td></tr>
    <tr><td>Profiles</td><td>8</td><td><code>GET /me</code>, <code>PATCH /me</code>, <code>PATCH /me/username</code>, <code>POST /me/avatar</code>, <code>GET /by-username/:username</code>, <code>GET /:userId/posts</code>, <code>GET /:userId/avatar</code>, <code>GET /:userId</code></td></tr>
    <tr><td>Posts &amp; Feed</td><td>4</td><td><code>GET /api/posts</code>, <code>POST /api/posts</code>, <code>DELETE /api/posts/:postId</code>, <code>GET /api/feed</code></td></tr>
    <tr><td>Home &amp; Sessions</td><td>5</td><td><code>GET /api/home/status</code>, <code>GET /api/home/sessions</code>, <code>GET /api/home/suggestions</code>, <code>POST /api/home/suggestions/:userId/dismiss</code>, <code>GET /api/sessions/upcoming</code></td></tr>
    <tr><td>Users</td><td>1</td><td><code>GET /api/users/:id</code></td></tr>
    <tr><td>Notifications</td><td>6</td><td><code>GET /</code>, <code>GET /unread-count</code>, <code>PATCH /read-all</code>, <code>PATCH /:id/read</code>, <code>DELETE /:id</code>, <code>POST /read</code></td></tr>
    <tr><td>Search</td><td>2</td><td><code>GET /api/search</code>, <code>GET /api/search/suggestions</code></td></tr>
    <tr><td>Skill Share</td><td>15</td><td><code>GET/POST /posts</code>, <code>GET /posts/:id</code>, <code>PATCH /posts/:id/close</code>, <code>PATCH /posts/:id/reopen</code>, <code>DELETE /posts/:id</code>, <code>POST/GET /requests</code>, <code>GET /requests/pending-count</code>, <code>PATCH /requests/:id/confirm|decline|cancel|cancel-connection</code>, <code>POST /sessions</code>, <code>PATCH /sessions/:id/cancel</code>, <code>GET /sessions/upcoming</code></td></tr>
    <tr><td>Find Teammates</td><td>15</td><td><code>GET/POST /</code>, <code>GET /my-team-count</code>, <code>GET /past</code>, <code>DELETE /past/:id</code>, <code>GET /:id</code>, <code>POST /:id/status</code>, <code>DELETE /:id</code>, <code>POST/DELETE /:id/join</code>, <code>POST /:id/applicants/:userId/admit|decline</code>, <code>POST /:id/leave</code>, <code>DELETE /:id/members/:userId</code></td></tr>
    <tr><td>Campus Copilot</td><td>17</td><td><code>POST /chat</code>, <code>POST /proposals/:id/confirm|cancel</code>, <code>GET /suggestions</code>, <code>POST /suggestions/:kind/:id/dismiss</code>, <code>GET /conversations</code>, <code>GET/PATCH/DELETE /conversations/:id</code>, <code>DELETE /conversations</code>, <code>GET /admin/config/versions|published|draft</code>, <code>PUT /admin/config/draft</code>, <code>POST /admin/config/publish|rollback/:version</code>, <code>GET /admin/trends</code></td></tr>
  </tbody>
</table>

<div class="page-break"></div>
<h1 id="app-b">APPENDIX B: COMPLETE DATABASE DATA DICTIONARY</h1>
<div class="table-caption" id="tab-b-1">Table B.1: Mongoose Models, Databases, Key Fields, and Retention/TTL Policies</div>
<table>
  <thead>
    <tr><th style="width:20%;">Model (DB)</th><th style="width:48%;">Key Fields &amp; Constraints</th><th style="width:32%;">Indexes / TTL</th></tr>
  </thead>
  <tbody>
    <tr><td><code>User</code> (Main)</td><td><code>email</code> (unique), <code>passwordHash</code>, <code>role</code> (student|faculty|admin), <code>username</code> (3&ndash;20 chars), <code>nameLower</code>, <code>department</code>, <code>yearOfStudy</code>, <code>bio</code>, <code>headline</code>, <code>skillsITeach[]</code>, <code>skillsIWantToLearn[]</code>, <code>avatarKey</code></td><td>Unique partial on <code>username</code>, <code>nameLower</code></td></tr>
    <tr><td><code>Session</code> (Main)</td><td><code>userId</code>, <code>refreshTokenHash</code>, <code>rememberMe</code>, <code>expiresAt</code></td><td>TTL <code>expiresAt</code> (<code>0s</code>)</td></tr>
    <tr><td><code>OAuthAttempt</code> (Main)</td><td><code>stateHash</code>, <code>codeVerifier</code>, <code>rememberMe</code>, <code>expiresAt</code></td><td>TTL <code>expiresAt</code> (10 min)</td></tr>
    <tr><td><code>SkillPost</code> (Main)</td><td><code>authorId</code>, <code>type</code> (teach|learn), <code>title</code>, <code>titleLower</code>, <code>category</code>, <code>tags[]</code> (&le;10), <code>status</code></td><td><code>(status, createdAt)</code>, <code>(authorId, createdAt)</code>, <code>(titleLower, status)</code></td></tr>
    <tr><td><code>SkillRequest</code> (Main)</td><td><code>postId</code>, <code>postTitle</code>, <code>fromId</code>, <code>toId</code>, <code>message</code>, <code>status</code></td><td><code>(postId, fromId)</code> sparse, <code>(fromId, status)</code>, <code>(toId, status)</code></td></tr>
    <tr><td><code>SkillSession</code> (Main)</td><td><code>requestId</code>, <code>title</code>, <code>startAt</code>, <code>endAt</code>, <code>place</code>, <code>notes</code>, <code>status</code>, <code>createdBy</code></td><td>Indexed by <code>requestId</code></td></tr>
    <tr><td><code>TeamPost</code> (Main)</td><td><code>host_id</code>, <code>title</code>, <code>category</code>, <code>event_name</code>, <code>event_date</code>, <code>event_mode</code>, <code>apply_by</code>, <code>team_size</code> (2&ndash;10), <code>member_count</code>, <code>roles[]</code>, <code>status</code></td><td><code>(status, created_at)</code>, <code>(host_id, created_at)</code>, <code>(category)</code>, <code>titleLower</code>, <code>eventNameLower</code></td></tr>
    <tr><td><code>TeamMember</code> (Main)</td><td><code>post_id</code>, <code>user_id</code>, <code>status</code> (pending|member|declined)</td><td>Unique <code>(post_id, user_id)</code>, <code>(user_id, status)</code></td></tr>
    <tr><td><code>TeamHistory</code> (Main)</td><td><code>ownerId</code>, <code>postId</code>, <code>title</code>, <code>eventName</code>, <code>eventDate</code>, <code>teammateIds[]</code></td><td><code>(ownerId, eventDate, _id)</code></td></tr>
    <tr><td><code>Post</code> (Main)</td><td><code>authorId</code>, <code>type</code>, <code>body</code>, <code>tags[]</code></td><td>Cleaned after 180d via <code>db:cleanup</code></td></tr>
    <tr><td><code>Notification</code> (Main)</td><td><code>user_id</code>, <code>actor_id</code>, <code>type</code>, <code>priority</code> (important|normal), <code>read_at</code>, <code>created_at</code></td><td><code>(user_id, created_at)</code>, TTL <code>created_at</code> (60 days)</td></tr>
    <tr><td><code>SuggestionDismissal</code> (Main)</td><td><code>userId</code>, <code>targetUserId</code>, <code>created_at</code></td><td>TTL <code>created_at</code> (90 days)</td></tr>
    <tr><td><code>CopilotConversation</code> (Main)</td><td><code>ownerId</code>, <code>title</code>, <code>pinned</code>, <code>lastMessageAt</code></td><td><code>(ownerId, pinned, updatedAt)</code>, text on <code>title</code></td></tr>
    <tr><td><code>CopilotMessage</code> (Main)</td><td><code>conversationId</code>, <code>ownerId</code>, <code>role</code>, <code>answer</code> (&le;600c), <code>items[]</code></td><td><code>(conversationId, createdAt)</code>, 200-msg cap</td></tr>
    <tr><td><code>CopilotProfileProposal</code> (Main)</td><td><code>ownerId</code>, <code>patch</code>, <code>status</code>, <code>expiresAt</code></td><td><code>(ownerId, status, expiresAt)</code>, TTL 7d after expiry</td></tr>
    <tr><td><code>CopilotStrike</code> (Main)</td><td><code>ownerId</code>, <code>count</code>, <code>lockoutUntil</code>, <code>expiresAt</code></td><td>TTL <code>expiresAt</code> (24h decay)</td></tr>
    <tr><td><code>CopilotUsage</code> (Main)</td><td><code>ownerId</code>, <code>day</code>, <code>chatCount</code>, <code>expiresAt</code></td><td>Unique <code>(ownerId, day)</code>, TTL <code>expiresAt</code></td></tr>
    <tr><td><code>CopilotSuggestionCache</code> (Main)</td><td><code>ownerId</code>, <code>items[]</code>, <code>expiresAt</code></td><td>TTL <code>expiresAt</code> (6h)</td></tr>
    <tr><td><code>CopilotSuggestionDismissal</code> (Main)</td><td><code>ownerId</code>, <code>kind</code>, <code>targetId</code>, <code>createdAt</code></td><td>TTL <code>createdAt</code> (90 days)</td></tr>
    <tr><td><code>CopilotAgentConfig</code> (Agent DB)</td><td><code>version</code>, <code>status</code> (draft|published|archived), <code>persona</code>, <code>knowledge[]</code>, <code>chips[]</code></td><td><code>(version)</code>, <code>(status)</code> in <code>campus_connect_agent</code></td></tr>
  </tbody>
</table>

<div class="page-break"></div>
<h1 id="app-c">APPENDIX C: ENVIRONMENT VARIABLE NAMES</h1>
<div class="table-caption" id="tab-c-1">Table C.1: Server Environment Variable Names and Purposes (No Values Included)</div>
<table>
  <thead>
    <tr><th style="width:36%;">Variable Name</th><th style="width:64%;">Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>MONGO_URI</code></td><td>Primary MongoDB connection string for <code>campus_connect</code></td></tr>
    <tr><td><code>AGENT_MONGO_URI</code></td><td>Optional separate MongoDB URI for <code>campus_connect_agent</code></td></tr>
    <tr><td><code>CLIENT_URL</code>, <code>SERVER_URL</code>, <code>NODE_ENV</code></td><td>CORS origin allowlist, callback base URL, runtime mode</td></tr>
    <tr><td><code>JWT_ACCESS_SECRET</code>, <code>JWT_REFRESH_SECRET</code></td><td>Signing secrets for short-lived access and refresh JWTs</td></tr>
    <tr><td><code>SESSION_TTL_DEFAULT_HOURS</code>, <code>SESSION_TTL_REMEMBER_DAYS</code>, <code>SESSION_TTL_ADMIN_REMEMBER_DAYS</code></td><td>Session cookie and database TTL durations</td></tr>
    <tr><td><code>GOOGLE_CLIENT_ID</code>, <code>GOOGLE_CLIENT_SECRET</code>, <code>GOOGLE_REDIRECT_URI</code>, <code>OAUTH_STATE_SECRET</code></td><td>Google OAuth 2.0 PKCE credentials and encrypted state binding</td></tr>
    <tr><td><code>ALLOWED_EMAIL_DOMAIN</code>, <code>ADMIN_EMAILS</code></td><td>College domain restriction and server-side admin allowlist</td></tr>
    <tr><td><code>CAMPUS_TZ</code></td><td>Campus timezone used for deadline and quota boundaries</td></tr>
    <tr><td><code>PROFILE_SHOW_EMAIL_TO_CAMPUS</code></td><td>Controls optional email visibility on campus profiles</td></tr>
    <tr><td><code>GEMINI_API_KEY</code>, <code>GEMINI_MODEL</code>, <code>COPILOT_DAILY_LIMIT</code>, <code>COPILOT_RATE_PER_MIN</code></td><td>Gemini API key, model identifier, daily quota, and per-minute rate limit</td></tr>
  </tbody>
</table>

<h1 id="app-d">APPENDIX D: INSTALLATION AND RUN GUIDE</h1>
<pre><code>1. Prerequisites: Node.js v20+ and MongoDB (local or Atlas M0).
2. Install dependencies:  npm install
3. Configure server/.env using the variable names in Appendix C (template values).
4. Seed Copilot agent config:  npm run seed:copilot-config
5. Optional demo dataset:      npm run seed:demo -- --yes
6. Run dev servers:            npm run dev
7. Run verification suite:     npm test ; node scripts/check-fonts.js ; npm run build:client
8. Rebuild this PDF report:    npm run report:pdf</code></pre>

<h1 id="app-e">APPENDIX E: DEMO WALKTHROUGH SCRIPT</h1>
<ol>
  <li><strong>Sign In &amp; Campus Connect ID:</strong> Register or sign in on <code>/login</code>; select a unique <code>@username</code> on <code>/choose-id</code> if prompted.</li>
  <li><strong>Skill Share:</strong> Open <code>/skills</code>, switch between Teaching/Learning, create an offer on <code>/skills/new</code>, send a request from another account, confirm in <code>/skills/mine</code>, and schedule a session.</li>
  <li><strong>Find Teammates:</strong> Open <code>/find-teammates</code>, verify open-first ordering, create a requirement on <code>/find-teammates/new</code>, apply from a second account, and atomically admit the applicant on the host detail page.</li>
  <li><strong>Campus Copilot &amp; Search:</strong> Open the Copilot drawer, ask a how-to question (fast path), search for teammates, trigger a profile proposal preview and confirm, then browse <code>/search</code> and <code>/sessions</code> (Past teammates).</li>
</ol>

<h1 id="app-f">APPENDIX F: PROJECT TIMELINE BY PHASE</h1>
<div class="table-caption" id="tab-f-1">Table F.1: Implementation Milestones Derived from Git History and Planning State</div>
<table>
  <thead>
    <tr><th style="width:18%;">Commit / Phase</th><th style="width:82%;">Delivered Scope</th></tr>
  </thead>
  <tbody>
    <tr><td><code>2f9f455</code> / Phase 0</td><td>Monorepo foundation (client/server workspaces), shared constants, and docs PDF script</td></tr>
    <tr><td><code>99deeed</code> / Phase 1</td><td>Auth system, JWT cookie rotation, Google OAuth PKCE, and server-side RBAC</td></tr>
    <tr><td><code>a1cb165</code> / Phase 2</td><td>Campus Atlas tokens, responsive layout shell, and Home feed composer</td></tr>
    <tr><td><code>bb60b7a</code> / Stage 3</td><td>Skill Share and Find Teammates end-to-end workflows and Atlas styling</td></tr>
    <tr><td><code>832cdcf</code> / Copilot</td><td>Campus Copilot drawer, separate agent DB, fast path, guard, proposals, and admin console</td></tr>
    <tr><td><code>898f512</code> / Identity</td><td>Campus Connect ID (<code>@username</code>), Search backend/page, Profile rebuild, and data retention</td></tr>
    <tr><td><code>380834c</code> / Batch</td><td>Shared <code>Dialog</code> system, teammate eligibility guards, collapsible Activity, unified <code>TagInput</code>, Search suggestions</td></tr>
  </tbody>
</table>

<h1 id="app-g">APPENDIX G: GLOSSARY</h1>
<ul>
  <li><strong>Campus Connect ID:</strong> Unique lowercase 3&ndash;20 character handle (<code>@username</code>) used for canonical profile URLs (<code>/u/:username</code>) and search.</li>
  <li><strong>Knowledge Fast Path:</strong> Deterministic matcher that serves verified FAQ/greeting replies from <code>CopilotAgentConfig</code> with zero Gemini API calls.</li>
  <li><strong>Formed Team:</strong> A <code>TeamPost</code> with at least one admitted non-host <code>TeamMember</code>, eligible for compacted <code>TeamHistory</code> preservation.</li>
  <li><strong>PKCE:</strong> Proof Key for Code Exchange (RFC 7636), binding OAuth authorization codes to a cryptographic <code>code_verifier</code>.</li>
  <li><strong>TTL Index:</strong> MongoDB background index that automatically deletes expired documents after a configured duration.</li>
</ul>
`;
}
