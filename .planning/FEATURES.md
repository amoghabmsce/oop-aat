# Campus Connect Feature Tree

Inventory reviewed 2026-11-01 against the active `client/` and `server/` workspaces. Statuses reflect code evidence and the focused UI verification recorded in [STATE.md](./STATE.md); they do not imply backend persistence where no API exists. IDs are stable references for requirements and roadmap phases.

## Feature tree

```text
|-SHELL-00 Shell and navigation [PARTIAL]
     ~SHELL-01 Layout responsive shell [EXISTING]
     ~SHELL-02 Navbar [PARTIAL] — shared shell actions exist; Search/Notifications destinations have no implementation
     ~SHELL-03 Sidebar [PARTIAL] — mounted in the shared app shell; some destinations are still unimplemented
     ~SHELL-04 BottomTabBar [PARTIAL] — mounted in the shared app shell; destinations remain incomplete
     ~SHELL-05 RightPanel [PARTIAL] — no reusable RightPanel; Home is feed-only
     ~SHELL-06 SearchBar slot, UserMenu, NotificationDropdown [PARTIAL] — account menu exists; search/notification data and routes do not
     ~SHELL-07 BackButton/history navigation [PARTIAL] — peer route exists; HistoryArrows remains unused
     ~SHELL-08 Dark mode [HOLD] — light theme only
|-Navigation [PARTIAL]
     ~NAV-01 Navigation configuration and role-aware destinations [PARTIAL]
     ~NAV-02 Responsive shared shell, sidebar rail, and mobile tabs [PARTIAL]
     ~NAV-03 Persisted sidebar collapse and accessible tooltips [PARTIAL]
     ~NAV-04 Account menu and role-appropriate admin navigation [PARTIAL]
     ~NAV-05 Visible Search/Notifications/Messages links [PARTIAL] — intentionally retained; destinations currently return 404
|-ONB-00 Onboarding [NEW]
     ~ONB-01 Welcome intro (3 slides, shown once) [NEW]
|-AUTH-00 Auth [PARTIAL]
     ~AUTH-01 Login with email/password [EXISTING]
     ~AUTH-02 Register form [PARTIAL] — name, college email, department, year, password/confirmation, terms; API still accepts caller-supplied faculty role
     ~AUTH-03 Google OAuth [PARTIAL] — PKCE/domain/email verification and department/year signup; admin whitelist is an exception to student role
     ~AUTH-04 Email verification notice/resend [PARTIAL] — Google verified; password signup has no verification email/notice/resend
     ~AUTH-05 Forgot/reset password [PARTIAL] — contact-admin message only; no reset flow/API
     ~AUTH-06 Faculty access request/admin approval [IDEA] — pending decision
     ~AUTH-07 Route guards and httpOnly-cookie sessions [EXISTING]
|-PROF-00 Profile (launch scope) [PARTIAL]
     ~PROF-01 Identity: fullName/avatar/cover/role/username/pronouns [EXISTING]
     ~PROF-02 About: headline/bio/location [EXISTING]
     ~PROF-03 Academic: department/yearOfStudy [EXISTING]
     ~PROF-04 Skills/interests/availability [EXISTING]
     ~PROF-05 College email read-only [EXISTING]
     ~PROF-06 Derived counts/memberSince [PARTIAL] — memberSince returned; post/club/event counts are hard-coded zero
     ~PROF-07 Own/other-user views and edit page [EXISTING]
     ~PROF-08 Unsaved-changes guard [EXISTING]
     ~PROF-09 Message button, profile strength, badges, Skill Share ratings/sessions, education/GPA, extended identity/contact fields, privacy/online state, community card/tabs, report/block [HOLD] — feature flags currently false
     ~PROF-10 Profile read/update/avatar API [EXISTING]
|-HOME-00 Home feed [PARTIAL]
     ~HOME-01 Pinned announcement [NEW]
     ~HOME-02 Composer [PARTIAL] — authenticated Team Requests persist through the feed API; other post/engagement types remain unbuilt
     ~HOME-03 All/My clubs tabs [NEW]
     ~HOME-04 PostCard/feed [PARTIAL] — authenticated persisted posts load newest-first with cursor pagination; My clubs and realtime remain unbuilt
     ~HOME-05 Comments/comment list, likes, comments [NEW]
     ~HOME-06 NewPostsPill [NEW]
     ~HOME-07 Welcome row, suggestions, upcoming sessions, Toast [PARTIAL] — sample widgets removed; data-backed versions remain unbuilt
     ~HOME-08 Protected Sessions route [PARTIAL] — authenticated empty state only; no session API/data
|-ANN-00 Announcements [NEW]
|-EVT-00 Events [NEW]
     ~EVT-01 List and detail [NEW]
     ~EVT-02 RSVP with live counts [NEW]
|-CLUB-00 Clubs [NEW]
     ~CLUB-01 Directory/page, join and leave [NEW]
|-CHAT-00 Chat [NEW]
     ~CHAT-01 Direct and group conversations [NEW]
     ~CHAT-02 ConversationList, TypingIndicator, UnreadBadge [NEW]
|-NOTIF-00 Notifications [PARTIAL]
     ~NOTIF-01 Live bell, dropdown, full page [PARTIAL] — static Navbar popover; no notification route/service
|-SRCH-00 Search [PARTIAL]
     ~SRCH-01 Navbar search field [PARTIAL] — accepts/clears text only
     ~SRCH-02 Results page [NEW]
|-COP-00 Campus Copilot [DONE]
     ~COP-01 CopilotDrawer, messages, and history [DONE] — 420px drawer / mobile sheet, /copilot/history, For-you strip, Show on home
     ~COP-02 Structured tool cards and guarded output [DONE] — server-hydrated cards for skill_post, team_post, person
|-SKILL-00 Skill Share [DONE]
     ~SKILL-01 Offers/requests list and detail [DONE] — /skills and /skills/:id with category chips, search, and type switch
     ~SKILL-02 Create and My Skill Share [DONE] — /skills/new and /skills/mine (requests, confirmed, my posts)
     ~SKILL-03 Session request/accept/decline/complete [DONE] — RequestModal, ConfirmModal, SessionModal, and session rows
     ~SKILL-04 Reviews [IDEA] — pending decision
     ~SKILL-05 Reports [NEW] — held
     ~SKILL-14..21 Held follow-ups [NEW] — Matches, directed posts, notifications/reminders, home feed integration, upcoming sessions widget, /sessions, edit, pagination
|-HACK-00 Hackathons [IDEA] — scope not yet defined
     ~HACK-01 Existing /hackathon skeleton [PARTIAL] — controls disabled; old roadmap proposes listing/browse/apply, not approved here
|-ADMIN-00 Admin [PARTIAL]
     ~ADMIN-01 Dashboard [PARTIAL] — role/status summary only
     ~ADMIN-02 Users/invites/requests/role/suspend/remove/bulk/detail [NEW]
     ~ADMIN-03 Moderation/reports/actions/action log [NEW]
     ~ADMIN-04 Aggregate analytics [NEW]
|-PLAT-00 Platform and quality [PARTIAL]
     ~PLAT-01 Health endpoint [EXISTING] — server route exists; health UI is mounted in the shared app shell
     ~PLAT-02 Design tokens (Campus Atlas · Teal & Sky) [PARTIAL] — palette exists; styles use DM Sans, Inter, Lora (>2-family decision)
     ~PLAT-03 Realtime updates/reconnect banner [NEW]
     ~PLAT-04 Accessibility/responsiveness [PARTIAL] — responsive CSS/selected ARIA; no complete checklist
     ~PLAT-05 Security controls [PARTIAL] — auth/profile throttling, OAuth domain checks, profile validation/avatar checks; role policy and audit log remain gaps
```

## 1. Feature table

| ID(s)       | Name               | Status           | Roles                                    | Routes / API                                                  | Depends on                   | Notes                                                    |
| ----------- | ------------------ | ---------------- | ---------------------------------------- | ------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------- |
| SHELL-00–08 | Shell/navigation | Mixed | All | Shared; `/` | Foundation | Components: `Layout`, `Navbar`, `Sidebar`, `BottomTabBar`, `BackButton`, `HistoryArrows`. Shared shell is mounted for authenticated app routes; Search, Notifications, and Messages destinations remain incomplete. |
| NAV-01–05 | App navigation | PARTIAL | All; admin links role-gated | Shared; `/sessions` | Auth, shell | Config-driven navigation; responsive desktop/mobile shell; persisted sidebar collapse; account menu; explicitly approved unfinished links still return 404. |
| ONB-00–01 | Welcome onboarding | NEW | Student | No route/API | Shell/auth | Components/API: none found. First-run intro is unbuilt. |
| AUTH-00–07 | Authentication | Mixed | Student; faculty/admin assigned | `/login`, `/register`, `/auth/google/callback`; `POST /api/auth/register`, `/login`, `/refresh`, `/logout`; `GET /api/auth/me`, `/google`, `/google/callback`, `/role/*` | Foundation | Components: `LoginPage`, `GoogleCallbackPage`, `ProtectedRoute`, `AuthContext`. Caller-supplied faculty role remains a policy mismatch. |
| PROF-00–10 | Profile | Mixed: existing/partial/hold | Student; faculty view policy TBD | `/profile`, `/profile/:userId`, `/profile/edit`; `GET /api/profiles/me`, `PATCH /api/profiles/me`, `POST /api/profiles/me/avatar`, `GET /api/profiles/:userId`, `GET /api/profiles/:userId/avatar` | Auth, shell | Components: `ProfilePage`, `ProfileEditPage`, `ProfileHeader`, `AboutCard`, `SkillsCard`, `ContactCard`, `ProfileViewSkeleton`, `ProfileEditForm`, `BackButton`, `Toast`, `UnsavedChangesModal`; `useProfile`, `useUpdateProfile`, `profileService` (`services/profile.js`). Activity counts remain placeholders. |
| HOME-00–08 | Home and sessions | PARTIAL/NEW | Authenticated campus users | `/`, protected `/sessions`; `GET /api/posts`, `POST /api/posts`, `DELETE /api/posts/:postId` | Auth, shell | Components: `HomePage`, `FeedFilter`, `PostCard`, `PostRequirementModal`, `ActivityFeed`, `SessionsPage`, `Toast`; `Post` model, authenticated/rate-limited feed routes, `feedService`, and `useFeed`. Team Requests persist and load newest-first with cursor pagination; Sessions remains an empty state. Clubs filtering, announcements, comments/likes, and realtime remain unbuilt. |
| ANN-00 | Announcements | NEW | Faculty/admin publish; campus users read | No route/API | Auth/admin roles | Components: none found. |
| EVT-00–02 | Events | NEW | Faculty/admin create; campus users RSVP | No route/API | Auth, notifications | Components: none found. |
| CLUB-00–01 | Clubs | NEW | Student; club admins TBD | No route/API | Auth/profile | Components: none found. |
| CHAT-00–02 | Chat | NEW | Campus users | No route/API | Auth/profile/realtime | Components: none found. |
| NOTIF-00–01 | Notifications | PARTIAL | Campus users | Navbar popover only; no notification API | Auth, feature actions | Component: notification popover in `Navbar`; static sample content. |
| SRCH-00–02 | Search | PARTIAL/NEW | Campus users | Navbar field; no result route/API | Feature data | Component: search field in `Navbar`; no search implementation. |
| COP-00–02 | Copilot | PARTIAL/NEW | Campus users | Static widget on profile routes; no Copilot API | Auth, Gemini proxy/tools | Component: `CopilotWidget`, which shows a future-release notice only. |
| SKILL-00–21 | Skill Share | DONE / NEW (Held) | Student | `/skills`, `/skills/new`, `/skills/:id`, `/skills/mine`; `GET/POST /api/skills/posts`, `GET/PATCH/DELETE /api/skills/posts/:id`, `GET/POST /api/skills/requests`, `PATCH /api/skills/requests/:id/*`, `POST/PATCH /api/skills/sessions`, `GET /api/skills/sessions/upcoming` | Profile, tokens, dialogs | Components: `SkillShareExplorePage`, `SkillShareNewPage`, `SkillShareDetailPage`, `SkillShareMinePage`, `SkillCard`, `CategoryChips`, `TeachingLearningSwitch`, `SkillTabs`, `RequestModal`, `SessionModal`, `SkillSkeleton`, `InlineAlert`; API client & hooks. |
| HACK-00–01 | Hackathons | IDEA/PARTIAL | Student | `/hackathon`; no API | Auth/profile/notifications | Component: `HackathonFinderPage`; disabled skeleton; scope undecided. |
| ADMIN-00–04 | Admin | PARTIAL/NEW | Admin | `/admin`; no admin API | Auth/role policy/audit log | Component: `AdminDashboardPage`; summary page only. |
| PLAT-00–05 | Platform/quality | Mixed | All/admin | `GET /api/health` | Foundation | Components: tokens/styles, health route, auth/profile rate limiters, profile validation/upload middleware. Broader quality gaps remain. |

## 2. Code-versus-plan mismatches

| Area               | Mismatch                                                                                                                                                                                                                                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| State/roadmap      | The approved shell and Home slice was implemented ahead of the normal phase sequence. Phase 08 remains open; Phase 10 remains incomplete because pinned announcements, My clubs, comments/likes, new-post indication, realtime delivery, and session data are absent. |
| Profile integration | [App.jsx](../client/src/App.jsx) registers owner, peer, and edit routes; [ProfilePage.jsx](../client/src/pages/ProfilePage.jsx), [ProfileEditPage.jsx](../client/src/pages/ProfileEditPage.jsx), [profile.js](../client/src/services/profile.js), and the backend profile routes are connected. `LegacyProfilePage.jsx` is unused. Profile activity counts remain fixed at zero. |
| Profile verification | [profile.test.js](../server/test/profile.test.js) covers profile validation, access controls, and registration-field validation; the latest server test suite passed 26/26 tests. |
| Registration/role  | [LoginPage.jsx](../client/src/pages/LoginPage.jsx) and [authController.js](../server/src/controllers/authController.js) now capture/require department and year, but backend still assigns `faculty` when the request body supplies that role. Password registration has no college-domain check or email verification.                 |
| OAuth              | [googleAuthController.js](../server/src/controllers/googleAuthController.js) validates Google email/domain and collects department/year; `ADMIN_EMAILS` is an explicit exception to student-only OAuth role.                                                                                                                            |
| Existing features  | Home Team Requests use persisted Post records; `/find-teammates` now provides a full-stack Find Teammates feature (`team_posts`, `team_members`, List, Form, Detail, atomic applicant admission, and 3-team limits). `/skills` provides core peer matching; `/sessions` remains an authenticated empty-state page. Events, Announcements, Clubs, Chat, full Notifications, Search results, and Copilot remain absent. |
| Shell | [Layout.jsx](../client/src/components/Layout.jsx) now mounts the responsive Navbar, Sidebar, and BottomTabBar in the shared authenticated shell. Search, Notifications, and Messages links remain visible by approval but their destinations still return 404. |
| Copilot | [CopilotWidget.jsx](../client/src/components/CopilotWidget.jsx) is mounted in the shared shell and displays a future-release notice; no Gemini conversation, tool result, or server endpoint exists. |
| UI/platform        | Profile flags currently disable the listed HOLD extras. Atlas tokens exist, but CSS uses DM Sans, Inter, and Lora. Profile-specific validation and throttling now exist, but role provisioning/audit log and broad platform coverage remain incomplete.                                                                                 |
| Workspace boundary | Root npm workspaces remain `client` and `server`; separate [Downloaded packs/](../Downloaded%20packs/) and [profile/](../profile/) are treated as disconnected prototypes/reference packages.                                                                                                                                           |

## 3. Open decisions

| Decision               | Current finding                                                                                                       | Needed from you                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hackathons             | Seed explicitly says scope undefined; the older roadmap proposes listing, browsing/filtering, applying/notifications. | Confirm whether that older scope is desired, define another scope, or keep it IDEA.                                                                                            |
| Faculty access         | Seed says request/approval pending decision; current model has faculty role but no request flow.                      | Include faculty request + admin approval in this roadmap, or leave IDEA?                                                                                                       |
| Skill Share reviews    | Seed says reviews pending decision; no code exists.                                                                   | Include reviews now, or leave IDEA?                                                                                                                                            |
| Legacy roadmap mapping | Existing Phases 0–7 cannot be renumbered/deleted, while the requested sequence differs.                               | Proposed additive method: preserve 0–7 as history; mark unstarted legacy feature phases superseded with links, then append the new ordered sequence under fresh phase numbers. |

## Assumptions

- The root `client/` + `server/` workspaces are the active product; separate downloaded/prototype packages are not wired into the app.
- The current uncommitted application changes are treated as code evidence and remain untouched.
- Status means static code evidence, not runtime verification. No build or tests were run for this inventory.
- Seed features without an explicit HOLD/pending marker are in scope as NEW when absent from code; pending-decision items remain IDEA. Mock-only behavior is PARTIAL.
- Explicit HOLD items remain deferred even where static mock UI exists.
