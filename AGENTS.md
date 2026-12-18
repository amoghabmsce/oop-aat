# Campus Connect: Project Rules (Always On)

> **DBMS Micro Project Note (Additive):** This copy of Campus Connect is a MySQL 8 DBMS micro project (React 18 + Vite + Express + `mysql2` with hand-written parameterized SQL in `server/src/repositories/`, no ORM, no authentication, "Acting as" student switcher, full CRUD modules, and SQL Data Analytics).

## Working style
- Plan first. For anything bigger than a one-line fix, write a plan and stop until I reply "approved".
- Write the smallest change that meets the acceptance check. Reuse before adding. No new dependencies without asking. Delete replaced code instead of commenting it out.
- No database schema change, migration, mass delete or force push without my explicit approval. Never run commands that delete data.
- Never print, log or commit secrets, tokens, cookies or full private URLs. `.env` stays out of git.
- When finished: report lines added and removed per file, and list every assumption.

## Architecture
- Logic and presentation are separate: pages call hooks, components receive props, only api files talk to the network.
- Every permission and business rule is enforced on the server. The browser is never trusted (roles, ownership, limits, visibility).
- Roles: `student`, `faculty`, `admin`. Users never choose or send their own role.
- All user text is plain text. No `dangerouslySetInnerHTML`; never store or return HTML.

## Design system (Campus Atlas · Teal & Sky, light only)
- Colors, spacing, radius, shadows and fonts come from the tokens file. Never hardcode them.
- Two fonts only. Inter for everything, including card titles. Lora Bold only for: the wordmark, the page title (`h1`), the profile name, sign-in/register/verify headings, and public page headings. Never write a `font-family` in a component. No text below 12px.
- Small secondary text uses `text-muted-strong` (`#5B7270`).
- Use the shared Avatar (round, initials fallback). Never a raw `<img>` for a person.
- Accessibility: visible focus ring, 44px tap targets, accessible names on icon-only buttons, status never by color alone, one `h1` per page.

## Typography rules (from existing AGENTS.md)
1. Two font families only: Lora (display, serif) and Inter (body, sans-serif). Never add a third. Load them in one place only.
2. Never write a font-family in a component, page, CSS Module or page stylesheet. Use a shared text style from `styles/text-styles.css`. Define font families only in `styles/tokens.css`.
3. Everything is Inter by default: body text, buttons, inputs, nav, labels, tables, badges, tags, notifications, chat, forms, modals, drawers, and ALL card titles, post titles and in-page section headings.
4. Lora Bold (700) is allowed ONLY for: (a) the Campus Connect wordmark; (b) the page title, the visible h1 of a logged-in page; (c) the profile name in the profile header; (d) the headings on sign-in, register and verify-email pages; (e) the h1 and h2 headings on public pages (/about, /terms, /privacy).
5. Heading level is semantic, not visual. An h2 or h3 inside a card must still use Heading/CardTitle or Heading/Section in Inter. Never style headings globally with the display font.
6. Before creating text, pick a text style: Display/PageTitle, Brand/Wordmark, Heading/Section, Heading/CardTitle, Heading/DialogTitle, Body/Default, Body/Small, Meta/Default, Label/Default, Button/Default, Nav/Item, Badge/Default. If none fits, ask; do not invent sizes. Minimum size 12px.
7. Small secondary text uses text-muted-strong. text-muted is for text 18px and up.
8. Run the font check before finishing any UI task and report if it fails.
9. Never import fonts in a component or page stylesheet.

## Product decisions
- Held features get an icon, a path and a flag only. Do not build them: Messages, Follow, Events & Fairs, Settings page, notification logic, faculty hosts, reviews and ratings, payments, online meetings.
- After each finished task, update the GSD planning files. Be additive only: never delete, renumber or rewrite existing IDs or history. Mark an item done only if its checks passed.
