---
phase: 02-home-page-layout-shell
review_type: internal
reviewed_at: 2026-11-01
plans_reviewed:
  - 02-01-PLAN.md
  - 02-02-PLAN.md
external_reviewers: []
---

# Internal Plan Review — Phase 02

This is an internal review, not a cross-AI review. No project files were sent to an
external reviewer. Findings compare both historical plans with the current source
and Phase 02 verification artifacts. The current Home implementation has since
changed, so noted mismatches are not necessarily current defects.

## 02-01

### Summary

The plan is clearly decomposed into token/style, navigation, and layout tasks, with
explicit files and dependency order. Its verification focuses too heavily on
compilation and source-string checks, and its typography direction is now stale
relative to the current two-family setup.

### Strengths

- The three tasks have focused file ownership and a clear sequence.
- Icon labels, route navigation, sticky header behavior, and token artifacts are
  called out explicitly.
- Each task includes an executable client build check.

### Concerns

- **MEDIUM — Behavioral acceptance is not tested.** The plan requires a responsive
  menu, accessible controls, route transitions, and a mounted shared shell, but its
  automated verification is only `npm --prefix client run build`
  ([plan](./02-01-PLAN.md#L73),
  [plan](./02-01-PLAN.md#L104),
  [plan](./02-01-PLAN.md#L136)). A successful build cannot prove those interactions
  work or that the controls remain accessible at target viewports.
- **LOW — Typography guidance is stale.** The plan asks for DM Sans and Inter for
  body/controls plus Lora for display/headings
  ([plan](./02-01-PLAN.md#L68)), which permits three actual families. The current
  client loads Inter and Lora
  ([index.html](../../../client/index.html#L9),
  [tokens.css](../../../client/src/styles/tokens.css#L100)).

### Suggestions

- For future shell plans, add focused interaction/accessibility checks for menu
  state, keyboard operation, route destinations, and responsive overflow.
- Keep the superseded font instruction marked as historical, or align any reused
  plan template with the current two-family typography contract.

### Risk assessment

**Medium.** The task structure is useful, but build-only checks leave behavior and
accessibility claims under-verified. The typography mismatch is historical and
already corrected in the current client.

## 02-02

### Summary

The plan gives a concrete decomposition for the composer, feed, sidebar widgets,
and Home assembly. It mixes prototype fixtures with claims of live campus data,
links to a not-yet-functional destination, and does not prescribe tests for the
interactive behavior it requires. These prototype artifacts have since been
replaced by the current feed implementation.

### Strengths

- The composer, feed, widgets, and page assembly have clear task boundaries.
- Empty-draft behavior, accessible connect labels, empty-state copy, and toast
  timing are explicitly stated.
- The task dependency on the layout plan is represented.

### Concerns

- **MEDIUM — Mock data is presented as live.** The plan asks for a “Live indicator”
  reporting “42 students online” and initializes posts from local seed data
  ([plan](./02-02-PLAN.md#L156),
  [plan](./02-02-PLAN.md#L161)); it specifies no presence service, data source, or
  visible sample-data treatment. Shipped this way, the interface would claim live
  activity and display fictional posts. The current Home instead loads feed data
  through `useFeed`
  ([HomePage.jsx](../../../client/src/pages/HomePage.jsx#L7),
  [HomePage.jsx](../../../client/src/pages/HomePage.jsx#L27)), and the post action
  calls the feed service
  ([Layout.jsx](../../../client/src/components/Layout.jsx#L55)).
- **MEDIUM — The “Browse all students” destination is not a directory.** The plan
  links that copy to `/skills`
  ([plan](./02-02-PLAN.md#L117)). The current route mounts Skill Share
  ([App.jsx](../../../client/src/App.jsx#L25)); its search and filter controls are
  disabled
  ([SkillSharePage.jsx](../../../client/src/pages/SkillSharePage.jsx#L32)).
  This would make the link promise a working browse flow that does not exist.
- **MEDIUM — Behavior and accessibility claims are under-tested.** Each task
  specifies only a production build command
  ([plan](./02-02-PLAN.md#L87),
  [plan](./02-02-PLAN.md#L125),
  [plan](./02-02-PLAN.md#L166)), despite requirements for focus retention, toggles,
  accessible labels, and auto-dismiss behavior. The verification report records
  `behavior_unverified: 0` while its listed build evidence is only a build
  ([verification](./02-VERIFICATION.md#L22),
  [verification](./02-VERIFICATION.md#L70)); that evidence alone does not establish
  those behaviors.

### Suggestions

- Treat static examples as explicitly labeled fixtures; do not describe hard-coded
  values as live or online counts without a real data source.
- Point browse actions only at an implemented destination, or label/disable them
  until the destination is ready.
- Add focused tests or documented browser checks for composer focus and submission,
  connection toggles, keyboard access, empty states, and toast dismissal.
- Mark the original dashboard-widget architecture as historical. The current Home
  uses a persisted feed and does not contain the planned
  `BulletinComposer`, `TeammateSuggestions`, or `UpcomingSessions` files.

### Risk assessment

**Medium.** The plan is actionable for a prototype, but its mock/live-data ambiguity
and inadequate verification could make unfinished or fictional behavior appear
production-ready. The current application has since replaced much of this
prototype flow; these findings are primarily about the historical plan and its
verification record.

## Overall assessment

No critical findings. Both plans were sufficiently concrete to guide the original
Phase 02 implementation, but they are historical rather than suitable as current
execution instructions. Keep the current persisted Home implementation as the
source of truth, and avoid re-executing the old sample-data/widget instructions.
