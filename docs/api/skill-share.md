# Skill Share API Contract

All endpoints require authentication (`httpOnly` session cookie or `Authorization: Bearer <token>`). The current user is read strictly from the authenticated session (`req.user.id`).

- Base URL: `/api/skills`
- Standard Response: `{ "success": true, "data": ... }`
- Standard Error: `{ "success": false, "error": { "code": string, "message": string } }`

---

## Data Objects

### 1. Person Object
Responses strictly contain public profile attributes (never email or phone):
```json
{
  "id": "6727bb00a1234567890abcde",
  "name": "Diya Patel",
  "department": "Information Science",
  "year": "2nd",
  "avatar": "https://..."
}
```

### 2. Skill Post Object
```json
{
  "id": "6727bb11a1234567890abcdf",
  "type": "teach",
  "title": "Mastering Figma UI & Auto-Layout",
  "category": "Design",
  "tags": ["Figma", "UI/UX", "Design Systems"],
  "description": "I can teach modern Figma workflows, component libraries, and interactive prototyping.",
  "availability": "Tuesdays & Thursdays after 5pm",
  "status": "open",
  "author": {
    "id": "6727bb00a1234567890abcde",
    "name": "Diya Patel",
    "department": "Information Science",
    "year": "2nd",
    "avatar": ""
  },
  "viewerState": "none",
  "requestCount": 0,
  "createdAt": "2026-11-04T12:00:00.000Z"
}
```
*Note on `viewerState`: computed for the current user: `"author" | "none" | "pending" | "confirmed" | "declined"`. If viewer is author, `requestCount` is provided.*

### 3. Skill Request Object
```json
{
  "id": "6727bb22a1234567890abce0",
  "postId": "6727bb11a1234567890abcdf",
  "postTitle": "Mastering Figma UI & Auto-Layout",
  "from": {
    "id": "6727bb33a1234567890abce1",
    "name": "Aarav Sharma",
    "department": "Computer Science",
    "year": "3rd",
    "avatar": ""
  },
  "to": {
    "id": "6727bb00a1234567890abcde",
    "name": "Diya Patel",
    "department": "Information Science",
    "year": "2nd",
    "avatar": ""
  },
  "message": "Hey Diya! I would love to learn Figma components in exchange for React guidance.",
  "status": "pending",
  "session": null,
  "createdAt": "2026-11-04T12:05:00.000Z"
}
```

### 4. Skill Session Object
```json
{
  "id": "6727bb44a1234567890abce2",
  "requestId": "6727bb22a1234567890abce0",
  "title": "Figma Auto-Layout Hands-On",
  "startAt": "2026-11-05T10:00:00.000Z",
  "endAt": "2026-11-05T11:00:00.000Z",
  "place": "Library 2nd Floor Study Room",
  "notes": "Bring your laptop with Figma desktop installed.",
  "status": "upcoming",
  "isCompleted": false,
  "partner": {
    "id": "6727bb00a1234567890abcde",
    "name": "Diya Patel",
    "department": "Information Science",
    "year": "2nd",
    "avatar": ""
  }
}
```

---

## Endpoints

### 1. Explore Posts
* **Method:** `GET`
* **Path:** `/api/skills/posts`
* **Query Parameters (Whitelisted):**
  * `q` (string, max 50): Search query (case-insensitive over title, description, tags, category, author name)
  * `category` (enum: `'Programming' | 'Design' | 'Languages' | 'Music' | 'Academics' | 'Career' | 'Sports' | 'Other'`)
  * `type` (enum: `'teach' | 'learn'`)
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "posts": [ /* Skill Post Objects (max 50, open first, newest first) */ ],
    "limitReached": false
  }
}
```
* **Errors:**
  * `400 INVALID_QUERY`: Unknown parameter passed
  * `400 INVALID_CATEGORY`: Category not in allowed list
  * `400 INVALID_TYPE`: Type must be teach or learn
  * `401 AUTH_TOKEN_MISSING`

---

### 2. Get Single Post
* **Method:** `GET`
* **Path:** `/api/skills/posts/:id`
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "post": { /* Skill Post Object */ }
  }
}
```
* **Errors:**
  * `404 NOT_FOUND`: Post not found

---

### 3. Create Post
* **Method:** `POST`
* **Path:** `/api/skills/posts`
* **Request Body:**
```json
{
  "type": "teach",
  "title": "Mastering Figma UI & Auto-Layout",
  "category": "Design",
  "tags": ["Figma", "UI/UX"],
  "description": "I can teach modern Figma workflows.",
  "availability": "Tuesdays & Thursdays after 5pm"
}
```
* **Validation:**
  * `type`: required (`'teach' | 'learn'`)
  * `title`: required, max 80 chars
  * `category`: required, enum
  * `tags`: optional array, max 5 tags, each 1-24 chars (de-duplicated case-insensitively)
  * `description`: required, max 500 chars
  * `availability`: optional string, max 100 chars
  * Unknown fields are rejected
* **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "post": { /* Skill Post Object with viewerState: "author" */ }
  }
}
```
* **Errors:**
  * `400 UNKNOWN_FIELDS`
  * `400 INVALID_TYPE`
  * `400 INVALID_TITLE`
  * `400 INVALID_CATEGORY`
  * `400 INVALID_DESCRIPTION`
  * `400 INVALID_TAGS`
  * `429 SKILL_RATE_LIMITED`

---

### 4. Close Post
* **Method:** `PATCH`
* **Path:** `/api/skills/posts/:id/close`
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "post": { "id": "...", "status": "closed" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`: Only author can close post
  * `404 NOT_FOUND`

---

### 5. Reopen Post
* **Method:** `PATCH`
* **Path:** `/api/skills/posts/:id/reopen`
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "post": { "id": "...", "status": "open" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`: Only author can reopen post
  * `404 NOT_FOUND`

---

### 6. Delete Post
* **Method:** `DELETE`
* **Path:** `/api/skills/posts/:id`
* **Rules:** Author only. Cancels all pending requests tied to post; confirmed connections persist with `postId = null`.
* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Post deleted successfully"
}
```
* **Errors:**
  * `403 FORBIDDEN`
  * `404 NOT_FOUND`

---

### 7. Create Request to Connect
* **Method:** `POST`
* **Path:** `/api/skills/requests`
* **Request Body:**
```json
{
  "postId": "6727bb11a1234567890abcdf",
  "message": "Hey! Looking forward to learning with you."
}
```
* **Validation & Rules:**
  * `postId`: required valid ObjectId
  * `message`: optional string, max 100 chars
  * Reject if post is closed (`CLOSED`)
  * Reject if user is post author (`FORBIDDEN`)
  * Reject if duplicate request exists for post (`DUPLICATE`)
  * Reject if user already has 5 pending requests (`LIMIT`)
* **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "request": { /* Skill Request Object */ }
  }
}
```
* **Errors:**
  * `400 CLOSED`: Cannot request connection on a closed post
  * `403 FORBIDDEN`: Cannot request connection on your own post
  * `409 DUPLICATE`: You already requested a connection for this post
  * `429 LIMIT`: You have reached the limit of 5 pending requests

---

### 8. List My Requests (Incoming and Sent)
* **Method:** `GET`
* **Path:** `/api/skills/requests`
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "incoming": [ /* Skill Request Objects where toId === currentUser */ ],
    "outgoing": [ /* Skill Request Objects where fromId === currentUser */ ]
  }
}
```

---

### 9. Get Incoming Pending Request Count (Tab Badge)
* **Method:** `GET`
* **Path:** `/api/skills/requests/pending-count`
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "pendingCount": 2
  }
}
```

---

### 10. Confirm Request
* **Method:** `PATCH`
* **Path:** `/api/skills/requests/:id/confirm`
* **Rules:** Only recipient (`toId`) can confirm, only while status is `pending`.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "request": { "id": "...", "status": "confirmed" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`: Only recipient can confirm
  * `400 INVALID_STATUS`: Can only confirm pending requests

---

### 11. Decline Request
* **Method:** `PATCH`
* **Path:** `/api/skills/requests/:id/decline`
* **Rules:** Only recipient (`toId`) can decline, only while status is `pending`.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "request": { "id": "...", "status": "declined" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`
  * `400 INVALID_STATUS`

---

### 12. Cancel Pending Request
* **Method:** `PATCH`
* **Path:** `/api/skills/requests/:id/cancel`
* **Rules:** Only sender (`fromId`) can cancel, only while status is `pending`.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "request": { "id": "...", "status": "cancelled" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`: Only sender can cancel pending request
  * `400 INVALID_STATUS`: Can only cancel pending requests

---

### 13. Cancel Confirmed Connection
* **Method:** `PATCH`
* **Path:** `/api/skills/requests/:id/cancel-connection`
* **Rules:** Either participant can cancel. Cancels the connection and its associated upcoming session in a transaction.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "request": { "id": "...", "status": "cancelled" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`: Not authorized
  * `400 INVALID_STATUS`: Only confirmed connections can be cancelled here

---

### 14. Create Session
* **Method:** `POST`
* **Path:** `/api/skills/sessions`
* **Request Body:**
```json
{
  "requestId": "6727bb22a1234567890abce0",
  "title": "Figma Auto-Layout Hands-On",
  "startAt": "2026-11-05T10:00:00.000Z",
  "endAt": "2026-11-05T11:00:00.000Z",
  "place": "Library 2nd Floor Study Room",
  "notes": "Bring your laptop."
}
```
* **Validation & Rules:**
  * Only for a confirmed request. 1 session per request.
  * Either participant can create.
  * `title`: required, max 60 chars
  * `place`: required, max 80 chars
  * `notes`: optional, max 200 chars
  * `startAt`: required, must be in the future (server time)
  * `endAt`: required, must be after `startAt`
  * Returns non-blocking `conflict: true` if an overlapping session exists for the user.
* **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "session": { /* Skill Session Object */ },
    "conflict": false
  }
}
```
* **Errors:**
  * `400 INVALID_REQUEST`: Request must be confirmed
  * `400 INVALID_TIME`: Start must be in future, end after start
  * `403 FORBIDDEN`: Must be participant
  * `409 DUPLICATE`: Session already exists for request

---

### 15. Cancel Session
* **Method:** `PATCH`
* **Path:** `/api/skills/sessions/:id/cancel`
* **Rules:** Either participant can cancel. Sets status to `'cancelled'`.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "session": { "id": "...", "status": "cancelled" }
  }
}
```
* **Errors:**
  * `403 FORBIDDEN`: Only session participants can cancel
  * `404 NOT_FOUND`

---

### 16. My Upcoming Sessions
* **Method:** `GET`
* **Path:** `/api/skills/sessions/upcoming`
* **Rules:** Returns current user's future upcoming sessions (`startAt > now`, `status === 'upcoming'`), sorted ascending by `startAt`.
* **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "sessions": [ /* Skill Session Objects */ ]
  }
}
```

