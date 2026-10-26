# Requirements: Campus Connect

## System & Architecture Requirements

- **REQ-SETUP-01**: Monorepo structure with `client/` and `server/` managed via npm workspaces.
- **REQ-SETUP-02**: Root `.gitignore` preventing commit of `node_modules`, `.env`, temporary logs, and build artifacts.
- **REQ-SETUP-03**: Environment configuration template `.env.example` defining all required variable names without values.
- **REQ-SETUP-04**: Shared code linting (ESLint) and formatting (Prettier) across client and server.
- **REQ-SETUP-05**: Server health check endpoint `GET /api/health` returning JSON status and timestamp.
- **REQ-SETUP-06**: Client skeleton app powered by React + Vite with React Router mounting without styling errors.
- **REQ-SETUP-07**: Documentation pipeline with `CampusConnect.md` and automated PDF export script `npm run docs:pdf`.

## Authentication Requirements

- **REQ-AUTH-01**: User registration with hashed password (bcrypt).
- **REQ-AUTH-02**: User login generating JWT access token and refresh token in `httpOnly` cookies.
- **REQ-AUTH-03**: Refresh token endpoint providing token rotation.
- **REQ-AUTH-04**: Role-based access control protecting routes for `student`, `faculty`, and `admin`.

## Profile & Skill Requirements

- **REQ-PROF-01**: User profile view and update.
- **REQ-PROF-02**: Profile niche section with "Skills I Know / Can Share" and "Skills I Want to Learn".
- **REQ-SKILL-01**: Skill filtering and matching learners with mentors/peers.
- **REQ-SKILL-02**: Peer contact initiation for skill sharing.

## Hackathon Teammate Requirements

- **REQ-HACK-01**: Create hackathon team vacancy posts with required skill/role criteria.
- **REQ-HACK-02**: Browse and filter hackathon recruitment posts.
- **REQ-HACK-03**: Notify team poster when an interested user applies.

## Feed & AI Requirements

- **REQ-FEED-01**: Create text posts with timestamps and author details.
- **REQ-FEED-02**: Feed retrieval in reverse chronological order.
- **REQ-AI-01**: Server-side Gemini API function calling integration for Q&A and matching assistance.
