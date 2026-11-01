# Phase 08: Foundation — tokens and shared shell - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-01
**Phase:** 08-Foundation — tokens and shared shell
**Areas discussed:** Secondary navigation placement, Accessibility acceptance

---

## Secondary navigation placement

| Option | Description | Selected |
|--------|-------------|----------|
| More group on desktop and same links in mobile More | Add a secondary group to the desktop sidebar and use the same list in the mobile More sheet. | |
| Primary-only desktop; secondary in mobile More | Keep the desktop sidebar primary-only and place secondary links in the mobile More sheet. | ✓ |
| Promote selected links | Promote some secondary destinations into primary navigation and keep the rest under More. | |

**User's choice:** Keep the desktop sidebar primary-only; put secondary links in the mobile More sheet.
**Notes:** Show every enabled `NAVIGATION.more` destination, including enabled destinations with unfinished routes. Do not enable currently disabled destinations by implication. Preserve configured order: Messages, Profile, About, Events, Settings.

| Option | Description | Selected |
|--------|-------------|----------|
| All enabled configured destinations | Show every enabled secondary destination from `NAVIGATION.more`, including unfinished routes. | ✓ |
| Working destinations plus Messages | Show working destinations and Messages; add Events and Settings when their pages exist. | |
| Custom list | User specifies the exact destinations. | |

**User's choice:** Show every enabled secondary destination from `NAVIGATION.more`, including unfinished routes.

| Option | Description | Selected |
|--------|-------------|----------|
| Close on selection | Close the sheet for every destination; show the route, including the existing 404 page if unfinished. | ✓ |
| Keep open | Leave the sheet open after navigation so another destination can be chosen. | |

**User's choice:** Close the sheet for every destination and show the selected route, including its existing 404 page if unfinished.

| Option | Description | Selected |
|--------|-------------|----------|
| Configured order | Messages, Profile, About, Events, Settings. | ✓ |
| Account first | Profile and Settings, then Messages, Events, and About. | |
| Custom order | User specifies the order. | |

**User's choice:** Keep the existing `NAVIGATION.more` order.

---

## Accessibility acceptance

| Option | Description | Selected |
|--------|-------------|----------|
| Stated shell checklist | Verify labels, keyboard/focus, contrast, and mobile layouts. | ✓ |
| Focused WCAG 2.2 AA audit | Add zoom/reflow and target-size checks to a shell-focused audit. | |
| Custom bar | User specifies another shell-focused accessibility bar. | |

**User's choice:** Verify the stated shell checklist; do not expand into a full accessibility audit.

| Option | Description | Selected |
|--------|-------------|----------|
| Preserve brand first | Keep the teal/cream palette and first adjust text, surfaces, or component pairings. | ✓ |
| Change core tokens | Allow core brand-token changes where needed to meet contrast. | |
| Decide per pairing | Keep the brand where possible and decide each failing pairing individually. | |

**User's choice:** Preserve the recognizable teal/cream palette; first adjust text, surfaces, or component pairings.

| Option | Description | Selected |
|--------|-------------|----------|
| WCAG AA ratios | Use 4.5:1 for normal text and 3:1 for large text and meaningful control boundaries. | ✓ |
| Visual review only | Use a visual readability review without a numeric ratio gate. | |
| Custom target | User specifies another contrast target. | |

**User's choice:** Use WCAG AA contrast ratios.

| Option | Description | Selected |
|--------|-------------|----------|
| Manual screen-reader smoke test | Walk through navigation and More/settings overlays with a screen reader. | ✓ |
| Markup and tests | Verify accessible names, roles, and states in markup/tests; no manual screen-reader pass. | |
| Custom validation | User specifies a screen reader or different validation. | |

**User's choice:** Require a short manual screen-reader pass for navigation and the More/settings overlays.

---

## the agent's Discretion

No additional choices were delegated; implementation details should follow the decisions in `08-CONTEXT.md` and the existing project patterns.

## Deferred Ideas

None.
