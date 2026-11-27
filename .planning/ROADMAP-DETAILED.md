# Campus Connect Roadmap (Detailed Specification)

> [!NOTE]
> This is the detailed version of the roadmap containing full component breakdowns, Stitch UI specifications, historical legacy phase mappings, progress narratives, and extended backlog items.
> For the default canonical GSD roadmap used by workflows and status checks, see [ROADMAP.md](./ROADMAP.md).

## Overview

Campus Connect is a campus community platform for student collaboration, peer skill-sharing, and campus connection. This roadmap follows the approved scope in [FEATURES.md](./FEATURES.md) and records completed history, active work, and planned phases in one standard GSD-style sequence.

The original Phases 0–7 are retained below for continuity. Phases 3–7 were superseded by the approved feature sequence and are historical references only; do not execute them as separate phases. Their current scope is represented by Phases 10, 11, 18, and 19, or remains conditional in Phase 20.

## Progress

| Phase | Name                                | Status                                   |
| ----- | ----------------------------------- | ---------------------------------------- |
| 0     | Repository setup and foundation     | Complete                                 |
| 1     | Login and authentication foundation | Complete                                 |
| 2     | Home page and layout shell          | Complete                                 |
| 3     | Profile page and skills (legacy)    | Superseded by Phase 11                   |
| 4     | Home feed (legacy)                  | Superseded by Phase 10                   |
| 5     | Skill Share (legacy)                | Superseded by Phase 18                   |
| 6     | Hackathon teammate finder (legacy)  | Superseded; see conditional Phase 20     |
| 7     | Campus Copilot (legacy)             | Superseded by Phase 19                   |
| 08    | Foundation: tokens and shared shell | In progress; early shell slice delivered |
| 09    | Authentication and onboarding       | Planned; existing auth is incomplete     |
| 10    | Home feed                           | Partial implementation; incomplete       |
| 11    | Profile                             | Partial implementation; incomplete       |
| 12    | Events and announcements            | Not started                              |
| 13    | Clubs                               | Not started                              |
| 14    | Chat                                | Not started                              |
| 15    | Notifications                       | Not started                              |
| 16    | Search                              | Not started                              |
| 17    | Admin                               | Not started                              |
| 18    | Skill Share                         | Core backend, API, and UI delivered      |
| 19    | Campus Copilot                      | Not started                              |
| 20    | Find Teammates (Hackathons)         | Core backend, API, and UI delivered      |

Phase 0 is setup history; the project state tracks 20 numbered delivery phases after it. Completing a partial slice early does not mark its corresponding phase complete.

## Phases

### Phase 0: Repository setup and foundation

**Status:** Complete.

**Goal:** Establish the monorepo, local development foundation, documentation pipeline, and initial client/server skeleton.

**Requirements:** REQ-SETUP-01–07.

**Dependencies:** None.

**Success criteria:**

1. Client and server workspaces install and run.
2. `GET /api/health` returns a successful response.
3. React/Vite mounts the client skeleton.
4. Formatting and documentation PDF export are available.

**Plans:** Completed historical setup.

### Phase 1: Login page and authentication foundation

**Status:** Complete as historical foundation; remaining authentication work is tracked in Phase 09.

**Goal:** Deliver initial registration, login, logout, session cookies, and protected routes.

**Requirements:** REQ-AUTH-01–04.

**Dependencies:** Phase 0.

**Success criteria:**

1. Users can register, log in, and log out.
2. Passwords are hashed and session tokens use httpOnly cookies.
3. Protected routes and role guards are available.

**Plans:** Completed historical phase.

### Phase 2: Home page and layout shell

**Status:** Complete as the original shell/UI phase; subsequent shell and feed work continues in Phases 08 and 10.

**Goal:** Establish the initial responsive shell, navigation, design tokens, and Home UI.

**Requirements:** Initial shell and Home requirements; current detailed scope is SHELL-00–07, NAV-01–05, and HOME-00–08.

**Dependencies:** Phases 0–1.

**Success criteria:**

1. Initial app shell renders on desktop and mobile.
2. Navigation and token foundation are established.
3. Initial Home UI is available.

**Plans:** Completed historical phase; verification artifacts are retained under `.planning/phases/02-home-page-layout-shell/`.

### Phase 3: Profile page and Niche/Skills management (legacy)

**Status:** Superseded; historical reference only. Do not execute separately.

**Goal:** Original proposal for profile viewing/editing and niche/skill attributes.

**Requirements:** Original profile and skill requirements; current approved profile scope is PROF-00–10.

**Dependencies:** Original authentication and shell phases.

**Success criteria:** Superseded by the approved, expanded profile acceptance criteria in Phase 11.

**Current scope:** Phase 11.

### Phase 4: Home feed (legacy)

**Status:** Superseded; historical reference only. Do not execute separately.

**Goal:** Original proposal for a chronological campus feed and basic interactions.

**Requirements:** Original feed requirements; current approved feed scope is HOME-00–08.

**Dependencies:** Original authentication and shell phases.

**Success criteria:** Superseded by the approved feed acceptance criteria in Phase 10.

**Current scope:** Phase 10.

### Phase 5: Skill Share (legacy)

**Status:** Superseded; historical reference only. Do not execute separately.

**Goal:** Original proposal for discovering peers by complementary skills.

**Requirements:** Original peer skill matching requirements; current approved Skill Share scope is SKILL-00–05.

**Dependencies:** Original profile and authentication phases.

**Success criteria:** Superseded by the approved Skill Share lifecycle in Phase 18.

**Current scope:** Phase 18.

### Phase 6: Hackathon teammate finder (legacy)

**Status:** Superseded and not approved for execution.

**Goal:** Original proposal for hackathon team listings, browsing, and applications.

**Requirements:** HACK-00–01, pending scope definition and approval.

**Dependencies:** Authentication, profiles, and notifications.

**Success criteria:** No implementation criteria are active until HACK-00 is decided.

**Current scope:** Conditional Phase 20, only after scope approval.

### Phase 7: Campus Copilot chatbot (legacy)

**Status:** Superseded; historical reference only. Do not execute separately.

**Goal:** Original proposal for a Gemini-powered campus Q&A and search helper.

**Requirements:** Current approved Copilot scope is COP-00–02.

**Dependencies:** Server-side AI integration and approved campus search tools.

**Success criteria:** Superseded by the approved Copilot scope in Phase 19.

**Current scope:** Phase 19.

### Phase 08: Foundation — tokens and shared shell

**Status:** In progress. An approved responsive shell/navigation slice has been delivered early; this phase remains open and has no formal execution plan yet.

**Goal:** Close shared shell, navigation, token, accessibility, and responsive gaps while preserving completed foundation work.

**Requirements:** SHELL-00–07, NAV-01–05, PLAT-00–02, PLAT-04.

**Dependencies:** Completed Phases 0 and 2.

**Success criteria:**

1. Shared navigation destinations work or are deliberately deferred.
2. Search, account, and notification controls have defined, tested behavior.
3. Campus Atlas typography uses no more than two font families.
4. Responsive behavior and the accessibility checklist pass.

**Progress:** Typography centralization and the font check are implemented. Recreated the full navigation system from the Stitch UI pack (`Downloaded packs/Home page.zip`): 240px fixed Sidebar with graduation cap brand logo, Lora Bold wordmark, user profile capsule, and active route pills; 64px fixed Top Navigation Bar with search input, Campus Copilot trigger, notification bell with unread dot, user profile avatar circle, and mobile drawer toggle; and updated `client/vite.config.js` host binding (`0.0.0.0`) restoring full visibility across localhost, IPv4/IPv6, and tunnels. Full shell and accessibility requirements remain open for remaining sub-routes.

**Plans:** Not created.

### Phase 09: Authentication and onboarding

**Status:** Not phase-complete; the existing login/session foundation is implemented, but approved auth requirements remain incomplete.

**Goal:** Complete first-run onboarding, student signup policy, verification, recovery, and role-safe authenticated sessions.

**Requirements:** ONB-00–01, AUTH-00–05, AUTH-07, PLAT-05.

**Dependencies:** Phase 08 and the existing authentication/session foundation.

**Success criteria:**

1. First-run onboarding is shown once and completion persists.
2. Password and Google signup enforce required campus fields and domain policy.
3. Users cannot self-assign roles; administrator exceptions follow approved policy.
4. Password verification, resend, and reset flows work.
5. Session guards enforce authentication and roles.

**Known gaps:** Password registration lacks college-domain validation and email verification; password reset is incomplete; role assignment policy still needs correction and verification.

**Plans:** Not created.

### Phase 10: Home feed

**Status:** Partial implementation; phase remains incomplete.

**Goal:** Deliver a persisted campus feed with the approved composer, filtering, engagement, and live updates.

**Requirements:** HOME-00–08.

**Dependencies:** Phases 08–09; announcement data for pinned content; club membership for My clubs.

**Success criteria:**

1. Posts persist and load newest-first; the composer publishes approved post types.
2. All and My clubs filters work, with pinned announcements shown appropriately.
3. Likes, comments, and the new-post indicator work.
4. Sample-only data is removed from shipped behavior.
5. Feed behavior passes persistence and authorization checks.

**Progress:** An early Home slice provides authenticated, rate-limited post list/create/delete endpoints, persisted Team Requests, cursor pagination, filters, load-more/retry, and the shared composer. `/find-teammates` reuses this flow; `/sessions` is an authenticated empty state. Recreated the full Stitch design pack Home UI (`Downloaded packs/Home page.zip`) in Phase 10: aggregated feed combining live TeamPost and SkillPost records with tags, deadlines, member counters, and author details; interactive notice banner; refresh indicator pill with animated pulsing dot; dual-column 12-column layout; filter feed rail with post type, department, and status filters; upcoming sessions widget backed by `getUpcomingSessions()`; campus peer matches widget; and in-feed RequestModal connection for Skill Share. Pinned announcements, My clubs, likes/comments, and realtime delivery remain for subsequent expansion. Mongo-backed end-to-end verification remains outstanding.

**Plans:** Not created for the remaining work.

### Phase 11: Profile

**Status:** Partial implementation; remaining launch gaps and phase-level verification are open.

**Goal:** Complete authenticated own/other profile views and owner-only editing with validated profile data and protected avatar handling.

**Requirements:** PROF-00–08, PROF-10.

**Dependencies:** Phases 08–09; the current profile schema, API, client service, and hooks.

**Success criteria:**

1. Own and peer views show server-backed profile data to authorized campus members.
2. Owners can edit approved fields; system fields and unknown fields cannot be changed.
3. Avatar upload validates content and size, stores generated files safely, and removes replaced uploads.
4. Derived counts use real data.
5. Unsaved-change behavior and profile tests pass.

**Held scope:** PROF-09 remains out of scope as recorded in FEATURES.md.

**Plans:** Not created for the remaining work.

### Phase 12: Events and announcements

**Status:** Not started.

**Goal:** Support authorized campus announcements and event discovery, details, and RSVP.

**Requirements:** ANN-00, EVT-00–02.

**Dependencies:** Phases 08–09; notification and realtime infrastructure for live counts.

**Success criteria:**

1. Authorized users can publish announcements and events.
2. Campus members can browse event lists and details.
3. RSVP state persists and live counts remain correct.
4. Access control is enforced by the server.

**Plans:** Not created.

### Phase 13: Clubs

**Status:** Not started.

**Goal:** Enable club discovery, club pages, and membership actions.

**Requirements:** CLUB-00–01.

**Dependencies:** Phases 08–09 and 11; Phase 10 for the My clubs feed.

**Success criteria:**

1. Directory and detail routes use persisted club data.
2. Joining and leaving update membership and counts.
3. Membership permissions and My clubs filtering are correct.

**Plans:** Not created.

### Phase 14: Chat

**Status:** Not started.

**Goal:** Provide secure direct and group conversations with realtime delivery.

**Requirements:** CHAT-00–02, PLAT-03.

**Dependencies:** Phases 08–09, profile identity, and realtime transport.

**Success criteria:**

1. Server-side conversation membership is enforced.
2. Message history persists and live delivery reaches authorized participants.
3. Typing, unread, and reconnect behavior pass acceptance checks.

**Plans:** Not created.

### Phase 15: Notifications

**Status:** Not started; the current Navbar popover is static.

**Goal:** Replace sample notifications with persistent notifications, a live bell/dropdown, and a full notifications page.

**Requirements:** NOTIF-00–01.

**Dependencies:** Phases 08–09 and notification-producing actions from events, chat, feed, clubs, and Skill Share.

**Success criteria:**

1. Notifications are generated from approved campus actions and persisted.
2. Dropdown and full page show the same current notification state.
3. Read/dismiss actions and unread counts remain consistent across clients.

**Plans:** Not created.

### Phase 16: Search

**Status:** Not started; the current Navbar field does not provide search results.

**Goal:** Search approved campus entities and provide an authorized, filterable results experience.

**Requirements:** SRCH-00–02.

**Dependencies:** Phases 08–09 and the profile, feed, events, clubs, and Skill Share data sources.

**Success criteria:**

1. Navbar search submits and preserves the query on the results route.
2. Results support approved entity filters and useful empty states.
3. Authorization is enforced and results link to valid destinations.

**Plans:** Not created.

### Phase 17: Admin

**Status:** Not started; the current admin page is only a summary.

**Goal:** Build server-authorized user management, moderation, audit history, and aggregate analytics.

**Requirements:** ADMIN-00–04.

**Dependencies:** Phases 08–09, authoritative admin role assignment, and audit logging.

**Success criteria:**

1. Admin-only APIs and UI support approved user-management actions.
2. Moderation actions and action history are available to authorized administrators.
3. Analytics are aggregate-only and do not expose inappropriate user data.
4. Non-admin access is denied by the server.

**Plans:** Not created.

### Phase 18: Skill Share

**Status:** Completed; full-stack implementation delivered across backend, API client, hooks, modular pages, and verified against design tokens.

**Goal:** Complete peer skill discovery and the skill-exchange lifecycle.

**Requirements:** SKILL-00–03, SKILL-06–13 (SKILL-04–05 and SKILL-14–21 held for future milestones).

**Dependencies:** Phases 09, 11, 15, and 17 for authentication, profiles, notifications, and moderation.

**Success criteria:**

1. Users can browse offers and requests, search, filter by category and intent, and open details.
2. Owners can create offers and requests, manage post lifecycle (close, reopen, delete), and view their own listings.
3. Sessions support request, accept, decline, cancellation, and scheduling with conflict checking.
4. UI adheres strictly to Campus Atlas tokens, two fonts (Lora/Inter), 44px tap targets, and responsive sheets.

**Decision note:** SKILL-04 reviews and SKILL-14..21 held items remain in the follow-up backlog.

**Progress (Sessions UI):** Delivered `/sessions` conforming to Stitch UI specification with minimal code:
- Active Right Now live card with pulsing status indicator, venue chip, mentor pill, and interactive live checkpoints.
- Upcoming Confirmed session list with date/time, role badge, partner card, reminder indicator, and cancellation action.
- Filter pills (`All`, `Live Now`, `Upcoming`, `Past Notes`) with dynamic badge counters.
- Skill Share Pairings rail with direct modal booking for confirmed peer matches via `SessionModal.jsx`.
- Strict design token and typography enforcement (Lora Bold for h1, Inter for all else, 44px tap targets, zero new dependencies).

### Phase 19: Campus Copilot

**Status:** Not started; the current widget shows a future-release notice.

**Goal:** Deliver a server-side Gemini assistant with safe search tools and review-before-publish drafts.

**Requirements:** COP-00–02.

**Dependencies:** Phases 09 and 15–18, server-side secrets, and approved search/tool APIs.

**Success criteria:**

1. Users can have a real conversation with Campus Copilot.
2. Supported campus questions return safe responses; failures do not break core workflows.
3. Tool results are structured and limited to authorized information.
4. Drafts require explicit user review and publish confirmation.

**Plans:** Not created.

### Phase 20: Find Teammates (Hackathons)

**Status:** Core backend, API, and UI delivered.

**Goal:** Deliver the full-stack Find Teammates feature with persistent data model, open-first ordering, 3-team quota checks, atomic applicant admission, and responsive List, New, and Detail pages.

**Requirements:** TEAM-01–10 (Done); HACK-01 (Done); TEAM-11–14 (New); TEAM-15–20 (Later).

**Success criteria:**

1. Students can browse, search, and filter open team requirements by view (`all`, `mine`, `joined`).
2. Hosts can create vacancies with validated roles, skills, and dates in campus timezone.
3. Applicants can request to join and cancel pending requests; 3-team limit and spot availability enforced server-side.
4. Hosts can admit applicants with concurrency locking or decline requests.
5. Members can leave teams; hosts can close, reopen, delete, or remove members.
6. Development demo seeder sets up 8 fictional students and 9 realistic posts across all states.
7. The old placeholder skeleton banner and Phase 6 labels are removed; /hackathon route points cleanly to /find-teammates.

**Follow-up (Later):**
- TEAM-11: Home feed reading team requests from new tables.
- TEAM-12: "Request to join" button on Home feed cards.
- TEAM-13: Direct peer invites and notification delivery.
- TEAM-14: Host editing of team vacancy details.
- TEAM-15: Skill, role, department, and year filters.
- TEAM-16: Separate tabs and all-requests dedicated page.
- TEAM-17: Groups and messaging for formed teams.
- TEAM-18: Contact lines and external event links.
- TEAM-19: Roles/notes on join and re-applying after decline.
- TEAM-20: Post reports, notifications, "N new posts" pill, sticky action bar, and Copilot.

## Deferred and undecided work

**Deferred:**

- SHELL-08: dark mode; the product remains light-only.
- PROF-09: held profile extras, as listed in FEATURES.md.
- Production deployment and broad hardening remain deferred until planned and approved.

**Decision backlog:**

- AUTH-06: faculty access request and admin approval.
- SKILL-04: Skill Share reviews.
- HACK-00: define Hackathon scope before activating Phase 20.
