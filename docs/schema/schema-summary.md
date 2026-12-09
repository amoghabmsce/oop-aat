# Campus Connect — Schema Summary

| Collection | Database | Module | Fields | Indexes | Chen ER Figure | Schema Figure | Primary Relationships |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `users` | `campus_connect` | Users & Auth | 28 | 4 | Fig. 2, 3 | Fig. 12, 13 | Root user entity |
| `sessions` | `campus_connect` | Users & Auth | 7 | 2 | Fig. 2 | Fig. 13 | → `users` (`userId`) |
| `oauthattempts` | `campus_connect` | Users & Auth | 4 | 1 | Fig. 2 | Fig. 13 | Standalone pre-login TTL |
| `skillposts` | `campus_connect` | Skill Share | 12 | 6 | Fig. 4 | Fig. 14 | → `users` (`authorId`) |
| `skillrequests` | `campus_connect` | Skill Share | 9 | 7 | Fig. 4 | Fig. 14 | → `users` (`fromId / toId`), → `skillposts` (`postId`) |
| `skillsessions` | `campus_connect` | Skill Share | 11 | 4 | Fig. 4 | Fig. 14 | → `skillrequests` (`requestId`), → `users` (`createdBy`) |
| `teamposts` | `campus_connect` | Find Teammates | 26 | 6 | Fig. 5, 6 | Fig. 15, 16 | → `users` (`host_id`) |
| `teammembers` | `campus_connect` | Find Teammates | 5 | 4 | Fig. 5 | Fig. 16 | → `teamposts` (`post_id`), → `users` (`user_id`) |
| `team_history` | `campus_connect` | Find Teammates | 8 | 2 | Fig. 5 | Fig. 16 | → `users` (`ownerId / teammateIds[]`), → `teamposts` (`postId`) |
| `posts` | `campus_connect` | Home Feed | 6 | 0 | Fig. 7 | Fig. 17 | → `users` (`authorId`) |
| `suggestiondismissals` | `campus_connect` | Home Feed | 4 | 4 | Fig. 7 | Fig. 17 | → `users` (`user_id / dismissed_user_id`) |
| `notifications` | `campus_connect` | Notifications | 12 | 5 | Fig. 7 | Fig. 17 | → `users` (`user_id / actor_id`), → `teamposts / skillposts / skillrequests / skillsessions / users` (`ref_type + ref_id`) |
| `copilot_conversations` | `campus_connect` | Campus Copilot (User) | 9 | 3 | Fig. 8 | Fig. 18 | → `users` (`ownerId`) |
| `copilot_messages` | `campus_connect` | Campus Copilot (User) | 9 | 2 | Fig. 8 | Fig. 18 | → `copilot_conversations` (`conversationId`), → `users` (`ownerId`) |
| `copilot_proposals` | `campus_connect` | Campus Copilot (User) | 11 | 2 | Fig. 8 | Fig. 18 | → `users` (`ownerId`), → `copilot_conversations` (`conversationId`) |
| `copilot_strikes` | `campus_connect` | Campus Copilot (User) | 11 | 2 | Fig. 9 | Fig. 19 | → `users` (`ownerId`) |
| `copilot_usages` | `campus_connect` | Campus Copilot (User) | 8 | 2 | Fig. 9 | Fig. 19 | → `users` (`ownerId`) |
| `copilot_suggestion_caches` | `campus_connect` | Campus Copilot (User) | 6 | 2 | Fig. 9 | Fig. 19 | → `users` (`ownerId`) |
| `copilot_suggestion_dismissals` | `campus_connect` | Campus Copilot (User) | 5 | 2 | Fig. 9 | Fig. 19 | → `users` (`ownerId`), → `skillposts / teamposts / users` (`itemKind + itemId`) |
| `agent_config_versions` | `campus_connect_agent` | Copilot Agent DB | 10 | 3 | Fig. 10 | Fig. 20 | → `users` (`updatedBy`) |
| `agent_knowledge_entries` | `campus_connect_agent` | Copilot Agent DB | 11 | 2 | Fig. 10 | Fig. 20 | → `agent_config_versions` (`version`) |
| `agent_chips_and_trends` | `campus_connect_agent` | Copilot Agent DB | 11 | 1 | Fig. 10 | Fig. 20 | → `agent_config_versions` (`version`) |
| `agent_audit_log` | `campus_connect_agent` | Copilot Agent DB | 6 | 2 | Fig. 10 | Fig. 20 | → `users` (`adminId`), → `agent_chips_and_trends` (`version`) |
