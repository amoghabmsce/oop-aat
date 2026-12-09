export function getChapter5Main(diagrams, { readCodeSnippet, escHtml }) {
  const snipSkillLimit = escHtml(readCodeSnippet('server/src/controllers/skillShareController.js', 529, 556));
  const snipSkillSession = escHtml(readCodeSnippet('server/src/controllers/skillShareController.js', 995, 1029));
  const snipTeamJoin = escHtml(readCodeSnippet('server/src/controllers/teammateController.js', 1048, 1075));
  const snipTeamAdmit = escHtml(readCodeSnippet('server/src/controllers/teammateController.js', 1145, 1177));
  const snipCopilotGuard = escHtml(readCodeSnippet('server/src/services/copilot/guard.js', 135, 174));
  const snipCopilotLimits = escHtml(readCodeSnippet('server/src/services/copilot/constants.js', 9, 32));
  const snipAgentDb = escHtml(readCodeSnippet('server/src/config/agentDb.js', 28, 52));

  return `
<div class="page-break"></div>
<h1 id="ch-5">5. IMPLEMENTATION</h1>

<h2 id="sec-5-1">5.1 Skill Share Module</h2>
<h3 id="sec-5-1-1">5.1.1 Purpose and User Flow</h3>
<p>The <strong>Skill Share</strong> module connects campus peers for reciprocal knowledge exchange. Students and faculty publish structured offers either to teach a skill (<code>type: 'teach'</code>) or request peer mentorship (<code>type: 'learn'</code>). Interested peers browse listings, inspect author details, send a short connection request, and&mdash;once confirmed by the post author&mdash;schedule concrete in-person or campus study sessions.</p>

<h3 id="sec-5-1-2">5.1.2 Screen-by-Screen Implementation</h3>
<ul>
  <li><strong>Explore Page (<code>/skills</code>, <code>SkillShareExplorePage.jsx</code>):</strong> Provides a Teaching/Learning segmented switch, category chips (Programming, Design, Data &amp; AI, Hardware &amp; IoT, Academics, Career &amp; Prep, Creative &amp; Media, Other), real-time search, open-first card ordering, and cursor-based pagination.</li>
  <li><strong>Create Skill Post (<code>/skills/new</code>, <code>SkillShareNewPage.jsx</code>):</strong> Validates title (3&ndash;80 chars), category, up to 10 tags via the unified <code>TagInput</code>, description, and availability window.</li>
  <li><strong>Post Detail (<code>/skills/:id</code>, <code>SkillShareDetailPage.jsx</code>):</strong> Displays full listing metadata, author card linking to <code>/u/:username</code>, viewer-specific state (<code>author</code>, <code>none</code>, <code>pending</code>, <code>confirmed</code>, <code>declined</code>), the <code>RequestModal</code> for sending requests, and host actions (Close, Reopen, Delete via <code>ConfirmModal</code>).</li>
  <li><strong>My Skill Share (<code>/skills/mine</code>, <code>SkillShareMinePage.jsx</code>):</strong> Organizes incoming/outgoing requests, confirmed peer connections with a <code>SessionModal</code> scheduler, and the user&rsquo;s own listings.</li>
</ul>

<h3 id="sec-5-1-3">5.1.3 Data Model &amp; ER Excerpt</h3>
<figure id="fig-5-1">
  ${diagrams.fig9_er_skillshare}
  <figcaption class="figure-caption">Figure 5.1: Skill Share Entity&ndash;Relationship Excerpt</figcaption>
</figure>
<ul>
  <li><code>SkillPost</code>: Stores <code>authorId</code>, <code>type</code> (<code>teach</code> | <code>learn</code>), <code>title</code>, <code>titleLower</code>, <code>category</code>, <code>tags[]</code> (max 10), <code>description</code>, <code>availability</code>, and <code>status</code> (<code>open</code> | <code>closed</code>).</li>
  <li><code>SkillRequest</code>: Stores <code>postId</code> (nullable on post delete), <code>postTitle</code> snapshot, <code>fromId</code>, <code>toId</code>, <code>message</code>, and <code>status</code> (<code>pending</code> | <code>confirmed</code> | <code>declined</code> | <code>cancelled</code>).</li>
  <li><code>SkillSession</code>: Stores <code>requestId</code>, <code>title</code>, <code>startAt</code>, <code>endAt</code>, <code>place</code>, <code>notes</code>, <code>status</code> (<code>upcoming</code> | <code>cancelled</code>), and <code>createdBy</code>, deriving virtual completion when <code>endAt</code> passes.</li>
</ul>

<h3 id="sec-5-1-4">5.1.4 Endpoint Reference</h3>
<div class="table-caption" id="tab-5-1">Table 5.1: Skill Share API Endpoints (<code>/api/skills</code>)</div>
<table>
  <thead>
    <tr><th style="width:12%;">Method</th><th style="width:32%;">Path</th><th style="width:20%;">Rate Limit</th><th style="width:36%;">Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>GET</code></td><td><code>/posts</code></td><td>Standard Auth</td><td>List &amp; filter posts (type, category, q, cursor)</td></tr>
    <tr><td><code>POST</code></td><td><code>/posts</code></td><td>60 / 15 min</td><td>Create new Skill Share listing</td></tr>
    <tr><td><code>GET</code></td><td><code>/posts/:id</code></td><td>Standard Auth</td><td>Get post detail + computed <code>viewerState</code></td></tr>
    <tr><td><code>PATCH</code></td><td><code>/posts/:id/close</code>, <code>/reopen</code></td><td>60 / 15 min</td><td>Author-only close or reopen post</td></tr>
    <tr><td><code>DELETE</code></td><td><code>/posts/:id</code></td><td>Standard Auth</td><td>Author-only delete with cascade cleanup</td></tr>
    <tr><td><code>POST</code></td><td><code>/requests</code></td><td>60 / 15 min</td><td>Send request (blocks self, closed, duplicate, &ge;5 pending)</td></tr>
    <tr><td><code>GET</code></td><td><code>/requests</code>, <code>/pending-count</code></td><td>Standard Auth</td><td>List incoming/outgoing/confirmed requests</td></tr>
    <tr><td><code>PATCH</code></td><td><code>/requests/:id/confirm</code>, <code>/decline</code></td><td>60 / 15 min</td><td>Recipient confirms or declines pending request</td></tr>
    <tr><td><code>PATCH</code></td><td><code>/requests/:id/cancel</code>, <code>/cancel-connection</code></td><td>60 / 15 min</td><td>Sender cancels pending or participant ends connection</td></tr>
    <tr><td><code>POST</code></td><td><code>/sessions</code>, <code>PATCH /sessions/:id/cancel</code></td><td>60 / 15 min</td><td>Schedule session (with conflict check) or cancel</td></tr>
    <tr><td><code>GET</code></td><td><code>/sessions/upcoming</code></td><td>Standard Auth</td><td>Fetch upcoming Skill Share sessions</td></tr>
  </tbody>
</table>

<h3 id="sec-5-1-5">5.1.5 Business Rules, Limits, and Sequence Flow</h3>
<figure id="fig-5-2">
  ${diagrams.fig10_seq_skillshare}
  <figcaption class="figure-caption">Figure 5.2: Skill Share Sequence Diagram (Request, Confirm, and Session Scheduling)</figcaption>
</figure>
<div class="table-caption" id="tab-5-2">Table 5.2: Skill Share Server-Enforced Rules and Error Codes</div>
<table>
  <thead>
    <tr><th style="width:30%;">Rule / Limit</th><th style="width:22%;">Error Code &amp; HTTP</th><th style="width:48%;">Enforcement Behavior</th></tr>
  </thead>
  <tbody>
    <tr><td>Self-request prevention</td><td><code>FORBIDDEN</code> (403)</td><td>Author cannot request connection on own SkillPost</td></tr>
    <tr><td>Pending request cap</td><td><code>LIMIT</code> (429)</td><td>Maximum 5 active <code>pending</code> outgoing requests per user</td></tr>
    <tr><td>Duplicate request guard</td><td><code>DUPLICATE</code> (409)</td><td>One request per <code>(postId, fromId)</code> pair</td></tr>
    <tr><td>Closed listing guard</td><td><code>CLOSED</code> (400)</td><td>Cannot send requests on closed posts</td></tr>
    <tr><td>Overlap detection</td><td>Non-blocking flag</td><td><code>conflict: true</code> returned if user has overlapping upcoming session</td></tr>
  </tbody>
</table>

<div class="code-caption">Listing 5.1: Self-request, closed-post, and 5-pending-request enforcement in <code>server/src/controllers/skillShareController.js</code></div>
<pre><code>${snipSkillLimit}</code></pre>

<div class="code-caption">Listing 5.2: Non-blocking schedule conflict check and notification dispatch in <code>server/src/controllers/skillShareController.js</code></div>
<pre><code>${snipSkillSession}</code></pre>

<h3 id="sec-5-1-6">5.1.6 Notifications, Privacy, and Test Coverage</h3>
<p>Skill Share triggers important notifications for incoming requests (<code>skill_request_received</code>), confirmations (<code>skill_request_confirmed</code>), and scheduled/cancelled sessions (<code>session_set_up</code>, <code>session_cancelled</code>), and normal notifications for declines. All author and partner projections pass through <code>sanitizePerson()</code>, stripping email and phone fields. Automated verification in <code>server/test/skills.test.js</code> and <code>server/test/fix-batch.test.js</code> covers schema limits, query/body validation, auth guards, and self-request rejection.</p>

<!-- 5.2 FIND TEAMMATES -->
<div class="page-break"></div>
<h2 id="sec-5-2">5.2 Find Teammates Module</h2>
<h3 id="sec-5-2-1">5.2.1 Purpose and User Flow</h3>
<p><strong>Find Teammates</strong> coordinates project, hackathon, competition, and study-group team formation. Team leads publish structured listings specifying event dates, campus deadlines, target team size, and open roles with role-specific skills. Eligible peers apply to join, while hosts review pending applicants and atomically admit or decline them without risking over-capacity race conditions.</p>

<h3 id="sec-5-2-2">5.2.2 Screen-by-Screen Implementation</h3>
<ul>
  <li><strong>Team List (<code>/find-teammates</code>, <code>FindTeammatesListPage.jsx</code>):</strong> Displays open listings first (newest within open and closed/full/expired buckets), keyword filtering, and view chips (<code>All</code>, <code>My posts</code>, <code>Teams I joined</code>).</li>
  <li><strong>Post Requirement (<code>/find-teammates/new</code>, <code>FindTeammatesNewPage.jsx</code>):</strong> Uses <code>TeamRequirementForm</code> with segmented category/mode controls, campus-timezone date validation, <code>NumberStepper</code> for team size, <code>RoleRowsEditor</code> (up to 5 roles &times; 5 skills), and unified <code>TagInput</code>.</li>
  <li><strong>Team Detail &amp; Roster (<code>/find-teammates/:id</code>, <code>FindTeammatesDetailPage.jsx</code>):</strong> Computes viewer eligibility via shared <code>getTeamAction(post)</code> in <code>client/src/utils/teamAction.js</code>, hiding Apply controls for hosts, current members, pending/declined applicants, and full/closed/expired listings. Hosts see pending applicants with Admit/Decline actions, Close/Reopen controls, and 24-hour Delete confirmation.</li>
</ul>

<h3 id="sec-5-2-3">5.2.3 Data Model &amp; ER Excerpt</h3>
<figure id="fig-5-3">
  ${diagrams.fig11_er_teammates}
  <figcaption class="figure-caption">Figure 5.3: Find Teammates Entity&ndash;Relationship Excerpt</figcaption>
</figure>
<ul>
  <li><code>TeamPost</code>: Tracks <code>host_id</code>, <code>title</code>, <code>category</code> (<code>project</code> | <code>hackathon</code> | <code>competition</code> | <code>study_group</code>), <code>event_name</code>, <code>event_date</code>, <code>event_mode</code> (<code>campus</code> | <code>online</code> | <code>hybrid</code>), <code>apply_by</code>, <code>team_size</code> (2&ndash;10), <code>member_count</code>, <code>roles[]</code>, and <code>status</code> (<code>open</code> | <code>closed</code>).</li>
  <li><code>TeamMember</code>: Unique compound index on <code>(post_id, user_id)</code> with <code>status</code> in <code>pending</code> | <code>member</code> | <code>declined</code>.</li>
  <li><code>TeamHistory</code>: Compact past-teammates summary storing <code>ownerId</code> and <code>teammateIds[]</code> for formed teams.</li>
</ul>

<h3 id="sec-5-2-4">5.2.4 Endpoint Reference</h3>
<div class="table-caption" id="tab-5-3">Table 5.3: Find Teammates API Endpoints (<code>/api/teammates</code>)</div>
<table>
  <thead>
    <tr><th style="width:12%;">Method</th><th style="width:34%;">Path</th><th style="width:18%;">Rate Limit</th><th style="width:36%;">Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>GET</code></td><td><code>/</code>, <code>/my-team-count</code></td><td>Standard Auth</td><td>List posts (open-first) &amp; active non-host count</td></tr>
    <tr><td><code>POST</code></td><td><code>/</code></td><td>60 / 15 min</td><td>Create listing with strict field &amp; date checks</td></tr>
    <tr><td><code>GET</code></td><td><code>/:id</code></td><td>Standard Auth</td><td>Get detail, roster, applicants (host-only), normalized legacy fields</td></tr>
    <tr><td><code>POST</code></td><td><code>/:id/status</code></td><td>Standard Auth</td><td>Host closes or reopens listing via <code>updateOne</code></td></tr>
    <tr><td><code>DELETE</code></td><td><code>/:id</code></td><td>Standard Auth</td><td>Host (&le;24h) or admin delete after ensuring <code>TeamHistory</code></td></tr>
    <tr><td><code>POST</code> / <code>DELETE</code></td><td><code>/:id/join</code></td><td>60 / 15 min</td><td>Apply to team or withdraw pending request</td></tr>
    <tr><td><code>POST</code></td><td><code>/:id/applicants/:userId/admit</code>, <code>/decline</code></td><td>60 / 15 min</td><td>Atomic admit (with tx) or permanent decline</td></tr>
    <tr><td><code>POST</code> / <code>DELETE</code></td><td><code>/:id/leave</code>, <code>/:id/members/:userId</code></td><td>Standard Auth</td><td>Non-host leave or host remove member</td></tr>
    <tr><td><code>GET</code> / <code>DELETE</code></td><td><code>/past</code>, <code>/past/:id</code></td><td>60 / 15 min</td><td>List or delete compacted Past Teammates entries</td></tr>
  </tbody>
</table>

<h3 id="sec-5-2-5">5.2.5 Atomic Admission, Quotas, and Sequence Flow</h3>
<figure id="fig-5-4">
  ${diagrams.fig12_seq_teammates}
  <figcaption class="figure-caption">Figure 5.4: Find Teammates Apply and Atomic Admit Sequence Diagram</figcaption>
</figure>
<div class="table-caption" id="tab-5-4">Table 5.4: Find Teammates Business Rules and Quotas</div>
<table>
  <thead>
    <tr><th style="width:30%;">Rule / Limit</th><th style="width:22%;">Error Code &amp; HTTP</th><th style="width:48%;">Enforcement Behavior</th></tr>
  </thead>
  <tbody>
    <tr><td>3-team non-host cap</td><td><code>LIMIT</code> / <code>APPLICANT_LIMIT</code> (400)</td><td>Users can belong to at most 3 non-hosted active teams; hosting is uncapped</td></tr>
    <tr><td>Host self-apply block</td><td><code>FORBIDDEN</code> (403)</td><td>Host cannot join own listing; UI hides Apply buttons via <code>getTeamAction</code></td></tr>
    <tr><td>Campus-timezone expiry</td><td><code>CLOSED</code> / <code>EXPIRED</code> (400)</td><td>Dates compared against <code>getTodayInCampusTz()</code> (<code>CAMPUS_TZ</code>)</td></tr>
    <tr><td>Declined re-apply block</td><td><code>DUPLICATE</code> (400)</td><td>Declined row remains in <code>TeamMember</code>, preventing re-application</td></tr>
    <tr><td>24h host delete window</td><td><code>DELETE_WINDOW_EXPIRED</code> (403)</td><td>Hosts may delete only within 24 hours; admins can delete anytime</td></tr>
  </tbody>
</table>

<div class="code-caption">Listing 5.3: Join eligibility and 3-team quota enforcement in <code>server/src/controllers/teammateController.js</code></div>
<pre><code>${snipTeamJoin}</code></pre>

<div class="code-caption">Listing 5.4: Transactional admission check preventing race-condition over-capacity in <code>server/src/controllers/teammateController.js</code></div>
<pre><code>${snipTeamAdmit}</code></pre>

<h3 id="sec-5-2-6">5.2.6 Notifications, Legacy Tolerance, and Test Coverage</h3>
<p>Join requests, admissions, declines, and member removals trigger prioritized notifications. To tolerate older listings created before strict enum updates, <code>setStatus</code> updates status via <code>TeamPost.updateOne</code> without revalidating unchanged fields, while <code>getPost</code> normalizes legacy <code>category</code> and <code>event_mode</code> values on read. Automated tests in <code>server/test/teammates.test.js</code> and <code>server/test/fix-batch.test.js</code> verify concurrency admission, 3-team quotas, legacy status updates, and privacy stripping.</p>

<!-- 5.3 CAMPUS COPILOT -->
<div class="page-break"></div>
<h2 id="sec-5-3">5.3 Campus Copilot Module</h2>
<h3 id="sec-5-3-1">5.3.1 Purpose and Drawer Architecture</h3>
<p><strong>Campus Copilot</strong> is an integrated AI assistant accessible from the top navigation bar via <code>CopilotDrawer.jsx</code>, paired with a dedicated history manager (<code>/copilot/history</code>) and &ldquo;For you&rdquo; recommendation strips. Unlike unconstrained chatbots, Copilot operates within strict campus boundaries: it answers platform how-to questions, searches Skill Share, Find Teammates, and People records via strict tool schemas, and proposes profile updates that require explicit user confirmation before writing.</p>

<h3 id="sec-5-3-2">5.3.2 Chat Pipeline &amp; Knowledge Fast Path</h3>
<figure id="fig-5-5">
  ${diagrams.fig14_seq_copilot_chat}
  <figcaption class="figure-caption">Figure 5.5: Campus Copilot Chat Pipeline (Fast Path, Gemini Tools, and Output Guard)</figcaption>
</figure>
<ol>
  <li><strong>Concurrency &amp; Rate Guards:</strong> Rejects concurrent in-flight requests per user, enforces per-minute rate limits (<code>COPILOT_RATE_PER_MIN</code>, default 10/min), and checks active strike cooldowns.</li>
  <li><strong>Deterministic Probe Check:</strong> Scans user input for prompt-injection patterns; violations increment <code>CopilotStrike</code> (3 strikes within 15 minutes trigger a 10-minute lockout, doubling up to 1 hour, decaying after 24 hours).</li>
  <li><strong>Zero-Cost Knowledge Fast Path:</strong> Matches greetings and published knowledge entries (stored in <code>campus_connect_agent</code>) before calling Gemini, returning verified answers with 0 model calls and 0 daily quota consumption.</li>
  <li><strong>Model Execution &amp; Output Guard:</strong> Checks daily quota (<code>COPILOT_DAILY_LIMIT</code>, default 40/day), invokes Gemini (<code>maxOutputTokens: 1024</code>, 15 s timeout, 1 retry on <code>MAX_TOKENS</code>/invalid JSON) with four read/proposal tools, drops any card IDs not returned by tools, enforces the 600-character sentence-boundary limit, and runs regex denylist + external URL checks before persisting compact ID references in <code>CopilotMessage</code>.</li>
</ol>

<h3 id="sec-5-3-3">5.3.3 Separate Agent Database, Tools, and Profile Proposals</h3>
<figure id="fig-5-6">
  ${diagrams.fig13_er_copilot}
  <figcaption class="figure-caption">Figure 5.6: Campus Copilot Dual-Database Entity&ndash;Relationship Excerpt</figcaption>
</figure>
<p>Agent prompts, locked rules, starter chips, and knowledge entries are versioned in <code>CopilotAgentConfig</code> inside the separate <code>campus_connect_agent</code> database (<code>server/src/config/agentDb.js</code>). Admins edit drafts, publish versions, and roll back via <code>/admin</code> without code redeploys, while locked rules in code cannot be overridden by draft config text.</p>
<figure id="fig-5-7">
  ${diagrams.fig15_seq_copilot_proposal}
  <figcaption class="figure-caption">Figure 5.7: Copilot Confirm-Before-Write Profile Proposal Sequence Diagram</figcaption>
</figure>
<p>When a user asks Copilot to update their profile, the <code>propose_profile_update</code> tool creates a 15-minute <code>CopilotProfileProposal</code> covering only whitelisted fields (<code>headline</code>, <code>bio</code>, <code>skillsITeach</code>, <code>skillsIWantToLearn</code>, <code>interests</code>, <code>availabilityStatus</code>, <code>department</code>, <code>yearOfStudy</code>). The UI renders a preview card; writing to <code>User</code> occurs only when the user clicks Confirm (<code>POST /api/copilot/proposals/:id/confirm</code>).</p>

<h3 id="sec-5-3-4">5.3.4 Endpoints, Limits, and Code Excerpts</h3>
<div class="table-caption" id="tab-5-5">Table 5.5: Campus Copilot API Endpoints (<code>/api/copilot</code>)</div>
<table>
  <thead>
    <tr><th style="width:14%;">Method</th><th style="width:36%;">Path</th><th style="width:16%;">Access</th><th style="width:34%;">Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>POST</code></td><td><code>/chat</code></td><td>Auth + Rate</td><td>Execute guarded chat pipeline (max 16 KB body)</td></tr>
    <tr><td><code>POST</code></td><td><code>/proposals/:id/confirm</code>, <code>/cancel</code></td><td>Owner</td><td>Apply or discard profile proposal</td></tr>
    <tr><td><code>GET</code> / <code>POST</code></td><td><code>/suggestions</code>, <code>/suggestions/:kind/:id/dismiss</code></td><td>Owner</td><td>Cached &ldquo;For you&rdquo; matches (6h TTL) &amp; 90d dismissals</td></tr>
    <tr><td><code>GET/PATCH/DELETE</code></td><td><code>/conversations</code>, <code>/conversations/:id</code></td><td>Owner (404)</td><td>List, search, pin, rename, delete one, clear all</td></tr>
    <tr><td><code>GET/PUT/POST</code></td><td><code>/admin/config/*</code>, <code>/admin/trends</code></td><td>Admin (403)</td><td>Draft, publish, rollback versions &amp; read trends</td></tr>
  </tbody>
</table>

<div class="code-caption">Listing 5.5: Guardrails and bounded response limits in <code>server/src/services/copilot/constants.js</code></div>
<pre><code>${snipCopilotLimits}</code></pre>

<div class="code-caption">Listing 5.6: Separate agent database connection resolution in <code>server/src/config/agentDb.js</code></div>
<pre><code>${snipAgentDb}</code></pre>

<div class="code-caption">Listing 5.7: Output guard scope and tool-ID verification in <code>server/src/services/copilot/guard.js</code></div>
<pre><code>${snipCopilotGuard}</code></pre>

<h3 id="sec-5-3-5">5.3.5 Copilot Verification Coverage</h3>
<p>Automated tests in <code>server/test/copilot.test.js</code> verify output guard denylists, unverified-ID stripping, deterministic probe detection, 3-strike exponential lockouts, HTTP auth/ownership isolation (returning 404 rather than 403 on other users&rsquo; conversations), fast-path zero-model hits, config precedence against malicious prompts, admin-only RBAC, profile proposal lifecycle, dual-database isolation, and <code>MAX_TOKENS</code> retry handling.</p>
`;
}
