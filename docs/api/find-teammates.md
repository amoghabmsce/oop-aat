# Campus Connect: Find Teammates API Contract

This document specifies the backend API contract for the **Find Teammates** feature. All business rules, capacity limits, and permissions are enforced strictly on the server.

---

## 1. Authentication & Security

* **Authentication:** Every endpoint requires an active session via `httpOnly` JWT access cookie or `Authorization: Bearer <token>` header.
* **Actor Identification:** The authenticated user is extracted directly from the verified session (`req.user.id`). User IDs are never trusted from request bodies.
* **Privacy Guarantee:** Responses never contain user email addresses, phone numbers, or passwords. Person models are strictly limited to public attributes: `id`, `name`, `department`, `year`, and `avatar`.

---

## 2. Shared Error Format

All error responses adhere to the standard project error structure:

```json
{
  "success": false,
  "error": {
    "message": "Human-readable description of the error.",
    "code": "ERROR_CODE_STRING",
    "field": "optional_field_name"
  }
}
```

### Common HTTP Status Codes & Error Codes
| HTTP Status | Error Code | Description |
| :--- | :--- | :--- |
| `401 Unauthorized` | `AUTH_TOKEN_MISSING` / `AUTH_TOKEN_INVALID` | User session is missing or expired. |
| `403 Forbidden` | `FORBIDDEN` | The user is not authorized to perform this action (e.g. non-host attempting host actions, or host attempting to join own team). |
| `404 Not Found` | `NOT_FOUND` | The specified team post, applicant, or member record does not exist. |
| `429 Too Many Requests`| `TEAMMATE_RATE_LIMITED` | Action limit exceeded (60 requests per 15-minute window). |

---

## 3. Core Data Types

### Person Object
```json
{
  "id": "6ae72fa2e4d781ce3e0280dc",
  "name": "Aarav Sharma",
  "department": "Computer Science",
  "year": "3rd",
  "avatar": "https://example.com/avatar.png"
}
```

### Applicant Object (Host View Only)
```json
{
  "id": "6ae72fa2e4d781ce3e0280dd",
  "name": "Diya Patel",
  "department": "Information Science",
  "year": "2nd",
  "avatar": "https://example.com/diya.png",
  "skills": ["Figma", "UI/UX", "CSS"],
  "applied_at": "2026-11-04T12:00:00.000Z",
  "in_three_teams": false
}
```

### Post Object (List item returns first 3 members; detail returns all members)
```json
{
  "id": "6728a1b2c3d4e5f6a7b8c9d0",
  "title": "Smart Campus Transit Tracker",
  "tagline": "Real-time telemetry and predictive occupancy for campus shuttles",
  "eventName": "Campus Hackathon 2026",
  "event_name": "Campus Hackathon 2026",
  "eventDate": "2026-11-24",
  "event_date": "2026-11-24",
  "eventLocation": "Main Auditorium, Tech Block",
  "event_location": "Main Auditorium, Tech Block",
  "category": "hackathon",
  "track": "hackathon",
  "eventMode": "hybrid",
  "event_mode": "hybrid",
  "event_mode_note": "On-Campus Finale",
  "prizePool": "₹50,000 + Cloud Credits",
  "prize_pool": "₹50,000 + Cloud Credits",
  "perks_note": "Access to high-precision GPS sensors, lab workspace, and meal passes",
  "progress_so_far": "Core ESP32 telemetry hardware prototype built and tested on Route 1",
  "scope_completed": "Core ESP32 telemetry hardware prototype built and tested on Route 1",
  "next_milestone": "Deploy live WebSocket gateway and connect interactive mobile dashboard",
  "scope_upcoming": "Deploy live WebSocket gateway and connect interactive mobile dashboard",
  "project_link": "https://github.com/campusconnect/transit-tracker",
  "host_role": "Systems Lead",
  "description": "Building a real-time shuttle tracker and occupancy predictor for campus buses.",
  "roles": [
    { "name": "Frontend Engineer", "skills": ["React", "TypeScript", "Tailwind CSS"] },
    { "name": "Hardware Hacker", "skills": ["C++", "ESP32", "MQTT"] }
  ],
  "skills": ["React", "TypeScript", "Node.js", "Tailwind CSS"],
  "teamSize": 4,
  "team_size": 4,
  "memberCount": 2,
  "member_count": 2,
  "applyBy": "2026-11-14",
  "apply_by": "2026-11-14",
  "status": "open",
  "isFull": false,
  "is_full": false,
  "isExpired": false,
  "is_expired": false,
  "isClosed": false,
  "is_closed": false,
  "host": {
    "id": "6ae72fa2e4d781ce3e0280dc",
    "name": "Amogha Krishna B",
    "department": "Computer Science",
    "year": "4th",
    "avatar": ""
  },
  "members": [
    {
      "id": "6ae72fa2e4d781ce3e0280dc",
      "name": "Amogha Krishna B",
      "department": "Computer Science",
      "year": "4th",
      "avatar": "",
      "is_host": true
    },
    {
      "id": "6ae72fa2e4d781ce3e0280de",
      "name": "Aarav Sharma",
      "department": "Computer Science",
      "year": "3rd",
      "avatar": "",
      "is_host": false
    }
  ],
  "viewerState": "host",
  "createdAt": "2026-11-04T12:00:00.000Z",
  "created_at": "2026-11-04T12:00:00.000Z"
}
```

*Note on Field Aliases:* Both `camelCase` (`eventName`, `eventDate`, `teamSize`, `memberCount`, `isFull`, `isClosed`, `isExpired`, `applyBy`, `createdAt`) and `snake_case` (`event_name`, `event_date`, `team_size`, `member_count`, `is_full`, `is_closed`, `is_expired`, `apply_by`, `created_at`) properties are returned for full compatibility.

---

## 4. Endpoints

### 1. List Team Posts
* **Method:** `GET`
* **Path:** `/api/teammates`
* **Authentication:** Required
* **Query Parameters:**
  * `q` (string, optional): Case-insensitive search query matching event name, title, description, roles, skills, or host name.
  * `view` (string, optional): `'all'` (default), `'mine'` (hosted by user), or `'joined'` (user is active member but not host).
  * `cursor` (string, optional): Base64url cursor for pagination.
  * `limit` (number, optional): Page size (1 to 20, default 10).
* **Ordering:** Two groups: open posts first (newest first), then full, closed, and expired posts (newest first).
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [ /* array of Post objects with first 3 members */ ],
    "nextCursor": "eyJpbmRleCI6MTB9",
    "total": 24,
    "myTeamCount": 1
  }
}
```
* **Error Codes:**
  * `400 INVALID_QUERY` - Unsupported query parameter.
  * `400 INVALID_VIEW` - Invalid view filter.
  * `400 INVALID_LIMIT` - Limit is not a positive integer.
  * `400 INVALID_CURSOR` - Malformed cursor token.

---

### 2. Get Single Team Post
* **Method:** `GET`
* **Path:** `/api/teammates/:id`
* **Authentication:** Required
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "post": { /* Full Post object with all members */ },
    "members": [ /* Array of all confirmed team members */ ],
    "applicants": [ /* Array of Applicant objects (only present if viewer is host) */ ],
    "myTeamCount": 1
  }
}
```
* **Error Codes:**
  * `404 NOT_FOUND` - Team request does not exist or ID is invalid.

---

### 3. Current User's Team Count
* **Method:** `GET`
* **Path:** `/api/teammates/my-team-count`
* **Authentication:** Required
* **Description:** Returns the number of teams the user is currently an active member of as a non-host. Teams hosted by the user do not count toward this limit.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "count": 1
  }
}
```

---

### 4. Create Team Post
* **Method:** `POST`
* **Path:** `/api/teammates`
* **Authentication:** Required
* **Rate Limited:** Yes (`teammateActionRateLimiter`)
* **Request Body:**
```json
{
  "event_name": "Campus Hackathon 2026",
  "event_date": "2026-12-01",
  "event_location": "Auditorium 2",
  "title": "Smart Campus Shuttle Tracker",
  "tagline": "Real-time telemetry and predictive occupancy for campus shuttles",
  "description": "Building an IoT-driven transit tracker with live occupancy maps.",
  "category": "hackathon",
  "event_mode": "hybrid",
  "event_mode_note": "On-Campus Finale",
  "prize_pool": "₹50,000 + Cloud Credits",
  "perks_note": "High-precision GPS sensors & meal passes",
  "progress_so_far": "Core ESP32 telemetry hardware prototype built",
  "next_milestone": "Deploy live WebSocket gateway",
  "project_link": "https://github.com/campusconnect/transit-tracker",
  "host_role": "Systems Lead",
  "roles": [
    { "name": "Frontend", "skills": ["React", "TypeScript"] },
    { "name": "IoT Specialist", "skills": ["ESP32", "C++"] }
  ],
  "skills": ["React", "TypeScript", "Node.js"],
  "team_size": 4,
  "apply_by": "2026-11-20"
}
```
* **Validation Rules:**
  * No unknown fields in request body.
  * `category`: enum `['project', 'hackathon', 'competition', 'study_group']`, defaults to `'project'`.
  * `event_mode`: enum `['campus', 'online', 'hybrid']`, defaults to `'campus'`.
  * `tagline`: max 100 characters.
  * `progress_so_far` & `next_milestone`: max 300 characters each.
  * `event_mode_note`: max 60 characters.
  * `prize_pool`: max 40 characters.
  * `perks_note`: max 200 characters.
  * `project_link`: valid http(s) URL format if provided.
  * `host_role`: max 24 characters.
  * `event_date` and `apply_by` must be `YYYY-MM-DD` and cannot be in the past (measured in `Asia/Kolkata` time zone).
  * `apply_by` must be on or before `event_date`.
  * `team_size`: integer between 2 and 10 (inclusive of host).
  * `event_name`, `event_location`, `title`: max 80 characters.
  * `description`: max 500 characters.
  * `roles`: array of up to 5 items. Accepts both `{ name, skills: [] }` objects (each name max 24, up to 5 skills each max 24) and legacy `String` items (auto-normalized).
  * `skills`: array of 1 to 10 items, each max 24 characters, de-duplicated case-insensitively.
* **Behavior:** In a single transaction, creates the post and adds the host with status `'member'`.
* **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "6728a1b2c3d4e5f6a7b8c9d0"
  }
}
```
* **Error Codes:**
  * `400 INVALID_FIELDS` - Unknown or unexpected fields provided.
  * `400 PAST_EVENT_DATE` - Event date is in the past.
  * `400 PAST_APPLY_BY` - Apply-by date is in the past.
  * `400 APPLY_BY_AFTER_EVENT` - Apply-by date is after event date.
  * `400 INVALID_TEAM_SIZE` - Team size not between 2 and 10.
  * `400 INVALID_SKILLS` - Skills count not between 1 and 10 or length > 24.
  * `400 SKILL_TOO_LONG` / `ROLE_TOO_LONG` - Tag exceeds 24 chars.

---

### 5. Change Post Status (Close / Reopen)
* **Method:** `POST`
* **Path:** `/api/teammates/:id/status`
* **Authentication:** Required (Host only)
* **Request Body:**
```json
{
  "status": "closed"
}
```
* **Rules:**
  * Only the host can change status.
  * When reopening (`status: "open"`), `apply_by` must not be in the past.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "status": "closed"
  }
}
```
* **Error Codes:**
  * `400 INVALID_STATUS` - Status must be `'open'` or `'closed'`.
  * `400 EXPIRED` - Cannot reopen an expired post: `"Change the apply-by date to reopen."`.
  * `403 FORBIDDEN` - User is not the host.
  * `404 NOT_FOUND` - Post does not exist.

---

### 6. Delete Team Post
* **Method:** `DELETE`
* **Path:** `/api/teammates/:id`
* **Authentication:** Required (Host or Admin)
* **Behavior:** Deletes the post and cascades deletion to all `team_members` rows.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "6728a1b2c3d4e5f6a7b8c9d0"
  }
}
```
* **Error Codes:**
  * `403 FORBIDDEN` - User is neither the host nor an admin.
  * `404 NOT_FOUND` - Post does not exist.

---

### 7. Request to Join Team
* **Method:** `POST`
* **Path:** `/api/teammates/:id/join`
* **Authentication:** Required
* **Rate Limited:** Yes (`teammateActionRateLimiter`)
* **Request Body:** None
* **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "status": "pending"
  }
}
```
* **Error Codes:**
  * `403 FORBIDDEN` - Host cannot request to join their own team.
  * `400 CLOSED` - Post is closed or expired.
  * `400 FULL` - Team has reached maximum capacity (`team_size`).
  * `400 DUPLICATE` - User already has a membership or application record for this post.
  * `400 LIMIT` - User is already an active member of 3 teams as a non-host: `"You're in 3 teams. Leave one to join another."`.
  * `404 NOT_FOUND` - Post does not exist.

---

### 8. Cancel Pending Join Request
* **Method:** `DELETE`
* **Path:** `/api/teammates/:id/join`
* **Authentication:** Required
* **Behavior:** Removes the applicant's pending request record.
* **Response (200 OK):**
```json
{
  "success": true
}
```
* **Error Codes:**
  * `404 NOT_FOUND` - No pending request found for the user on this post.

---

### 9. Admit Applicant
* **Method:** `POST`
* **Path:** `/api/teammates/:id/applicants/:userId/admit`
* **Authentication:** Required (Host only)
* **Rate Limited:** Yes (`teammateActionRateLimiter`)
* **Behavior:** In a single transaction locking the post:
  1. Verifies the caller is the host.
  2. Verifies the team has not reached `team_size`.
  3. Verifies the applicant is in fewer than 3 teams as a non-host.
  4. Updates the applicant's status to `'member'`.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "status": "member"
  }
}
```
* **Error Codes:**
  * `400 FULL` - Team is already full.
  * `400 APPLICANT_LIMIT` - Applicant is already an active member of 3 teams.
  * `403 FORBIDDEN` - Caller is not the host.
  * `404 NOT_FOUND` - Post or pending applicant record does not exist.

---

### 10. Decline Applicant
* **Method:** `POST`
* **Path:** `/api/teammates/:id/applicants/:userId/decline`
* **Authentication:** Required (Host only)
* **Behavior:** Updates applicant's status to `'declined'`. Declined applicants cannot re-apply to the same post.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "status": "declined"
  }
}
```
* **Error Codes:**
  * `403 FORBIDDEN` - Caller is not the host.
  * `404 NOT_FOUND` - Post or applicant record does not exist.

---

### 11. Leave Team
* **Method:** `POST`
* **Path:** `/api/teammates/:id/leave`
* **Authentication:** Required (Non-host active member only)
* **Behavior:** Deletes the active membership record for the caller.
* **Response (200 OK):**
```json
{
  "success": true
}
```
* **Error Codes:**
  * `403 FORBIDDEN` - The host cannot leave their own team (the host must delete the post).
  * `404 NOT_FOUND` - User is not an active member of this team.

---

### 12. Remove Member
* **Method:** `DELETE`
* **Path:** `/api/teammates/:id/members/:userId`
* **Authentication:** Required (Host only)
* **Behavior:** Host removes a non-host member from the team. The membership row is deleted; the removed user is eligible to apply again.
* **Response (200 OK):**
```json
{
  "success": true
}
```
* **Error Codes:**
  * `403 FORBIDDEN` - Caller is not the host, or host attempted to remove themselves.
  * `404 NOT_FOUND` - Member record does not exist on this team.

---

### 13. List Past Teammates
* **Method:** `GET`
* **Path:** `/api/teammates/past`
* **Authentication:** Required (Owner-scoped)
* **Rate Limited:** Yes (`teammateActionRateLimiter`, 60 requests / 15 min)
* **Query Parameters:**
  * `limit`: Optional integer `1–20` (default `10`).
  * `cursor`: Optional pagination cursor returned as `nextCursor`.
  * `q`: Optional search string matching teammate name.
* **Behavior:** Lazily compacts the user's expired formed teams into `team_history` and resolves teammate IDs to public fields only (`id`, `name`, `department`, `year`, `avatar`, `isFormer`). Deleted or inactive users resolve as `"Former member"` with no other personal data.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "6728a1b2c3d4e5f6a7b8c9d9",
        "postId": "6728a1b2c3d4e5f6a7b8c9d0",
        "title": "Smart Campus Shuttle Tracker",
        "eventName": "Campus Hackathon 2026",
        "eventDate": "2026-11-10",
        "teammates": [
          {
            "id": "6728a1b2c3d4e5f6a7b8c9d1",
            "name": "Aarav Patel",
            "department": "Computer Science",
            "year": "3rd",
            "avatar": "",
            "isFormer": false
          }
        ],
        "createdAt": "2026-11-28T09:00:00.000Z"
      }
    ],
    "nextCursor": null
  }
}
```

---

### 14. Remove Past Teammates Entry
* **Method:** `DELETE`
* **Path:** `/api/teammates/past/:id`
* **Authentication:** Required (Owner-only; returns `404` for other users' entries)
* **Rate Limited:** Yes (`teammateActionRateLimiter`, 60 requests / 15 min)
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "6728a1b2c3d4e5f6a7b8c9d9"
  }
}
```
