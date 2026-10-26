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
6. **Hackathon Teammate Finder**: Posting team role vacancies and receiving applicant notifications.
7. **Campus Copilot**: Integrated chatbot using Google Gemini API with function calling tools.

## On-Hold Features

- Announcements & Events
- Real-time Socket.IO Chat
- Clubs & Communities
- Admin Panel
- Hardening & Deployment
