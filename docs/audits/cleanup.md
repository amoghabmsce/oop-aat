# Test Artifacts & Cleanup Log

This document tracks all ephemeral data, test records, and sessions initiated during the automated and manual testing batches (B1 through B8) across the Campus Connect frontend.

## 1. Test Sessions Generated

| Session ID / Prefix | User Account | Role | Creation Purpose | Cleanup Action |
|---|---|---|---|---|
| Ephemeral crypto hex | `amoghakrishna.cs25@bmsce.ac.in` | `student` | Automated browser testing (Puppeteer batches B2–B6, B8) | Sessions set to expire automatically; test cookies confined to headless session. |
| Ephemeral crypto hex | `amoghamooladka@gmail.com` | `admin` | Admin console verification & 403 authorization pass (Batch B7) | Sessions set to expire automatically; test cookies confined to headless session. |

## 2. Ephemeral Form Interactions & Discards

| Interaction | Page / Target | Target Key | Action Taken | Result |
|---|---|---|---|---|
| Unsaved Changes Blocker | `/profile/edit` | Bio textarea | Typed `[UI-AUDIT test modification]`, attempted route change | `UnsavedChangesModal` triggered; clicked **Keep editing**; discarded draft without saving. Zero database mutation. |
| Skill Request Decline Modal | `/skills/mine` | First incoming request | Clicked **Decline** to trigger `ConfirmModal` | Modal verified; clicked **Keep request**. Zero deletion occurred. |
| Skill Post Deletion Modal | `/skills/mine` | User skill listing | Clicked **Delete** to trigger `ConfirmModal` | Modal verified; clicked **Keep post**. Listing preserved. |
| Post Requirement Cancel | `/find-teammates` | Post Requirement modal | Opened modal, verified inputs, pressed **Cancel** / clicked backdrop | Form dismissed without submission. |
| Match Dismissal Check | `/` (Home Rail) | `CampusMatches.jsx` | Read-only inspection of dismiss button binding | No permanent dismissals written during audit sweep. |

## 3. Database State Verification

- **Seeded Demo Accounts**: Preserved intact (24 students, 1 admin).
- **Posts & Requirements**: All original demo posts (team requests and skill listings) remain intact.
- **Teardown Command (if reset desired)**:
  ```bash
  npm run seed:demo:remove
  npm run seed:demo -- --yes
  ```
