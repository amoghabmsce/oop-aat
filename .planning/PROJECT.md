# Project: Campus Connect

## Vision

Campus Connect is a campus community platform tailored for student collaboration, peer skill-sharing, hackathon team formation, and real-time community interaction. It is built as a MERN application featuring clean separation between functional logic and presentation, allowing custom UI to be dropped into unstyled skeletons seamlessly.

## Target User & Constraints

- **User Profile**: Solo developer learning MERN. Beginner to intermediate.
- **Budget**: $0 / Free tier tools only.
- **Workflow**: Spec-driven GSD workflow with atomic commits and manual step approval gates.
- **UI Architecture**: Plain functional skeleton components using a centralized `tokens.css` design-tokens file. No complex CSS styling until explicit UI templates are provided.
- **Database**: Local MongoDB instance for initial local hosting; configurable for MongoDB Atlas.

## Active Key Deliverables

1. **Authentication & Authorization**: Registration, login, logout, refresh tokens via `httpOnly` cookies, role-based access (`student`, `faculty`, `admin`).
2. **Home Page & Layout Shell**: Functional layout, navigation, and token variables.
3. **Profile Page & Niche/Skills**: Profiles with avatar upload and custom skill definitions ("Skills I Know / Can Share" and "Skills I Want to Learn").
4. **Home Feed**: Campus post feed for community updates.
5. **Skill Share**: Peer discovery matching students who want to learn a skill with students who know it.
6. **Hackathon Teammate Finder**: Scope is pending a decision; see the Backlog in [FEATURES.md](./FEATURES.md).
7. **Campus Copilot**: Integrated chatbot using Google Gemini API with function calling tools.

## Previously On-Hold Features

The earlier roadmap deferred Announcements & Events, Real-time Chat, Clubs, and the Admin Panel. The approved feature tree reopens those areas in the active sequence. Hardening and production deployment remain deferred.

## Approved Feature Scope

[FEATURES.md](./FEATURES.md) is the current feature-scope authority and supersedes the earlier feature ordering and hold classifications. Completed work and the project vision above remain historical context. Faculty access approval and Skill Share reviews remain undecided; Hackathons stays in the backlog until its scope is defined.
