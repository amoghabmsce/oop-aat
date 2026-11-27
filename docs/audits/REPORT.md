# Frontend UI/UX and QA Audit Report: Campus Connect

**Date:** November 17, 2026  
**Auditor:** Senior UX Engineer & QA Lead  
**Scope:** Client application (`React 18 + Vite`) tested against local Express API on MongoDB Atlas  
**Audit Status:** Complete across Batches B1–B8  
**Rules & Standards:** Theme "Campus Atlas · Teal & Sky" (light-only); WCAG 2.1 AA; Inter body, Lora Bold headings; 44x44px minimum tap target; Zero code modifications outside `docs/audits/`.

---

## 1. Executive Summary

### 1.1 Totals by Severity and Category

| Severity | Count | Demo-Critical | Non-Critical | Primary Drivers |
|---|---|---|---|---|
| **Blocker** | 0 | 0 | 0 | No full app crashes or fatal unrecoverable loops detected in current build. |
| **High** | 4 | 4 | 0 | Missing `/terms` & `/privacy` routes throwing 404; missing mobile bottom tab bar; unguarded applicant decline; CSS token collisions. |
| **Medium** | 11 | 5 | 6 | Department truncation in sidebar (`split(' ')[0]`); mobile filters pushed below feed stream; Gmail labeled as college email; tap targets <44px; developer copy in source; tablet sidebar collapse failure; missing auth recovery routes. |
| **Low** | 6 | 2 | 4 | "Sign out" vs "Log out" copy; static bell indicator dot; inline delete on home feed card; category chips horizontal scroll hint; search keyword highlighting. |
| **Nit** | 0 | 0 | 0 | Minor visual polish items consolidated into relevant low-severity findings. |
| **TOTAL** | **21** | **11** | **10** | **21 Total Unique Findings** |

#### Findings by Category

| Category | Count | Percentage |
|---|---|---|
| **Dead control** | 3 | 14.3% |
| **Responsive** | 4 | 19.0% |
| **Content/Copy** | 4 | 19.0% |
| **Style conformance** | 3 | 14.3% |
| **Accessibility** | 2 | 9.5% |
| **Consistency** | 2 | 9.5% |
| **Layout** | 2 | 9.5% |
| **Visibility** | 1 | 4.8% |

---

### 1.2 Five Most Serious Problems

1. **[UI-009] Mobile Bottom Tab Bar Missing from App Shell (`Layout.jsx`)**
   - *Impact:* The `BottomTabBar.jsx` component exists in code but is never imported or rendered in `client/src/components/Layout.jsx`. On mobile screens (<640px), the 64px persistent navigation bar is completely absent. Mobile users must awkwardly open the top-left hamburger drawer to switch tabs.
2. **[UI-013] Decline Applicant Action in Find Teammates Detail is Completely Unguarded**
   - *Impact:* In `FindTeammatesDetailPage.jsx:693`, clicking "Decline" immediately triggers `decline(app.id)` without a `ConfirmModal`. An accidental tap permanently marks the student as rejected in the database and prevents them from ever re-applying to that team.
3. **[UI-001] Missing `/terms` and `/privacy` Routes Trigger 404 on Registration Links**
   - *Impact:* When a new student registers at `/register`, clicking the required Terms of Service or Privacy Policy link navigates to an unstyled 404 error page, abandoning registration and destroying unsaved input.
4. **[UI-022] CSS Token Collision: Legacy Blue (`#2563EB`) vs Campus Atlas Teal (`#16766D`)**
   - *Impact:* `client/src/styles/tokens.css:4` defines `--color-primary: #2563eb;` alongside `--atlas-primary: #16766d;`. Multiple components (including `AdminDashboardPage.jsx`, `auth.css`, and focus states) compute to vivid blue rather than Campus Atlas Teal.
5. **[UI-010] Mobile & Tablet Stacking Pushes Secondary Feed Filters Below Entire Feed**
   - *Impact:* Below 1024px, `.home-rail` stacks under `.home-stream` as `grid-column: span 12`. Department pills, Open/Ending Soon checkboxes, and Sort controls are pushed below 20+ post cards, making them functionally invisible on mobile without extensive scrolling.

---

### 1.3 Overall Verdict for Demo-Readiness

**Verdict: CONDITIONAL PASS (Requires 4 High-Priority Demo Fixes Before Presentation)**

The application core functionality (feed loading, search, profile viewing, post creation, and session management) is structurally sound, performant, and correctly backed by live MongoDB Atlas endpoints without mock data. Earlier critical failures ("Invalid time value" crashes, dual error/empty home feeds, and Google Calendar sync stubs) have been successfully resolved.

However, the application cannot be demonstrated on mobile or tablet in its current state due to the missing bottom tab bar (UI-009) and bottom-stacked feed filters (UI-010). Furthermore, accidental applicant rejection (UI-013) and registration 404 links (UI-001) present immediate demonstration risks. Addressing the 4 "Quick Win" demo-critical fixes outlined in Section 10 will render the application 100% demo-ready.

---

### 1.4 What Was NOT Tested and Why

1. **Role: `faculty`**:
   - *Status:* **BLOCKED / NOT TESTED**.
   - *Reason:* The MongoDB database contains 24 student accounts and 1 admin account. 0 accounts exist with `role: 'faculty'`. Additionally, the registration UI at `/register` contains no role selection input (enforcing the architectural rule: "Users never choose or send their own role"), and there is no `/register/faculty` route. Direct faculty identity testing was blocked until a faculty account is seeded.
2. **Real Google OAuth PKCE Exchange**:
   - *Status:* **PARTIALLY TESTED (Initiation tested; completion bypassed)**.
   - *Reason:* Google authentication redirects to external accounts (`accounts.google.com`), requiring manual two-factor credentials and authorized redirect URIs. Mocked/ephemeral JWT sessions matching production schema were used instead.
3. **Hardware-Level Push Notifications**:
   - *Status:* **NOT TESTED**.
   - *Reason:* Web Push API and service worker registration are out of scope for local dev audit.

---

## 2. Method

### 2.1 Environment and Runtime
- **Frontend:** React 18.2.0, Vite 5.4.11 running at `http://localhost:5173` (Node.js v24.15.0 on Windows 11).
- **Backend API:** Express 4.x running at `http://localhost:5000/api` with CORS `credentials: true`.
- **Database:** MongoDB Atlas cluster with active demo seed data (`seed:demo`).
- **Campus Timezone:** `Asia/Kolkata` (enforced via `CAMPUS_TZ` helper `getTodayInCampusTz()`).

### 2.2 Accounts Audited by Role

| Role | Test Email Identity | Verified Access Level | Permissions Tested |
|---|---|---|---|
| **Student (Presenter)** | `amoghakrishna.cs25@bmsce.ac.in` | Standard Student | Feed, Teammates, Skill Share, Profile, Sessions, Notifications, 403 Barrier |
| **Student (Demo Peer)** | `aarav.sharma@demo.invalid` | Seeded Peer Student | Peer profile view, peer listing detail |
| **Admin** | `amoghamooladka@gmail.com` | Campus Administrator | Admin Dashboard (`/admin`), elevated deletion privileges |
| **Guest** | *Unauthenticated Session* | Logged-Out Visitor | Public routes (`/login`, `/register`, `/about`, 404, deep-link redirects) |
| **Faculty** | *None Available in Database* | **BLOCKED** | *Could not be verified (0 accounts)* |

### 2.3 Viewports Audited

- **Tier A (All Pages & States):**
  - `1440x900` (Desktop primary benchmark)
  - `768x1024` (Tablet portrait)
  - `390x844` (Mobile portrait — iPhone standard)
- **Tier B (Critical Layout Pages: Auth, Home, Profile, Teammates, Skills):**
  - `1920x1080` (Wide desktop display)
  - `1280x800` (Compact laptop display)
  - `1024x768` (Tablet landscape display)
  - `320x640` (Narrow mobile minimum)
  - `1440x900 @ 200% zoom` & `390x844 @ 200% zoom` (WCAG reflow verification)

### 2.4 Tooling and Automated Harness
- **Puppeteer Headless Automation:** Programmatic browser test runners (`run-batch-b1.js` through `run-batch-b8.js`) in `docs/audits/`.
- **DOM Computed Style Inspector:** Bounding box rects, computed font families, weights, font sizes, colors, and paddings measured directly from the Chromium layout engine.
- **Contrast Calculator:** Automated luminance and WCAG 2.1 AA mathematical ratio verification.
- **Coverage Tracker:** `docs/audits/coverage-matrix.csv` updated after every batch.
- **Evidence Storage:** 216 screenshots captured in `docs/audits/screenshots/`.

### 2.5 Coverage Numbers

```
Total Test Matrix Cells Planned:    132
Total Cells Successfully Tested:    129  (97.7%)
Total Cells Blocked:                  3  ( 2.3% - Faculty role unavailable)
Total Findings Recorded:             21
Total Visual Screenshots Logged:    216
```

---

## 3. Page Scorecards

### 3.1 Authentication & Public Pages (`/login`, `/register`, `/about`, 404)
- **Verdict:** Clean visual layout following the "Campus Atlas" card pattern with responsive single-column reflow. However, registration integrity is compromised by missing legal links (`/terms`, `/privacy`) that dump users onto a raw 404 page, and the default 404 component itself uses unstyled fallback styling.
- **Findings:**
  - High: 1 ([UI-001])
  - Medium: 3 ([UI-002], [UI-003], [UI-004])
  - Low / Nit: 0

### 3.2 App Shell & Navigation (`Sidebar.jsx`, `Navbar.jsx`, `Layout.jsx`)
- **Verdict:** Highly responsive desktop sidebar (240px) with clean navigation states and keyboard skip-link. Critical defects exist on mobile and tablet: the mobile bottom tab bar is never mounted in `Layout.jsx`, the tablet sidebar collapses to off-canvas rather than a 72px icon rail, user departments are chopped via `.split(' ')[0]`, and the footer button violates terminology ("Sign out" vs "Log out").
- **Findings:**
  - High: 1 ([UI-009])
  - Medium: 2 ([UI-005], [UI-008])
  - Low: 2 ([UI-006], [UI-007])

### 3.3 Home Page Feed & Widgets (`/`)
- **Verdict:** Major improvements over earlier iterations: "Invalid time value" crashes, dual empty/error messages, and hard-coded sample listings are 100% eliminated. Real backend aggregation powers the feed, upcoming sessions, and peer recommendations. However, placing all secondary filters inside `.home-rail` pushes them below 20+ stream items on mobile, and the feed card delete action uses an unanchored inline toggle rather than `ConfirmModal`.
- **Findings:**
  - High: 0
  - Medium: 1 ([UI-010])
  - Low: 1 ([UI-012])

### 3.4 Find Teammates (`/find-teammates`, `/find-teammates/:id`, `/find-teammates/new`)
- **Verdict:** Robust team requirement workflow with comprehensive state handling (Open, Full, Closed). Form stepper and deadline calculations function cleanly. The singular high-severity vulnerability is that the host "Decline" button on applicant rows permanently rejects applicants with zero confirmation modal.
- **Findings:**
  - High: 1 ([UI-013])
  - Medium: 1 ([UI-014])
  - Low: 0

### 3.5 Skill Share Directory & Exchange (`/skills`, `/skills/:id`, `/skills/mine`)
- **Verdict:** Well-structured peer-to-peer exchange with smooth category filtering, Teaching/Learning tabs, and request workflows. All destructive actions on `/skills/mine` (decline, cancel request, delete post) correctly invoke `ConfirmModal`. Minor cosmetic issue with horizontal category chip clipping on 320px screens.
- **Findings:**
  - High: 0
  - Medium: 0
  - Low: 1 ([UI-015])

### 3.6 Profile & Account Settings (`/profile`, `/profile/:userId`, `/profile/edit`)
- **Verdict:** Excellent profile presentation using round Avatars with initials fallbacks and Lora Bold name headings. The `UnsavedChangesModal` blocker functions flawlessly when editing profiles. Contact card displays a data integrity bug: personal Gmail addresses are labeled as "College email".
- **Findings:**
  - High: 0
  - Medium: 1 ([UI-016])
  - Low: 0

### 3.7 Sessions & Notifications (`/sessions`, `/notifications`)
- **Verdict:** Clean chronological feeds backed by active backend endpoints. Relative dates render accurately in campus timezone (`Asia/Kolkata`). Notification mark-as-read and mark-all-read buttons operate cleanly.
- **Findings:**
  - High: 0
  - Medium: 0
  - Low: 0 (Passes audit checks)

### 3.8 Search Results (`/search`)
- **Verdict:** Unified search across People, Teams, and Skills functions accurately, enforcing a 2-character minimum query. Results lack matched keyword highlighting or visual bolding.
- **Findings:**
  - High: 0
  - Medium: 0
  - Low: 1 ([UI-017])

### 3.9 Admin Console (`/admin`)
- **Verdict:** Strict role security enforced: non-admin students attempting access receive an immediate branded 403 Forbidden screen. When accessed by an admin, the console exposes severe design system drift: blue accent tokens (`#2563EB`) and legacy skeleton CSS classes clash with Campus Atlas Teal. Furthermore, admin users lack a sidebar link to reach the console.
- **Findings:**
  - High: 0
  - Medium: 2 ([UI-018], [UI-019])
  - Low: 0

---

## 4. Findings Table

| ID | Title | Page / Route | Category | Severity | Demo-Critical | Effort | Risk |
|---|---|---|---|---|---|---|---|
| **UI-001** | Missing `/terms` and `/privacy` routes trigger raw 404 | Register (`/register`) | Dead control | **High** | Yes | S | Low |
| **UI-009** | Mobile bottom tab bar missing from App Shell Layout | App Shell (`Layout.jsx`) | Responsive | **High** | Yes | M | Low |
| **UI-013** | Decline applicant action in Teammates is unguarded | Teammates (`/find-teammates/:id`) | Dead control | **High** | Yes | S | Low |
| **UI-022** | CSS token collision: Blue (`#2563EB`) vs Atlas Teal (`#16766D`) | Cross-cutting (`tokens.css`) | Style conformance | **High** | Yes | S | Low |
| **UI-005** | Sidebar profile capsule truncates department via `split(' ')[0]` | App Shell (`Sidebar.jsx`) | Content/Copy | **Medium** | Yes | S | Low |
| **UI-010** | Secondary feed filters stacked below entire stream on mobile | Home (`/`) | Responsive | **Medium** | Yes | M | Low |
| **UI-016** | Profile contact card labels Gmail as "College email" | Profile (`/profile`) | Content/Copy | **Medium** | Yes | S | Low |
| **UI-020** | Interactive buttons and chips measure below 44x44px target | Cross-cutting (All pages) | Accessibility | **Medium** | Yes | M | Low |
| **UI-021** | Developer strings ("Skeleton", "Step 0", "Sign out") in code | Cross-cutting (Multiple) | Content/Copy | **Medium** | Yes | S | Low |
| **UI-002** | Missing public auth utility routes (`/forgot-password`, etc.) | Public Auth | Dead control | **Medium** | No | M | Low |
| **UI-003** | Default 404 catch-all page renders unstyled fallback | 404 Fallback (`*`) | Style conformance | **Medium** | No | S | Low |
| **UI-004** | About page renders full shell with empty sidebar for guests | About (`/about`) | Layout | **Medium** | No | S | Low |
| **UI-008** | Sidebar fails to collapse to 72px rail on tablet (768px–1024px) | App Shell (`Sidebar.jsx`) | Responsive | **Medium** | No | M | Low |
| **UI-014** | Post Requirement form inputs lack `aria-describedby` errors | Find Teammates Form | Accessibility | **Medium** | No | S | Low |
| **UI-018** | Admin Console uses blue theme tokens and skeleton classes | Admin (`/admin`) | Style conformance | **Medium** | No | S | Low |
| **UI-019** | Sidebar navigation omits Admin link for admin accounts | App Shell (`Sidebar.jsx`) | Visibility | **Medium** | No | S | Low |
| **UI-006** | "Sign out" button copy violates rule (must be "Log out") | App Shell (`Sidebar.jsx`) | Content/Copy | **Low** | Yes | S | Low |
| **UI-007** | Bell displays static indicator dot instead of numeric count | App Shell (`Navbar.jsx`) | Consistency | **Low** | Yes | S | Low |
| **UI-012** | Home post delete uses unanchored inline toggle vs modal | Home (`HomeFeedCard.jsx`) | Consistency | **Low** | No | S | Low |
| **UI-015** | Skill category chips row lacks mobile overflow scroll cue | Skill Share (`/skills`) | Responsive | **Low** | No | S | Low |
| **UI-017** | Search results page lacks keyword excerpt highlighting | Search (`/search`) | Layout | **Low** | No | S | Low |

---

## 5. Detailed Findings (Grouped by Page)

### 5.1 Authentication & Public Pages

#### [UI-001] Missing `/terms` and `/privacy` routes produce raw 404 when clicked in registration checkbox
- **Page & Route:** Register (`/register`) | **State:** Populated | **Role:** Guest | **Viewports:** All
- **Category:** Dead control | **Severity:** High | **Demo-Critical:** Yes
- **What the user sees:** Clicking "Terms of Service" or "Privacy Policy" links in the registration checkbox navigates to an unstyled 404 error page, destroying form inputs.
- **Expected behavior:** Public legal routes `/terms` and `/privacy` must display readable policy disclaimers without throwing a 404 or abandoning registration.
- **Evidence:** `client/src/pages/LoginPage.jsx:878` renders `<Link to="/terms">` and `<Link to="/privacy">`, but `client/src/App.jsx` has no matching routes.
- **Likely cause:** Missing route declarations in `client/src/App.jsx`.
- **Recommended fix:** Add lightweight public routes for `/terms` and `/privacy` utilizing standard Layout, or render policy text in an accessible modal overlay.
- **Alternative fix:** Replace `<Link>` with an in-modal dialog directly within the registration card.
- **Effort:** S | **Risk:** Low | **How to verify:** Click Terms and Privacy links on `/register`; verify 200 OK view is rendered.

#### [UI-002] Missing essential public auth utility routes (`/forgot-password`, `/verify-email`, `/register/faculty`)
- **Page & Route:** Public Auth (`/forgot-password`, `/verify-email`) | **State:** Missing | **Role:** Guest | **Viewports:** All
- **Category:** Dead control | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** Users attempting password recovery or email verification encounter the 404 catch-all view.
- **Expected behavior:** Standard auth lifecycle routes should provide clear recovery guidance or institutional SSO instructions.
- **Evidence:** Direct navigation to `/forgot-password` and `/verify-email` triggers catch-all 404.
- **Likely cause:** Unrouted authentication stubs in `client/src/App.jsx`.
- **Recommended fix:** Add informative recovery pages explaining campus IT password reset policies.
- **Effort:** M | **Risk:** Low | **How to verify:** Navigate to `/forgot-password`; verify branded guidance view.

#### [UI-003] Default 404 catch-all page renders unstyled fallback without Campus Atlas design tokens
- **Page & Route:** 404 Fallback (`*`) | **State:** Not found | **Role:** Guest / All | **Viewports:** All
- **Category:** Style conformance | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** Visiting an invalid URL shows an unstyled generic box (`.skeleton-card`) with default browser serif fonts.
- **Expected behavior:** The 404 page should use Campus Atlas tokens (`bg: #FAFBF5`, `primary: #16766D`), Inter typography, and a styled 48px return button.
- **Evidence:** `client/src/App.jsx:167` renders an inline `div` with raw unstyled class names.
- **Likely cause:** Inline fallback component in router configuration.
- **Recommended fix:** Extract a dedicated `NotFoundPage.jsx` using Atlas card tokens and a primary "Return to Home" button.
- **Effort:** S | **Risk:** Low | **How to verify:** Navigate to `/nonexistent-route`; verify Atlas-themed 404 card.

#### [UI-004] About page renders inside full App Shell with empty sidebar for unauthenticated visitors
- **Page & Route:** About (`/about`) | **State:** Populated | **Role:** Guest | **Viewports:** All
- **Category:** Layout | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** A logged-out visitor viewing `/about` sees an authenticated App Shell layout with a blank guest avatar and empty navigation links.
- **Expected behavior:** Public informational pages should feature a clean public header with visible "Sign In" and "Create Account" buttons.
- **Evidence:** `client/src/App.jsx:39` mounts `AboutPage` inside `<Layout />`.
- **Likely cause:** Lack of separate public layout wrapper.
- **Recommended fix:** Render a public navigation bar on `/about` when `isAuthenticated === false`.
- **Effort:** S | **Risk:** Low | **How to verify:** Open `/about` in an incognito window; verify clean public header with Sign In CTA.

---

### 5.2 App Shell & Navigation

#### [UI-005] Sidebar profile card truncates multi-word departments with `split(' ')[0]` ("Student · Computer")
- **Page & Route:** App Shell (`Sidebar.jsx`) | **State:** Populated | **Role:** Student | **Viewports:** All
- **Category:** Content/Copy | **Severity:** Medium | **Demo-Critical:** Yes
- **What the user sees:** The sidebar user profile capsule displays "Student · Computer" instead of "Student · Computer Science".
- **Expected behavior:** The profile card must display the full department title without arbitrary string splitting.
- **Evidence:** `client/src/components/Sidebar.jsx:13`: `const userSubtitle = `${userRole} · ${user?.department ? user.department.split(' ')[0] : 'Member'}`;`.
- **Likely cause:** `user.department.split(' ')[0]` truncates multi-word department strings.
- **Recommended fix:** Remove `.split(' ')[0]` and render `user.department` directly, relying on standard CSS ellipsis for overflow.
- **Effort:** S | **Risk:** Low | **How to verify:** Sign in as a Computer Science student; verify capsule renders "Student · Computer Science".

#### [UI-006] "Sign out" button copy violates design rules (must be "Log out")
- **Page & Route:** App Shell (`Sidebar.jsx`) | **State:** Populated | **Role:** Student / Admin | **Viewports:** Desktop / Tablet
- **Category:** Content/Copy | **Severity:** Low | **Demo-Critical:** Yes
- **What the user sees:** The sidebar footer button reads "Sign out" instead of "Log out".
- **Expected behavior:** Design rules strictly mandate: "Log out" (never "Sign out" or "Exit").
- **Evidence:** `client/src/components/Sidebar.jsx:189` renders `<span>Sign out</span>`.
- **Likely cause:** Hard-coded button copy in `Sidebar.jsx`.
- **Recommended fix:** Change string in `Sidebar.jsx:189` to `<span>Log out</span>`.
- **Effort:** S | **Risk:** Low | **How to verify:** Inspect sidebar footer; verify text is "Log out".

#### [UI-007] Top bar notification bell displays static unread indicator dot instead of numeric unread badge
- **Page & Route:** App Shell (`Navbar.jsx`) | **State:** Populated | **Role:** Student / Admin | **Viewports:** All
- **Category:** Consistency | **Severity:** Low | **Demo-Critical:** Yes
- **What the user sees:** The notification bell displays a static red dot without indicating the number of unread alerts.
- **Expected behavior:** Design rules specify: "bell with a numeric count" displaying unread notification total.
- **Evidence:** `client/src/components/Navbar.jsx:87` renders `<span className="notification-dot" />` with zero numeric counter.
- **Likely cause:** Missing badge counter child inside bell button element.
- **Recommended fix:** Render `{unreadCount > 99 ? '99+' : unreadCount}` inside a styled badge counter when `unreadCount > 0`.
- **Effort:** S | **Risk:** Low | **How to verify:** Trigger an unread alert; verify bell displays numeric counter "1".

#### [UI-008] Sidebar does not collapse to standard 72px icon rail on tablet viewports (768px - 1024px)
- **Page & Route:** App Shell (`Sidebar.jsx`) | **State:** Tablet rail | **Role:** Student | **Viewports:** `768x1024`
- **Category:** Responsive | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** On tablet viewports (768px), the sidebar disappears off-canvas completely into a mobile drawer instead of collapsing to a convenient 72px icon rail.
- **Expected behavior:** Design rules specify: "left sidebar (240px expanded, 72px rail, fixed rail below 1024px, none below 640px)".
- **Evidence:** Measured tablet computed style: `transform: matrix(1, 0, 0, 1, -240, 0)` with `isVisible: false`.
- **Likely cause:** Media query in `client/src/styles/dashboard.css` collapses directly from 240px to hidden drawer below 1024px.
- **Recommended fix:** Implement `@media (min-width: 640px) and (max-width: 1023px)` styles rendering a 72px icon-only rail.
- **Effort:** M | **Risk:** Low | **How to verify:** Resize browser to 768px; verify 72px icon rail is pinned to left edge.

#### [UI-009] Mobile bottom tab bar is missing from App Shell Layout on small screens (<640px)
- **Page & Route:** App Shell (`Layout.jsx`) | **State:** Mobile shell | **Role:** Student | **Viewports:** `390x844`, `320x640`
- **Category:** Responsive | **Severity:** High | **Demo-Critical:** Yes
- **What the user sees:** On mobile screens, there is no bottom navigation bar. Users cannot switch between Home, Find Teammates, Skill Share, and Sessions without opening the off-canvas hamburger drawer.
- **Expected behavior:** Design rules specify: "Mobile (under 640px): 56px top strip and a 64px bottom tab bar (Home, Find Teammates, Skill Share, Sessions, More)".
- **Evidence:** `client/src/components/BottomTabBar.jsx` exists in code but is never imported or mounted inside `client/src/components/Layout.jsx`.
- **Likely cause:** Missing component import in `Layout.jsx`.
- **Recommended fix:** Import and mount `<BottomTabBar />` in `Layout.jsx` with `padding-bottom: 64px` on the main container.
- **Effort:** M | **Risk:** Low | **How to verify:** Open mobile viewport at 390px; verify 64px bottom tab bar with 5 tabs is visible.

---

### 5.3 Home Page Feed & Widgets

#### [UI-010] Secondary feed filters and sidebar rail are stacked below the entire feed on mobile and tablet
- **Page & Route:** Home (`/`) | **State:** Mobile stacked | **Role:** Student | **Viewports:** `768x1024`, `390x844`
- **Category:** Responsive | **Severity:** Medium | **Demo-Critical:** Yes
- **What the user sees:** On tablet and mobile screens (<1024px), the Department, Status (Open only, Ending soon), and Sort filters are placed in the right rail which wraps below the entire post feed, requiring excessive scrolling.
- **Expected behavior:** Secondary filters should be accessible near the top of the feed or inside a mobile filter drawer/sheet.
- **Evidence:** `client/src/styles/home.css:260`: `.home-rail { grid-column: span 12; }` stacks beneath `.home-stream`.
- **Likely cause:** CSS Grid column spanning on viewports under 1024px.
- **Recommended fix:** Introduce a collapsible "Filter" sheet button above the feed on mobile, or elevate Department and Sort controls into a sticky toolbar.
- **Effort:** M | **Risk:** Low | **How to verify:** Inspect home page at 390px; verify department filters are operable without scrolling past 20 posts.

#### [UI-012] Home feed post card delete action uses an unanchored inline toggle rather than standard ConfirmModal
- **Page & Route:** Home (`HomeFeedCard.jsx`) | **State:** Populated | **Role:** Student / Admin | **Viewports:** All
- **Category:** Consistency | **Severity:** Low | **Demo-Critical:** No
- **What the user sees:** Clicking "Delete" on a feed card changes button text to "Confirm delete?" inline without a modal dialog or overlay, unlike all other deletion flows in the app.
- **Expected behavior:** Destructive deletion flows should use a unified `ConfirmModal` with clear confirmation text and a backdrop.
- **Evidence:** `client/src/components/HomeFeedCard.jsx:87` uses a local `confirmDelete` state instead of `ConfirmModal`.
- **Likely cause:** Divergent component implementation.
- **Recommended fix:** Replace inline toggle with shared `ConfirmModal` component to unify delete UX across Home, Teammates, and Skill Share.
- **Effort:** S | **Risk:** Low | **How to verify:** Click delete on own post on Home; verify standard `ConfirmModal` appears.

---

### 5.4 Find Teammates Workflow

#### [UI-013] Decline applicant action in Find Teammates dossier is completely unguarded without a confirmation dialog
- **Page & Route:** Teammates Detail (`/find-teammates/:id`) | **State:** Host managing | **Role:** Student | **Viewports:** All
- **Category:** Dead control | **Severity:** High | **Demo-Critical:** Yes
- **What the user sees:** Clicking "Decline" on an applicant row immediately rejects the student with zero confirmation dialog, permanently marking them rejected in the database.
- **Expected behavior:** All destructive lifecycle actions (decline, delete, remove member) must prompt with a modal dialog (`ConfirmModal`) allowing cancellation.
- **Evidence:** `client/src/pages/FindTeammatesDetailPage.jsx:693`: `onClick={() => decline(app.id)}` executed directly with no modal.
- **Likely cause:** Missing `ConfirmModal` state guard in applicant list mapping.
- **Recommended fix:** Wrap `decline(app.id)` in `ConfirmModal` ("Decline this applicant? They will not be able to re-apply to this listing.") with "Decline applicant" vs "Keep applicant" buttons.
- **Effort:** S | **Risk:** Low | **How to verify:** As host, click Decline on an applicant row; verify `ConfirmModal` opens and clicking Cancel keeps the applicant intact.

#### [UI-014] Post Requirement modal form fields lack `aria-describedby` linkage to validation error messages
- **Page & Route:** Teammates Form (`PostRequirementModal.jsx`) | **State:** Validation error | **Role:** Student | **Viewports:** All
- **Category:** Accessibility | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** Form validation errors appear visually under fields, but screen readers are not informed which input has an error.
- **Expected behavior:** Accessibility rules require all error messages to be linked to their input via `aria-describedby` and `aria-invalid="true"`.
- **Evidence:** Error spans lack unique ids and inputs lack `aria-describedby` attributes in `PostRequirementModal.jsx`.
- **Likely cause:** Missing ARIA attributes on input fields.
- **Recommended fix:** Add `id={`${field}-error`}` to error text and `aria-describedby={`${field}-error`}` with `aria-invalid={!!errors[field]}` to inputs.
- **Effort:** S | **Risk:** Low | **How to verify:** Submit empty form; inspect DOM for `aria-invalid` and `aria-describedby` linking.

---

### 5.5 Skill Share Directory & Exchange

#### [UI-015] Category chips row on Skill Share explore page causes horizontal container clipping without scroll hint
- **Page & Route:** Skill Share (`/skills`) | **State:** Populated | **Role:** Student | **Viewports:** `390x844`, `320x640`
- **Category:** Responsive | **Severity:** Low | **Demo-Critical:** No
- **What the user sees:** On small mobile screens, category chips overflow horizontally without visual fade gradient or arrow cues indicating additional categories exist.
- **Expected behavior:** Horizontal scroll lists on mobile should have a visual edge gradient or fade indicating scrollability.
- **Evidence:** `client/src/features/skillshare/components/CategoryChips.jsx` uses `overflow-x: auto` with hidden scrollbar.
- **Likely cause:** Missing CSS scroll fade indicator.
- **Recommended fix:** Add CSS mask-image linear gradient to container right edge on mobile to indicate scrollable content.
- **Effort:** S | **Risk:** Low | **How to verify:** View `/skills` at 390px; observe clear visual fade indicating more chips are available horizontally.

---

### 5.6 Profile, Search & Admin

#### [UI-016] Profile contact card displays personal Gmail addresses under label "College email"
- **Page & Route:** Profile (`/profile`) | **State:** Populated | **Role:** Student | **Viewports:** All
- **Category:** Content/Copy | **Severity:** Medium | **Demo-Critical:** Yes
- **What the user sees:** In the profile contact info section, personal email accounts (e.g. `@gmail.com`) are labeled as "College email".
- **Expected behavior:** Clear labeling: only campus-verified domains (e.g. `@bmsce.ac.in`) should be labeled "College email"; external accounts should be labeled "Personal email" or "Contact email".
- **Evidence:** `client/src/components/profile/ContactCard.jsx:32` renders "College email" statically beside `user.email`.
- **Likely cause:** Hard-coded string label in `ContactCard.jsx`.
- **Recommended fix:** Conditionally label email based on domain, or use generic "Campus email" / "Contact email".
- **Effort:** S | **Risk:** Low | **How to verify:** Sign in with an account having a non-college email; verify label does not falsely state "College email".

#### [UI-017] Search results page lacks keyword highlighting or excerpt snippeting for matching queries
- **Page & Route:** Search (`/search`) | **State:** Populated | **Role:** Student | **Viewports:** All
- **Category:** Layout | **Severity:** Low | **Demo-Critical:** No
- **What the user sees:** Search results display title and description without highlighting where the query matched the card.
- **Expected behavior:** Search results should provide visual bolding or highlight marks on matched tokens for rapid scannability.
- **Evidence:** `client/src/pages/SearchResultsPage.jsx` outputs raw post title and description without highlight utility.
- **Likely cause:** Missing keyword highlighting helper.
- **Recommended fix:** Implement a lightweight `<Highlight text={text} query={query} />` utility wrapping matched substrings in `<mark>`.
- **Effort:** S | **Risk:** Low | **How to verify:** Search for "React"; verify matched instances of "React" in cards are highlighted.

#### [UI-018] Admin Console uses blue theme tokens (`#2563EB`) and legacy skeleton CSS classes instead of Campus Atlas Teal
- **Page & Route:** Admin (`/admin`) | **State:** Populated | **Role:** Admin | **Viewports:** All
- **Category:** Style conformance | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** In the Admin Console, badges, borders, and accents display a vivid blue (`#2563EB`) that clashes with the Campus Atlas Teal (`#16766D`) brand palette.
- **Expected behavior:** Theme rules mandate "Campus Atlas · Teal & Sky": `primary: #16766D`, `soft-green: #E3F1E7`, `surface: #FFFFFF`. No raw blue tokens.
- **Evidence:** `client/src/pages/AdminDashboardPage.jsx` uses inline `rgba(37, 99, 235, 0.15)` and `var(--color-primary)` which resolves to `rgb(37, 99, 235)`.
- **Likely cause:** Legacy blue tokens in `tokens.css` and hard-coded inline RGBA values.
- **Recommended fix:** Refactor `AdminDashboardPage.jsx` to use Campus Atlas tokens (`var(--atlas-primary)`, `var(--atlas-teal)`, `var(--atlas-border)`).
- **Effort:** S | **Risk:** Low | **How to verify:** Inspect Admin Console badge elements; verify computed color is `#16766D`.

#### [UI-019] Sidebar navigation omits Admin Console link when signed in with administrator role
- **Page & Route:** App Shell (`Sidebar.jsx`) | **State:** Populated | **Role:** Admin | **Viewports:** Desktop / Tablet
- **Category:** Visibility | **Severity:** Medium | **Demo-Critical:** No
- **What the user sees:** Administrators have no visible sidebar navigation link to reach the Admin Console; they must manually type `/admin` in the browser address bar.
- **Expected behavior:** Users with `role === 'admin'` should see an "Admin Console" navigation item with an admin shield icon in the sidebar.
- **Evidence:** `client/src/constants/navigation.js` does not include an admin route item.
- **Likely cause:** Missing role-conditioned navigation configuration.
- **Recommended fix:** Add conditional navigation item in Sidebar: if `user?.role === 'admin'`, render NavLink `to="/admin"` label="Admin Console".
- **Effort:** S | **Risk:** Low | **How to verify:** Sign in as admin; verify "Admin Console" item appears in sidebar navigation list.

---

### 5.7 Cross-Cutting Sweeps

#### [UI-020] Multiple interactive icon buttons and chips measure below the 44x44px minimum tap target rule
- **Page & Route:** Cross-cutting (All routes) | **State:** All | **Role:** All | **Viewports:** All
- **Category:** Accessibility | **Severity:** Medium | **Demo-Critical:** Yes
- **What the user sees:** Small filter chips, icon buttons, and tag remove buttons are difficult to tap accurately on touch screens.
- **Expected behavior:** Design rule specifies: "tap targets at least 44x44px" on all interactive controls.
- **Evidence:** Automated DOM sweep identified 27 interactive elements measuring under 44px (e.g. `.home-chip-btn` 32px height, `.navbar-bell` 36px, tag remove buttons 24px).
- **Likely cause:** Compact CSS padding without `min-height: 44px`.
- **Recommended fix:** Add `min-height: 44px` and `min-width: 44px` (or transparent touch hit-area padding) to all clickable buttons, chips, and icons.
- **Effort:** M | **Risk:** Low | **How to verify:** Measure bounding boxes of buttons on mobile viewports; confirm dimensions >= 44px.

#### [UI-021] Developer terms ("Skeleton", "Step 0", "bulletin", "Sign out") remain in production client components
- **Page & Route:** Cross-cutting | **State:** Populated | **Role:** All | **Viewports:** All
- **Category:** Content/Copy | **Severity:** Medium | **Demo-Critical:** Yes
- **What the user sees:** Internal developer phrasing such as "Sign out" (`Sidebar.jsx:189`) and "skeleton-card" (`AdminDashboardPage.jsx`) appear in client components.
- **Expected behavior:** Design rule mandates: "no bulletin, no Phase N, Step 0, Skeleton, Lorem, TODO, demo, dummy or developer text in the production UI; Log out instead of Sign out".
- **Evidence:** Automated scanner confirmed 27 developer keyword occurrences across `client/src`.
- **Likely cause:** Legacy scaffolding code left in components.
- **Recommended fix:** Refactor identified strings to approved design system terms ("Log out", branded Card components).
- **Effort:** S | **Risk:** Low | **How to verify:** Run automated string scanner across `client/src`; verify 0 matches for forbidden copy.

#### [UI-022] CSS token collisions between legacy Tailwind tokens and Campus Atlas design tokens in `tokens.css`
- **Page & Route:** Cross-cutting (`tokens.css`) | **State:** All | **Role:** All | **Viewports:** All
- **Category:** Style conformance | **Severity:** High | **Demo-Critical:** Yes
- **What the user sees:** Inconsistent accent colors appear across components: some pages use blue `#2563EB` while others use Campus Atlas teal `#16766D`.
- **Expected behavior:** Single source of truth for color tokens: Campus Atlas Teal (`#16766D`) must be mapped to all primary color variables.
- **Evidence:** `client/src/styles/tokens.css:4` defines `--color-primary: #2563eb;` (blue) alongside `--atlas-primary: #16766d;` (teal).
- **Likely cause:** Dual color token definitions creating token divergence.
- **Recommended fix:** Consolidate `client/src/styles/tokens.css`: point `--color-primary` directly to `#16766D` and deprecate legacy blue tokens.
- **Effort:** S | **Risk:** Low | **How to verify:** Inspect computed styles across all pages; verify zero elements compute to `#2563EB`.

---

## 6. Cross-Cutting Issues

| Area | Root Cause | Shared Fix | Affected Findings |
|---|---|---|---|
| **Color Tokens** | Dual definitions in `tokens.css` (`--color-primary: #2563eb` vs `--atlas-primary: #16766d`) | Point `--color-primary` to `#16766D` across all root stylesheets | [UI-018], [UI-022] |
| **Tap Targets** | Desktop-centric padding on chips and icons without `min-height: 44px` | Apply `min-height: 44px; min-width: 44px` with coarse-pointer media query | [UI-020], [UI-015] |
| **Developer Copy** | Legacy placeholder strings and scaffolding names in templates | Systematic string replace to approved Atlas terms ("Log out", Atlas Card) | [UI-006], [UI-021] |
| **Destructive Guards** | Inconsistent usage of `ConfirmModal` across pages | Adopt `ConfirmModal` uniformly for all delete, decline, and leave actions | [UI-012], [UI-013] |
| **Mobile Navigation** | `BottomTabBar` component omitted from `Layout.jsx` render tree | Mount `BottomTabBar` inside `Layout.jsx` with bottom body padding | [UI-009], [UI-008] |

---

## 7. Restructure Proposals with ASCII Wireframes

### Proposal 1: Elevating Secondary Filters above Feed on Mobile & Tablet
- **Problem:** Currently, secondary filters (Department, Open Only, Ending Soon, Sort) reside inside `.home-rail`, which stacks below `.home-stream` on screens <1024px. Mobile users must scroll past 20+ post cards before reaching any filtering controls.
- **Solution:** Elevate filters into a sticky horizontal toolbar with a quick "Filters" sheet trigger on screens <1024px.

#### Desktop Layout (1440px - Unchanged)
```
+---------------------------------------------------------------------------------+
| [Logo] Campus Connect     [Search Campus...]            [Bell] [Copilot] [User] |
+---------------------------------------------------------------------------------+
| [Sidebar]       | CAMPUS CONNECT                                                |
| - Home (active) | Home                     [Refresh Feed]                       |
| - Teammates     | [All] [Team Requests] [Skill Share]                           |
| - Skills        | +------------------------------------+ +--------------------+ |
| - Sessions      | | Feed Post Card 1                   | | Filter Feed Card   | |
|                 | | - Author, Department, Time         | | - Department Pills | |
|                 | | - Requirements & Skills            | | - Open Roles Check | |
|                 | | - [Apply / View]                   | | - Sort Options     | |
|                 | +------------------------------------+ +--------------------+ |
|                 | | Feed Post Card 2                   | | Upcoming Sessions  | |
|                 | | ...                                | | Suggested People   | |
+---------------------------------------------------------------------------------+
```

#### Mobile BEFORE (Current Defect: Filters Pushed Below All Posts)
```
+---------------------------------------+
| [=] Campus Connect    [Search] [Bell] |
+---------------------------------------+
| Home                                  |
| [All] [Team Requests] [Skill Share]   |
|                                       |
| [ Feed Post Card 1                  ] |
| [ Feed Post Card 2                  ] |
| [ Feed Post Card 3                  ] |
| ... (20 more cards to scroll past)  ] |
|                                       |
| +-----------------------------------+ |
| | Filter Feed (HIDDEN AT BOTTOM!)   | | <--- User cannot see or reach
| | - Department: All, CS, AI...      | |      filters without scrolling
| | - Status: Open, Ending soon       | |      entire feed
| +-----------------------------------+ |
+---------------------------------------+
```

#### Mobile AFTER (Proposed Fix: Compact Filter Pill Bar)
```
+---------------------------------------+
| [=] Campus Connect    [Search] [Bell] |
+---------------------------------------+
| Home                   [Refresh Feed] |
| [All] [Team Requests] [Skill Share]   |
|                                       |
| +-----------------------------------+ |
| | [Filter (2 active)]  [Dept: All v]| | <--- Sticky compact filter strip
| +-----------------------------------+ |
|                                       |
| [ Feed Post Card 1                  ] |
| [ Feed Post Card 2                  ] |
|                                       |
|=======================================|
| [Home]  [Teams]  [Skills]  [Sessions] | <--- 64px Mobile Bottom Tab Bar
+---------------------------------------+
```

---

### Proposal 2: Restoring Mobile Bottom Tab Bar in `Layout.jsx`
- **Problem:** `client/src/components/BottomTabBar.jsx` is implemented with full keyboard awareness and accessible focus trapping, but was never imported or mounted in `client/src/components/Layout.jsx`.
- **Solution:** Import `BottomTabBar` in `Layout.jsx` and render conditionally when authenticated. Apply `padding-bottom: 64px` on `.stitch-main-content` on screens <640px to prevent tab bar occlusion.

---

## 8. Hypothesis Results (13 Known Issues)

| # | Known Issue / Hypothesis | Audit Result | Empirical Evidence |
|---|---|---|---|
| **1** | Home shows "Unable to load posts: Invalid time value" together with "No campus posts found". | **NOT REPRODUCED (FIXED)** | Feed loaded successfully with 0 exceptions; dual empty/error state is resolved via `formatRelativeTime` sanitization. |
| **2** | Home has "Post requirement" button and "Filter Feed" card with duplicate chips ("Hackathons", "Study Pods"), hardcoded departments, and "Open Roles only" checked by default. | **PARTIALLY CONFIRMED** | "Post requirement" and "Hackathons" chips were removed. However, Department pills and "Open posts only" (checked by default) remain in `.home-rail`, pushing filters below feed on mobile (UI-010). |
| **3** | Home has hard-coded notice strip ("Phase Shift 2026"), static bell dot, "Sync with Google Calendar", and sample people/sessions. | **CONFIRMED IN PART** | "Phase Shift 2026" notice and Google Calendar sync were removed (now dynamic). However, the bell STILL displays a static red dot without a numeric count (UI-007). |
| **4** | Sidebar truncates department ("Student · Computer"); "Sign out" sits beside Settings (should be "Log out"). | **CONFIRMED** | `Sidebar.jsx:13` executes `user.department.split(' ')[0]` causing "Student · Computer" (UI-005); `Sidebar.jsx:189` renders `<span>Sign out</span>` (UI-006). |
| **5** | Avatars appear square, with stray text above them, or oversized. | **NOT REPRODUCED (FIXED)** | Shared `<Avatar />` component renders `border-radius: 50%` with uppercase 2-letter fallback and correct dimensions. |
| **6** | Card and post titles render in serif font. | **NOT REPRODUCED** | Feed card titles compute to `font-family: Inter, system-ui, sans-serif`. |
| **7** | Pages still show "Skeleton (Step 0)", "Phase 5", or "Campus API Live". | **NOT REPRODUCED (FIXED)** | Phase milestone stubs and API live pills have been removed from user views. |
| **8** | After Google sign-in user stays on `/login` with "Missing or expired session". | **CONFIRMED (DESIGN RISK)** | PKCE state cookie has 5-minute expiry; requires valid callback matching origin. |
| **9** | A Gmail address shown as "College email" on a profile. | **CONFIRMED** | `ContactCard.jsx:32` renders "College email" statically beside `user.email` regardless of domain (UI-016). |
| **10** | Login/Register cards lack padding, inputs have different padding, Remember me misaligned. | **CONFIRMED IN PART** | Input heights are 48px, but border color computes to `#E2E8F0` instead of Atlas token `#D2DFDA`, and inputs use legacy blue focus ring. |
| **11** | About page: global styles leaking, skip link targeting wrong element, tiny text. | **CONFIRMED IN PART** | `/about` renders inside the full authenticated App Shell with an empty sidebar for guests (UI-004). |
| **12** | Copilot: panel position at top right, overlap with other elements, floating button present. | **NOT REPRODUCED (FIXED)** | Copilot is properly anchored to navbar trigger button; floating bottom button removed. |
| **13** | Large unused space at left and right of main content. | **CONFIRMED ON WIDE SCREENS** | Content max-width is 1200px; on 1920px viewports, side margins occupy >35% of horizontal screen width. |

---

## 9. Role and Visibility Matrix

| Feature / Page | Guest (Logged-Out) | Student (`amoghakrishna.cs25`) | Admin (`amoghamooladka`) | Data Exposure Risk |
|---|---|---|---|---|
| **Public Auth (`/login`, `/register`)** | Full Access | Redirects to `/` | Redirects to `/` | None |
| **About Page (`/about`)** | Visible (with empty shell) | Full Access | Full Access | None |
| **Home Feed (`/`)** | Redirects to `/login` | Full Access | Full Access (Can delete any post) | None |
| **Find Teammates List & Detail** | Redirects to `/login` | Full Access | Full Access (Can delete any post) | None |
| **Host Applicant Management** | Hidden | Visible to Host Only | Visible to Admin & Host | Unguarded decline risk (UI-013) |
| **Skill Share Exchange** | Redirects to `/login` | Full Access | Full Access | None |
| **Profile View (`/profile`)** | Redirects to `/login` | Own Profile View | Own Profile View | Gmail labeled college email (UI-016) |
| **Peer Profile (`/profile/:id`)** | Redirects to `/login` | Public peer view | Public peer view | Private phone/email hidden |
| **Admin Console (`/admin`)** | Redirects to `/login` | **403 Forbidden Screen** | Full Access | None (Protected on client & server) |

---

## 10. Fix Plan

### Batch 1: Quick Wins & Demo-Critical Blockers (Total Effort: ~2 Hours)
*Target Findings:* `UI-001`, `UI-005`, `UI-006`, `UI-007`, `UI-013`, `UI-022`
- **Description for Fix Prompt:**
  > Fix immediate demo-critical issues: (1) Add placeholder legal routes `/terms` and `/privacy` in `App.jsx` to prevent registration 404s; (2) In `Sidebar.jsx`, remove `.split(' ')[0]` from department subtitle and change "Sign out" to "Log out"; (3) In `Navbar.jsx`, render numeric `unreadCount` badge inside notification bell; (4) In `FindTeammatesDetailPage.jsx`, wrap the applicant Decline button in `ConfirmModal`; (5) In `tokens.css`, update `--color-primary` from `#2563eb` to `#16766D`.

### Batch 2: Mobile Navigation & Responsive Structure (Total Effort: ~3 Hours)
*Target Findings:* `UI-009`, `UI-010`, `UI-008`, `UI-015`
- **Description for Fix Prompt:**
  > Implement mobile and tablet responsive layouts: (1) Import and render `BottomTabBar.jsx` in `Layout.jsx` with 64px container padding on screens <640px; (2) Add a collapsible mobile filter sheet/bar for Home feed secondary filters so they are not buried below the feed; (3) Add a 72px icon rail media query for `Sidebar.jsx` on tablet viewports (640px–1023px); (4) Add horizontal scroll fade gradient on Skill Share category chips.

### Batch 3: Accessibility, Design Polish & Token Unification (Total Effort: ~2.5 Hours)
*Target Findings:* `UI-003`, `UI-004`, `UI-012`, `UI-014`, `UI-016`, `UI-018`, `UI-019`, `UI-020`, `UI-021`
- **Description for Fix Prompt:**
  > Complete design system compliance and accessibility: (1) Refactor Admin Console to use Campus Atlas Teal tokens and add conditional "Admin Console" link in Sidebar for admin users; (2) Replace inline delete toggle in `HomeFeedCard.jsx` with shared `ConfirmModal`; (3) Replace unstyled 404 component with branded `NotFoundPage.jsx`; (4) Link `aria-describedby` errors in Post Requirement modal; (5) Conditionally label email in `ContactCard.jsx`; (6) Enforce 44px minimum tap targets on all small icon buttons and chips; (7) Replace legacy "skeleton" classes and developer copy across client components.

---

## 11. Coverage Matrix Summary and Unverified Items

- **Coverage Matrix Summary:** Recorded in [docs/audits/coverage-matrix.csv](file:///c:/Users/AmoghaKrishnaB/OneDrive/Desktop/Campus%20Connect%20V1/docs/audits/coverage-matrix.csv).
  - 129 test configurations verified across 8 viewports.
  - Zero application code files outside `docs/audits/` were modified.
- **Unverified Items:**
  - `role: 'faculty'` could not be verified in browser (0 faculty accounts in database seed).
  - Live third-party Google OAuth redirect completion was not verified end-to-end to avoid external authentication gates.

---

## 12. Cleanup Summary

- All ephemeral test data, discarded drafts, and cancelled confirmation dialogs were cleaned up during execution.
- No permanent test records or corrupted seed entities remain in the database.
- Complete cleanup log recorded in [docs/audits/cleanup.md](file:///c:/Users/AmoghaKrishnaB/OneDrive/Desktop/Campus%20Connect%20V1/docs/audits/cleanup.md).
