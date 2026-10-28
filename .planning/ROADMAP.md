# Roadmap: Campus Connect

## Overview

Campus Connect is a campus community platform tailored for student collaboration, peer skill-sharing, hackathon team formation, and campus connection. Built on the MERN stack with clean separation between functional logic and presentation, allowing custom UI to be dropped in seamlessly.

Per project prioritization, the focus is lean, high-impact features built step-by-step, with heavier modules (Clubs, Real-time Chat, Announcements/Events) kept on hold until core collaboration flows are validated.

---

## Active Phases (Streamlined Build Roadmap)

- [x] **Phase 0: Repo Setup & Foundation** - Monorepo scaffolding (client/ and server/), .gitignore, .env.example, README, ESLint/Prettier, folder structure, GSD project init, docs skeleton, PDF export script. Localhost development setup.
- [x] **Phase 1: Login Page & Auth System** - Register, login, logout, refresh token (httpOnly cookies), password reset flow, protected routes, role guard (student, faculty, admin).
- [x] **Phase 2: Home Page & Layout Shell** - Layout shell, navbar/sidebar, design tokens, responsive functional skeleton.
- [ ] **Phase 3: Profile Page & Niche/Skills Management** - View/edit profile, avatar upload, department, graduation year, and Niche/Skill fields ("Skills I Have / Can Share" and "Skills I Want to Learn").
- [ ] **Phase 4: Home Feed** - Chronological campus feed: create posts, view posts, text and links, basic interaction.
- [ ] **Phase 5: Skill Share (Peer Learning Matcher)** - Search and filter students by niche/skills (matching learner with mentor/peer); view matching candidates; initiate connection/communication.
- [ ] **Phase 6: Hackathon Teammate Finder** - Create hackathon team recruitment posts with required skillsets (e.g. frontend designer, UI/UX, backend); browse/filter listings; apply to join and send notification to post owner.
- [ ] **Phase 7: Campus Copilot Chatbot (AI Foundation)** - Google Gemini API integration: secure server proxy, rate limiting, campus Q&A, and search helper tool.

---

## On-Hold Phases (Deferred for Future Milestones)

The following features are designed in architecture but held to avoid initial feature overload:

- **Announcements & Events**: Official verified faculty announcements and calendar event RSVP system.
- **Real-Time Chat**: Advanced Socket.IO 1-on-1 and group chat rooms with typing indicators.
- **Clubs & Communities**: Dedicated student organization directory and club administration pages.
- **Admin Panel**: Platform-wide user management, suspension controls, and aggregated usage metrics.
- **Hardening, Full Verification & Deployment**: Comprehensive security stress-testing, automated end-to-end suites, and cloud production deployment.

---

## Phase Details

### Phase 0: Repo Setup & Foundation

**Goal**: Monorepo scaffolding, tooling, GSD initialization, docs structure, and PDF export script. Localhost environment.
**Success Criteria**:

1. Monorepo builds and installs dependencies without errors.
2. Server starts locally with `/api/health` returning 200 OK.
3. Client Vite app starts and mounts the functional skeleton layout.
4. Linter and code formatting execute without errors.
5. `npm run docs:pdf` successfully builds `/docs/CampusConnect.pdf`.

### Phase 1: Login Page & Auth System

**Goal**: Secure authentication and role-based authorization system with dual tokens in httpOnly cookies.
**Success Criteria**:

1. User can register, login, and logout.
2. Access token refreshed automatically via httpOnly refresh token cookie.
3. Role guards restrict student, faculty, and admin routes appropriately.

### Phase 2: Home Page & Layout Shell

**Goal**: Layout shell with navbar, sidebar, placeholder content slots, and design-tokens file.
**Success Criteria**:

1. Unstyled functional skeleton renders properly on desktop and mobile.
2. Navigation links route to placeholder pages without full reloads.
3. Design tokens (`tokens.css`) centralize colors, typography, and spacing scales.

### Phase 3: Profile Page & Niche/Skills Management

**Goal**: User profile with avatar and dedicated Skill Share / Niche attributes.
**Success Criteria**:

1. Users can update bio, department, graduation year, and avatar.
2. Users can add/remove "Skills I Know / Can Share" (e.g. Python, UI/UX, React).
3. Users can add/remove "Skills I Want to Learn".

### Phase 4: Home Feed

**Goal**: Simple, reliable campus community feed.
**Success Criteria**:

1. Authenticated users can publish text posts.
2. Feed displays posts in reverse chronological order with author details.

### Phase 5: Skill Share (Peer Learning Matcher)

**Goal**: Enable students to discover peers matching complementary skills.
**Success Criteria**:

1. Filter interface allows searching for students offering specific skills.
2. Filter matches students who want to learn X with students who know X.
3. User can view matching profile cards and click to initiate contact/message request.

### Phase 6: Hackathon Teammate Finder

**Goal**: Enable students to recruit team members based on required roles and skills for hackathons.
**Success Criteria**:

1. User/team can post a hackathon listing specifying needed roles (e.g., "Frontend Developer", "Pitch Lead").
2. Students can browse open hackathon team listings and filter by needed role.
3. Interested students can send an application/interest notification to the team creator.

### Phase 7: Campus Copilot Chatbot (AI Foundation)

**Goal**: Server-side Gemini API integration for intelligent campus queries and tool-assisted search.
**Success Criteria**:

1. Chatbot endpoint proxies questions to Gemini with system prompt.
2. Function calling allows the model to search Skill Share profiles and Hackathon posts.
3. Fallback message returned if AI is offline, ensuring the core platform remains unaffected.

---

## Progress

| Phase    | Description                            | Status      |
| -------- | -------------------------------------- | ----------- |
| Phase 0  | Repo Setup & Foundation (Localhost)    | Completed   |
| Phase 1  | Login Page & Auth System               | Completed   |
| Phase 2  | Home Page & Layout Shell               | Completed   |
| Phase 3  | Profile Page & Niche/Skills Management | Not started |
| Phase 4  | Home Feed                              | Not started |
| Phase 5  | Skill Share (Peer Learning Matcher)    | Not started |
| Phase 6  | Hackathon Teammate Finder              | Not started |
| Phase 7  | Campus Copilot Chatbot                 | Not started |
| Deferred | Announcements & Events                 | On Hold     |
| Deferred | Real-time Chat                         | On Hold     |
| Deferred | Clubs & Communities                    | On Hold     |
| Deferred | Admin Panel                            | On Hold     |
| Deferred | Hardening & Full Release               | On Hold     |
