# Campus Copilot API Contract

Base path: `/api/copilot`

All endpoints require authentication via session JWT (`accessToken` httpOnly cookie or `Authorization: Bearer <token>`).
Unauthenticated requests return `401 Unauthorized` (`AUTH_TOKEN_MISSING` or `AUTH_TOKEN_INVALID`).

All text is plain text. Never includes internal system details, credentials, or other users' private data.

---

## 1. Shared Card Shapes

### `skill_post` Card

```json
{
  "kind": "skill_post",
  "id": "6735a2...",
  "title": "React & Hooks Peer Session",
  "type": "teach",
  "category": "Programming",
  "tags": ["React", "JavaScript"],
  "description": "Happy to help with React state and hooks.",
  "availability": "Weekends",
  "status": "open",
  "author": {
    "id": "6735a1...",
    "name": "Jane Doe",
    "department": "Computer Science",
    "year": "3rd",
    "avatar": ""
  },
  "createdAt": "2026-11-20T10:00:00.000Z"
}
```

### `team_post` Card

```json
{
  "kind": "team_post",
  "id": "6735a3...",
  "title": "Autonomous Drone Controller",
  "tagline": "Building ROS2 navigation stack",
  "category": "hackathon",
  "eventName": "Phase Shift 2026",
  "eventDate": "2026-12-05",
  "eventLocation": "Main Auditorium",
  "eventMode": "campus",
  "skills": ["Python", "ROS2"],
  "roles": ["Backend", "ML Engineer"],
  "teamSize": 4,
  "applyBy": "2026-12-01",
  "status": "open",
  "author": {
    "id": "6735a1...",
    "name": "Arjun Rao",
    "department": "Computer Science",
    "year": "3rd",
    "avatar": ""
  },
  "createdAt": "2026-11-20T09:00:00.000Z"
}
```

### `person` Card

```json
{
  "kind": "person",
  "id": "6735a4...",
  "name": "Meera Patel",
  "headline": "Full-stack & UI/UX",
  "department": "Design",
  "year": "2nd",
  "availability": "Open to collaborate",
  "skillsITeach": ["Figma", "CSS"],
  "skillsIWantToLearn": ["React"],
  "interests": ["Hackathons"],
  "avatar": ""
}
```

---

## 2. Chat Endpoint

### `POST /api/copilot/chat`

Converts a scoped user query into ranked Campus Connect suggestion cards.

#### Request Body (max 16kb)

```json
{
  "message": "Find React teammates for a hackathon",
  "conversationId": "6735b1..."
}
```

- `message` (required, string): 1 to 300 characters after trimming and stripping control characters.
- `conversationId` (optional, string): ObjectId of an existing conversation owned by the signed-in user.

#### Success Response (`200 OK`)

```json
{
  "success": true,
  "data": {
    "conversationId": "6735b1...",
    "reply": {
      "type": "results",
      "answer": "Here are open hackathon teams and React collaborators.",
      "summary": "Here are open hackathon teams and React collaborators.",
      "items": [
        {
          "kind": "team_post",
          "id": "6735a3...",
          "reason": "Needs React skills for an upcoming hackathon",
          "card": { "...": "team_post card" }
        }
      ],
      "refineChips": ["Only 3rd year", "Show skill shares"],
      "proposal": null
    }
  }
}
```

- `reply.type`: `"answer"` | `"results"` | `"profile_proposal"` | `"refusal"` (`answer` <= 600 chars, plain text with preserved line breaks; over-limit replies are shortened at sentence boundaries, never mid-word).
- Fast-path FAQ/greeting matches return `{ type: "answer", ... }` without invoking the AI model or consuming daily quota.
- Off-topic requests return `200 OK` with the fixed refusal (`"I can help with Campus Connect, your profile, skills, teammates and campus ideas. Try asking about one of those."`) without creating a strike.
- Abuse, harmful requests, and injection/probing attempts record a strike and trigger the cooldown ladder (`3` strikes in 15 min &rarr; 10 min lockout, doubling to 1 hour, decaying after 24h).
- Model `MAX_TOKENS` or invalid JSON triggers one automatic retry with a shorter-answer instruction; if it still fails or output guard rejects, returns `200 OK` with the fixed fallback (`"I couldn't find that right now. Please try again."`) — never partial text.

#### Error Responses

- `400 Bad Request` (`VALIDATION_ERROR`, `INVALID_ID`)
- `401 Unauthorized` (`AUTH_TOKEN_MISSING`, `AUTH_TOKEN_EXPIRED`, `AUTH_TOKEN_INVALID`)
- `404 Not Found` (`NOT_FOUND`) — when `conversationId` does not exist or is not owned by the user.
- `429 Too Many Requests`:
  - `COPILOT_COOLDOWN`: `{ "code": "COPILOT_COOLDOWN", "message": "...", "retryAfterSeconds": 600 }`
  - `COPILOT_RATE_LIMIT`: `{ "code": "COPILOT_RATE_LIMIT", "message": "...", "resetAt": "..." }`
  - `COPILOT_CONCURRENT_REQUEST`: `{ "code": "COPILOT_CONCURRENT_REQUEST", "message": "..." }`

---

## 3. Home "For You" Suggestions

### `GET /api/copilot/suggestions`

Returns personalized recommendations cached for 6 hours per user.

- Query: `refresh=1` (optional) — bypasses cache and recomputes (subject to daily refresh limit, returning `429 COPILOT_RATE_LIMIT` when exceeded).

#### Response (`200 OK`)

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "kind": "skill_post",
        "id": "6735a2...",
        "reason": "Matches your React skill",
        "card": { "...": "skill_post card" }
      }
    ],
    "cached": true
  }
}
```

### `POST /api/copilot/suggestions/:kind/:id/dismiss`

Dismisses a suggestion so it no longer appears for the user.

- `:kind`: `skill_post` | `team_post` | `person`
- `:id`: valid ObjectId

#### Response (`200 OK`)

```json
{
  "success": true,
  "data": { "dismissed": true }
}
```

---

## 4. Conversation History

All history endpoints are strictly scoped to the signed-in owner. Non-owned IDs always return `404 NOT_FOUND`.

### `GET /api/copilot/conversations`

- Query: `search` (optional title substring), `pinned` (`true` | `false`), `category` (`team` | `tutoring` | `people` | `general`), `cursor` (optional pagination cursor).
- Page size: 20 conversations, ordered by pinned first, then `lastMessageAt` descending.

### `GET /api/copilot/conversations/:id`

Returns conversation metadata and messages with `items` hydrated to current database cards (deleted items are skipped).

### `PATCH /api/copilot/conversations/:id`

Updates `title` (1–60 chars) and/or `pinned` (boolean).

### `DELETE /api/copilot/conversations/:id`

Hard-deletes the conversation and all its messages.

### `DELETE /api/copilot/conversations`

Hard-deletes all conversations and messages belonging to the signed-in user.

---

## 5. Profile Proposals (Confirm-Before-Write)

### `POST /api/copilot/proposals/:id/confirm`

Applies a pending profile update proposal using the same validation and rate limits (`30` per 15 min) as `PATCH /api/profiles/me`. Owner-only (`404` for other users).

- Error codes: `400 PROPOSAL_EXPIRED`, `400 PROPOSAL_CANCELLED`, `409 PROPOSAL_STALE`, `404 NOT_FOUND`.

### `POST /api/copilot/proposals/:id/cancel`

Cancels a pending proposal (owner-only, idempotent).

- Error codes: `400 PROPOSAL_ALREADY_APPLIED`, `404 NOT_FOUND`.

---

## 6. Admin Agent Configuration & Trends (`role === 'admin'`)

Agent configuration is stored in the dedicated `campus_connect_agent` database (`agent_config_versions`, `agent_knowledge_entries`, `agent_chips_and_trends`, `agent_audit_log`). User-facing routes only read the cached published config. See [copilot-data-layout.md](../copilot-data-layout.md).

All endpoints below require `authenticate` + `authorize('admin')` (`403` for `student` and `faculty`).

- `GET /api/copilot/admin/config/versions` — list all config versions.
- `GET /api/copilot/admin/config/published` — read active published config.
- `GET /api/copilot/admin/config/draft` — read or initialize draft from published config.
- `PUT /api/copilot/admin/config/draft` — validate and save draft (`persona`, `taskAndScope`, `answerStyleRules`, `knowledgeEntries`, `starterChips`, `trendingTopics`, `featured`, `suggestionWeights`). Plain text only; HTML rejected with `400 VALIDATION_ERROR`.
- `POST /api/copilot/admin/config/publish` — archive current published config and publish draft.
- `POST /api/copilot/admin/config/rollback/:version` — publish a new version copied from `:version`.
- `GET /api/copilot/admin/trends` — aggregate counts only (open team/skill posts, top categories, top demanded skills; zero personal data).
