---
phase: "2"
slug: "home-page-layout-shell"
status: approved
shadcn_initialized: false
preset: none
created: "2026-10-29"
---

# Phase 2 — UI Design Contract: Home Page & Layout Shell

> Visual and interaction contract for Phase 2: Home Page & Layout Shell.
> Derived from user reference implementation in `campus-connect-dashboard-react-vite/src/dashboard/Dashboard.tsx` and `dashboard.css`, harmonized with Campus Atlas design tokens (`tokens.css`).

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none |
| Preset | not applicable |
| Component library | none (Custom Modular React + CSS tokens) |
| Icon library | Custom inline SVG icons (`bell`, `book`, `briefcase`, `calendar`, `check`, `close`, `menu`, `people`, `plus`, `search`, `send`) |
| Font | DM Sans / Inter (Controls & Body), Lora (Wordmark & Headings) |

---

## Component Inventory

Could not enumerate: Project uses custom component architecture and tokens without external UI component package manager (`Tool: none`).

| Component | Target File | Notes |
|-----------|-------------|-------|
| `SiteHeader` | `client/src/components/Navbar.jsx` | Sticky 76px header with Logo, Navigation links, Search box, "Post requirement" action button, Notification popover, Profile avatar, and Mobile menu toggle |
| `DashboardLayout` | `client/src/components/Layout.jsx` | Responsive two-column shell (`nav-wrap` max 1180px, `dashboard-wrap`, feed column, sticky sidebar) |
| `WelcomeRow` | `client/src/pages/HomePage.jsx` | Date eyebrow, user greeting ("Good afternoon, Maya"), and real-time campus activity badge ("42 students online") |
| `BulletinComposer` | `client/src/components/BulletinComposer.jsx` | Post creation card with type-switch ("Team Request" vs "Skill Share"), textarea, and "Post bulletin" CTA |
| `ActivityFeed` | `client/src/components/ActivityFeed.jsx` | Chronological community stream displaying author, timestamp, department, post type badge, title, body text, and tags |
| `TeammateSuggestions` | `client/src/components/TeammateSuggestions.jsx` | Sidebar card with recommended peer collaboration cards and quick connect button |
| `UpcomingSessions` | `client/src/components/UpcomingSessions.jsx` | Calendar widget with month/date tiles and session schedule |
| `ToastNotification` | `client/src/components/Toast.jsx` | Accessible floating notification with auto-dismiss (2400ms) |

---

## Spacing Scale

Declared values (strictly multiples of 4):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps, badge padding, inline indicator spacing |
| sm | 8px | Button inline gaps, input inner padding, pill gaps |
| md | 16px | Card internal padding, control heights margin, item gaps |
| lg | 24px | Section padding, card gaps in grid |
| xl | 32px | Grid layout gap between feed column and sidebar |
| 2xl | 48px | Header-to-content spacing, major section margins |
| 3xl | 64px | Page bottom padding and desktop layout boundaries |

Exceptions: 
- Minimum touch target 44px for icon buttons on viewports `< 768px` (WCAG 2.5.5 accessibility compliance).
- Navbar height: 76px (matches prototype header height; internal elements follow 4px multiples).

---

## Typography

Strict 4-size hierarchical scale with exactly 2 weights:

| Role | Size | Weight | Line Height | Usage |
|------|------|--------|-------------|-------|
| Display | 28px | 700 (Bold) | 1.2 | Page welcome greeting (`h1`), main brand headers |
| Heading | 20px | 600 (Semi-Bold) | 1.3 | Card titles (`h2`), section titles, composer headings |
| Body | 16px | 400 (Regular) | 1.5 | Bulletin post body, textarea input, sidebar descriptions |
| Label | 14px | 600 (Semi-Bold) | 1.4 | Nav links, button text, badges, search placeholder, date tiles |

Font pairings:
- **Headings & Logo:** `Lora` (serif, bold) / `DM Sans` (bold)
- **Controls & Body:** `DM Sans`, `Inter`, system-ui, sans-serif

---

## Color

60-30-10 palette distribution adhering to WCAG AAA contrast for body text and AA for interactive controls:

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#F8F8F2` (Cream) / `#FFFFFF` (Pure White) | Global canvas background (`#F8F8F2`), card backgrounds, header backdrop |
| Secondary (30%) | `#103F3B` (Deep Ink) / `#E4F3ED` (Mint) / `#DCE7E2` (Border Line) | Typography primary color (`#103F3B`), secondary pills/badges (`#E4F3ED`), structural card borders and dividers (`#DCE7E2`) |
| Accent (10%) | `#147D72` (Primary Teal) | Reserved strictly for primary interactive anchors (see list below) |
| Secondary Accent | `#B67A28` (Warm Amber) | Reserved strictly for calendar time indicators ("Tomorrow" date tiles) |
| Destructive | `#DC2626` (Red) | Reserved strictly for disconnect/remove action or severe error alerts |

### Accent Reserved For (Strict Enumerable List):
1. Primary CTA button ("Post bulletin" / "Post requirement")
2. Active navigation link indicator / active pill switch
3. Form input and button focus rings (`outline: 3px solid rgba(20, 125, 114, 0.22)`)
4. Real-time active status pulse indicator (`.campus-status i`, `.notification-wrap i`)
5. Connected confirmation checkmark icon button

---

## Visual Hierarchy & Focal Points

1. **Primary Screen Visual Anchor:** The Bulletin Composer card at the top of the feed column (`background: #FFFFFF`, `border: 1px solid #DCE7E2`, with teal send icon and primary CTA button).
2. **Secondary Anchors:** The chronological activity cards featuring author avatar, post type chip (`Team Request` vs `Skill Share`), and tag pills.
3. **Tertiary Anchor:** The right sidebar containing Recommended Teammates with action buttons and Upcoming Sessions.
4. **Accessible Icon Controls:** Every icon-only button includes explicit `aria-label` attribute:
   - `aria-label="Search dashboard"` / `aria-label="Clear search"`
   - `aria-label="Notifications"` with `aria-expanded` toggle
   - `aria-label="Open profile"`
   - `aria-label="Toggle menu"` with `aria-expanded` toggle
   - `aria-label="Add [Name]"` / `aria-label="Remove [Name]"`

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary Feed CTA | `Post bulletin` (with send icon) |
| Header Action CTA | `Post requirement` (with plus icon) |
| Post Type Toggles | `Team Request` / `Skill Share` |
| Composer Placeholder | `Need a quick partner, study session, or help? Say it here...` |
| Search Placeholder | `Search classes, skills...` |
| Welcome Headline | `Good afternoon, [First Name].` |
| Welcome Subtitle | `Here’s what’s happening across your campus community.` |
| Campus Status Indicator | `Campus is active · [N] students online` |
| Feed Section Header | `Campus activity feed` (with `[N] updates` counter) |
| Feed Empty State Heading | `No updates found` |
| Feed Empty State Body | `Try a different class, skill, or student name, or post a new bulletin above.` |
| Feed Error State | `Unable to load campus updates. Please check your internet connection and refresh the page.` |
| Teammates Widget Header | `Recommended teammates` (Eyebrow: `Suggested for you`) |
| Teammates Empty State | `No teammate suggestions right now. Explore student skill profiles below.` |
| Sessions Widget Header | `Upcoming sessions` (Eyebrow: `Your calendar`) |
| Profile Completion Prompt | `Complete your profile — Stand out to the right teammates.` |
| Profile CTA | `Update profile` |
| Destructive Action Confirmation | None in Phase 2 (Connecting/disconnecting and searching are non-destructive reversible toggles). |

---

## UI Considerations

Applicable state considerations resolved: 7 covered, 2 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| Empty state | Activity feed list | ✅ covered | Filter or search yielding 0 posts renders search icon, "No updates found", and recovery advice copy. |
| Loading state | Activity feed container | ✅ covered | Initial fetch renders skeleton pulse placeholders matching post card heights (140px). |
| Error state | Feed API request | ✅ covered | Server/network failure renders polite in-app alert banner with refresh button. |
| Popover toggle | Notification button & menu | ✅ covered | Clicking bell toggles popover with `aria-expanded`; clicking outside or item dismisses popover. |
| Responsive drawer | Mobile navigation toggle | ✅ covered | Viewports `< 1024px` display hamburger button which slides open full nav overlay and locks body scroll. |
| Text overflow | Post titles & body | ✅ covered | Post titles clamp to 2 lines (`line-clamp-2`), post tags wrap horizontally with 8px gap. |
| Form validation | Composer empty submission | ✅ covered | Submitting blank post prevents dispatch and automatically focuses the textarea with a subtle warning pulse. |
| Long-text edge | Extended author names & tags | 🧪 backstop | Multi-line tags or exceptionally long usernames truncate with ellipsis rather than breaking card width. |
| Visual contrast | Notification badge on header | 🧪 backstop | Unread indicator dot renders with high contrast white border separation over bell icon. |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none | not required |
| third-party | none | not applicable (`Tool: none`) |

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved 2026-10-29

