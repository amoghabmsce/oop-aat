# Phase 08: Foundation — tokens and shared shell - Context

**Gathered:** 2026-11-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Close the remaining shared-shell, navigation, design-token, accessibility, and responsive gaps while preserving the approved shell work already delivered. Do not implement the separately phased Search, Notifications, Messages, Events, or Settings features; their configured destinations may remain visible and continue to reach the existing not-found route until those features are implemented.

</domain>

<decisions>
## Implementation Decisions

### Secondary navigation placement
- **D-01:** Keep the desktop sidebar limited to primary navigation. In the mobile More sheet, expose every entry in `NAVIGATION.more` that is enabled by the existing navigation flags, preserving the configured order: Messages, Profile, About, Events, Settings. Do not enable currently disabled destinations as part of this placement decision.
- **D-02:** Selecting any destination from the mobile More sheet closes the sheet and navigates to that destination. If its page is not implemented, preserve the existing 404 behavior.
- **D-03:** Preserve the approved behavior for unfinished Search, Notifications, and Messages destinations: keep their controls visible and navigable; do not build those feature pages in Phase 08.

### Shared-shell accessibility
- **D-04:** Use the stated shell accessibility checklist: screen-reader labels, keyboard/focus behavior, contrast, and mobile layouts. Do not expand this phase into a full application-wide accessibility audit.
- **D-05:** Preserve the recognizable teal/cream brand palette when addressing contrast; first adjust text, surfaces, or component-level pairings rather than changing core brand colors.
- **D-06:** Make contrast checks measurable using WCAG AA ratios: 4.5:1 for normal text and 3:1 for large text and meaningful control boundaries.
- **D-07:** Include a short manual screen-reader pass for navigation and the More/settings overlays, in addition to checking keyboard/focus behavior.

### the agent's Discretion
- Follow the existing shared-shell components, navigation configuration, design tokens, and responsive patterns for implementation details not decided above.
- Retain role-gated admin navigation and the existing primary navigation order.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and acceptance
- `.planning/ROADMAP.md` — Phase 08 goal, requirements, dependencies, and success criteria.
- `.planning/REQUIREMENTS.md` — SHELL, NAV, and PLAT requirements and acceptance checks.
- `.planning/FEATURES.md` — Approved feature-scope authority; distinguishes incomplete destinations from features to implement in later phases.
- `.planning/STATE.md` — Current phase status and previously approved shell decisions.

### Project conventions
- `AGENTS.md` — Typography constraints: Inter and Lora only, centralized font loading and text styles, minimum 12px, and the required font check.
- `.planning/PROJECT.md` — Project vision and UI architecture constraints.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `client/src/components/Sidebar.jsx` — Desktop primary navigation, profile section, and account menu.
- `client/src/components/BottomTabBar.jsx` — Mobile primary tabs and More dialog, including existing focus trapping and Escape handling.
- `client/src/components/UserMenu.jsx` — Settings menu with accessible state, Escape handling, and arrow-key navigation.
- `client/src/components/Navbar.jsx` and `client/src/components/Layout.jsx` — Shared search/notification controls, responsive shell composition, skip link, and route integration.
- `client/src/constants/navigation.js` — Central destination definitions, labels, order, and icons.
- `client/src/constants/profileFeatures.js` — Navigation feature flags used to identify enabled entries.
- `client/src/styles/tokens.css` and `client/src/styles/text-styles.css` — Central brand, focus, touch-target, spacing, and typography tokens/styles.
- `scripts/check-fonts.js` — Existing typography guard.

### Established Patterns
- Navigation uses `NAVIGATION` plus `isNavigationEnabled`; `NavLink` supplies active-route state.
- The sidebar collapse preference is stored in local storage, with collapsed labels exposed through titles and accessible labels.
- Mobile navigation uses a bottom tab bar and a modal More sheet. The sheet currently renders a partial, hard-coded subset instead of the configured `NAVIGATION.more` destinations.
- The shared shell uses semantic navigation landmarks, accessible names/states, a skip link, and explicit focus handling for overlays.
- Typography is constrained by `AGENTS.md` to the centralized Inter/Lora system; do not add font families or local font declarations.

### Integration Points
- `client/src/components/Sidebar.jsx` and `client/src/components/BottomTabBar.jsx` consume the shared navigation definitions.
- `client/src/App.jsx` defines implemented routes and the existing fallback 404 route; Phase 08 should not create pages for later-phase features.
- `client/src/styles/dashboard.css`, `client/src/styles/tokens.css`, and `client/src/styles/text-styles.css` define shell layout, breakpoints, contrast pairings, and text treatment.

</code_context>

<specifics>
## Specific Ideas

- On mobile, show every secondary destination enabled by the existing navigation flags, including enabled entries whose pages are not yet implemented.
- Preserve the configured order and close the More sheet on every destination selection.
- Keep the recognizable teal/cream look while meeting the numeric contrast targets.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within Phase 08 scope.

</deferred>

---

*Phase: 08-foundation-tokens-and-shared-shell*
*Context gathered: 2026-11-01*
