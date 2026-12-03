# Campus Copilot Data Layout

Campus Copilot separates **agent configuration** from **user-linked data** across two MongoDB databases on the same server (sharing the Mongoose connection pool via `useDb(..., { useCache: true })`, or overridden via `AGENT_MONGO_URI`).

## Two-Database Split Overview

```text
+-----------------------------------------------------------------------+
|                       MongoDB Server / Cluster                        |
+-----------------------------------+-----------------------------------+
|  DB: campus_connect_agent         |  DB: campus_connect               |
|  (AGENT_MONGO_URI optional)       |  (MONGO_URI)                      |
|  Registry: server/src/models/     |  Registry: default mongoose       |
|            agent/*                |            connection             |
+-----------------------------------+-----------------------------------+
|  - agent_config_versions          |  Copilot User Data (copilot_*):   |
|  - agent_knowledge_entries        |  - copilot_conversations          |
|  - agent_chips_and_trends         |  - copilot_messages               |
|  - agent_audit_log                |  - copilot_proposals              |
|                                   |  - copilot_strikes                |
|  Write: admin routes + seed only  |  - copilot_usages                 |
|  Read (user routes): cached       |  - copilot_suggestion_caches      |
|    published config accessor only |  - copilot_suggestion_dismissals  |
|                                   |                                   |
|  NEVER touched by user deletes    |  Other App Collections:           |
|  or "Clear all history".          |  - suggestiondismissals (Home)    |
|                                   |  - users, sessions, posts, etc.   |
+-----------------------------------+-----------------------------------+
```

## Collections Reference

| Database               | Collection                      | Owner     | Purpose                                                                                            | Who May Write                                            | Key Fields & Indexes                                                                                             | Retention                                              |
| ---------------------- | ------------------------------- | --------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `campus_connect_agent` | `agent_config_versions`         | Agent     | Versioned persona, task/scope, and answer-style rules (`draft` \| `published` \| `archived`)       | Admin routes (`role === 'admin'`), `seed:copilot-config` | `version` (unique), `status` (partial unique where `published`), `{ status: 1, version: -1 }`                    | Retained indefinitely (version history)                |
| `campus_connect_agent` | `agent_knowledge_entries`       | Agent     | Version-scoped FAQ, greeting, feature, and coming-soon entries                                     | Admin routes, `seed:copilot-config`                      | `{ version: 1, entryId: 1 }` (unique), `{ version: 1, enabled: 1, order: 1 }`                                    | Retained per version                                   |
| `campus_connect_agent` | `agent_chips_and_trends`        | Agent     | Version-scoped starter chips, trending topics, featured items, suggestion weights                  | Admin routes, `seed:copilot-config`                      | `version` (unique)                                                                                               | Retained per version                                   |
| `campus_connect_agent` | `agent_audit_log`               | Agent     | Append-only audit log of admin config actions (`seed`, `draft_save`, `publish`, `rollback`)        | Admin routes, `seed:copilot-config`                      | `adminId`, `action`, `version`, `{ createdAt: -1 }`, `{ version: 1, createdAt: -1 }`                             | Retained indefinitely; never stores user messages      |
| `campus_connect`       | `copilot_conversations`         | User      | Owner-scoped chat threads                                                                          | Signed-in owner (`ownerId`)                              | `{ ownerId: 1, pinned: -1, updatedAt: -1, _id: -1 }`, `{ ownerId: 1, lastMessageAt: -1 }`, text index on `title` | Kept until user deletes                                |
| `campus_connect`       | `copilot_messages`              | User      | Chat turns linked to a conversation and owner (ID refs only, max 600 chars)                        | Signed-in owner (`ownerId`)                              | `{ conversationId: 1, createdAt: 1 }`, `{ ownerId: 1, conversationId: 1 }`                                       | Kept until user deletes (capped at 200 msgs/conv)    |
| `campus_connect`       | `copilot_proposals`             | User      | Confirm-before-write profile update proposals (`pending` \| `applied` \| `cancelled` \| `expired`) | Copilot tool (`ownerId`) + owner confirm/cancel          | `{ ownerId: 1, status: 1, expiresAt: 1 }`, TTL `{ expiresAt: 1 }` (`expireAfterSeconds: 604800`, 7d post-expiry) | Auto-expires 7d after `expiresAt`                    |
| `campus_connect`       | `copilot_strikes`               | User      | Abuse/probe strike counts and cooldown lockouts                                                    | Server strike middleware (`ownerId`)                     | `ownerId` (unique), TTL `{ expiresAt: 1 }` (`expireAfterSeconds: 0`, 24h decay)                                  | Auto-decays after 24h                                  |
| `campus_connect`       | `copilot_usages`                | User      | Daily model chat and suggestion refresh counters                                                   | Server quota/suggestion service (`ownerId`)              | `{ ownerId: 1, day: 1 }` (unique), TTL `{ expiresAt: 1 }` (`expireAfterSeconds: 0`, 48h)                         | Auto-expires after 48h                                 |
| `campus_connect`       | `copilot_suggestion_caches`     | User      | Cached "For you" suggestion ID refs (`kind`, `id`, `reason`) hydrated on read                      | Server suggestion service (`ownerId`)                    | `ownerId` (unique), TTL `{ expiresAt: 1 }` (`expireAfterSeconds: 0`, 6h)                                         | Auto-expires after 6h                                  |
| `campus_connect`       | `copilot_suggestion_dismissals` | User      | Dismissed "For you" items per user                                                                 | Signed-in owner (`ownerId`)                              | `{ ownerId: 1, itemKind: 1, itemId: 1 }` (unique), TTL `{ createdAt: 1 }` (`expireAfterSeconds: 7776000`, 90d)   | Auto-expires after 90d + target cascade              |
| `campus_connect`       | `suggestiondismissals`          | Home Feed | Home page peer-suggestion dismissals (`user_id`); **not Copilot**                                  | Home controller (`homeController.js`)                    | `user_id`                                                                                                        | Managed by Home feature                                |

## What Deleting User History Touches (and Does Not Touch)

- **`DELETE /api/copilot/conversations/:id`**: Deletes only that single `copilot_conversations` document (`_id` + `ownerId`) and its matching `copilot_messages` (`conversationId` + `ownerId`). Other users' data, `copilot_strikes`, `copilot_usages`, and `campus_connect_agent` are untouched.
- **`DELETE /api/copilot/conversations` ("Clear all history")**: Deletes only `copilot_conversations` and `copilot_messages` matching `ownerId: req.user.id`. It **never** touches other users' documents, **never** resets `copilot_strikes` or `copilot_usages` (preventing quota/cooldown bypass), and **cannot** reach `campus_connect_agent` because user-facing routes have no agent DB models in their model registry.

## Locked Rules (Code Only, Never Database)

Safety rules, the tool allowlist (`search_skill_posts`, `search_team_posts`, `search_people`, `propose_profile_update`), output guard, deterministic probe/injection handling, strike policy, write permissions, and the never-reveal-internals rule live exclusively in `server/src/services/copilot/prompts.js` and `guard.js`. Database config text is treated as data only and cannot override locked rules.
