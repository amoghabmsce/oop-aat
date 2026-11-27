# Campus Connect - Frontend UX & QA Audit: Inventory and Test Plan (Checkpoint 1)

**Audit Version:** 1.0.0-audit  
**Date:** November 17, 2026  
**Auditor:** Senior UX Engineer & QA Lead  
**Scope:** Client frontend (`client/src`) and real browser interaction via Puppeteer against local dev environment  
**Constraint Enforcement:** Read-only audit outside `docs/audits/`. Zero application code or schema modifications.  

---

## 1. Application Runtime & Test Environment

### 1.1 Server & Service Architecture
- **Frontend Client:** React 18 + Vite running at `http://localhost:5173` (active, listening).
- **Backend API:** Express server running at `http://localhost:5000` (active, health endpoint reporting `ok`, database `connected`).
- **Database:** MongoDB Atlas instance connected via Mongoose ODM.
- **Starting Services:**
  - Full dev stack: `npm run dev` (spawns concurrently `server` on `:5000` and `client` on `:5173`).
  - Client standalone: `npm run dev:client`.
  - Server standalone: `npm run dev:server`.
- **Seeding Harness:**
  - Seed demo data: `npm run seed:demo -- --yes` (populates presenter, 8 fictional students `@demo.invalid`, team listings, skill posts, sessions, and notifications).
  - Clean demo data: `npm run seed:demo:remove -- --yes`.

### 1.2 Test Accounts by Role
In strict accordance with security guidelines, all accounts are referenced by role only with zero credentials, tokens, or personal identifiers:
- **Role: `student` (Primary Presenter / Seeded Demo Student)**
  - Active verified student account in the `Computer Science` department.
  - Hosts team requests and skill posts, has incoming and outgoing requests and sessions.
- **Role: `admin` (System Administrator)**
  - Active account matched against backend `ADMIN_EMAILS` whitelist.
  - Holds administrative rights to access `/admin` and delete/moderate any post across departments.
- **Role: `guest` (Unauthenticated Visitor)**
  - Logged-out browsing state to test public routes, authentication walls, and redirection flows.
- **Role: `faculty` (Faculty Member) — STATUS: BLOCKED / UNAVAILABLE**
  - **Blocker Notice:** The database contains 24 student accounts and 1 admin account. Zero accounts currently possess `role: 'faculty'`. Furthermore, the registration UI at `/register` contains no role selection (enforcing the rule: "Users never choose or send their own role"), and there is no `/register/faculty` route. Therefore, direct in-browser testing under a faculty identity is **BLOCKED** until a faculty account is seeded or provided.

---

## 2. Route Inventory

Below is the complete inventory of all client routes defined in `client/src/App.jsx`, unrouted source files, and missing or broken endpoints referenced in the UI.

| Path | Component / Target | Access Level | Status | Notes / Discrepancies |
|---|---|---|---|---|
| `/login` | `LoginPage defaultMode="login"` | Public (Guest) | Complete | Auth entry point; toggles between Sign In and Register modes. |
| `/register` | `LoginPage defaultMode="register"` | Public (Guest) | Complete | Student registration form with college email validation. |
| `/register/faculty` | *None* | Public (Guest) | **Missing** | Requested in audit spec; no route or component exists in code. |
| `/verify-email` | *None* | Public | **Missing** | No route or component exists in client router. |
| `/verify-email/:token` | *None* | Public | **Missing** | No route or component exists in client router. |
| `/forgot-password` | *None* | Public | **Missing** | No route or component exists in client router. |
| `/reset-password/:token`| *None* | Public | **Missing** | No route or component exists in client router. |
| `/about` | `AboutPage.jsx` | Public | Minimal / Placeholder | Public page inside `Layout`; 20 lines of static copy; lacks navigation back to auth if unauthenticated. |
| `/terms` | *None* | Public | **Missing** | Linked in registration checkbox; currently triggers 404 fallback. |
| `/privacy` | *None* | Public | **Missing** | Linked in registration checkbox; currently triggers 404 fallback. |
| `/` (index) | `HomePage.jsx` | Protected (`student`, `admin`) | Complete | Home feed, category tabs, filter rail, upcoming sessions, campus matches. |
| `/skills` | `SkillShareExplorePage.jsx` | Protected (`student`, `admin`) | Complete | Skill share explore directory, search, category chips, teach/learn switch. |
| `/skills/new` | `SkillShareNewPage.jsx` | Protected (`student`, `admin`) | Complete | Create new skill post form. |
| `/skills/mine` | `SkillShareMinePage.jsx` | Protected (`student`, `admin`) | Complete | Tabs for incoming/outgoing requests, confirmed sessions, and own posts. |
| `/skills/:id` | `SkillShareDetailPage.jsx` | Protected (`student`, `admin`) | Complete | Detailed view of single skill post, request connect modal. |
| `/find-teammates` | `FindTeammatesListPage.jsx` | Protected (`student`, `admin`) | Complete | Teammate listing feed, search, view chips, stats strip, post modal. |
| `/find-teammates/new` | `FindTeammatesNewPage.jsx` | Protected (`student`, `admin`) | Complete | Full-page team requirement form (`TeamRequirementForm.jsx`). |
| `/find-teammates/:id` | `FindTeammatesDetailPage.jsx` | Protected (`student`, `admin`) | Complete | Pitch dossier, roster occupancy, open roles, applicant management, modals. |
| `/hackathon` | `FindTeammatesListPage.jsx` | Protected (`student`, `admin`) | Alias / Complete | Aliased directly to `FindTeammatesListPage`; bypasses `HackathonFinderPage.jsx`. |
| `/sessions` | `SessionsPage.jsx` | Protected (`student`, `admin`) | Complete | Confirmed peer learning and mentoring sessions list. |
| `/notifications` | `NotificationsPage.jsx` | Protected (`student`, `admin`) | Complete | Notification feed with mark-as-read and mark-all-read. |
| `/search` | `SearchResultsPage.jsx` | Protected (`student`, `admin`) | Complete | Unified campus search across people, teams, and skills. |
| `/profile` | `ProfilePage.jsx` (own) | Protected (`student`, `admin`) | Complete | Authenticated user's profile view with About, Skills, and Contact cards. |
| `/profile/:userId` | `ProfilePage.jsx` (peer) | Protected (`student`, `admin`) | Complete | Other user's public profile view. Redirects to `/profile` if `userId === currentUserId`. |
| `/profile/edit` | `ProfileEditPage.jsx` | Protected (`student`, `admin`) | Complete | Multi-section edit form with avatar preview, unsaved changes modal blocker. |
| `/admin` | `AdminDashboardPage.jsx` | Protected (`admin` only) | Minimal / Placeholder | Uses legacy `.skeleton-status-banner` and `.skeleton-card`; hardcoded blue colors. Blocked for students. |
| `*` (catch-all) | Inline `Layout.jsx` fallback | Catch-All | Partial | Inline `<div className="skeleton-card"><h3>404 - Page Not Found</h3>...</div>`. Not a dedicated styled error page. |

### 2.1 Unrouted Components in Codebase
- `client/src/pages/HackathonFinderPage.jsx`: A 9-line file doing `<Navigate to="/find-teammates" replace />`. Bypassed because `App.jsx` points `hackathon` directly to `FindTeammatesListPage`.
- `client/src/pages/LegacyProfilePage.jsx`: 32.9 KB legacy profile component with old Stitch UI layout; unreferenced and unrouted in `App.jsx`.

### 2.2 Held Features Status Audit
- **Messages / Chat:** Held. No navigation item, no active buttons, no route.
- **Follow / Followers:** Held. Follow buttons absent from profile cards.
- **Events & Fairs:** Held. Event mode exists on posts as metadata only; no dedicated fairs page.
- **Settings Page:** Held. Sidebar "Settings" item routes directly to `/profile/edit`.
- **Google Calendar Sync:** Held. Previously hypothesized sync control on sessions card was removed in Phase 26/27; confirmed absent.
- **Report Content:** Held. No dead report buttons on cards.
- **Online / Presence Indicators:** Held. Offline banner appears only on network loss.

---

## 3. Component and Control Inventory per Page

### 3.1 App Shell (`Layout.jsx`, `Navbar.jsx`, `Sidebar.jsx`, `CopilotWidget.jsx`)
- **Skip Link:** `<a className="skip-link" href="#main-content">Skip to content</a>`.
- **Sidebar (`Sidebar.jsx`):**
  - Brand Logo + Wordmark (`.stitch-sidebar-logo`, links to `/`, Lora Bold text).
  - Mobile Close Button (`.stitch-sidebar-close-btn`, icon only, `aria-label="Close navigation"`, 44x44px).
  - Profile Capsule:
    - Logged in: Links to `/profile`, Avatar component, user name, role/dept subtitle.
    - Guest: Links to `/login`, guest icon, "Campus Guest", "Sign in to connect".
  - Nav Links (`.stitch-nav-item`):
    - Home (`/`), Find Teammates (`/find-teammates`), Skill Share (`/skills`), Sessions (`/sessions`).
    - Admin (`/admin`, conditional: `user.role === 'admin'`).
  - Bottom Section:
    - Settings (`/profile/edit`, icon + label).
    - Sign out (`button.stitch-signout-btn`, icon + "Sign out" label).
- **Top Navigation Bar (`Navbar.jsx`):**
  - Mobile Hamburger Menu Toggle (`.stitch-navbar-menu-btn`, icon only, `aria-label="Open navigation menu"`).
  - Search Form (`.stitch-navbar-search`, `role="search"`):
    - Input: `type="search"`, placeholder="Search people, skills, teams...", `aria-label="Search people, skills, and teams"`.
  - Actions Area:
    - Campus Copilot Button (`.stitch-copilot-btn`, `aria-label="Open Campus Copilot"`, `aria-expanded`, controls `campus-copilot-panel`).
    - Notifications Bell Button (`.stitch-notify-btn`, `aria-label`, badge with dynamic unread count or hidden if 0).
    - User Avatar Link (`.stitch-avatar-link`, round Avatar, links to `/profile`) OR Sign In button (`.stitch-signin-btn`).
- **Campus Copilot Panel (`CopilotWidget.jsx`):**
  - Dialog panel (`#campus-copilot-panel`, `role="dialog"`): Title "Campus Copilot", close button, Esc key listener, focus trap on close button, static future release message.
- **Global Modals & Toasts:**
  - `PostRequirementModal.jsx`: Modal wrapper around `TeamRequirementForm`.
  - `Toast.jsx`: Live region feedback message with auto-dismiss.
  - Offline status banner: `.offline-banner` with Retry button.

---

### 3.2 Authentication Pages (`LoginPage.jsx` at `/login` & `/register`)
- **Mode Toggle:** Tab buttons switching between "Sign In" and "Create Account".
- **Sign In Mode:**
  - Email Field: `#login-email`, `type="email"`, required, placeholder="you@college.edu", auto-complete `email`.
  - Password Field: `#login-password`, `type="password"`, required, placeholder="Enter your password", show/hide password toggle button (`aria-label`).
  - Remember Me: `#remember-me-checkbox`, `type="checkbox"`, label "Remember this device for 30 days".
  - Submit Button: `button[type="submit"]` ("Sign In").
  - Google OAuth Button: "Continue with Google" with Google icon.
  - Mode Switch Link: "Don't have an account? Create an account".
- **Register Mode:**
  - Full Name: `#register-name`, `type="text"`, minlength=2, maxlength=60, required, placeholder="e.g. Alex Morgan".
  - College Email: `#register-email`, `type="email"`, required, placeholder="you@college.edu".
  - Department: `#register-department`, `<select>`, required, options from `DEPARTMENTS` list.
  - Year of Study: `#register-year`, `<select>`, required, options: `1st`, `2nd`, `3rd`, `4th`, `Postgraduate`.
  - Password: `#register-password`, `type="password"`, minlength=6, required, placeholder="At least 6 characters", visibility toggle.
  - Confirm Password: `#register-confirm-password`, `type="password"`, required.
  - Terms Checkbox: `#termsAccepted`, `type="checkbox"`, required, label with links to `/terms` and `/privacy`.
  - Submit Button: `button[type="submit"]` ("Create Account").
  - Google OAuth Button: "Continue with Google".
  - Mode Switch Link: "Already have an account? Sign in".

---

### 3.3 Home Page (`HomePage.jsx` at `/`)
- **Notice Strip (`NoticeStrip.jsx`):**
  - Container: `.home-notice-banner`, `role="status"`, `aria-live="polite"`.
  - Content: Info icon, dynamic notice text, optional link, session-persisted dismiss button.
- **Header:**
  - Eyebrow: "CAMPUS CONNECT".
  - Page Title: `h1.text-page-title` ("Home").
  - Refresh Action: `button.home-refresh-indicator` ("Refresh feed").
- **Feed Controls:**
  - Tablist (`.home-filter-chips`, `role="tablist"`): "All" (`tab`), "Team requests" (`tab`), "Skill share" (`tab`).
  - New Posts Indicator: Dynamic pill button (`{N} new posts`), appears on live polling.
- **Main Stream (`.home-stream`):**
  - Skeletons: 3 loading cards with animated skeleton lines.
  - Error Card: Icon, "We couldn't load the feed", Retry button.
  - Empty Card: Icon, "No matching posts" / "No posts yet", Reset filters / Find Teammates button.
  - Populated Feed Cards (`HomeFeedCard.jsx`):
    - Author: Avatar (initials fallback), name link (`/profile/:id`), subtitle ("Year X · Department"), "Your post" badge.
    - Kind Badge: "Team request", "Skill share: Teach", "Skill share: Learn".
    - Reason Pill: Server-generated recommendation justification (e.g. skill overlap).
    - Title: Link to detail page.
    - Description: Plain text excerpt.
    - Kind-specific meta: Event name, apply deadline, team size / roster stats, skill tags.
    - Card Actions: "Request to join", "Connect", "Delete" (if host/admin), "Share" link copy.
  - Pagination Button: "Load more posts" (`button.home-load-more-btn`).
- **Right Rail (`.home-rail`):**
  - **Filter Feed Card:**
    - Title with icon, "Reset" button.
    - Department Pills: "All", plus list of campus departments.
    - Status Checkboxes: "Open posts only" (default true), "Ending soon" (default false).
    - Sort Radiogroup: "Recommended" (default), "Latest".
  - **Your Upcoming Sessions Card (`HomeUpcomingSessions.jsx`):**
    - Title with icon, "View all" link (`/sessions`).
    - Mini session item: Time, Role badge ("Teaching" / "Learning"), session title, partner name/link, venue location, "Details" link.
    - Empty state: "No upcoming sessions", "Browse Skill Share" link.
  - **People You May Connect With Card (`CampusMatches.jsx`):**
    - Title with icon.
    - Match item: Avatar, name, recommendation reason with icon, dept/year subtitle, "View Profile" link, "Dismiss" (X) button.
    - Empty state: "Add skills to your profile..." with "Add skills" link (`/profile/edit#skills`).

---

### 3.4 Find Teammates List & Detail Pages (`/find-teammates`, `/find-teammates/:id`, `/find-teammates/new`)
- **List Page (`FindTeammatesListPage.jsx`):**
  - Top Announcement Banner with dismiss button.
  - Hero Header: Title "Find Teammates", subtitle.
  - Primary CTA: "Post requirement" button (`.team-post-req-btn`, opens `PostRequirementModal`).
  - Search Bar: `.team-search-input` (type=search, placeholder="Search by role, skill, project..."), clear button.
  - Stats Strip: Counter chips for active listings, hosted listings, open teams.
  - View Filter Chips (`TeamViewChips.jsx`): "All Listings", "My Team Requests", "Teams I Joined".
  - Card Grid: Skeleton cards, empty state, error state, `TeamCard.jsx` articles.
  - Load More Button: `.team-btn-secondary`.
- **Detail Page (`FindTeammatesDetailPage.jsx`):**
  - Top Bar: BackButton ("Back to Find Teammates"), "Share Pitch" button, deadline badge pill.
  - Left Dossier (8 cols):
    - Creator Header: Avatar, host name link, dept/year, relative time, category badge.
    - Headline Block: Eyebrow (Category · Event Name), `h1.text-page-title`, tagline, description.
    - Scope Card: Scope & Deliverables heading, milestones (Completed, Upcoming Sprint).
    - Required Technical Skills: Tag chips.
    - Blueprint Banner: Repository link button (when `project_link` is populated).
    - Roster Occupancy Card: Progress track (`role="progressbar"`), percent formed, spots remaining.
    - Roster Composition: Confirmed member cards (Avatar, role, status badge, Remove button if host), Open role cards (Apply button).
    - Host Applicant Management (Host only): List of pending applicants (Avatar, name, applied time, Admit button, Decline button).
    - Footer Actions Bar:
      - Bookmark Button: "Bookmark Pitch" toggle.
      - Ask Question Button: Opens `MessageDialog`.
      - Primary Action CTA:
        - Host: "Close listing" / "Reopen listing" + "Delete" button (or 24h locked hint).
        - Member: "Leave team" button (triggers `ConfirmModal`).
        - Pending: "Request sent" (disabled) + "Cancel request" button.
        - Declined: "Your request wasn't accepted".
        - Closed/Full: Disabled status pill.
        - Visitor: "Request to Join" button (opens `ApplyModal`).
- **Post Form (`TeamRequirementForm.jsx` / `/find-teammates/new`):**
  - Fields: Title (text, 3-80 chars), Tagline (text, 100 chars), Category (SegmentedControl: 4 options), Event Name (text, 60 chars), Event Date (DateField, min=today), Location (text, 60 chars), Event Mode (SegmentedControl: Campus/Online/Hybrid), Mode Note (text), Prize Pool (text), Perks Note (text), Description (textarea, 10-2000 chars), Scope Completed (textarea, 500 chars), Next Milestone (textarea, 500 chars), Skills (TagInput, max 8), Team Size (NumberStepper, 2-10), Host Role (text, 50 chars), Roles (RoleRowsEditor, role name + role skills), Apply By (DateField, min=today, <= event date), Project Link (URL, 200 chars).
  - Actions: "Cancel" (with dirty confirmation), "Publish team request" / "Save changes".

---

### 3.5 Skill Share Pages (`/skills`, `/skills/:id`, `/skills/new`, `/skills/mine`)
- **Explore Page (`SkillShareExplorePage.jsx`):**
  - Header: Title "Skill Share", subtitle, "Share a skill" CTA button.
  - Category Filter Chips: All, Tech & Code, Design & Creative, Academics & Science, Languages & Communication, Career & Interview.
  - Type Toggle: Segmented pills for All, Teaching, Learning.
  - Search Bar: `.skill-search-input` with clear button.
  - Cards Grid: `SkillCard.jsx` articles with author avatar, teach/learn badge, title, snippet, category/tag chips, availability, "Request Session" / "View details" CTA.
  - Empty & Error states.
- **Detail Page (`SkillShareDetailPage.jsx`):**
  - BackButton ("Back to Skill Share").
  - Author meta card, Teach/Learn badge, Title, Description, Category, Tags, Availability.
  - Primary Action CTA: "Request Session" (opens `RequestModal`), or "Edit post" / "Close post" if author.
- **New Skill Post Form (`SkillShareNewPage.jsx`):**
  - Form fields: Type (radio: Teach vs Learn), Title (text, required), Description (textarea, required), Category (select, required), Tags (TagInput), Availability (select/text: Weekdays, Weekends, Flexible).
  - Actions: "Publish skill post", "Cancel".
- **My Skill Share Page (`SkillShareMinePage.jsx`):**
  - Tabs: "Requests" (incoming & outgoing), "Confirmed Sessions", "My Listings".
  - Actions per card: Accept request, Decline request, Propose schedule, Complete session modal (`SessionModal.jsx`).

---

### 3.6 Profile & Edit Pages (`/profile`, `/profile/:userId`, `/profile/edit`)
- **Profile View (`ProfilePage.jsx`):**
  - Header (`ProfileHeader.jsx`): Banner cover image (customizable theme), Avatar with initials fallback, profile name (`h1`), username, headline, department/year, availability badge, "Edit profile" button (own profile only).
  - About Card (`AboutCard.jsx`): Bio text, location, "Add bio" CTA if empty and own profile.
  - Skills Card (`SkillsCard.jsx`): "Skills I Teach" tags, "Want to Learn" tags, "Interests" tags.
  - Contact Card (`ContactCard.jsx`): College email (read-only, verified badge).
  - State Views: Skeleton view, 404 Profile not found view, Error view with Retry button.
- **Profile Edit Form (`ProfileEditPage.jsx` & `ProfileEditForm.jsx`):**
  - In-page Section Anchors: `#identity`, `#about`, `#academic`, `#skills`, `#contact`.
  - Photo upload: File input (JPG/PNG <= 2MB), live image preview, initials fallback preview.
  - Cover theme selector: 3 options (Atlas, Aurora, Minimal).
  - Fields: Full name (text, required, 60 chars), Username (text, 3-20 chars), Pronouns (dropdown), Headline (text, 80 chars, with "Use suggestion" button), Bio (textarea, 300 chars, with character counter), Location (text, 60 chars), Department (dropdown), Year of study (dropdown), Availability status (dropdown), Interests (TagInput), Skills I teach (TagInput), Want to learn (TagInput), College email (read-only, verified status indicator).
  - Unsaved Changes Blocker: `useBlocker` intercepts route changes when dirty; displays `UnsavedChangesModal.jsx` ("Discard changes" vs "Keep editing").
  - Actions: "Cancel", "Save changes" (`button[type="submit"]` with loading spinner).

---

### 3.7 Sessions, Notifications & Search Pages
- **Sessions Page (`SessionsPage.jsx` at `/sessions`):**
  - Header: Eyebrow, Title "Sessions", subtitle.
  - Section Head: "Upcoming Sessions", count badge.
  - Session Card (`.sessions-card`): Date/time icon + formatted timestamp, Role badge ("Teaching" / "Learning"), session title, Partner box (Avatar, name link, dept/year), Venue box (location pin icon, room/campus name).
  - Empty state: "No upcoming sessions.", "Browse Skill Share" button.
- **Notifications Page (`NotificationsPage.jsx` at `/notifications`):**
  - Header: Eyebrow, Title "Notifications", "Mark all as read" button (if unread items exist).
  - Notification Item (`.home-notification-item`): Type icon (reminder, accepted, declined, request), message body, relative time, unread indicator dot, clickable navigation to target entity.
  - Empty state: "All caught up" icon, "No notifications right now."
  - Pagination: "Load more notifications" button.
- **Search Results Page (`SearchResultsPage.jsx` at `/search`):**
  - Header: Eyebrow "CAMPUS SEARCH", Title `Results for "{query}"`.
  - Sections:
    - People Results (Avatars, names, departments, skill chips, "View Profile" link).
    - Team Listings Results (Title, event name, roles, "View Team" link).
    - Skill Share Results (Title, teach/learn badge, author, "View Skill" link).
  - Minimum Query State: "Type at least 2 characters to search across people, teams, and skills."
  - Empty State: "No results found for '{query}'."

---

### 3.8 Admin Dashboard Page (`AdminDashboardPage.jsx` at `/admin`)
- Restricted access guard: Blocked for non-admins (displays `<ProtectedRoute allowedRoles={['admin']}>` 403 screen).
- Content (Admin only):
  - Status banner: "Admin Console — Restricted access granted to verified campus administrators."
  - Overview Card: Greeting, administrator email, Role badge (`ROLE: ADMIN`), Status badge (`STATUS: ACTIVE`).

---

### 3.9 Destructive & Lifecycle Action Matrix (Delete, Decline, Cancel, Leave, Remove, Close, Dismiss, Sign Out)
Below is the exhaustive catalog of every destructive, terminal, or irreversible action in the application, documenting the trigger control, confirmation pattern, consequence, and QA test protocol:

| Feature / Page | Action | Trigger Element | Confirmation Pattern | Consequence / State Change | QA Testing Protocol (Safety Guardrail) |
|---|---|---|---|---|---|
| **Find Teammates** (`/find-teammates/:id`) | **Delete Team Post** | Button: `Delete` (Host only, < 24h) | **Modal Dialog** (`ConfirmModal.jsx`: "Delete team request? This will permanently remove the listing...") | Post permanently removed from database; members disbanded; navigates to `/find-teammates`. | 1. Click "Delete". 2. Verify modal opens. 3. Click "Cancel"; verify post still exists. 4. Run once on `[UI-AUDIT]` demo post at end of batch. |
| **Find Teammates** (`/find-teammates/:id`) | **Decline Applicant** | Button: `Decline` (`.team-btn-secondary.team-btn-sm` on applicant row) | **NONE (UNGUARDED)** — Immediate execution on single click | Permanent: Applicant status set to `declined`; permanently barred from re-applying to post. | Test on seeded applicant: note high UX risk (accidental click permanently bars student without confirmation). |
| **Find Teammates** (`/find-teammates/:id`) | **Remove Collaborator** | Button: `Remove` (`.team-remove-member-btn` on confirmed member) | **Modal Dialog** (`ConfirmModal.jsx`: "Remove {name}? This member will be removed from your team.") | Member record deleted; spot freed up on roster occupancy; user may re-apply. | 1. Click "Remove". 2. Verify modal opens. 3. Click "Cancel"; verify member remains. 4. Execute once on demo collaborator. |
| **Find Teammates** (`/find-teammates/:id`) | **Leave Team** | Button: `Leave team` (`.team-btn-danger` in footer, member view) | **Modal Dialog** (`ConfirmModal.jsx`: "Leave team? Are you sure you want to leave this team?") | User removed from roster; spot freed; allowed to re-apply later. | 1. Click "Leave team". 2. Verify modal opens. 3. Click "Cancel"; verify membership persists. 4. Execute once on demo member. |
| **Find Teammates** (`/find-teammates/:id`) | **Cancel Join Request** | Button: `Cancel request` (`.team-btn-secondary` in pending footer) | **NONE (UNGUARDED)** — Immediate execution on single click | Applicant request deleted; resets viewerState to `none`. | Click "Cancel request" on demo applicant row; verify immediate transition to unjoined state. |
| **Find Teammates** (`/find-teammates/:id`) | **Close / Reopen Listing** | Button: `Close listing` / `Reopen listing` (Host view) | **NONE (UNGUARDED)** — Immediate toggle on single click | Post `status` set to `closed` (or `open` if apply-by valid); denies new join requests. | 1. Click "Close listing"; verify badge turns closed. 2. Click "Reopen listing"; verify state restores. |
| **Skill Share** (`/skills/:id`) | **Delete Skill Post** | Button: `Delete` (Author / Admin view) | **Modal Dialog** (`ConfirmModal.jsx`: "Delete this post? Pending requests will be cancelled.") | Post permanently deleted; associated pending requests cancelled. | 1. Click "Delete". 2. Verify modal opens. 3. Click "Keep post" (cancel). 4. Execute once on `[UI-AUDIT]` demo skill post. |
| **Skill Share** (`/skills/:id`) | **Cancel Outgoing Request** | Button: `Cancel request` (Pending applicant view) | **Modal Dialog** (`ConfirmModal.jsx`: "Cancel request? Are you sure you want to cancel...") | Request deleted; returns viewer to unconnected state. | 1. Click "Cancel request". 2. Verify modal opens. 3. Click "Keep request" (cancel). 4. Execute once on demo request. |
| **Skill Share** (`/skills/:id`) | **Close Skill Post** | Button: `Close post` (Author view) | **NONE (UNGUARDED)** — Immediate execution on single click | Post `status` set to `closed`; banner displays "This post is closed". | Click "Close post"; verify closed banner appears. |
| **My Skill Share** (`/skills/mine`) | **Decline Exchange Request** | Button: `Decline` on incoming request card | **Modal Dialog** (`ConfirmModal.jsx`: "Decline this request?", confirm="Decline request", cancel="Keep request") | Request status set to `declined`; sender notified; slot not booked. | 1. Click "Decline". 2. Verify modal opens. 3. Click "Keep request" (cancel). 4. Execute once on demo request. |
| **My Skill Share** (`/skills/mine`) | **Cancel Pending Request** | Button: `Cancel request` on outgoing sent card | **Modal Dialog** (`ConfirmModal.jsx`: "Cancel request?") | Request cancelled; sender returns to unrequested state. | 1. Click "Cancel request". 2. Verify modal opens. 3. Click "Keep request" (cancel). 4. Execute once. |
| **My Skill Share** (`/skills/mine`) | **Cancel Connection** | Button: `Cancel connection` on confirmed card | **Modal Dialog** (`ConfirmModal.jsx`: "Cancel this connection? Its session will be cancelled too.") | Mutual connection dissolved; associated scheduled session cancelled. | 1. Click "Cancel connection". 2. Verify modal opens. 3. Click "Keep connection" (cancel). 4. Execute once. |
| **My Skill Share** (`/skills/mine`) | **Cancel Session** | Button: `Cancel session` on session card | **Modal Dialog** (`ConfirmModal.jsx`: "Cancel this session? Both participants will see session cancelled.") | Session status set to `cancelled`; session card removed or marked cancelled. | 1. Click "Cancel session". 2. Verify modal opens. 3. Click "Keep session" (cancel). 4. Execute once. |
| **My Skill Share** (`/skills/mine`) | **Delete Skill Post** | Button: `Delete` on My Listings card | **Modal Dialog** (`ConfirmModal.jsx`: "Delete this post? Pending requests will be cancelled.") | Post removed from listings. | 1. Click "Delete". 2. Verify modal opens. 3. Click "Keep post" (cancel). 4. Execute once on demo listing. |
| **My Skill Share** (`/skills/mine`) | **Close Skill Post** | Button: `Close` on My Listings card | **NONE (UNGUARDED)** — Immediate execution | Post status set to `closed`. | Click "Close"; verify status pill updates to closed. |
| **Home Feed** (`/`) | **Delete Post Card** | Button: `Delete` (`.home-btn-delete` on own/admin post) | **Two-step Inline Toggle** (Button text switches to "Confirm delete?"; second click executes) | Post deleted via `deleteTeammatePost` or `deleteSkillPost`; removed from feed stream. | 1. Click "Delete"; verify text changes to "Confirm delete?". 2. Wait or click elsewhere; verify cancellation behavior. 3. Click confirm on demo post. |
| **Home Rail** (`/`) | **Dismiss Match Suggestion** | Button: `Dismiss` (`.home-match-dismiss-btn`, X icon) | **NONE (UNGUARDED)** — Immediate execution on single click | Match dismissed via `/api/home/suggestions/:id/dismiss`; record written to `SuggestionDismissal`. | Click "Dismiss" on demo suggestion; verify card disappears and replacement is fetched. |
| **App Shell** (`Sidebar.jsx`) | **Sign Out / Log Out** | Button: `Sign out` (`.stitch-signout-btn` in sidebar) | **NONE (UNGUARDED)** — Immediate execution on single click | Session invalidated; cookies cleared; redirects to `/login`. | Execute once at the conclusion of all authenticated test batches. |
| **Profile Edit** (`/profile/edit`) | **Discard Form Changes** | Action: Route change when form is dirty | **Modal Dialog** (`UnsavedChangesModal.jsx`: "Unsaved changes... Discard changes vs Keep editing") | Discards all dirty edits and navigates away, or keeps user on edit form. | 1. Type in bio field. 2. Click sidebar "Home". 3. Verify modal opens. 4. Click "Keep editing"; verify draft intact. 5. Click "Discard changes"; verify navigation. |

---

## 4. State Matrix per Page & Forcing Methods

| Page / Route | State | Description | Forcing Method | Notes / Approval Requirement |
|---|---|---|---|---|
| **Auth** (`/login`, `/register`) | Default Sign In | Blank form ready for inputs | Direct navigation to `/login` | Verified |
| | Default Register | Blank register form | Direct navigation to `/register` | Verified |
| | Validation Error | Missing fields / short password / invalid email | Submit form with empty/invalid inputs | Verified via browser |
| | Auth Error | Invalid credentials / duplicate email | Submit invalid email/password combination | Verified via browser |
| | Submitting | Disabled inputs with loading state | Throttle network to Slow 3G on submit | Verified |
| **Home** (`/`) | Populated | Feed cards, rail widgets filled | Normal login with seeded presenter account | Verified |
| | Loading | Skeletons in feed and rail | Throttle network or delay `/api/feed` response | Verified |
| | Feed Error | Error card with Retry | Intercept `/api/feed` to return 500 error | Verified via Puppeteer request interception |
| | Empty (Unfiltered) | "No posts yet" empty card | Query with author/department filter having 0 posts | Verified |
| | Empty (Filtered) | "No matching posts" with Reset button | Set filter to non-existent department or ending soon | Verified |
| | New Posts Pill | Top pill showing "{N} new posts" | Emit/seed new post with `created_at > asOf` | Verified |
| | Rail Empty Sessions| "No upcoming sessions" in rail | Intercept `/api/home/sessions` to return `[]` | Verified |
| | Rail Empty Matches | "No suggestions yet" / "Add skills" | Intercept `/api/home/suggestions` to return empty | Verified |
| | Notice Strip | Notice banner above header | Intercept `/api/home/status` with active notice | Verified |
| | Offline Banner | "Campus services temporarily unavailable" | Disconnect client network (`page.setOfflineMode(true)`) | Verified |
| **Find Teammates** (`/find-teammates`) | Populated | Active team listings grid | Seeded demo dataset | Verified |
| | Filter Empty | "No team requests found" empty state | Filter view to "Teams I Joined" or query "xyz999" | Verified |
| | Loading | Skeleton cards in grid | Intercept `/api/teammates` with delay | Verified |
| | Error | Error card with Retry button | Intercept `/api/teammates` to return 500 error | Verified |
| **Team Detail** (`/find-teammates/:id`) | As Visitor (Open) | "Request to Join" button active | View open post hosted by another user | Verified |
| | As Host | "Close listing", "Delete", applicant review | View post hosted by self (`Smart Campus Transit Tracker`) | Verified |
| | As Member | "Leave team" button active | View post where user is confirmed collaborator | Verified |
| | As Applicant | "Request sent" (disabled) + "Cancel request" | View post where user has pending application | Verified |
| | As Declined | "Your request wasn't accepted" | View post where user's join was declined | Verified |
| | Closed / Expired | "Closed" disabled pill | View post with past `apply_by` or `status: 'closed'` | Verified |
| | Team Full | "Team full" disabled pill | View post where `member_count >= team_size` | Verified |
| | 3-Team Limit | "Already in 3 teams" restriction | User currently in 3 teams attempts 4th join | Verified |
| | 404 Not Available | "This team request isn't available." | Navigate to invalid MongoDB ObjectId | Verified |
| **Post Form** (`/find-teammates/new`) | Blank / Clean | Default form values | Direct navigation to `/find-teammates/new` | Verified |
| | Form Dirty | Unsaved changes dialog on cancel | Modify title/description and click Cancel | Verified |
| | Validation Error | Highlighted fields, error summaries | Submit with missing required fields or past dates | Verified |
| **Skill Share** (`/skills`) | Populated | Grid of teach/learn cards | Seeded demo dataset | Verified |
| | Category Filter | Cards filtered by category chip | Click "Tech & Code", "Design & Creative", etc. | Verified |
| | Type Filter | Filtered by Teach or Learn toggle | Toggle "Teaching" or "Learning" pills | Verified |
| | Empty | "No skill posts found" | Filter to category with 0 listings | Verified |
| **Skill Detail** (`/skills/:id`) | As Visitor | "Request Session" button active | View skill post by another user | Verified |
| | As Author | "Edit post" / "Close post" controls | View skill post created by self | Verified |
| | 5-Request Limit | Limit notice on request modal | User with 5 pending requests attempts 6th | Verified |
| **My Skill Share** (`/skills/mine`) | Requests Tab | Incoming and outgoing requests list | Navigate to `/skills/mine?tab=requests` | Verified |
| | Sessions Tab | Confirmed mutual sessions | Navigate to `/skills/mine?tab=sessions` | Verified |
| | My Listings Tab | Own published posts | Navigate to `/skills/mine?tab=listings` | Verified |
| **Profile** (`/profile`) | Populated (Own) | Header, About, Skills, Contact, "Edit" button | Navigate to `/profile` as logged-in user | Verified |
| | Populated (Peer) | Header, About, Skills, Contact (no edit button) | Navigate to `/profile/:peerId` | Verified |
| | Empty Sections | Empty bio/skills with "Add" prompt | Profile with empty bio or tags | Verified |
| | 404 Missing | "404 - Profile not found" | Navigate to `/profile/nonexistentid` | Verified |
| **Profile Edit** (`/profile/edit`) | Populated Form | Form populated with user draft | Navigate to `/profile/edit` | Verified |
| | Form Dirty Blocker | `UnsavedChangesModal` on route change | Edit field, click sidebar link; modal opens | Verified |
| | Validation Error | Invalid username / long bio / bad file | Upload non-image or enter invalid username | Verified |
| **Sessions** (`/sessions`) | Populated | List of upcoming sessions | Seeded demo sessions | Verified |
| | Empty | "No upcoming sessions." | Intercept `/api/sessions/upcoming` to return `[]` | Verified |
| **Notifications** (`/notifications`) | Populated | Feed with unread badges | Seeded demo notifications | Verified |
| | All Read | Zero unread indicators | Click "Mark all as read" | Verified |
| | Empty | "No notifications right now." | Clear/dismiss all notifications | Verified |
| **Search** (`/search`) | Min Query (< 2 chars)| "Type at least 2 characters..." | Navigate to `/search?q=a` or `/search` | Verified |
| | Populated Results | People, teams, and skills lists | Navigate to `/search?q=React` or `/search?q=Transit` | Verified |
| | Zero Results | "No results found for '{query}'" | Navigate to `/search?q=xyznonexistent` | Verified |
| **Admin** (`/admin`) | Admin Allowed | Admin overview console | Logged in as Admin user (`role: 'admin'`) | Verified |
| | Student Blocked | Access denied 403 screen | Logged in as Student user (`role: 'student'`) | Verified |

---

## 5. Viewport and Role Plan

### 5.1 Viewport Tiers
- **Tier A (Standard Viewports — Every Page & Every State):**
  1. `1440 x 900` — Desktop Standard (MacBook / High-DPI Desktop Baseline)
  2. `768 x 1024` — Tablet Portrait (iPad / Medium Tablet)
  3. `390 x 844` — Mobile Phone (iPhone 13/14/15/16 Baseline)
- **Tier B (Extended & Stress Viewports — Layout-Critical Pages Only):**
  *Pages: Login, Register, Home, Profile, Find Teammates List & Detail, Skill Share List & Detail, About*
  1. `1920 x 1080` — Desktop Large / Full HD (Widescreen layout, max-width container centering, side margins)
  2. `1280 x 800` — Laptop Standard (Rail collapsing / breakpoint threshold)
  3. `1024 x 768` — Small Desktop / Tablet Landscape (Sidebar collapse to off-canvas)
  4. `320 x 640` — Compact Mobile (Small screen wrapping, touch targets, horizontal overflow)
  5. `1440 x 900` at **200% Zoom** (WCAG 1.4.10 Reflow check; viewport equivalent to 720px wide)
  6. `390 x 844` at **200% Zoom** (Mobile zoom check; reflow without horizontal scroll)

### 5.2 Roles Execution Matrix
- **Role: `guest` (Unauthenticated)**:
  - Tests public pages (`/login`, `/register`, `/about`, 404).
  - Tests protected route redirection walls (navigating to `/`, `/find-teammates`, `/skills`, `/profile` must redirect to `/login` with `returnTo` state).
- **Role: `student` (Authenticated)**:
  - Tests Home feed, interactions, creation forms, applications, peer profiles, own profile edit, session list, search, notifications.
  - Tests access denial on `/admin` (403 Forbidden screen).
- **Role: `admin` (Authenticated)**:
  - Tests `/admin` console view.
  - Tests administrative actions (delete post privileges across departments).
- **Role: `faculty`**:
  - **Recorded as BLOCKED.** Documented in report with root cause (zero faculty accounts in seed/DB).

---

## 6. Tooling & Measurement Plan

### 6.1 Measurement Techniques
All measurements will be extracted directly from the live DOM via Puppeteer using documented, reproducible scripts:
1. **Computed Styles & Typography:**
   - Execute in-page query extracting computed `font-family`, `font-size`, `font-weight`, `line-height` on all text nodes and headings.
   - Flag any `font-family` containing fonts other than `Inter` or `Lora`.
   - Flag `Lora` used on card titles, buttons, badges, nav, or non-heading elements.
   - Flag any computed font-size `< 12px`.
2. **Color Tokens & Contrast Ratios:**
   - Compute `color`, `background-color`, and `border-color` on all elements.
   - For semi-transparent colors, calculate effective composite color against background.
   - Calculate WCAG 2.1 relative luminance contrast ratios:
     - Normal text (< 18px / < 14pt bold): minimum `4.5:1`.
     - Large text (>= 18px / >= 14pt bold): minimum `3.0:1`.
     - UI components & borders: minimum `3.0:1`.
   - Identify hardcoded hex/rgb values that bypass design system CSS tokens.
3. **Bounding Boxes & Tap Targets:**
   - Measure `getBoundingClientRect()` on all interactive elements (`button`, `a`, `input`, `select`, `[role="button"]`, `[tabindex="0"]`).
   - Flag any interactive target under `44 x 44px`.
   - Check border-radii against tokens (Cards: 12px, Inputs: 8px, Buttons: 10px).
4. **Horizontal Overflow & Responsive Reflow:**
   - Check `document.documentElement.scrollWidth > document.documentElement.clientWidth` across all viewports and at 200% zoom.
   - If overflow occurs, traverse DOM tree to pinpoint the exact selector causing the overflow.
5. **Console & Network Tracking:**
   - Hook `page.on('console')` to trap all warnings, errors, and unhandled exceptions.
   - Hook `page.on('pageerror')` to trap unhandled React errors and boundary triggers.
   - Hook `page.on('requestfailed')` and `page.on('response')` to catch 4xx/5xx responses and polling frequencies.
6. **Accessibility Tree & Keyboard Navigation:**
   - Run keyboard tab-through sequences testing tab order, focus traps, focus return, visible focus ring (`:focus-visible`), and skip link.

### 6.2 Output File Organization
All generated artifacts are written strictly to `docs/audits/`:
- `docs/audits/00-inventory.md`: This inventory and test plan document.
- `docs/audits/coverage-matrix.csv`: Full matrix of `page,route,state,role,viewport,status,reason,screenshot`.
- `docs/audits/findings.json`: Machine-readable array of all verified findings adhering to the finding schema.
- `docs/audits/screenshots/`: Captured PNG images named `{page}_{state}_{role}_{viewport}.png`.
- `docs/audits/REPORT.md`: Final comprehensive audit report with executive summary, scorecards, wireframe restructure proposals, and fix plans.
- `docs/audits/cleanup.md`: Log of created records and state teardown instructions.

---

## 7. Execution Order (Batches B1 to B8)

Testing will proceed strictly through the eight sequential batches:
1. **Batch B1: Public and Auth Pages**
   - Routes: `/about`, `/terms`, `/privacy`, `/login`, `/register`, `/register/faculty`, `/verify-email`, `/forgot-password`, 404 catch-all, and unauthenticated redirects.
2. **Batch B2: App Shell & Global Navigation**
   - Elements: Sidebar (expanded, rail, mobile drawer), profile capsule, top navbar, search field, notifications bell, notice strip, Campus Copilot panel, Settings link, mobile top strip & bottom tab bar audit, skip link, keyboard focus, Esc behavior.
3. **Batch B3: Home Page Experience**
   - Elements: Header, filter chips, refresh feed, new-posts pill, stream card variants, rail filter card, upcoming sessions, campus matches, dismissals, pagination, and empty/error states.
4. **Batch B4: Find Teammates Workflow**
   - Elements: Listing page, view chips, search & clear, stats strip, card variants, detail dossier view (viewer, host, member, applicant, full, closed), post requirement form, modal vs full-page, host applicant management, 3-team limit.
5. **Batch B5: Skill Share Directory & Exchange**
   - Elements: Explore directory, category chips, teach/learn switch, search, card variants, detail view, creation form, request connect modal, My Skill Share tabs (requests, confirmed, listings), session completion modal.
6. **Batch B6: Profile, Sessions, Notifications & Search**
   - Elements: Own profile, peer profile, profile edit form (all sections, file upload, cover chooser, unsaved changes modal), Sessions page, Notifications page (mark read/all), Search results page (<2 chars, populated, empty).
7. **Batch B7: Admin Console & Role Enforcement**
   - Elements: Admin dashboard as admin, no-permission access view as student, administrative privileges.
8. **Batch B8: Cross-Cutting Comprehensive Sweeps**
   - Sweeps: Typography audit, color token conformance, contrast ratio analysis, touch targets (44x44px), developer copy/text search, keyboard-only traversal, 200% zoom reflow, console error audit, network polling analysis.

---

## 8. Estimates & Deliverables Summary

- **Total Distinct View Views / Scenarios:** ~22 unique views across all features and modals.
- **Total State Variations:** ~65 state combinations across loading, empty, populated, error, and role permutations.
- **Estimated Number of Screenshots:** ~190 to 230 PNG files (capturing full page and first viewport across Tier A and Tier B viewports).
- **Testing Approach:** Automated Puppeteer script harness executing batches sequentially, writing screenshots and appending findings after every batch.
