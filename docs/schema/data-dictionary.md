# Campus Connect — Database Data Dictionary

Generated deterministically from the Mongoose 8 schema definitions in `server/src/models/`.

## Module: Users & Auth

**Module Business Rules:** Roles (`student`, `faculty`, `admin`) are assigned strictly server-side (`admin` via `ADMIN_EMAILS`). Passwords are hashed with bcryptjs; `password` and `avatarKey` are `select: false` and omitted from public API projections. Campus Connect IDs (`username`) are 3–20 chars lowercase, unique case-insensitively, and changeable once every 30 days.

### Collection: `users` (Model: `User`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 2, 3 (Chen ER) · Fig. 12, 13 (Schema)
- **Purpose:** Stores campus user accounts, authentication credentials, role, Campus Connect ID, and profile attributes.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `availabilityStatus` | Enum | No | "" | Enum: Open to collaborate, Looking for a team, Busy | — | — |
| `avatar` | String | No | "" | — | — | — |
| `avatarKey` | String | No | "" | Hidden (select: false) | — | Hidden (`select: false`) |
| `avatarUrl` | String | No | "" | — | — | — |
| `bio` | String | No | "" | maxLen: 300 | — | — |
| `cover` | Enum | No | atlas | Enum: atlas, garden, sky | — | — |
| `department` | String | No | "" | trim | — | — |
| `email` | String | Yes | — | Unique; lowercase; trim | — | Never exposed in public APIs |
| `emailVerified` | Boolean | No | false | — | — | — |
| `googleId` | String | No | — | Unique | — | Never exposed in public APIs |
| `gradYear` | Number | No | null | — | — | — |
| `headline` | String | No | "" | maxLen: 80 | — | — |
| `interests` | Array of String | No | [] | — | — | — |
| `location` | String | No | "" | maxLen: 60 | — | — |
| `name` | String | Yes | — | minLen: 2; maxLen: 60; trim | — | — |
| `nameLower` | String | No | "" | — | — | — |
| `password` | String | Conditional | — | minLen: 6; Hidden (select: false) | — | Hidden (`select: false`) |
| `pronouns` | Enum | No | "" | Enum: she/her, he/him, they/them, Other, Prefer not to say | — | — |
| `role` | Enum | No | student | Enum: student, faculty, admin | — | Never exposed in public APIs |
| `skillsITeach` | Array of String | No | — | — | — | — |
| `skillsIWantToLearn` | Array of String | No | — | — | — | — |
| `status` | Enum | No | active | Enum: active, suspended | — | Never exposed in public APIs |
| `username` | String | No | — | lowercase; trim | — | — |
| `usernameChangedAt` | Date | No | null | — | — | — |
| `yearOfStudy` | Enum | No | "" | Enum: 1st, 2nd, 3rd, 4th, Postgraduate | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `email: 1` | Single | Yes | — |
| `googleId: 1` | Sparse | Yes | — |
| `nameLower: 1` | Single | No | — |
| `username: 1` | Partial | Yes | — |

### Collection: `sessions` (Model: `Session`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 2 (Chen ER) · Fig. 13 (Schema)
- **Purpose:** Stores active refresh/session records with automatic TTL expiry.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | String | Yes (PK) | — | — | — | — |
| `expiresAt` | Date | Yes | — | — | — | — |
| `remember` | Boolean | No | false | — | — | — |
| `role` | Enum | Yes | — | Enum: student, faculty, admin | — | — |
| `userId` | ObjectId | Yes | — | — | User | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `expiresAt: 1` | TTL | No | 0s |
| `userId: 1` | Single | No | — |

### Collection: `oauthattempts` (Model: `OAuthAttempt`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 2 (Chen ER) · Fig. 13 (Schema)
- **Purpose:** Stores short-lived Google OAuth 2.0 PKCE state tokens with 10-minute TTL expiry.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | String | Yes (PK) | — | — | — | — |
| `bootId` | String | Yes | — | — | — | — |
| `consumedAt` | Date | No | null | — | — | — |
| `expiresAt` | Date | Yes | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `expiresAt: 1` | TTL | No | 0s |

## Module: Skill Share

**Module Business Rules:** Authors cannot request connections on their own posts (`403 FORBIDDEN`). Users are capped at 5 `pending` outgoing requests (`429 LIMIT`). Scheduling a session runs a non-blocking overlap check returning `conflict: true` if overlapping another upcoming session. Deleting a post removes suggestion dismissals while keeping `SkillRequest.postTitle` snapshots.

### Collection: `skillposts` (Model: `SkillPost`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 4 (Chen ER) · Fig. 14 (Schema)
- **Purpose:** Stores peer teaching and learning Skill Share listings.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `authorId` | ObjectId | Yes | — | — | User | — |
| `availability` | String | No | "" | maxLen: 100; trim | — | — |
| `category` | Enum | Yes | — | Enum: Programming, Design, Languages, Music, Academics, Career, Sports, Other | — | — |
| `description` | String | Yes | — | maxLen: 500; trim | — | — |
| `status` | Enum | No | open | Enum: open, closed | — | — |
| `tags` | Array of String | No | [] | — | — | — |
| `title` | String | Yes | — | maxLen: 80; trim | — | — |
| `titleLower` | String | No | "" | — | — | — |
| `type` | Enum | Yes | — | Enum: teach, learn | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `authorId: 1` | Single | No | — |
| `authorId: 1, createdAt: -1` | Compound | No | — |
| `category: 1` | Single | No | — |
| `status: 1` | Single | No | — |
| `status: 1, createdAt: -1` | Compound | No | — |
| `titleLower: 1, status: 1, createdAt: -1` | Compound | No | — |

### Collection: `skillrequests` (Model: `SkillRequest`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 4 (Chen ER) · Fig. 14 (Schema)
- **Purpose:** Tracks connection requests between learners/teachers and post authors.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `fromId` | ObjectId | Yes | — | — | User | — |
| `message` | String | No | "" | maxLen: 100; trim | — | — |
| `postId` | ObjectId | No | null | — | SkillPost | — |
| `postTitle` | String | Yes | — | maxLen: 80; trim | — | — |
| `status` | Enum | No | pending | Enum: pending, confirmed, declined, cancelled | — | — |
| `toId` | ObjectId | Yes | — | — | User | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `fromId: 1` | Single | No | — |
| `fromId: 1, status: 1` | Compound | No | — |
| `postId: 1` | Single | No | — |
| `postId: 1, fromId: 1` | Sparse | No | — |
| `status: 1` | Single | No | — |
| `toId: 1` | Single | No | — |
| `toId: 1, status: 1` | Compound | No | — |

### Collection: `skillsessions` (Model: `SkillSession`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 4 (Chen ER) · Fig. 14 (Schema)
- **Purpose:** Stores scheduled peer learning sessions linked 1:1 to confirmed SkillRequests.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | Virtual `completed` derived from `endAt` |
| `createdBy` | ObjectId | Yes | — | — | User | — |
| `endAt` | Date | Yes | — | — | — | — |
| `notes` | String | No | "" | maxLen: 200; trim | — | — |
| `place` | String | Yes | — | maxLen: 80; trim | — | — |
| `requestId` | ObjectId | Yes | — | Unique | SkillRequest | — |
| `startAt` | Date | Yes | — | — | — | — |
| `status` | Enum | No | upcoming | Enum: upcoming, cancelled | — | — |
| `title` | String | Yes | — | maxLen: 60; trim | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `endAt: 1` | Single | No | — |
| `requestId: 1` | Single | Yes | — |
| `startAt: 1` | Single | No | — |
| `status: 1` | Single | No | — |

## Module: Find Teammates

**Module Business Rules:** Hosts cannot apply to their own posts (`403 FORBIDDEN`). Non-host active team memberships are capped at 3 per user (`LIMIT` / `APPLICANT_LIMIT`). Applicant admission runs inside a MongoDB transaction (`session`) verifying `member_count < team_size` before updating `TeamMember`. Declined applicants are permanently blocked from re-applying. `TeamHistory` is written before any `TeamPost`/`TeamMember` deletion.

### Collection: `teamposts` (Model: `TeamPost`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 5, 6 (Chen ER) · Fig. 15, 16 (Schema)
- **Purpose:** Stores hackathon, project, competition, and study-group team recruitment listings.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `apply_by` | String | Yes | "" | — | — | — |
| `category` | Enum | Yes | project | Enum: project, hackathon, competition, study_group | — | — |
| `description` | String | Yes | "" | maxLen: 500; trim | — | — |
| `event_date` | String | Yes | "" | — | — | — |
| `event_location` | String | Yes | "" | maxLen: 80; trim | — | — |
| `event_mode` | Enum | Yes | campus | Enum: campus, online, hybrid | — | — |
| `event_mode_note` | String | No | "" | maxLen: 60; trim | — | — |
| `event_name` | String | Yes | "" | maxLen: 80; trim | — | — |
| `eventNameLower` | String | No | "" | — | — | — |
| `host_id` | ObjectId | Yes | — | — | User | — |
| `host_role` | String | No | "" | maxLen: 24; trim | — | — |
| `next_milestone` | String | No | "" | maxLen: 300; trim | — | — |
| `perks_note` | String | No | "" | maxLen: 200; trim | — | — |
| `prize_pool` | String | No | "" | maxLen: 40; trim | — | — |
| `progress_so_far` | String | No | "" | maxLen: 300; trim | — | — |
| `project_link` | String | No | "" | trim | — | — |
| `roles` | Array of Embedded object | No | [] | — | — | — |
| `skills` | Array of String | No | [] | — | — | — |
| `status` | Enum | No | open | Enum: open, closed, draft | — | — |
| `tagline` | String | No | "" | maxLen: 100; trim | — | — |
| `team_size` | Number | Yes | 4 | min: 2; max: 10 | — | — |
| `title` | String | Yes | Untitled Draft | maxLen: 80; trim | — | — |
| `titleLower` | String | No | "" | — | — | — |
| `created_at` | Date | No | — | — | — | — |
| `updated_at` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `category: 1, created_at: -1` | Compound | No | — |
| `eventNameLower: 1` | Single | No | — |
| `host_id: 1` | Single | No | — |
| `host_id: 1, created_at: -1` | Compound | No | — |
| `status: 1, created_at: -1` | Compound | No | — |
| `titleLower: 1` | Single | No | — |

### Collection: `teammembers` (Model: `TeamMember`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 5 (Chen ER) · Fig. 16 (Schema)
- **Purpose:** Junction collection tracking pending applications, admitted members, and declined users per team.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `post_id` | ObjectId | Yes | — | — | TeamPost | — |
| `status` | Enum | Yes | — | Enum: pending, member, declined | — | — |
| `user_id` | ObjectId | Yes | — | — | User | — |
| `created_at` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `post_id: 1` | Single | No | — |
| `post_id: 1, user_id: 1` | Compound | Yes | — |
| `user_id: 1` | Single | No | — |
| `user_id: 1, status: 1` | Compound | No | — |

### Collection: `team_history` (Model: `TeamHistory`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 5 (Chen ER) · Fig. 16 (Schema)
- **Purpose:** Preserves compact Past Teammates records for formed teams even after posts expire or are deleted.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `eventDate` | String | Yes | — | — | — | — |
| `eventName` | String | Yes | — | maxLen: 80; trim | — | — |
| `ownerId` | ObjectId | Yes | — | — | User | — |
| `postId` | ObjectId | No | null | — | TeamPost | — |
| `teammateIds` | Array of ObjectId | No | [] | — | User | — |
| `title` | String | Yes | — | maxLen: 80; trim | — | — |
| `createdAt` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `ownerId: 1, eventDate: -1, _id: -1` | Compound | No | — |
| `ownerId: 1, postId: 1` | Partial | Yes | — |

## Module: Home Feed

**Module Business Rules:** Feed queries validate `type` and cap `limit` at 20 using stable descending cursor pagination. Dismissed peer suggestions are excluded for 90 days via TTL.

### Collection: `posts` (Model: `Post`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 7 (Chen ER) · Fig. 17 (Schema)
- **Purpose:** Stores quick campus requirement/collaboration posts displayed on the Home feed.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `authorId` | ObjectId | Yes | — | — | User | — |
| `description` | String | Yes | — | maxLen: 1000; trim | — | — |
| `type` | Enum | Yes | — | Enum: team_request, skill_share | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

- Default `_id` primary index only.

### Collection: `suggestiondismissals` (Model: `SuggestionDismissal`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 7 (Chen ER) · Fig. 17 (Schema)
- **Purpose:** Tracks dismissed Home peer suggestions with 90-day TTL expiry.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `dismissed_user_id` | ObjectId | Yes | — | — | User | — |
| `user_id` | ObjectId | Yes | — | — | User | — |
| `created_at` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `created_at: 1` | TTL | No | 7776000s |
| `dismissed_user_id: 1` | Single | No | — |
| `user_id: 1` | Single | No | — |
| `user_id: 1, dismissed_user_id: 1` | Compound | Yes | — |

## Module: Notifications

**Module Business Rules:** Deduplication is enforced per `(user_id, dedupe_key)` partial unique index. All notifications auto-expire after 60 days (`5184000s` TTL).

### Collection: `notifications` (Model: `Notification`)

- **Database:** `campus_connect`
- **Collection Naming:** Mongoose auto-pluralized
- **Figures:** Fig. 7 (Chen ER) · Fig. 17 (Schema)
- **Purpose:** Stores prioritized in-app notifications (important vs. normal) with 60-day TTL expiry.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `actor_id` | ObjectId | No | null | — | User | — |
| `dedupe_key` | String | No | null | — | — | — |
| `payload` | Embedded object | No | Dynamic | — | — | — |
| `priority` | Enum | No | normal | Enum: important, normal | — | — |
| `read_at` | Date | No | null | — | — | — |
| `ref_id` | ObjectId | Yes | — | — | Logical ref | — |
| `ref_type` | Enum | Yes | — | Enum: team_post, skill_post, skill_request, skill_session, profile | — | — |
| `tone` | Enum | No | info | Enum: action-needed, positive, negative, info | — | — |
| `type` | String | Yes | — | — | — | — |
| `user_id` | ObjectId | Yes | — | — | User | — |
| `created_at` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `created_at: 1` | TTL | No | 5184000s |
| `user_id: 1, created_at: -1, _id: -1` | Compound | No | — |
| `user_id: 1, dedupe_key: 1` | Partial | Yes | — |
| `user_id: 1, priority: 1, read_at: 1, created_at: -1` | Compound | No | — |
| `user_id: 1, read_at: 1, created_at: -1` | Compound | No | — |

## Module: Campus Copilot (User)

**Module Business Rules:** Conversations are owner-isolated (`404 NOT_FOUND` for non-owners). Messages cap at 200 per thread and 600 chars text. Three prompt-injection strikes within 15 minutes trigger a 10-minute lockout doubling up to 1 hour. Profile proposals expire in 15 minutes and require explicit owner confirmation before writing to `User`.

### Collection: `copilot_conversations` (Model: `CopilotConversation`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 8 (Chen ER) · Fig. 18 (Schema)
- **Purpose:** Stores user-owned Copilot chat threads with pin state and category metadata.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `category` | Enum | No | general | Enum: general, team, tutoring, people | — | — |
| `lastMessageAt` | Date | No | Date.now | — | — | — |
| `messageCount` | Number | No | 0 | min: 0 | — | — |
| `ownerId` | ObjectId | Yes | — | — | User | — |
| `pinned` | Boolean | No | false | — | — | — |
| `title` | String | Yes | — | maxLen: 60; trim | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `ownerId: 1, lastMessageAt: -1` | Compound | No | — |
| `ownerId: 1, pinned: -1, updatedAt: -1, _id: -1` | Compound | No | — |
| `title: text` | Text | No | — |

### Collection: `copilot_messages` (Model: `CopilotMessage`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 8 (Chen ER) · Fig. 18 (Schema)
- **Purpose:** Stores compact Copilot conversation turns (up to 600 chars text and ID references, max 200 per thread).

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `conversationId` | ObjectId | Yes | — | — | CopilotConversation | — |
| `items` | Array of Embedded object | No | [] | — | — | — |
| `ownerId` | ObjectId | Yes | — | — | User | — |
| `refineChips` | Array of String | No | [] | — | — | — |
| `role` | Enum | Yes | — | Enum: user, assistant | — | — |
| `text` | String | Yes | — | maxLen: 600; trim | — | — |
| `type` | Enum | No | normal | Enum: normal, answer, results, profile_proposal, refusal, fallback, cooldown | — | — |
| `createdAt` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `conversationId: 1, createdAt: 1` | Compound | No | — |
| `ownerId: 1, conversationId: 1` | Compound | No | — |

### Collection: `copilot_proposals` (Model: `CopilotProfileProposal`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 8 (Chen ER) · Fig. 18 (Schema)
- **Purpose:** Stores pending confirm-before-write profile update patches proposed by Copilot.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `after` | Embedded object | Yes | — | — | — | — |
| `before` | Embedded object | Yes | — | — | — | — |
| `conversationId` | ObjectId | No | null | — | CopilotConversation | — |
| `createdFrom` | String | Yes | — | maxLen: 300; trim | — | — |
| `expiresAt` | Date | Yes | — | — | — | — |
| `ownerId` | ObjectId | Yes | — | — | User | — |
| `profileUpdatedAt` | Date | No | null | — | — | — |
| `status` | Enum | No | pending | Enum: pending, applied, cancelled, expired | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `expiresAt: 1` | TTL | No | 604800s |
| `ownerId: 1, status: 1, expiresAt: 1` | Compound | No | — |

### Collection: `copilot_strikes` (Model: `CopilotStrike`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 9 (Chen ER) · Fig. 19 (Schema)
- **Purpose:** Tracks deterministic prompt-injection strikes and exponential cooldown windows per user.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `count` | Number | No | 0 | min: 0 | — | — |
| `events` | Array of Embedded object | No | [] | — | — | — |
| `expiresAt` | Date | No | Dynamic | — | — | — |
| `lastLockoutAt` | Date | No | null | — | — | — |
| `lockedUntil` | Date | No | null | — | — | — |
| `lockoutCount24h` | Number | No | 0 | min: 0 | — | — |
| `ownerId` | ObjectId | Yes | — | Unique | User | — |
| `windowStart` | Date | No | Date.now | — | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `expiresAt: 1` | TTL | No | 0s |
| `ownerId: 1` | Single | Yes | — |

### Collection: `copilot_usages` (Model: `CopilotUsage`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 9 (Chen ER) · Fig. 19 (Schema)
- **Purpose:** Meters per-user daily Copilot model calls and suggestion refreshes with TTL expiry.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `chatCount` | Number | No | 0 | min: 0 | — | — |
| `day` | String | Yes | — | — | — | — |
| `expiresAt` | Date | Yes | — | — | — | — |
| `ownerId` | ObjectId | Yes | — | — | User | — |
| `refreshCount` | Number | No | 0 | min: 0 | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `expiresAt: 1` | TTL | No | 0s |
| `ownerId: 1, day: 1` | Compound | Yes | — |

### Collection: `copilot_suggestion_caches` (Model: `CopilotSuggestionCache`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 9 (Chen ER) · Fig. 19 (Schema)
- **Purpose:** Caches personalized Copilot suggestion ID lists for 6 hours per user.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `expiresAt` | Date | Yes | — | — | — | — |
| `items` | Array of Embedded object | No | [] | — | — | — |
| `ownerId` | ObjectId | Yes | — | Unique | User | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `expiresAt: 1` | TTL | No | 0s |
| `ownerId: 1` | Single | Yes | — |

### Collection: `copilot_suggestion_dismissals` (Model: `CopilotSuggestionDismissal`)

- **Database:** `campus_connect`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 9 (Chen ER) · Fig. 19 (Schema)
- **Purpose:** Records dismissed Copilot suggestions per user with 90-day TTL expiry.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `itemId` | ObjectId | Yes | — | — | Logical ref | — |
| `itemKind` | Enum | Yes | — | Enum: skill_post, team_post, person | — | — |
| `ownerId` | ObjectId | Yes | — | — | User | — |
| `createdAt` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `createdAt: 1` | TTL | No | 7776000s |
| `ownerId: 1, itemKind: 1, itemId: 1` | Compound | Yes | — |

## Module: Copilot Agent DB

**Module Business Rules:** Stored in `campus_connect_agent` (`getAgentDb()`), completely isolated from user cascades and `db:cleanup`. Only one config version may hold `status: "published"` at a time (enforced via partial unique index).

### Collection: `agent_config_versions` (Model: `AgentConfigVersion`)

- **Database:** `campus_connect_agent`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 10 (Chen ER) · Fig. 20 (Schema)
- **Purpose:** Stores versioned Copilot persona, scope, and style rules (draft, published, archived).

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `answerStyleRules` | String | No | Use plain text only, stay concise (under 600 characters), never invent users or posts, and mark held features as coming soon. | maxLen: 800; trim | — | — |
| `persona` | String | No | Friendly, concise Campus Connect assistant helping students navigate the platform, find teammates and skills, update their profile, and brainstorm campus collaboration ideas. | maxLen: 800; trim | — | — |
| `publishedAt` | Date | No | null | — | — | — |
| `status` | Enum | Yes | — | Enum: draft, published, archived | — | — |
| `taskAndScope` | String | No | Help students with Campus Connect (Home, Find Teammates, Skill Share, Sessions, Profile) and campus community ideas. Refuse unrelated topics politely without lecturing. | maxLen: 1200; trim | — | — |
| `updatedBy` | ObjectId | No | null | — | User | — |
| `version` | Number | Yes | — | Unique; min: 1 | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `status: 1` | Partial | Yes | — |
| `status: 1, version: -1` | Compound | No | — |
| `version: 1` | Single | Yes | — |

### Collection: `agent_knowledge_entries` (Model: `AgentKnowledgeEntry`)

- **Database:** `campus_connect_agent`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 10 (Chen ER) · Fig. 20 (Schema)
- **Purpose:** Stores versioned FAQ/how-to knowledge entries used by the zero-cost fast path.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `answer` | String | Yes | — | maxLen: 600; trim | — | — |
| `category` | String | No | general | maxLen: 40; trim | — | — |
| `enabled` | Boolean | No | true | — | — | — |
| `entryId` | String | Yes | — | maxLen: 40; trim | — | — |
| `order` | Number | No | 0 | — | — | — |
| `title` | String | Yes | — | maxLen: 100; trim | — | — |
| `triggers` | Array of String | No | [] | — | — | — |
| `version` | Number | Yes | — | min: 1 | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `version: 1, enabled: 1, order: 1` | Compound | No | — |
| `version: 1, entryId: 1` | Compound | Yes | — |

### Collection: `agent_chips_and_trends` (Model: `AgentChipsAndTrends`)

- **Database:** `campus_connect_agent`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 10 (Chen ER) · Fig. 20 (Schema)
- **Purpose:** Stores starter chips, trending topics, featured items, and suggestion ranking weights per config version.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `featured` | Array of Embedded object | No | [] | — | — | — |
| `starterChips` | Array of String | No | [] | — | — | — |
| `suggestionWeights.deptMatch` | Number | No | 1 | min: 0; max: 20 | — | — |
| `suggestionWeights.recency` | Number | No | 3 | min: 0; max: 20 | — | — |
| `suggestionWeights.skillMatch` | Number | No | 4 | min: 0; max: 20 | — | — |
| `suggestionWeights.teamMatch` | Number | No | 3 | min: 0; max: 20 | — | — |
| `trendingTopics` | Array of String | No | [] | — | — | — |
| `version` | Number | Yes | — | Unique; min: 1 | — | — |
| `createdAt` | Date | No | — | — | — | — |
| `updatedAt` | Date | No | — | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `version: 1` | Single | Yes | — |

### Collection: `agent_audit_log` (Model: `AgentAuditLog`)

- **Database:** `campus_connect_agent`
- **Collection Naming:** Explicit schema option
- **Figures:** Fig. 10 (Chen ER) · Fig. 20 (Schema)
- **Purpose:** Records immutable admin audit entries for Copilot config saves, publishes, and rollbacks.

| Field | Type | Required | Default | Constraints | Reference | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `_id` | ObjectId | Yes (PK) | — | — | — | — |
| `action` | Enum | Yes | — | Enum: seed, draft_save, publish, rollback | — | — |
| `adminId` | ObjectId | No | null | — | User | — |
| `summary` | String | No | "" | maxLen: 200; trim | — | — |
| `version` | Number | Yes | — | min: 1 | — | — |
| `createdAt` | Date | No | Date.now | — | — | — |

**Indexes:**

| Fields | Type | Unique | TTL |
| --- | --- | --- | --- |
| `createdAt: -1` | Single | No | — |
| `version: 1, createdAt: -1` | Compound | No | — |

