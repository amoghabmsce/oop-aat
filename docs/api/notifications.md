# Notifications API Contract

All `/api/notifications` endpoints require `authenticate` (httpOnly cookie or Bearer token) and are rate-limited (`100` requests per `15` minutes). Every query is strictly scoped to `req.user.id`; accessing or modifying another user's notification ID returns `404 NOT_FOUND`.

## Type-to-Priority & Tone Map (Server-Only)

Clients cannot set `priority` or `tone`. The server computes both from `type`:

| Event Type              | Priority    | Tone            |
| ----------------------- | ----------- | --------------- |
| `request_received`      | `important` | `action-needed` |
| `join_request_received` | `important` | `action-needed` |
| `request_declined`      | `important` | `negative`      |
| `join_request_declined` | `important` | `negative`      |
| `member_removed`        | `important` | `negative`      |
| `connection_cancelled`  | `important` | `negative`      |
| `session_cancelled`     | `important` | `negative`      |
| `post_deleted`          | `important` | `negative`      |
| `request_confirmed`     | `normal`    | `positive`      |
| `join_request_accepted` | `normal`    | `positive`      |
| `session_set_up`        | `normal`    | `positive`      |
| `team_full`             | `normal`    | `info`          |
| `request_cancelled`     | `normal`    | `info`          |
| `member_left`           | `normal`    | `info`          |

## Endpoints

### `GET /api/notifications`

Query params:

- `limit`: integer `1..20` (default `10`)
- `filter`: `all` | `unread` | `important` (default `all`)
- `cursor`: optional base64url pagination cursor

Response `200 OK`:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "6748...",
        "recipientId": "6740...",
        "type": "request_received",
        "priority": "important",
        "tone": "action-needed",
        "text": "Aarav sent a skill connection request for React Mentoring",
        "href": "/skills/mine?tab=requests",
        "target": { "kind": "skill_request", "id": "6748..." },
        "actor": { "id": "6741...", "name": "Aarav", "avatarUrl": "" },
        "createdAt": "2026-11-28T10:00:00.000Z",
        "readAt": null,
        "read": false
      }
    ],
    "nextCursor": null
  }
}
```

### `GET /api/notifications/unread-count`

Response `200 OK`:

```json
{
  "success": true,
  "data": { "count": 3, "importantCount": 2 }
}
```

### `PATCH /api/notifications/:id/read`

Marks a single owned notification as read (`404 NOT_FOUND` if missing or owned by another user).

### `PATCH /api/notifications/read-all`

Idempotently marks all unread notifications for the signed-in user as read.

### `DELETE /api/notifications/:id`

Deletes a single owned notification (`404 NOT_FOUND` if missing or owned by another user).

## Error Codes

- `400 INVALID_ID`, `400 INVALID_LIMIT`, `400 INVALID_FILTER`, `400 INVALID_CURSOR`
- `401 AUTH_REQUIRED` / `401 AUTH_TOKEN_EXPIRED`
- `404 NOT_FOUND`
- `429 POST_RATE_LIMITED`
