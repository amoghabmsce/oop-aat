# Campus Connect Search API

All search endpoints require authentication (`authenticate`) and are rate limited (`searchRateLimiter`: 100 requests per 15 minutes).

## `GET /api/search`

Searches active Campus Connect users, Skill Share posts, and non-draft Team posts.

### Query Parameters
- `q` (required, string): 2–50 characters after trimming, stripping leading `@`, and collapsing whitespace. Regex special characters are escaped.
- `type` (optional): `all` (default) | `people` | `posts`.
- `kind` (optional): `all` (default) | `skills` | `teams` (applies when `type` is `all` or `posts`).
- `openOnly` (optional): `true` | `false` (default `false`).
- `limit` (optional): integer `1–20` (default `10`). For `type=all`, returns up to 5 people and 5 posts with `hasMorePeople` / `hasMorePosts`.
- `cursor` (optional): pagination cursor (`nextCursor` from previous page, for `type=people` or `type=posts`).

### Matching & Privacy Rules
- **People:** Matches `username` (exact first, then prefix) and `name` (word-prefix) on active users only. Never matches on `email` or `phone`. Returns public fields only (`id`, `name`, `username`, `department`, `year`, `avatar`, `headline`).
- **Posts:** Matches Skill Share `title` and Team post `title` or `event_name`. Orders open posts first, then closed/full/expired, newest first.

### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "people": [],
    "posts": [],
    "teams": [],
    "skills": [],
    "hasMorePeople": false,
    "hasMorePosts": false,
    "nextCursor": null
  }
}
```

### Error Codes
- `400 INVALID_QUERY` / `INVALID_TYPE` / `INVALID_KIND` / `INVALID_OPEN_ONLY` / `INVALID_LIMIT` / `INVALID_CURSOR`
- `401 AUTH_TOKEN_MISSING` / `AUTH_TOKEN_EXPIRED`
- `429 SEARCH_RATE_LIMITED`

## `GET /api/search/suggestions`

Returns discovery recommendations for the empty Search page state: up to 6 active people (excluding the viewer, ranked by same department/year with a fixed `reason`), 4 open Skill Share posts, and 4 open Team posts.

### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "people": [],
    "skills": [],
    "teams": []
  }
}
```
