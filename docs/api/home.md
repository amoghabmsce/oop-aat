# Campus Connect Home & Core Experience API Contract

## 1. Authentication & Security
- All endpoints require authentication via session JWT (`accessToken` httpOnly cookie or `Authorization: Bearer <token>`).
- Unauthenticated requests receive `401 Unauthorized` (`AUTH_TOKEN_MISSING` or `AUTH_TOKEN_INVALID`).
- Responses never contain passwords, tokens, provider IDs, internal flags, email addresses (except where explicitly allowed by environment settings), or phone numbers.
- Timestamps are returned in ISO 8601 UTC format with `Z` (e.g. `2026-11-14T09:30:00Z`). Date-only fields use `YYYY-MM-DD`.
- Plain text only; no HTML stored or returned.

---

## 2. Shared Person Object
Public person representation across feed items, suggestions, and sessions:
```json
{
  "id": "6735a1...",
  "name": "Jane Doe",
  "department": "Computer Science",
  "year": "3rd",
  "avatar": "/api/profiles/6735a1.../avatar"
}
```

---

## 3. Endpoints

### `GET /api/feed`
Retrieves the campus collaboration feed, combining open team recruitment requests and skill share posts.

#### Query Parameters
- `type` (optional): `'all'` (default), `'team_request'`, or `'skill_share'`. Unknown values return `400`.
- `department` (optional): Department filter from shared campus department list. Invalid departments return `400`.
- `openOnly` (optional): `'true'` (default) or `'false'`. If true, only open posts are included.
- `endingSoon` (optional): `'true'` or `'false'` (default). If true, only team requests with application deadline within 7 days in `Asia/Kolkata` timezone are included.
- `sort` (optional): `'recommended'` (default) or `'latest'`. Unknown values return `400`.
- `limit` (optional): Integer between 1 and 20 (default 10).
- `cursor` (optional): Base64url-encoded snapshot pagination cursor `{ asOf, offset }`.

#### Response Example
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "kind": "team_request",
        "id": "6735a2...",
        "title": "Autonomous Drone Fleet Controller",
        "description": "Building a ROS2 controller for multi-drone path planning.",
        "author": {
          "id": "6735a1...",
          "name": "Arjun Rao",
          "department": "Computer Science",
          "year": "3rd",
          "avatar": ""
        },
        "createdAt": "2026-11-14T08:00:00.000Z",
        "reason": "Matches ROS2, Python",
        "viewerState": "none",
        "eventName": "Phase Shift 2026",
        "roles": [
          { "name": "Robotics Engineer", "skills": ["ROS2", "C++"] }
        ],
        "skills": ["ROS2", "Python", "Robotics"],
        "teamSize": 4,
        "memberCount": 2,
        "applyBy": "2026-11-18",
        "isFull": false,
        "isExpired": false,
        "isClosed": false
      },
      {
        "kind": "skill_share",
        "id": "6735a3...",
        "title": "Intro to Figma and Design Systems",
        "description": "Learn atomic design, tokens, and component architecture.",
        "author": {
          "id": "6735a4...",
          "name": "Meera Patel",
          "department": "Design",
          "year": "2nd",
          "avatar": ""
        },
        "createdAt": "2026-11-14T07:30:00.000Z",
        "reason": "Teaches Figma, which you want to learn",
        "viewerState": "none",
        "type": "teach",
        "category": "Design",
        "tags": ["Figma", "UI/UX", "Design Systems"],
        "availability": "Weekday evenings",
        "status": "open"
      }
    ],
    "nextCursor": "eyJhc09mIjoiMjAyNi0xMS0xNFQwOTozMDowMC4wMDBaIiwib2Zmc2V0IjoxMH0",
    "asOf": "2026-11-14T09:30:00.000Z",
    "viewer": {
      "teamCount": 1,
      "skillPendingCount": 0,
      "teamLimitReached": false,
      "skillLimitReached": false
    }
  }
}
```

---

### `GET /api/home/status`
Single polling endpoint returning unread notifications count, active top-priority notice banner, and new matching posts count.

#### Query Parameters
- `since` (optional): ISO timestamp of current view snapshot.
- `type` (optional): Current feed type filter.
- `department` (optional): Current feed department filter.
- `openOnly` (optional): `'true'` or `'false'`.
- `endingSoon` (optional): `'true'` or `'false'`.

#### Response Example
```json
{
  "success": true,
  "data": {
    "unreadCount": 3,
    "notice": {
      "id": "6735a5...",
      "text": "Upcoming session: Figma Tokens with Aarav Sharma starts in 1 hour.",
      "href": "/sessions",
      "kind": "session_reminder_1h"
    },
    "newPostsCount": 2
  }
}
```

---

### `GET /api/home/sessions`
Retrieves up to 3 upcoming confirmed sessions for the authenticated user (sorted soonest first).

#### Response Example
```json
{
  "success": true,
  "data": {
    "sessions": [
      {
        "id": "6735a6...",
        "title": "React Architecture & Code Walkthrough",
        "startAt": "2026-11-14T11:00:00.000Z",
        "endAt": "2026-11-14T12:00:00.000Z",
        "place": "Tech Hub Lounge, Hall B",
        "notes": "Bring laptop with Chrome DevTools installed.",
        "partner": {
          "id": "6735a7...",
          "name": "Diya Patel",
          "department": "Information Science",
          "year": "2nd",
          "avatar": ""
        },
        "role": "teaching"
      }
    ]
  }
}
```

---

### `GET /api/sessions/upcoming`
Retrieves up to 20 upcoming confirmed sessions for the authenticated user for the full `/sessions` page.

#### Response Example
```json
{
  "success": true,
  "data": {
    "sessions": [ ... ]
  }
}
```

---

### `GET /api/home/suggestions`
Retrieves up to 3 smart peer connection recommendations ranked by mutual skill complementarity.

#### Response Example
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "user": {
          "id": "6735a8...",
          "name": "Diya Patel",
          "department": "Information Science",
          "year": "2nd",
          "avatar": ""
        },
        "reason": "Teaches Figma, which you want to learn",
        "sharedSkills": ["Figma"]
      }
    ],
    "emptyReason": null
  }
}
```

---

### `POST /api/home/suggestions/:userId/dismiss`
Dismisses a suggested peer permanently from the viewer's recommendations.

#### Response Example
```json
{
  "success": true,
  "data": {
    "dismissed": true
  }
}
```

---

### `GET /api/users/:id`
Retrieves the sanitized public profile of any registered, active campus user.

#### Response Example
```json
{
  "success": true,
  "data": {
    "profile": {
      "id": "6735a8...",
      "name": "Diya Patel",
      "department": "Information Science",
      "year": "2nd",
      "avatar": "",
      "headline": "UI/UX Designer & Design Systems enthusiast",
      "bio": "Building intuitive web experiences.",
      "skillsITeach": ["Figma", "UI/UX", "CSS"],
      "skillsIWantToLearn": ["React", "TypeScript"],
      "interests": ["Design Systems", "Web Accessibility"],
      "memberSince": "2025-09",
      "email": null,
      "counts": {
        "posts": 3
      }
    }
  }
}
```

---

### `GET /api/notifications`
Retrieves cursor-paginated notifications for the authenticated user.

#### Query Parameters
- `limit` (optional): Integer between 1 and 30 (default 20).
- `cursor` (optional): Base64url-encoded pagination cursor.

#### Response Example
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "6735a9...",
        "type": "session_reminder_24h",
        "text": "Upcoming session: Figma Tokens starts in 24 hours.",
        "href": "/sessions",
        "isRead": false,
        "createdAt": "2026-11-14T08:30:00.000Z"
      }
    ],
    "nextCursor": null
  }
}
```

---

### `POST /api/notifications/read`
Marks notifications as read.

#### Request Body
```json
{ "ids": ["6735a9..."] }
```
or
```json
{ "all": true }
```

#### Response Example
```json
{
  "success": true,
  "data": {
    "unreadCount": 0
  }
}
```

---

### `GET /api/search`
Unified search across active campus people, open team requests, and open skill shares.

#### Query Parameters
- `q`: Search query string (2 to 50 characters).

#### Response Example
```json
{
  "success": true,
  "data": {
    "people": [
      {
        "id": "6735a8...",
        "name": "Diya Patel",
        "department": "Information Science",
        "year": "2nd",
        "avatar": "",
        "skillsITeach": ["Figma", "UI/UX"],
        "skillsIWantToLearn": ["React"],
        "interests": ["Design Systems"]
      }
    ],
    "teams": [
      {
        "id": "6735b1...",
        "title": "EcoTrack: Green Campus Energy Dashboard",
        "eventName": "Designathon 2026",
        "description": "Visualizing real-time hostel metrics.",
        "skills": ["Figma", "React"],
        "teamSize": 3,
        "memberCount": 1,
        "applyBy": "2026-11-17",
        "author": { ... },
        "createdAt": "2026-11-14T07:00:00.000Z"
      }
    ],
    "skills": [
      {
        "id": "6735b2...",
        "title": "Interactive UI Animation with Framer Motion",
        "type": "teach",
        "category": "Design",
        "tags": ["Framer", "Animation"],
        "availability": "Fridays",
        "author": { ... },
        "createdAt": "2026-11-12T10:00:00.000Z"
      }
    ]
  }
}
```

---

## 4. Error Code Reference

| Status | Error Code | Description |
|---|---|---|
| `400` | `INVALID_QUERY` | Unknown query parameter or invalid `q` length |
| `400` | `INVALID_TYPE` | Type not in allowed enum (`all`, `team_request`, `skill_share`) |
| `400` | `INVALID_DEPARTMENT` | Department not in official campus department list |
| `400` | `INVALID_LIMIT` | Limit not within bounds |
| `400` | `INVALID_CURSOR` | Cursor malformed or corrupted |
| `400` | `INVALID_PAYLOAD` | Missing `ids` array or `all: true` in body |
| `400` | `DISMISS_SELF_FORBIDDEN` | Cannot dismiss yourself from recommendations |
| `401` | `AUTH_TOKEN_MISSING` | Authentication token absent from cookie and headers |
| `401` | `AUTH_TOKEN_INVALID` | Token expired, revoked, or signature invalid |
| `404` | `USER_NOT_FOUND` | User does not exist, or account is suspended or unverified |
| `429` | `RATE_LIMIT_EXCEEDED` | Too many requests in time window |
| `500` | `INTERNAL_ERROR` | Unexpected server failure |
