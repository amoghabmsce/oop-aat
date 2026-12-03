# Campus Connect Profiles & Campus Connect ID API

All profile endpoints require authentication (`authenticate`).

## Campus Connect ID (`username`) Rules
- Lowercase, unique case-insensitively, 3–20 characters: `a-z`, `0-9`, `_`, `.`.
- No leading, trailing, or consecutive periods; cannot be all digits; cannot be a reserved word.
- Changeable once every **30 days** via `PATCH /api/profiles/me/username`.

## Endpoints

### `GET /api/auth/username-available?u=&name=`
Public endpoint (rate limited: 60 / 15 min per IP). Returns `{ available, reason?, message?, suggestions[] }` where every suggestion is verified available.

### `PATCH /api/profiles/me/username`
Sets or changes the signed-in user's Campus Connect ID. Releases the old ID immediately.
- Returns `409 USERNAME_TAKEN` on conflict/race, `429 USERNAME_CHANGE_COOLDOWN` within 30 days.

### `GET /api/profiles/me`
Returns the signed-in user's full profile including owner-only contact fields (`collegeEmail`, `email`, `emailVerified`, `usernameChangedAt`) and real `counts: { posts, teams }`.

### `GET /api/profiles/:userId` and `GET /api/profiles/by-username/:username`
Returns the public profile shape (`id`, `fullName`, `name`, `username`, `avatar`, `cover`, `role`, `pronouns`, `headline`, `bio`, `location`, `department`, `year`, `interests`, `skillsITeach`, `skillsIWantToLearn`, `availabilityStatus`, `memberSince`, `counts: { posts, teams }`).
- **Privacy:** `collegeEmail` / `email` / `emailVerified` are returned **only** when the requester is the profile owner.
- **Unavailable:** Suspended or deleted users return `404 PROFILE_NOT_FOUND`.

### `GET /api/profiles/:userId/posts?section=created|ongoing&kind=all|skills|teams&cursor=&limit=`
Cursor-paginated (`limit` 1–20, default 10) list of:
- `section=created`: authored Skill Share and non-draft Team posts with computed status (`open|full|closed|expired` in `Asia/Kolkata`).
- `section=ongoing`: non-draft Team posts where the user is host or admitted `member` and `event_date >= today`, with `profileRole` (`host|member`) and up to 5 teammate public fields.
- Private Skill Share requests, confirmed connections, sessions, and pending applications are **never** exposed.
