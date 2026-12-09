export function getChapter5Other() {
  return `
<div class="page-break"></div>
<h2 id="sec-5-4">5.4 Authentication, Sessions, and Role-Based Access Control</h2>
<p>Authentication in <code>server/src/controllers/authController.js</code> and <code>googleAuthController.js</code> supports email/password sign-up and login alongside Google OAuth 2.0 with PKCE. Passwords are hashed via <code>bcryptjs</code>, while user roles (<code>student</code>, <code>faculty</code>, <code>admin</code>) are assigned exclusively on the server (with <code>admin</code> gated by <code>ADMIN_EMAILS</code>). Sessions issue short-lived JWT access cookies and SHA-256-hashed refresh tokens persisted in <code>Session</code> with TTL expiry, rotating on <code>POST /api/auth/refresh</code> and revoking on logout.</p>

<h2 id="sec-5-5">5.5 Campus Connect ID (<code>@username</code>) and Onboarding</h2>
<p>Every user holds a unique, case-insensitive lowercase <code>username</code> validated by shared rules in <code>shared/validators/username.js</code> (3&ndash;20 characters, <code>a&ndash;z</code>, <code>0&ndash;9</code>, <code>_</code>, <code>.</code>; no leading, trailing, or consecutive periods; not all digits; not in the reserved word list). Live availability is checked via <code>GET /api/auth/username-available</code> with verified fallback suggestions. Users signing in without an ID are routed to <code>/choose-id</code> by <code>ProtectedRoute</code>, and existing users may change their ID once every 30 days via <code>PATCH /api/profiles/me/username</code>.</p>

<h2 id="sec-5-6">5.6 Public and Own Profile with Activity Sections</h2>
<p><code>ProfilePage.jsx</code> serves both own (<code>/profile</code>) and public (<code>/u/:username</code>, <code>/profile/:userId</code>) profiles. Non-owner views strictly omit <code>email</code> and <code>collegeEmail</code>, display neutral empty states in <code>AboutCard</code> and <code>SkillsCard</code>, and wrap <code>ProfilePostsSection</code> (Created &amp; Ongoing activity tabs reusing <code>SkillCard</code> and <code>TeamCard</code>) inside <code>CollapsibleSection</code>. <code>ProfileEditPage.jsx</code> supports editing bio, headline, skills, interests, cover theme, Campus Connect ID, and magic-byte verified avatar uploads (<code>POST /api/profiles/me/avatar</code>).</p>

<h2 id="sec-5-7">5.7 Home Feed</h2>
<p><code>HomePage.jsx</code> integrates a <code>RequirementComposer</code> for quick campus posts, <code>FeedFilter</code> tabs, cursor-paginated <code>HomeFeedCard</code> items (supporting Skill Share and Team posts), <code>HomeUpcomingSessions</code>, and peer suggestions via <code>/api/home/status</code>, <code>/api/home/sessions</code>, <code>/api/home/suggestions</code>, and <code>/api/feed</code>.</p>

<h2 id="sec-5-8">5.8 Sessions and Past Teammates</h2>
<p><code>SessionsPage.jsx</code> (<code>/sessions</code>) combines upcoming Skill Share sessions (with cancellation controls) and a compacted <strong>Past Teammates</strong> archive (<code>PastTeammatesSection.jsx</code>). <code>teamHistoryService.js</code> lazily and idempotently records <code>TeamHistory</code> entries for formed teams (at least one admitted non-host member) before any <code>TeamPost</code> or <code>TeamMember</code> deletion, resolving teammate IDs live to public fields or <code>"Former member"</code> if inactive.</p>

<h2 id="sec-5-9">5.9 Search and Recommendations</h2>
<p><code>SearchResultsPage.jsx</code> and <code>searchController.js</code> provide debounced (300 ms) search across active people (<code>@username</code> normalization, prefix ranking, name matching, never email) and Skill Share/Team posts (open-first ordering, <code>type</code>/<code>kind</code>/<code>openOnly</code> filters, cursor pagination). When the query is empty, <code>GET /api/search/suggestions</code> surfaces up to 6 suggested people (with fixed reason tags), 4 open Skill Share posts, and 4 open Teams alongside the user&rsquo;s last 5 local recent searches. Navigating away from <code>/search</code> clears the navbar search field.</p>

<h2 id="sec-5-10">5.10 Notifications (Important vs. Normal)</h2>
<p>In-app notifications are managed by <code>NotificationBell.jsx</code>, <code>NotificationDropdown.jsx</code>, and <code>NotificationsPage.jsx</code>. Server-side categorization separates actionable alerts (<code>priority: 'important'</code>: incoming skill requests, team join requests, admissions, sessions) from informational updates (<code>priority: 'normal'</code>: declines), supporting mark-read, mark-all-read, deletion, and automatic 60-day TTL expiry.</p>

<h2 id="sec-5-11">5.11 Admin Dashboard</h2>
<p><code>AdminDashboardPage.jsx</code> (<code>/admin</code>, restricted to <code>role === 'admin'</code>) enables administrators to inspect published Copilot configurations, edit draft system prompts, knowledge entries, and starter chips, publish new versioned snapshots, roll back to any prior version, and review Copilot category and fallback usage trends.</p>

<h2 id="sec-5-12">5.12 Shared UI System</h2>
<p>Reusable UI primitives in <code>client/src/components/</code> eliminate duplicate markup and enforce accessibility: <code>Dialog.jsx</code> (centered portal modal with focus trap and <code>role="alertdialog"</code> support for <code>ConfirmModal</code>, <code>UnsavedChangesModal</code>, <code>RequestModal</code>, <code>SessionModal</code>, and <code>PostRequirementModal</code>), <code>Toast.jsx</code> (status-specific icons + <code>sr-only</code> labels), <code>CollapsibleSection.jsx</code> (44 px toggle + persisted state), <code>TagInput.jsx</code> (inline chips, Enter/comma/paste splitting, Backspace chip focus, polite live region), and <code>Avatar.jsx</code>.</p>

<h2 id="sec-5-13">5.13 Data Retention and Atlas Free-Tier Storage Hygiene</h2>
<p>Designed for MongoDB Atlas M0 (512 MB), the system enforces TTL indexes across transient collections (<code>Session</code>, <code>OAuthAttempt</code>, 60d <code>Notification</code>, 90d <code>SuggestionDismissal</code>, 7d <code>CopilotProfileProposal</code>, 24h <code>CopilotStrike</code>, 48h+ <code>CopilotUsage</code>, 6h <code>CopilotSuggestionCache</code>), caps conversations at 200 messages, stores IDs instead of duplicated card payloads, and provides <code>npm run db:audit</code> and dry-run-first <code>npm run db:cleanup --yes</code>.</p>

<h2 id="sec-5-14">5.14 Accessibility and Responsive Design</h2>
<p>All views maintain a single semantic <code>h1</code>, minimum <code>12 px</code> typography verified by <code>node scripts/check-fonts.js</code>, <code>44 px</code> minimum tap targets, visible <code>2 px + 2 px</code> teal focus rings, <code>160 ms</code> motion with <code>prefers-reduced-motion</code> fallbacks, and responsive layouts adapting from <code>1440 px</code> desktop sidebars to <code>375 px</code> single-column mobile views with a 4-item bottom tab bar.</p>
`;
}
