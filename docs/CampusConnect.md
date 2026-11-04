# Campus Connect

## Project summary

**Campus Connect** is a campus community web application for student discovery,
peer skill-sharing, collaboration, and campus information. The project is a
JavaScript monorepo with a React/Vite client, an Express API, and MongoDB through
Mongoose.

This document describes the code and planning state reviewed on **November 1,
2026**. It distinguishes working foundations from features that are still
placeholders or planned work. It intentionally contains no credential values,
private environment settings, or personal account data.

## Product goals and roles

- Help campus members present their academic interests and skills.
- Give students a place to discover peer-learning opportunities and teammates.
- Provide a responsive home and profile experience with consistent campus
  branding.
- Add persistent campus collaboration features in planned phases.

The user model supports `student`, `faculty`, and `admin` roles. Google sign-in
assigns ordinary new accounts the student role; an explicit configured admin
email allowlist is an exception. Password registration currently accepts a
faculty role from the request, which is a policy gap tracked in the feature
inventory.

## Current implementation

| Area | Current status |
| --- | --- |
| Workspace foundation | React/Vite client and Express/Mongoose server run as npm workspaces. |
| Authentication | Password registration/login/logout/session refresh, protected routes, Google OAuth with PKCE, and role guards are implemented. |
| Shared app shell | Layout, navigation, responsive styles, design tokens, account menu, mobile tab bar, Copilot placeholder, and an API-offline indicator are present. |
| Home | Responsive home feed UI and empty states are present. Demo posts, peers, and sessions are development-only; posts created in the demo composer are local UI state, not persisted. |
| Profile | Owner/peer view and edit routes, profile API, validation, tags, avatar upload, and unsaved-change handling are implemented. Counts for posts, clubs, and events are placeholders. |
| About | A public informational route is implemented. |
| Skill Share | `/skills` exists as a placeholder; no complete matching or session API is present. |
| Hackathon Finder | `/hackathon` exists as a disabled/skeleton experience; the feature scope is not yet approved. |
| Admin | `/admin` has a summary UI; full user-management and moderation APIs are not implemented. |
| Copilot | The widget currently explains that the feature is planned; no live Gemini conversation/API is implemented. |
| Other campus features | Events, announcements, clubs, persistent notifications, search results, and chat are not complete. |

### Application routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/login` | Public | Sign in |
| `/register` | Public | Create an account |
| `/` | App shell | Home |
| `/about` | Public | About Campus Connect |
| `/skills` | App shell | Skill Share placeholder |
| `/hackathon` | App shell | Hackathon Finder placeholder |
| `/profile` | Authenticated | Current member's profile |
| `/profile/:userId` | Authenticated | Another member's profile |
| `/profile/edit` | Authenticated | Edit the current member's profile |
| `/admin` | Admin role | Admin summary |

The API also has a health endpoint and authentication/profile endpoints listed
below. A frontend Google callback route is not used: Google returns to the
backend callback, which exchanges the code and redirects to the client.

## Architecture

```text
Browser
  React 18 + Vite + React Router
  Pages -> hooks/context -> API services
      | credentials: include
      v
Express API
  CORS, JSON parsing, cookie parsing, auth, rate limits, validation
  Controllers -> Mongoose models
      |
      v
MongoDB
```

### Client

- `client/src/pages/` contains route-level page components.
- `client/src/components/` contains shared shell and feature components.
- `client/src/hooks/` and `client/src/context/` hold client-side auth/profile
  behavior.
- `client/src/api/` and `client/src/services/` isolate HTTP access.
- `client/src/styles/tokens.css` centralizes Campus Atlas design values; CSS
  layers use DM Sans and Lora typography.
- `client/vite.config.js` serves the client on localhost port 5173 and proxies
  `/api` to the backend on localhost port 5000. The configured API URL may also
  call the backend directly, with credentialed CORS enabled.

### Server

- `server/src/routes/` declares API routes.
- `server/src/controllers/` implements request handling.
- `server/src/middleware/` contains authentication, upload handling, rate
  limiting, and error handling.
- `server/src/models/` defines Mongoose data models.
- `server/src/utils/` contains token, OAuth-state, validation, and other shared
  server logic.
- `shared/constants/departments.js` is the shared department list used by
  registration and profile validation.

### Persistence

MongoDB/Mongoose stores user accounts, profiles, and OAuth attempt records.
There are no implemented persistent Post, Club, Event, Chat, or Notification
models in the active server routes, so those feature experiences cannot yet
provide backed data.

## Authentication and security

### Password-based sessions

1. Registration validates account fields, hashes passwords with bcrypt, creates
   the user, and issues tokens.
2. Login compares the password with its bcrypt hash.
3. Access and refresh JWTs are set as `httpOnly`, `SameSite=Lax` cookies.
4. The access token is short-lived; refresh verifies the stored refresh token,
   rotates the tokens, and returns the current user.
5. Protected APIs read the cookie and verify the JWT; role middleware guards
   admin/faculty-only endpoints where configured.

Cookies use `Secure` only when the request is HTTPS. Production deployments
must be configured with HTTPS and correctly forward the HTTPS protocol through
their proxy.

### Google OAuth

1. The client starts OAuth at the backend Google-auth endpoint.
2. The backend generates a cryptographic state and PKCE verifier, encrypts
   OAuth data into a short-lived `httpOnly`, `SameSite=Lax` cookie, and stores a
   hashed attempt identifier in MongoDB.
3. Google redirects to the backend callback:
   `/api/auth/google/callback`.
4. The backend consumes the attempt once, exchanges the authorization code
   using the verifier, verifies the Google ID token, checks verified email and
   allowed college domain, and applies role rules.
5. The backend sets the session cookies and issues a 302 redirect to the
   configured client URL. A repeated callback with a valid session redirects
   to the client instead of showing an expired-state error.

OAuth attempts expire after ten minutes and are bound to the current backend
process generation, so a backend restart expires in-flight sign-ins. Production
requires a private `OAUTH_STATE_SECRET`. Use one hostname consistently for the
client, API, callback URI, CORS origin, and cookies.

**Google Cloud redirect URI**

- Development: `http://localhost:5000/api/auth/google/callback`
- Production: `https://<API_HOST>/api/auth/google/callback`

Replace `<API_HOST>` with the deployed HTTPS API hostname and register that
exact URI in Google Cloud. The production host is deployment-specific.

### Profile protection

- Profile routes require authentication; inactive/missing profiles are treated
  as not found.
- Only the owner's `/api/profiles/me` routes allow profile updates/uploads.
- The server allowlists editable profile fields and ignores system/unknown
  fields.
- Server validation enforces field lengths, department/year/enumeration rules,
  username uniqueness/format, and tag limits.
- Avatar uploads are content-checked JPG/PNG, capped at 2 MB, stored under a
  generated filename, and rate-limited.
- Email, role, account status, timestamps, and derived counts are not
  user-editable.

## Main data model

### User

The Mongoose user model includes:

- Account identity: name, unique email, password hash (when password-based),
  optional Google ID, email verification, and account status.
- Authorization: role (`student`, `faculty`, `admin`) and status.
- Academic data: department and year of study.
- Profile: username, pronouns, cover preset, headline, location, bio, avatar
  references, interests, skills taught, skills to learn, and availability.
- Session data: refresh token excluded from normal serialization.
- Timestamps: created/updated dates.

Passwords and refresh tokens are excluded from normal user JSON output.
Usernames have a unique partial index. OAuth callback attempts have a separate
MongoDB model with hashed state ID, process-generation ID, expiration, and
consumption timestamp.

### Profile response and endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health and database status |
| `POST` | `/api/auth/register` | Register with email/password |
| `POST` | `/api/auth/login` | Login with email/password |
| `POST` | `/api/auth/refresh` | Rotate session tokens |
| `POST` | `/api/auth/logout` | Revoke refresh token and clear cookies |
| `GET` | `/api/auth/me` | Return the authenticated user |
| `GET` | `/api/auth/google` | Start Google OAuth |
| `GET` | `/api/auth/google/callback` | Validate OAuth callback, create session, redirect |
| `GET` | `/api/profiles/me` | Read current member profile |
| `PATCH` | `/api/profiles/me` | Update owner's editable profile fields |
| `POST` | `/api/profiles/me/avatar` | Upload owner's avatar |
| `GET` | `/api/profiles/:userId` | Read another member's profile |
| `GET` | `/api/profiles/:userId/avatar` | Read an authenticated member's avatar |

The profile API exposes identity, academic/about fields, skills/interests,
availability, read-only college email and verification status, and member-since.
Post/club/event counts currently return zero placeholders.

## Product roadmap

The approved feature tree in `.planning/FEATURES.md` is the scope authority.
The planning state reviewed for this document says Phase 08 has not started.
Earlier phases 0–2 are recorded complete; the working tree already contains
profile work that planning says must be verified and integrated.

| Phase | Scope | Status in planning |
| --- | --- | --- |
| 08 | Foundation: shell, tokens, responsive behavior, accessibility | Next; not started |
| 09 | Auth and onboarding completion | Planned |
| 10 | Persisted Home feed | Planned |
| 11 | Profile integration and remaining launch gaps | Planned; code/API already present in working tree |
| 12 | Events and announcements | Planned |
| 13 | Clubs | Planned |
| 14 | Direct/group chat and realtime behavior | Planned |
| 15 | Persistent notifications | Planned |
| 16 | Search results | Planned |
| 17 | Admin management, moderation, analytics | Planned |
| 18 | Skill Share discovery and session lifecycle | Planned |
| 19 | Campus Copilot with server-side Gemini integration | Planned |
| 20 | Hackathons | Conditional; not scheduled until scope is approved |

Open decisions include faculty-access approval, Skill Share reviews, and
Hackathon Finder scope. Production deployment and broad security hardening are
not yet complete.

## Setup and development

### Requirements

- Node.js and npm compatible with the project manifests.
- MongoDB connection available to the server.
- OAuth provider credentials only if testing Google sign-in.

### Install and run

```powershell
npm install
npm run dev
```

The normal local URLs are:

- Client: `http://localhost:5173`
- API: `http://localhost:5000`
- Health: `http://localhost:5000/api/health`

Set configuration in local ignored environment files and deployment secret
stores. Required variable names include `MONGO_URI`, `JWT_ACCESS_SECRET`,
`JWT_REFRESH_SECRET`, `CLIENT_URL`, `SERVER_URL`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `OAUTH_STATE_SECRET`, and
`VITE_API_URL` as applicable. Never place secret values in source control,
documentation, screenshots, or chat messages.

### Useful commands

```powershell
npm run dev
npm run build:client
npm test
npm run docs:pdf
```

`npm run docs:pdf` converts this Markdown file into `docs/CampusConnect.pdf`.

## Verification snapshot and known gaps

The server test suite passed **22 tests** during the recent OAuth fix; the
client production build and focused Prettier validation also passed. OAuth
unit/integration coverage includes encrypted-state tampering/expiry behavior,
cookie attributes, and expired callback redirects.

A complete Google user-consent login was not available during that verification,
so successful provider login, callback reload/Back behavior, cancellation,
wrong-domain behavior, and post-redirect current-user fetch still need manual
end-to-end testing against the configured Google Cloud app.

Other known gaps:

- The `.planning/STATE.md` roadmap phase has not caught up with already-present
  profile implementation.
- Home composer/posts are not persisted; production displays empty states.
- Profile activity counts are placeholders.
- `/skills`, `/hackathon`, and `/admin` are not complete feature flows.
- There is no live Gemini Copilot API, persistent notification service,
  events/announcements, clubs, or chat implementation.
- Production API hostname, OAuth registration, HTTPS/proxy setup, database
  deployment, and secret-store configuration depend on deployment choices.

## Scope held for profile launch

The disabled profile feature flags keep these items out of the launch UI:
messaging, profile strength, badges, Skill Share ratings/sessions, education,
GPA and student identifiers, program/batch, personal/social contacts,
faculty-only fields, privacy/settings, online presence/last active, community
promotion, activity tabs, Skill Share links on tags, and report/block actions.

## Project structure

```text
.
├── .planning/             # Project scope, requirements, roadmap, and state
├── client/                # React + Vite application
│   └── src/
│       ├── api/           # HTTP APIs
│       ├── components/    # Shared shell and feature UI
│       ├── constants/     # Shared client feature options/flags
│       ├── context/       # Authentication context
│       ├── hooks/         # Client feature hooks
│       ├── pages/         # Route pages
│       ├── services/      # Feature API services
│       ├── styles/        # Design tokens and CSS
│       └── utils/         # Client utilities
├── server/                # Express + Mongoose API
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── utils/
│   └── test/
├── shared/constants/      # Constants shared by client and server
├── docs/                  # Project documentation and PDF export
├── package.json           # npm workspaces and root commands
└── README.md
```

## License

The repository includes an MIT license. Consult the root `LICENSE` file for
the exact license text.
