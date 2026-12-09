# Campus Connect — Entity Relationships & Database Split

## 1. Collection Relationships

| Parent Entity | Child Entity | Linking Field | Cardinality | Optionality | Behavior on Delete | Cross-DB | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `users` | `sessions` | `userId` | 1:N | Mandatory | Cascade on user delete + 0s TTL | No | Explicit ref -> User |
| `users` | `skillposts` | `authorId` | 1:N | Mandatory | Cascade on user delete | No | Explicit ref -> User |
| `users` | `skillrequests` | `fromId / toId` | 1:N | Mandatory | Cascade on user delete | No | Explicit refs -> User (requester & author) |
| `skillposts` | `skillrequests` | `postId` | 1:N | Optional (nullable) | Set null; postTitle snapshot kept | No | Explicit ref -> SkillPost |
| `skillrequests` | `skillsessions` | `requestId` | 1:0..1 | Mandatory | Cascade on request delete | No | Explicit unique ref -> SkillRequest |
| `users` | `skillsessions` | `createdBy` | 1:N | Mandatory | Cascade via request/user delete | No | Explicit ref -> User (creator) |
| `users` | `teamposts` | `host_id` | 1:N | Mandatory | Ensure TeamHistory then cascade | No | Explicit ref -> User |
| `teamposts` | `teammembers` | `post_id` | 1:N | Mandatory | Ensure TeamHistory then cascade | No | Explicit ref -> TeamPost |
| `users` | `teammembers` | `user_id` | 1:N | Mandatory | Cascade on user delete | No | Explicit ref -> User; unique (post_id, user_id) |
| `users` | `team_history` | `ownerId / teammateIds[]` | 1:N / M:N | Mandatory (ownerId) | Owner entries deleted on user delete; peer IDs resolve as "Former member" | No | Explicit refs -> User |
| `teamposts` | `team_history` | `postId` | 1:N | Optional | Retained as snapshot (title, eventName, eventDate) | No | Explicit ref -> TeamPost |
| `users` | `posts` | `authorId` | 1:N | Mandatory | Cascade on user delete | No | Explicit ref -> User |
| `users` | `suggestiondismissals` | `user_id / dismissed_user_id` | 1:N | Mandatory | Cascade on user delete + 90d TTL | No | Explicit refs -> User |
| `users` | `notifications` | `user_id / actor_id` | 1:N | Mandatory (user_id) / Optional (actor_id) | Cascade on user delete + 60d TTL | No | Recipient & actor refs |
| `teamposts / skillposts / skillrequests / skillsessions / users` | `notifications` | `ref_type + ref_id` | 1:N (Poly) | Mandatory | 60d TTL | No | Polymorphic target (team_post, skill_post, skill_request, skill_session, profile) |
| `users` | `copilot_conversations` | `ownerId` | 1:N | Mandatory | Cascade on user delete | No | Explicit ref -> User |
| `copilot_conversations` | `copilot_messages` | `conversationId` | 1:N | Mandatory | Cascade on conversation delete | No | Explicit ref -> CopilotConversation (cap 200) |
| `users` | `copilot_messages` | `ownerId` | 1:N | Mandatory | Cascade on user delete | No | Explicit ref -> User |
| `users` | `copilot_proposals` | `ownerId` | 1:N | Mandatory | Cascade on user delete + 7d post-expiry TTL | No | Explicit ref -> User |
| `copilot_conversations` | `copilot_proposals` | `conversationId` | 1:N | Optional | Retained until TTL | No | Explicit ref -> CopilotConversation |
| `users` | `copilot_strikes` | `ownerId` | 1:0..1 | Mandatory | Cascade on user delete + 0s TTL | No | Explicit unique ref -> User |
| `users` | `copilot_usages` | `ownerId` | 1:N | Mandatory | Cascade on user delete + 0s TTL | No | Explicit ref -> User; unique (ownerId, day) |
| `users` | `copilot_suggestion_caches` | `ownerId` | 1:0..1 | Mandatory | Cascade on user delete + 0s TTL | No | Explicit unique ref -> User |
| `users` | `copilot_suggestion_dismissals` | `ownerId` | 1:N | Mandatory | Cascade on user delete + 90d TTL | No | Explicit ref -> User |
| `skillposts / teamposts / users` | `copilot_suggestion_dismissals` | `itemKind + itemId` | 1:N (Poly) | Mandatory | Cascade on target/user delete + 90d TTL | No | Polymorphic itemKind (skill_post, team_post, person) |
| `users` | `agent_config_versions` | `updatedBy` | 1:N | Optional | Logical ref only; never cascaded | Yes (Logical) | Cross-DB logical reference (campus_connect_agent -> campus_connect) |
| `users` | `agent_audit_log` | `adminId` | 1:N | Mandatory | Logical ref only; immutable audit log | Yes (Logical) | Cross-DB logical reference (campus_connect_agent -> campus_connect) |
| `agent_config_versions` | `agent_knowledge_entries` | `version` | 1:N | Mandatory | Versioned together | No | Implicit version key |
| `agent_config_versions` | `agent_chips_and_trends` | `version` | 1:1 | Mandatory | Versioned together | No | Implicit version key (unique) |
| `agent_chips_and_trends` | `agent_audit_log` | `version` | 1:N | Mandatory | Immutable audit history | No | Implicit version key |

## 2. Logical Cross-Database References

- `agent_config_versions.updatedBy` -> `users._id`
- `agent_audit_log.adminId` -> `users._id`

## 3. Two-Database Split (`campus_connect` vs. `campus_connect_agent`)

| Aspect | Main Database (`campus_connect`) | Agent Database (`campus_connect_agent`) |
| --- | --- | --- |
| Owner | End users & application runtime | Admin Copilot governance & `seed:copilot-config` |
| Collections | 19 active collections (`users`, `skill*`, `team*`, `copilot_*`, etc.) | 4 versioned collections (`agent_config_versions`, `agent_knowledge_entries`, `agent_chips_and_trends`, `agent_audit_log`) |
| Who Writes | Authenticated users via Express API & TTL/cleanup jobs | Admins via `/api/copilot/admin/config/*` & seed script |
| Retention | TTL indexes (0s–90d) + `db:cleanup` + user cascades | Indefinite versioned audit history; never touched by user deletes |

