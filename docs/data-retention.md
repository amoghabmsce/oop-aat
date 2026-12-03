# Campus Connect Data Retention & Storage Hygiene

Campus Connect targets the **MongoDB Atlas Free Tier (512 MB shared across all databases)**, including both the primary application database (`MONGO_URI`) and the Copilot agent database (`campus_connect_agent` / `AGENT_MONGO_URI`).

## Collection Retention Table

| Database | Collection | Owner | Purpose | Lifetime / Cap | Mechanism | What Deletion Removes |
| --- | --- | --- | --- | --- | --- | --- |
| `campus_connect` | `users` | User | Accounts and profiles | Indefinite | Manual/admin only | Never auto-purged; `cascadeUserDelete` removes user-owned data |
| `campus_connect` | `sessions` | System | Auth refresh/session tokens | Until `expiresAt` | TTL (`expireAfterSeconds: 0`) | Expired session documents |
| `campus_connect` | `oauthattempts` | System | Short-lived Google OAuth PKCE state | 10 min (`expiresAt`) | TTL (`expireAfterSeconds: 0`) | Expired attempt documents |
| `campus_connect` | `notifications` | User | In-app notifications | 60 days (`created_at`) | TTL (`5184000s`) | Notifications older than 60 days |
| `campus_connect` | `teamposts` | User | Find Teammates posts | 180 days past `event_date` | `npm run db:cleanup --yes` (after `team_history` exists) | Expired post + `teammembers` rows |
| `campus_connect` | `teammembers` | User | Team applications and memberships | 180 days past post `event_date` | `npm run db:cleanup --yes` & cascade delete | Membership rows (after `team_history` exists) |
| `campus_connect` | `team_history` | User | Compact past-teammates record | Kept until user removes | Owner-scoped `DELETE /api/teammates/past/:id` | Single owner's entry only |
| `campus_connect` | `skillposts` | User | Skill Share listings | Kept while active/closed | User delete + `cascadeSkillPostDelete` | Post + related suggestion dismissals (`SkillRequest.postId` nulled) |
| `campus_connect` | `skillrequests` | User | Skill Share requests | `declined`/`cancelled` purged after 90d; **`confirmed` kept** | `npm run db:cleanup --yes` | Old declined/cancelled requests |
| `campus_connect` | `skillsessions` | User | Scheduled skill sessions | `cancelled` or past `endAt` purged after 180d | `npm run db:cleanup --yes` | Old cancelled/past sessions |
| `campus_connect` | `posts` | User | Legacy feed posts | 180 days | `npm run db:cleanup --yes` | Old feed posts |
| `campus_connect` | `suggestiondismissals` | User | Home peer-suggestion dismissals | 90 days (`created_at`) | TTL (`7776000s`) + user cascade | Old dismissals |
| `campus_connect` | `copilot_conversations` | User | Copilot chat threads | Kept until user deletes | User delete (`DELETE /api/copilot/conversations/:id`) | Thread + its `copilot_messages` |
| `campus_connect` | `copilot_messages` | User | Copilot chat messages (IDs only) | Kept until user deletes; max 200 msgs/conv, 600 chars/msg | Write-time cap + conversation delete | Excess oldest or deleted messages |
| `campus_connect` | `copilot_proposals` | User | Confirm-before-write profile proposals | 7 days after `expiresAt` | TTL (`604800s`) | Old proposal documents |
| `campus_connect` | `copilot_strikes` | System | Abuse/probe strike windows | 24h (`expiresAt`) | TTL (`expireAfterSeconds: 0`) | Decayed strike records |
| `campus_connect` | `copilot_usages` | System | Daily Copilot quota counters | `expiresAt` (48h–35d) | TTL (`expireAfterSeconds: 0`) | Expired quota counters |
| `campus_connect` | `copilot_suggestion_caches` | System | Cached suggestion ID refs | 6h (`expiresAt`) | TTL (`expireAfterSeconds: 0`) | Expired cache entries |
| `campus_connect` | `copilot_suggestion_dismissals` | User | Dismissed Copilot suggestions | 90 days (`createdAt`) + target cascade | TTL (`7776000s`) + cascade delete | Old or orphaned dismissals |
| `campus_connect_agent` | `agent_*` (4 collections) | Agent | Versioned agent config, knowledge, chips, audit | Indefinite | Admin/seed only | Never touched by user deletes or `db:cleanup` |

## How Past Teammates Are Preserved

1. **Formed-team rule:** A team is "formed" when it has at least one admitted non-host member (`TeamMember` with `status: 'member'` and `user_id != post.host_id`). Empty posts leave no history.
2. **Invariant:** No `TeamMember` or `TeamPost` is ever deleted (by host delete, cascade, or `db:cleanup`) before `team_history` records exist for the host and all admitted members.
3. **Lazy & idempotent creation:** Created on-demand when a user loads `/sessions` (`GET /api/teammates/past`), before `deletePost`, and before `db:cleanup` purges expired posts.
4. **Privacy:** `team_history` stores `teammateIds[]` only and resolves them live to public fields (`id`, `name`, `department`, `year`, `avatar`). Deleted or inactive accounts resolve to `"Former member"` with no other data.

## Running Audit and Cleanup Safely

1. **Read-only audit (counts & sizes only):**
   ```bash
   npm run db:audit
   ```
2. **Dry-run cleanup (default — deletes nothing):**
   ```bash
   npm run db:cleanup
   ```
3. **Take a backup before applying any cleanup:**
   ```bash
   mongodump --uri="$MONGO_URI" --out=./backup-$(date +%Y%m%d)
   ```
4. **Apply cleanup (only after verifying dry-run output and backup):**
   ```bash
   npm run db:cleanup -- --yes
   ```

## Atlas 512 MB Free-Tier Projection (Estimate)

With TTLs active, compact ID-reference storage in `copilot_messages` and `copilot_suggestion_caches`, `team_history` compaction (~300 B/team/user including index), and a 200-message-per-conversation cap:
- **500 active users (12 mo):** ~28 MB (well within 512 MB)
- **2,000 active users (12 mo):** ~115 MB (well within 512 MB)
- **10,000 active users (12 mo):** ~500–575 MB (`copilot_messages` and `users` + indexes dominate; consider archiving or lowering per-conversation cap if approaching 512 MB)
