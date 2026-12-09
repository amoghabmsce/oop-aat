export function getChapters1to4(diagrams) {
  return `
<div class="page-break"></div>
<h1 id="ch-1">1. INTRODUCTION</h1>

<h2 id="sec-1-1">1.1 Background</h2>
<p>University campuses generate continuous peer-to-peer collaboration needs: students seek classmates to learn programming frameworks or design tools, form balanced multidisciplinary teams for hackathons and course projects, and discover peers with complementary skills across departments and academic years. While general-purpose chat applications and social networks are widely used, they lack domain-specific structure such as team capacity enforcement, skill-based discovery, session scheduling, and verified campus identity boundaries.</p>
<p><strong>Campus Connect</strong> addresses this problem through a dedicated MERN-stack web application built around verified campus email domains, role-based access control (<code>student</code>, <code>faculty</code>, <code>admin</code>), and three deeply integrated workflows: <strong>Skill Share</strong>, <strong>Find Teammates</strong>, and <strong>Campus Copilot</strong>.</p>

<h2 id="sec-1-2">1.2 Problem Statement</h2>
<p>Informal campus coordination suffers from four recurring operational issues: (1) high-signal collaboration posts (hackathon teams, peer tutoring offers) quickly scroll out of sight in unstructured chat threads; (2) there is no server-enforced mechanism to cap team membership, prevent duplicate applications, or lock team spots under concurrent admissions; (3) students lack a unified directory that respects privacy by omitting personal emails and phone numbers on public views; and (4) free-tier cloud deployments require strict storage hygiene so transient tokens, notifications, and chat logs do not exhaust database quotas.</p>

<h2 id="sec-1-3">1.3 Objectives</h2>
<ul>
  <li>Implement a campus-restricted authentication and onboarding system supporting password login, Google OAuth 2.0 with PKCE, <code>httpOnly</code> JWT cookie rotation, and unique <code>@username</code> Campus Connect IDs.</li>
  <li>Deliver <strong>Skill Share</strong> for peer teaching/learning listings, connection requests, confirmations, and session scheduling with overlap warnings.</li>
  <li>Deliver <strong>Find Teammates</strong> for structured team recruitment, campus-timezone deadlines, three-team membership limits, atomic applicant admission, and compact past-teammates history.</li>
  <li>Deliver <strong>Campus Copilot</strong> as a scoped AI assistant with a separate agent configuration database, knowledge fast path, Gemini tool calling, prompt-injection strike lockouts, output guards, and confirm-before-write profile proposals.</li>
  <li>Enforce accessibility (WCAG focus rings, 44 px tap targets, semantic headings, two-font design tokens) and automated MongoDB Atlas 512 MB free-tier data retention.</li>
</ul>

<h2 id="sec-1-4">1.4 Scope of the System</h2>
<p>Campus Connect is implemented as a monorepo containing a React 18 + Vite client workspace (22 page components across 26 router entries) and a Node.js + Express backend workspace (85 REST endpoints across 13 route modules and 20 Mongoose models). All permissions, role checks, quota limits, and privacy projections are enforced strictly on the server.</p>

<h2 id="sec-1-5">1.5 Target Users</h2>
<ul>
  <li><strong>Students:</strong> Discover peers, post Skill Share offers, schedule peer sessions, form or join project/hackathon teams, search the campus directory, and query Campus Copilot.</li>
  <li><strong>Faculty:</strong> Access campus collaboration workflows, Skill Share, Find Teammates, Search, and verified campus directories.</li>
  <li><strong>Administrators:</strong> Assigned strictly via server-side <code>ADMIN_EMAILS</code> allowlist; manage Campus Copilot draft/published/rollback configurations and inspect Copilot usage trends.</li>
</ul>

<h2 id="sec-1-6">1.6 Methodology</h2>
<p>The project followed a spec-driven iterative engineering methodology (GSD workflow) tracked in <code>.planning/</code> state files and atomic Git commits on feature branches. Each milestone progressed through codebase auditing, requirement specification, API contract documentation, implementation with logic/presentation separation, automated server test verification (<code>node --test</code>), font compliance checks (<code>scripts/check-fonts.js</code>), and Vite production bundling.</p>

<h2 id="sec-1-7">1.7 Report Organization</h2>
<p>Chapter 2 surveys existing campus collaboration practices. Chapter 3 specifies functional, non-functional, role, and feasibility requirements. Chapter 4 details the architecture, website structure, UI design system, database schemas, UML/sequence diagrams, DFDs, and security design. Chapter 5 provides deep implementation coverage of Skill Share, Find Teammates, Campus Copilot, and all supporting modules. Chapter 6 presents testing and verification results. Chapter 7 displays application screenshots, and Chapter 8 concludes the report, followed by References and Appendices A&ndash;G.</p>

<!-- CHAPTER 2 -->
<div class="page-break"></div>
<h1 id="ch-2">2. LITERATURE SURVEY AND EXISTING SYSTEMS</h1>

<h2 id="sec-2-1">2.1 Existing Campus Collaboration Channels</h2>
<p>Students typically coordinate academic and extracurricular work using four categories of existing tools:</p>
<ul>
  <li><strong>Instant Messaging Groups (e.g., WhatsApp, Discord):</strong> Widely adopted for fast messaging, but messages are linear and ephemeral. Skills, open team roles, and deadlines cannot be filtered or queried reliably, and there is no automated enforcement of team capacity or closed listings.</li>
  <li><strong>Physical &amp; Digital Notice Boards:</strong> Useful for one-way announcements, but lack interactive workflows for applying to a role, tracking request status (<code>pending</code>, <code>confirmed</code>, <code>declined</code>), or scheduling peer sessions.</li>
  <li><strong>General Professional Networks:</strong> Designed for external career networking rather than verified intra-campus peer learning or short-term hackathon team formation, and often expose broad public profiles beyond the campus boundary.</li>
  <li><strong>External Hackathon Portals:</strong> Support event-specific team matching for a single competition, but separate skill sharing, recurring peer sessions, and cross-semester team history into disconnected silos.</li>
</ul>

<h2 id="sec-2-2">2.2 Comparative Gap Analysis</h2>
<div class="table-caption" id="tab-2-1">Table 2.1: Comparison of Existing Collaboration Approaches vs. Campus Connect</div>
<table>
  <thead>
    <tr>
      <th style="width:22%;">Capability</th>
      <th style="width:24%;">Messaging Groups</th>
      <th style="width:24%;">Generic Social / Event Portals</th>
      <th style="width:30%;">Campus Connect (Implemented)</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>Campus Domain Verification</td><td>Manual invite links</td><td>Optional or absent</td><td>Enforced domain allowlist + Google OAuth PKCE</td></tr>
    <tr><td>Skill Share &amp; Scheduling</td><td>Unstructured text</td><td>Absent</td><td>Structured teach/learn posts, requests, conflict-checked sessions</td></tr>
    <tr><td>Team Quota &amp; Atomic Admit</td><td>Manual tracking</td><td>Basic or absent</td><td>Server-enforced 3-team limit &amp; MongoDB transaction locking</td></tr>
    <tr><td>AI Discovery Assistant</td><td>None</td><td>Unscoped chatbots</td><td>Scoped Campus Copilot with tool calling &amp; output guard</td></tr>
    <tr><td>Public Profile Privacy</td><td>Phone number exposed</td><td>Broad visibility</td><td>Email/phone stripped on all public &amp; search projections</td></tr>
  </tbody>
</table>

<h2 id="sec-2-3">2.3 How Campus Connect Addresses These Gaps</h2>
<p>Campus Connect unifies peer skill exchange, team formation, and scoped AI assistance inside a single verified campus boundary. By pairing structured MongoDB schemas with strict server-side invariants (such as atomic spot checks during team admission, 5-pending-request caps on Skill Share, and two-database separation for Copilot governance), the platform eliminates race conditions, protects student privacy, and operates within free-tier hosting constraints.</p>

<!-- CHAPTER 3 -->
<div class="page-break"></div>
<h1 id="ch-3">3. SYSTEM REQUIREMENTS AND ANALYSIS</h1>

<h2 id="sec-3-1">3.1 Functional Requirements by Module</h2>
<ul>
  <li><strong>FR-1 Skill Share:</strong> Users shall create <code>teach</code> or <code>learn</code> posts (with category, up to 10 tags, availability), filter/search open listings, send connection requests (blocked for self-posts; capped at 5 pending requests), confirm/decline/cancel requests, close/reopen/delete posts, and schedule/cancel sessions with overlap warnings.</li>
  <li><strong>FR-2 Find Teammates:</strong> Users shall create team requirements (category, event mode, campus-timezone <code>apply_by</code> &amp; <code>event_date</code>, team size 2&ndash;10, up to 5 structured roles), browse open-first listings, apply to open teams (blocked for hosts, closed/expired/full teams, or users in 3 non-host teams), atomically admit/decline applicants, leave/remove members, and view compacted Past Teammates history.</li>
  <li><strong>FR-3 Campus Copilot:</strong> Users shall chat in a persistent drawer, receive scoped answers/cards/profile proposals, dismiss or refresh &ldquo;For you&rdquo; suggestions, and search/pin/rename/delete owned conversations. Admins shall draft, publish, rollback config versions, and view category/fallback trends.</li>
  <li><strong>FR-4 Authentication &amp; Campus Connect ID:</strong> Support email/password registration &amp; login, Google OAuth 2.0 PKCE, refresh-token rotation, and unique lowercase <code>username</code> selection (with 30-day change cooldown and <code>/choose-id</code> onboarding gate).</li>
  <li><strong>FR-5 Profile, Home Feed, Search &amp; Notifications:</strong> View/edit public profiles, view Created/Ongoing activity, post/filter the Home feed, search people (including <code>@username</code>) and posts with empty-state recommendations, and manage important/normal notifications.</li>
</ul>

<h2 id="sec-3-2">3.2 Non-Functional Requirements</h2>
<ul>
  <li><strong>Security:</strong> Passwords hashed with <code>bcryptjs</code>; JWTs stored in <code>httpOnly</code> <code>SameSite</code> cookies; all user text rendered as plain text (no <code>dangerouslySetInnerHTML</code>); Helmet headers and route-specific rate limits applied; server-side role/ownership checks on every endpoint.</li>
  <li><strong>Performance &amp; Storage Hygiene:</strong> Cursor-based pagination on feeds, search, notifications, and Copilot history; TTL indexes on transient collections; 200-message per-conversation cap; compact ID-reference persistence to fit MongoDB Atlas 512 MB free tier.</li>
  <li><strong>Accessibility &amp; Usability:</strong> Semantic single <code>h1</code> per page, minimum 12 px font size, 44 px minimum tap targets, visible 2 px + 2 px teal focus rings, 160 ms transitions respecting <code>prefers-reduced-motion</code>, and responsive layouts across <code>375 px</code> mobile and <code>1440 px</code> desktop.</li>
  <li><strong>Maintainability:</strong> Logic/presentation separation (pages call hooks, components receive props, API modules handle network calls) and centralized design tokens.</li>
</ul>

<h2 id="sec-3-3">3.3 User Roles and Permissions</h2>
<div class="table-caption" id="tab-3-1">Table 3.1: Role-Based Access Control Matrix</div>
<table>
  <thead>
    <tr><th style="width:32%;">Capability</th><th style="width:22%;">Student</th><th style="width:22%;">Faculty</th><th style="width:24%;">Admin</th></tr>
  </thead>
  <tbody>
    <tr><td>Skill Share, Find Teammates, Sessions, Search, Home</td><td>Full access</td><td>Full access</td><td>Full access</td></tr>
    <tr><td>Campus Copilot Chat, History, Profile Proposals</td><td>Full access</td><td>Full access</td><td>Full access</td></tr>
    <tr><td>Own Profile &amp; Campus Connect ID Edit</td><td>Allowed</td><td>Allowed</td><td>Allowed</td></tr>
    <tr><td>Delete Any Team Post (Override 24h Window)</td><td>Host (&le;24h only)</td><td>Host (&le;24h only)</td><td>Allowed anytime</td></tr>
    <tr><td>Admin Dashboard (<code>/admin</code>) &amp; Copilot Config</td><td>403 Forbidden</td><td>403 Forbidden</td><td>Allowed (<code>ADMIN_EMAILS</code>)</td></tr>
  </tbody>
</table>

<h2 id="sec-3-4">3.4 Hardware and Software Requirements</h2>
<div class="table-caption" id="tab-3-2">Table 3.2: Development and Runtime Environment Requirements</div>
<table>
  <thead>
    <tr><th style="width:28%;">Component</th><th style="width:36%;">Minimum Development Requirement</th><th style="width:36%;">Production / Verified Stack</th></tr>
  </thead>
  <tbody>
    <tr><td>Runtime</td><td>Node.js v20+ (verified on v24.15.0)</td><td>Node.js ESM + Express 4.21.2</td></tr>
    <tr><td>Frontend</td><td>Modern browser (Chrome/Edge/Firefox)</td><td>React 18.3.1 + Vite 6.2.0 + Router 6.29.0</td></tr>
    <tr><td>Database</td><td>MongoDB 6+ / Atlas M0 Free Tier (512 MB)</td><td>Mongoose 8.12.0 (Main + Agent DB)</td></tr>
    <tr><td>AI &amp; Auth Services</td><td>Free-tier Gemini API Key &amp; Google OAuth</td><td><code>@google/genai</code> 3.6.1, <code>google-auth-library</code> 11.3.1</td></tr>
  </tbody>
</table>

<h2 id="sec-3-5">3.5 Feasibility Analysis</h2>
<ul>
  <li><strong>Technical Feasibility:</strong> Built entirely on standard JavaScript/ESM across client and server workspaces, using mature libraries (Express, Mongoose, React Router) with 109 automated tests verifying controller invariants without external paid tooling.</li>
  <li><strong>Economic Feasibility:</strong> Zero-cost ($0) architecture utilizing MongoDB Atlas M0 free tier (512 MB), Google OAuth 2.0, and free-tier Gemini API guarded by per-minute rate limits, daily per-user quotas, and a zero-cost knowledge fast path.</li>
  <li><strong>Operational Feasibility:</strong> Supported by idempotent database seed scripts (<code>seed:demo</code>, <code>seed:copilot-config</code>), read-only storage audit (<code>db:audit</code>), and dry-run-first cleanup CLI (<code>db:cleanup</code>).</li>
</ul>

<!-- CHAPTER 4 -->
<div class="page-break"></div>
<h1 id="ch-4">4. SYSTEM DESIGN</h1>

<h2 id="sec-4-1">4.1 Overall System Architecture</h2>
<p>Campus Connect uses a three-tier client&ndash;server architecture. The React 18 SPA communicates via RESTful JSON endpoints over HTTPS (or Vite's <code>/api</code> dev proxy) using <code>credentials: 'include'</code> for <code>httpOnly</code> JWT cookies. The Express API routes requests through security, authentication, and rate-limiting middleware to domain controllers, persisting operational data in the primary MongoDB database and Copilot configuration in a separate agent database.</p>
<figure id="fig-4-1">
  ${diagrams.fig1_architecture}
  <figcaption class="figure-caption">Figure 4.1: Overall System Architecture of Campus Connect</figcaption>
</figure>

<h2 id="sec-4-2">4.2 Technology Stack</h2>
<div class="table-caption" id="tab-4-1">Table 4.1: Verified Technology Stack and Dependency Versions</div>
<table>
  <thead>
    <tr><th style="width:24%;">Layer</th><th style="width:26%;">Technology &amp; Version</th><th style="width:50%;">Role in System</th></tr>
  </thead>
  <tbody>
    <tr><td>Frontend UI</td><td><code>react</code> 18.3.1, <code>react-dom</code> 18.3.1</td><td>Component-based SPA rendering with hooks and context</td></tr>
    <tr><td>Routing &amp; Build</td><td><code>react-router-dom</code> 6.29.0, <code>vite</code> 6.2.0</td><td>Client-side routing, code bundling, and dev API proxy</td></tr>
    <tr><td>Backend Server</td><td><code>express</code> 4.21.2, <code>cors</code> 2.8.5, <code>helmet</code> 8.3.0</td><td>REST API, CORS origin allowlist, security headers</td></tr>
    <tr><td>Auth &amp; Crypto</td><td><code>jsonwebtoken</code> 9.0.3, <code>bcryptjs</code> 3.0.3, <code>google-auth-library</code> 11.3.1</td><td>Access/refresh JWTs, password hashing, Google ID token verification</td></tr>
    <tr><td>Database &amp; Upload</td><td><code>mongoose</code> 8.12.0, <code>multer</code> 2.0.2, <code>file-type</code> 19.6.0</td><td>Schema validation, TTL indexes, magic-byte verified avatar uploads</td></tr>
    <tr><td>Rate Limiting &amp; AI</td><td><code>express-rate-limit</code> 8.7.1, <code>@google/genai</code> 3.6.1</td><td>Sliding-window endpoint protection and Gemini tool calling</td></tr>
  </tbody>
</table>

<h2 id="sec-4-3">4.3 Monorepo &amp; Folder Structure</h2>
<pre><code>Campus Connect V1/
├── package.json              # Root workspaces (client, server), lint, test, docs:pdf, report:pdf
├── shared/                   # Cross-workspace constants &amp; validators (departments, timezone, username)
├── scripts/                  # check-fonts.js &amp; verification utilities
├── client/src/
│   ├── api/                  # Network-only API clients (auth, profileApi, searchApi, copilotApi, etc.)
│   ├── components/           # Shared UI (Avatar, Dialog, TagInput, CollapsibleSection, Toast, Navbar, Sidebar)
│   ├── constants/            # navigation.js, profileOptions.js, auth.js
│   ├── context/              # AuthContext.jsx
│   ├── features/             # Domain modules: home/, skillshare/, teammates/
│   ├── hooks/                # Data/state hooks (useAuth, useSearch, useCopilotChat, useProfile, etc.)
│   ├── pages/                # 22 React page components
│   └── styles/               # tokens.css, text-styles.css, dialog.css, tag-input.css, atlas-profile.css
└── server/src/
    ├── config/               # db.js, agentDb.js, campus.js, homeRanking.js, session.js
    ├── controllers/          # 11 domain controllers
    ├── copilot/agent/        # Seeded persona.md, scope.md, chips.json, knowledge/*.json
    ├── middleware/           # auth.js, copilot.js, errorHandler.js, profileUpload.js, rateLimiter.js
    ├── models/               # 20 Mongoose schemas
    ├── routes/               # 13 Express routers mounted under /api
    └── services/             # copilot/* (config, gemini, guard, proposals, strikes, suggestions, tools) &amp; retention/*</code></pre>

<h2 id="sec-4-4">4.4 Logic and Presentation Separation</h2>
<p>The frontend enforces a strict three-layer separation: <strong>API modules</strong> (<code>client/src/api/*</code> and <code>features/*/api.js</code>) own all HTTP requests; <strong>custom hooks</strong> (<code>useSearch</code>, <code>useProfile</code>, <code>useCopilotChat</code>, <code>useTeamPosts</code>) manage loading, error, debounce, and optimistic/refresh state; and <strong>page/presentational components</strong> render props cleanly without direct <code>fetch</code> calls.</p>

<h2 id="sec-4-5">4.5 Website Structure and Navigation</h2>
<figure id="fig-4-2">
  ${diagrams.fig2_sitemap}
  <figcaption class="figure-caption">Figure 4.2: Campus Connect Website Site Map</figcaption>
</figure>
<div class="table-caption" id="tab-4-2">Table 4.2: Complete Client Route Inventory (26 Route Entries in App.jsx)</div>
<table>
  <thead>
    <tr><th style="width:24%;">Path</th><th style="width:24%;">Page Component</th><th style="width:18%;">Access Rule</th><th style="width:34%;">Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>/login</code>, <code>/register</code></td><td><code>LoginPage</code></td><td>Public</td><td>Password sign-in/up &amp; Google OAuth PKCE</td></tr>
    <tr><td><code>/about</code>, <code>/terms</code>, <code>/privacy</code></td><td><code>AboutPage</code>, <code>LegalPage</code></td><td>Public</td><td>Platform info and legal policies</td></tr>
    <tr><td><code>/choose-id</code></td><td><code>ChooseIdPage</code></td><td>Protected</td><td>Mandatory Campus Connect ID onboarding</td></tr>
    <tr><td><code>/</code></td><td><code>HomePage</code></td><td>Protected</td><td>Campus feed, composer, status &amp; sessions</td></tr>
    <tr><td><code>/skills</code>, <code>/skills/new</code>, <code>/skills/mine</code>, <code>/skills/:id</code></td><td>Skill Share Pages (4)</td><td>Protected</td><td>Explore, create, manage requests, detail</td></tr>
    <tr><td><code>/find-teammates</code>, <code>/new</code>, <code>/:id</code>, <code>/hackathon</code></td><td>Find Teammates Pages (3)</td><td>Protected</td><td>Browse, create requirement, roster &amp; apply</td></tr>
    <tr><td><code>/sessions</code></td><td><code>SessionsPage</code></td><td>Protected</td><td>Upcoming Skill Share sessions &amp; Past teammates</td></tr>
    <tr><td><code>/search</code></td><td><code>SearchResultsPage</code></td><td>Protected</td><td>People/post search &amp; empty-state discovery</td></tr>
    <tr><td><code>/notifications</code></td><td><code>NotificationsPage</code></td><td>Protected</td><td>Important &amp; normal notification inbox</td></tr>
    <tr><td><code>/copilot/history</code></td><td><code>CopilotHistoryPage</code></td><td>Protected</td><td>Search, pin, rename, delete Copilot threads</td></tr>
    <tr><td><code>/profile</code>, <code>/profile/edit</code>, <code>/profile/:userId</code>, <code>/u/:username</code></td><td><code>ProfilePage</code>, <code>ProfileEditPage</code></td><td>Protected</td><td>Own/public profile, activity, edit form</td></tr>
    <tr><td><code>/admin</code></td><td><code>AdminDashboardPage</code></td><td>Admin Only</td><td>Copilot config draft/publish/rollback &amp; trends</td></tr>
    <tr><td><code>*</code></td><td><code>NotFoundPage</code></td><td>Any</td><td>404 fallback page</td></tr>
  </tbody>
</table>
<p>Navigation is centralized in <code>client/src/constants/navigation.js</code>: desktop renders a persistent left <code>Sidebar</code> with primary items (Home, Find Teammates, Skill Share, Search, Sessions), secondary items (Profile, About, and role-gated Admin Dashboard), and a sticky top <code>Navbar</code> with search bar, notification bell dropdown, Copilot trigger, and user menu. Mobile viewports (&lt;820 px) render a 4-item <code>BottomTabBar</code> plus a &ldquo;More&rdquo; drawer.</p>

<h2 id="sec-4-6">4.6 UI Design System (Campus Atlas)</h2>
<div class="table-caption" id="tab-4-3">Table 4.3: Campus Atlas Design Tokens (tokens.css &amp; text-styles.css)</div>
<table>
  <thead>
    <tr><th style="width:28%;">Token / Rule</th><th style="width:28%;">Value</th><th style="width:44%;">Application</th></tr>
  </thead>
  <tbody>
    <tr><td><code>--atlas-bg</code> / <code>--atlas-surface</code></td><td><code>#FAFBF5</code> / <code>#FFFFFF</code></td><td>Light-only warm cream canvas and card surface</td></tr>
    <tr><td><code>--atlas-primary</code> / <code>hover</code></td><td><code>#16766D</code> / <code>#115F58</code></td><td>Primary CTAs, active tabs, and focus rings</td></tr>
    <tr><td><code>--atlas-text</code> / <code>--atlas-text-muted-strong</code></td><td><code>#174C49</code> / <code>#5B7270</code></td><td>Primary ink and AA-contrast secondary metadata</td></tr>
    <tr><td><code>--atlas-sky-surface</code> / <code>--atlas-soft-green</code></td><td><code>#EDF6F8</code> / <code>#E3F1E7</code></td><td>Subtle card headers, badges, and chip surfaces</td></tr>
    <tr><td><code>--atlas-danger</code> / <code>--atlas-danger-surface</code></td><td><code>#B42318</code> / <code>#FEF2F2</code></td><td>Destructive actions and alert banners</td></tr>
    <tr><td>Two-Font Rule</td><td>Lora Bold (700) + Inter (400&ndash;700)</td><td>Lora only for wordmark, page <code>h1</code>, profile name, auth/public headings; Inter everywhere else (&ge;12 px)</td></tr>
    <tr><td>Radii &amp; Targets</td><td>12 px card, 10 px btn, 8 px input</td><td>48 px control height, 44 px minimum tap target, 2 px+2 px teal focus ring</td></tr>
  </tbody>
</table>

<h2 id="sec-4-7">4.7 Database Design &amp; Two-Database Split</h2>
<p>Campus Connect separates operational user data (19 models in <code>campus_connect</code>) from AI agent governance data (<code>CopilotAgentConfig</code> in <code>campus_connect_agent</code> via <code>server/src/config/agentDb.js</code>). This guarantees that user deletions and retention cleanups never touch published agent prompts or knowledge entries, and allows independent URI scaling via <code>AGENT_MONGO_URI</code>.</p>
<figure id="fig-4-3">
  ${diagrams.fig3_er_full}
  <figcaption class="figure-caption">Figure 4.3: Full Entity&ndash;Relationship Diagram Across Primary and Agent Databases</figcaption>
</figure>

<h2 id="sec-4-8">4.8 API Design Conventions</h2>
<p>All 85 endpoints under <code>/api</code> return a uniform JSON envelope: <code>{ "success": true, "data": ... }</code> on success and <code>{ "success": false, "error": { "code", "message", "field?" } }</code> on failure. List endpoints use cursor pagination (capped at <code>limit &le; 20</code>). Rate limits are enforced per route family via <code>express-rate-limit</code> (e.g., 100/15m for auth/feed/search, 60/15m for Skill Share/Teammates, 30/15m for profile updates, and configurable per-minute + daily MongoDB quotas for Copilot).</p>

<h2 id="sec-4-9">4.9 UML and Sequence Diagrams</h2>
<figure id="fig-4-4">
  ${diagrams.fig4_use_case}
  <figcaption class="figure-caption">Figure 4.4: UML Use Case Diagram by Campus Role</figcaption>
</figure>
<figure id="fig-4-5">
  ${diagrams.fig5_seq_jwt}
  <figcaption class="figure-caption">Figure 4.5: Sequence Diagram — Password Login and Refresh Token Rotation</figcaption>
</figure>
<figure id="fig-4-6">
  ${diagrams.fig6_seq_oauth}
  <figcaption class="figure-caption">Figure 4.6: Sequence Diagram — Google OAuth 2.0 with PKCE Verification</figcaption>
</figure>

<h2 id="sec-4-10">4.10 Data Flow Diagrams (Level 0 &amp; Level 1)</h2>
<figure id="fig-4-7">
  ${diagrams.fig7_dfd0}
  <figcaption class="figure-caption">Figure 4.7: Data Flow Diagram — Level 0 (Context Diagram)</figcaption>
</figure>
<figure id="fig-4-8">
  ${diagrams.fig8_dfd1}
  <figcaption class="figure-caption">Figure 4.8: Data Flow Diagram — Level 1 (Processes and Data Stores)</figcaption>
</figure>

<h2 id="sec-4-11">4.11 Security Design</h2>
<ul>
  <li><strong>Credential &amp; Token Security:</strong> Passwords hashed with <code>bcryptjs</code>; refresh tokens hashed with SHA-256 in <code>Session</code>; access and refresh tokens stored in <code>httpOnly</code>, <code>SameSite</code> cookies.</li>
  <li><strong>PKCE &amp; OAuth State Binding:</strong> Google OAuth uses cryptographic <code>state</code> + S256 <code>code_verifier</code> persisted in short-lived <code>OAuthAttempt</code> records (10-minute TTL) and domain-checked against <code>ALLOWED_EMAIL_DOMAIN</code>.</li>
  <li><strong>Server-Side RBAC &amp; Ownership:</strong> Roles (<code>student</code>, <code>faculty</code>, <code>admin</code>) are derived server-side; users never supply their own role. Admin access is gated by <code>ADMIN_EMAILS</code>.</li>
  <li><strong>Privacy &amp; Input Sanitization:</strong> All user text is stored and rendered as plain text (no <code>dangerouslySetInnerHTML</code>). Mongoose <code>ValidationError</code>, <code>CastError</code>, and 5xx internals are sanitized in <code>errorHandler.js</code>. Avatar uploads check MIME + magic bytes via <code>file-type</code>.</li>
  <li><strong>Copilot Guard Rails:</strong> Deterministic prompt-injection detection, 3-strike exponential lockout (10m&ndash;1h), regex output denylist, external URL blocking, and tool-ID hydration prevent hallucinated references or system leakage.</li>
</ul>
`;
}
