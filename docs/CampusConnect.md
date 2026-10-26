# Campus Connect - Comprehensive Project Documentation

---

## 1. Project Overview, Goals, and User Roles

Campus Connect is a campus community platform tailored for student collaboration, peer skill-sharing, hackathon team formation, and community interaction.

### Goals

- Connect students with complementary skills for peer-to-peer learning ("Skill Share").
- Enable students to find and recruit teammates for hackathons based on specific role needs ("Hackathon Teammate Finder").
- Provide a clean, unstyled functional skeleton where custom UI designs can be dropped into placeholder components without altering underlying logic.
- Run locally for rapid development and validation before cloud database provisioning.

### User Roles

- **Student**: Default member role. Can customize their skill niche, browse matching peers, create/join hackathon team posts, share feed posts, and chat with Campus Copilot.
- **Faculty**: Academic/department staff role. Can post verified updates and participate in campus networking.
- **Admin**: Administrative governance role for managing system health and user roles.

---

## 2. Feature List and Build Status

| Feature Module                                          | Phase  | Priority / Status       |
| ------------------------------------------------------- | ------ | ----------------------- |
| Repo Setup & Monorepo Foundation                        | Step 0 | In Progress (Localhost) |
| Login & Auth System (JWT + httpOnly cookies, RBAC)      | Step 1 | Active                  |
| Home Page & Layout Shell (Functional Skeleton + Tokens) | Step 2 | Active                  |
| Profile Page & Niche/Skills Management                  | Step 3 | Active                  |
| Home Feed (Create/Read Posts)                           | Step 4 | Active                  |
| Skill Share (Peer Learning Matcher)                     | Step 5 | Active (New)            |
| Hackathon Teammate Finder (Team Posts & Notifications)  | Step 6 | Active (New)            |
| Campus Copilot AI Chatbot (Gemini API Integration)      | Step 7 | Active                  |
| Announcements & Events                                  | Future | On Hold                 |
| Real-time Socket.IO Chat (Direct & Group Rooms)         | Future | On Hold                 |
| Clubs & Communities Directory                           | Future | On Hold                 |
| Admin Panel & Platform Governance                       | Future | On Hold                 |
| Hardening, Verification & Full Production Deployment    | Future | On Hold                 |

---

## 3. Architecture Diagram and Request Flow

```
+-------------------------------------------------------------+
|                      Client (React + Vite)                  |
|  - Functional Skeleton Layout & Presentation Views          |
|  - Logic Hooks (useAuth, useProfile, useSkillShare, etc.)   |
|  - API Client Services (Axios / Fetch with credentials)     |
+------------------------------+------------------------------+
                               |
                               |  HTTP / REST (JSON)
                               v
+-------------------------------------------------------------+
|                     Server (Node.js + Express)              |
|  - Middleware: CORS, Cookie Parser, JWT Auth, Input Validation|
|  - REST Endpoints (/auth, /profile, /feed, /skills, /teams) |
|  - Campus Copilot Service (Server-side Gemini SDK + Tools)  |
+------------------------------+------------------------------+
                               |
                               |  Mongoose ODM
                               v
+-------------------------------------------------------------+
|                     MongoDB (Localhost / Atlas)             |
|  - Collections: users, posts, skillProfiles, hackathonTeams |
|  - (Localhost connection: mongodb://127.0.0.1:27017/campus) |
+-------------------------------------------------------------+
```

---

## 4. Tech Stack & Architectural Decisions

- **Frontend**: React (Vite) + React Router. Fast development build, modular component structure, and isolated client-side routing.
- **Backend**: Node.js + Express. Robust, non-blocking asynchronous REST API using modern ES Modules (`type: "module"`).
- **Database**: MongoDB with Mongoose. Configured for local development (`mongodb://127.0.0.1:27017/campus_connect`), with configuration parameters prepared for MongoDB Atlas connection strings later.
- **Authentication**: JWT access tokens (short lifespan) with refresh tokens stored in secure, `httpOnly` cookies. Passwords encrypted using `bcrypt`.
- **AI Engine**: Google Gemini API via server-side Node.js SDK with function calling, keeping all API keys strictly on the server.

---

## 5. Folder Structure Tree

```
campus-connect/
├── .planning/                  # GSD planning contracts and state
│   ├── config.json
│   ├── PROJECT.md
│   ├── REQUIREMENTS.md
│   ├── ROADMAP.md
│   └── STATE.md
├── docs/                       # Project documentation and PDF export
│   ├── CampusConnect.md
│   └── CampusConnect.pdf
├── client/                     # Frontend client (Vite + React)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/                # API client and endpoints
│       ├── components/         # Placeholder functional skeleton components
│       ├── hooks/              # Custom React hooks (logic layer)
│       ├── pages/              # Route views (Login, Home, Profile, SkillShare, Teams)
│       ├── styles/             # Design tokens (tokens.css)
│       └── utils/              # Helper utilities
├── server/                     # Backend API server
│   ├── package.json
│   └── src/
│       ├── config/             # DB & environment configs
│       ├── controllers/        # Route controllers
│       ├── middleware/         # Auth, validation, error handling
│       ├── models/             # Mongoose schemas (User, Post, Skill, Team)
│       ├── routes/             # REST route endpoints
│       └── utils/              # Helper utilities
├── .env.example                # Template environment variables
├── .gitignore
├── LICENSE                     # MIT License
├── package.json                # Monorepo root configuration
└── README.md
```

---

## 6. Database Schema

- `users`: Account identity, credentials (`passwordHash`), role (`student`, `faculty`, `admin`), profile details (name, bio, department, graduation year, avatar), and niche/skill tags:
  - `skillsKnown`: Array of strings (e.g. `["Python", "Machine Learning"]`)
  - `skillsWanted`: Array of strings (e.g. `["React", "Figma"]`)
- `posts`: Feed messages, author reference, content text, links, timestamps.
- `hackathonTeams`: Team/project title, description, creator ID, required roles/skills (e.g. `["Frontend Designer", "Backend Developer"]`), applicants/interest list, timestamps.
- `notifications`: Recipient ID, sender ID, type (`skill_match`, `team_interest`, `general`), read flag, timestamps.
- `aiConversations`: User ID, conversation messages, timestamps.
- `aiUsage`: User ID, request counters, timestamps.

---

## 7. API Reference

| Method | Path                    | Auth Needed | Request Body / Params                 | Expected Response                        | Errors   |
| ------ | ----------------------- | ----------- | ------------------------------------- | ---------------------------------------- | -------- |
| `GET`  | `/api/health`           | None        | None                                  | `{ status: "ok", timestamp: ISOString }` | 500      |
| `POST` | `/api/v1/auth/register` | None        | `{ name, email, password, role }`     | `{ message: "User registered" }`         | 400, 409 |
| `POST` | `/api/v1/auth/login`    | None        | `{ email, password }`                 | `{ user: { id, name, email, role } }`    | 400, 401 |
| `GET`  | `/api/v1/skills/match`  | Student/Any | `?learn=python`                       | `[{ user, skillsKnown, matchingScore }]` | 401      |
| `POST` | `/api/v1/teams`         | Student/Any | `{ title, description, rolesNeeded }` | `{ team: { ... } }`                      | 400, 401 |

_(Will be updated comprehensively during each corresponding step)._

---

## 8. Socket.IO Events

_(Held on hold for initial phase; will be populated when real-time messaging is integrated)._

---

## 9. Authentication and Authorization Flow

1. User registers or logs in via `/api/v1/auth/login`.
2. Server verifies password hash with `bcrypt`.
3. Server issues short-lived JWT access token and long-lived refresh token in `httpOnly` cookies.
4. Protected routes check the `httpOnly` cookie and attach `req.user`.
5. Role guard verifies whether `req.user.role` is permitted for restricted endpoints.

---

## 10. Frontend Architecture & UI Integration Guide

- **Strict Logic/Presentation Separation**: Custom React hooks in `src/hooks/` handle API interaction and local component state.
- **Design Tokens**: Standardized variables defined in `src/styles/tokens.css` for color palettes, spacing units, and typography hierarchy.
- **Functional Skeletons**: Plain, semantic HTML placeholders for all components and pages. When custom UI or screenshot designs are provided by the user, only the presentation layer (JSX structure and styling) will be replaced.

---

## 11. Environment Variables

### Server Environment (`server/.env`)

- `PORT` (e.g. 5000)
- `NODE_ENV` (`development` / `production`)
- `CLIENT_URL` (e.g. `http://localhost:5173`)
- `MONGO_URI` (e.g. `mongodb://127.0.0.1:27017/campus_connect`)
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `GEMINI_API_KEY` (Used in Step 7)
- `GEMINI_MODEL` (Used in Step 7)

### Client Environment (`client/.env`)

- `VITE_API_URL` (e.g. `http://localhost:5000/api`)

---

## 12. Setup and Run Guide (Localhost)

### Prerequisites

- Node.js (v18+ or v20+ LTS, verify)
- npm (v9+, verify)
- Local MongoDB instance or local connection string

### Local Run Commands

```bash
# 1. Install dependencies
npm install

# 2. Copy environment files
cp .env.example server/.env
cp .env.example client/.env

# 3. Start development server concurrently
npm run dev
```

---

## 13. Testing Guide

- Unit and integration tests run via `npm test`.
- Health check verified using HTTP request to `/api/health`.

---

## 14. Security Checklist

- [x] Passwords hashed using bcrypt.
- [x] Tokens stored exclusively in `httpOnly` cookies.
- [x] Server-side validation on all incoming payload bodies.
- [x] Zero credential secrets committed to git.

---

## 15. Step-by-Step Build Log

- **Step 0: Repo Setup & Foundation (Localhost)**:
  - Branch: `step-0-repo-setup`
  - Created monorepo scaffolding with npm workspaces (`server` and `client`).
  - Implemented Express server with ES modules, centralized error handling, and `GET /api/health` endpoint.
  - Initialized Vite + React frontend skeleton with React Router DOM v6.
  - Created centralized design tokens (`client/src/styles/tokens.css`) and functional skeleton layout (`client/src/styles/skeleton.css`).
  - Built placeholder functional pages for Login, Home Feed, Profile with Niche Skills, Skill Share Matcher, and Hackathon Teammate Finder.
  - Implemented automated PDF export pipeline (`npm run docs:pdf`) generating `/docs/CampusConnect.pdf`.
  - Added native Node.js integration tests passing with 100% success rate.

---

## 16. Known Issues and Future Roadmap

- Features currently on hold (Announcements & Events, Real-time Chat, Clubs & Communities, Admin Panel) will be prioritized in Milestone 2 following validation of Skill Share and Hackathon Finder workflows.

---

## 17. AI Assistant: Campus Copilot (Design Specification)

Campus Copilot will be integrated as a lightweight assistant widget powered by the Google Gemini API with server-side function calling.

- **Skill Search Tool**: Model translates plain-language requests (e.g. "Find someone who can teach me Python") into database skill matches.
- **Hackathon Matcher Tool**: Model checks open hackathon requirements against student profiles.
- **Server-Side Isolation**: All API keys, prompt templates, and execution permissions remain strictly on the server.
