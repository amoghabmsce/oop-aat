# Find Teammates: Live Demo Guide

This guide walks through testing and presenting the **Find Teammates** feature in Campus Connect.

---

## 1. Setup & Seeding Demo Data

Before running the seed script, ensure your presenter account email is configured in `server/.env`:

```bash
# In server/.env
DEMO_USER_EMAIL=your-account@college.edu
```

Run the idempotent seed script from the project root:

```bash
cd server
npm run seed:demo -- --yes
```

> **Note:** The seed script creates 8 fictional students (`@demo.invalid`) and 9 realistic team posts illustrating all states: open, full, closed, expired, hosted with pending applicants, joined, and declined. Running it multiple times will cleanly refresh the demo data without duplicates.

---

## 2. Click-by-Click Demo Script

### Step 1: Browse & Filter Teammate Requests
1. Log in as the presenter and click **Find Teammates** in the primary navigation rail.
2. Notice the page title **Find Teammates** (Lora Bold) and the responsive list of team cards.
3. Observe post ordering: **Open posts appear first** (newest first), followed by full, closed, and expired posts.
4. Try typing a skill or keyword (e.g. `React` or `Autonomous`) into the search bar. Observe real-time filtering over event names, project titles, descriptions, roles, and skills.
5. Use the radio chips:
   - Click **My posts** to view the post you host (`[Demo] Smart Campus Transit Tracker`).
   - Click **Teams I joined** to view teams where you are an accepted member (`[Demo] Autonomous Drone Delivery Fleet`).
   - Switch back to **All**.

### Step 2: Post a New Requirement
1. Click the primary button **Post requirement** in the page header (navigates to `/find-teammates/new`).
2. Fill out the form:
   - **Event name**: `AI Ideathon 2026`
   - **Event date**: Pick a date 2 weeks from today
   - **Event location**: `Innovation Hub, 3rd Floor`
   - **Project title**: `Smart Campus Dining Optimizer`
   - **Description**: `Building a crowd-sourced cafeteria queue prediction tool using computer vision and edge computing.`
   - **Roles needed**: Type `UI Designer`, press `Enter`. Type `Backend Dev`, press `Enter`.
   - **Skills needed**: Type `React`, press `Enter`. Type `Python`, press `Enter`. Type `Figma`, press `Enter`.
   - **Team size**: Select `3 members` (helper notes "Including you").
   - **Apply by date**: Pick a date 1 week from today (before event date).
3. Click **Post requirement**.
4. Observe the smooth transition to the newly created team's detail page with the toast: **"Team request posted"**.

### Step 3: Manage Applicants as Host
1. Return to **Find Teammates** and click the chip **My posts**.
2. Click on `[Demo] Smart Campus Transit Tracker` to open its detail page.
3. Scroll down to the **Applicants** section (visible strictly to you as the host).
4. Notice the applicant cards with their department, year, skills, and time applied:
   - For `Diya Patel`, click **Admit**. The card updates in place with the toast **"Applicant admitted to team"**, and Diya appears in the **Team** roster.
   - For `Rohan Rao`, click **Decline**. The row updates in place with the toast **"Applicant request declined"**.
5. In the **Actions** section, click **Close requests**. The status badge changes to **Closed**. Click **Reopen requests** to reopen it.

### Step 4: Request to Join as a Viewer
1. Click **Find Teammates** and select the **All** chip.
2. Find an open post hosted by someone else (e.g., `[Demo] EcoTrack: Green Campus Energy Dashboard`).
3. Click **Request to join** directly from the card (or from its detail view).
4. Notice the button updates immediately to disabled with a checkmark: **Request sent**, accompanied by the toast **"Request sent"**.

### Step 5: Leave a Joined Team
1. Click the **Teams I joined** chip.
2. Open `[Demo] Autonomous Drone Delivery Fleet`.
3. In the **Actions** card, click **Leave team**.
4. A native modal dialog appears: *"Leave [Demo] Autonomous Drone Delivery Fleet? You'll need to ask again to rejoin."*
5. Click **Leave team**. The button resets to **Request to join** with the toast **"You left the team"**.

### Step 6: 3-Team Quota Enforcement
1. If an applicant is already a member of 3 non-hosted teams, their **Admit** button is disabled with visible text: *"Already in 3 teams"*.
2. If the current user reaches 3 non-hosted team memberships, any open card displays a disabled button with the clear guidance: *"You're in 3 teams. Leave one to join another."*

---

## 3. What to Say About Unfinished / Held Parts

When demonstrating, transparently address held future scope using these talking points:

1. **Home Feed Integration**:
   > *"The Home feed currently displays quick text posts. In the next milestone, a unified feed service will surface rich team request cards directly into the main campus activity stream with a 1-click 'Request to join' button."*
2. **Direct Peer Invites**:
   > *"Posting a team request currently broadcasts to everyone on campus. Direct 1-on-1 invitations are designed and will be activated once the Campus Notifications engine is deployed so invited students receive an actionable alert."*
3. **Real-time Notifications**:
   > *"Membership events (admit, decline, request, leave) are dispatched and logged via server event hooks. In the notifications milestone, these will light up the bell dropdown in the top navbar."*
4. **Editing Listings**:
   > *"Hosts can currently open, close, and delete listings. Field editing is scheduled for the subsequent polish pass with strict validation ensuring team size cannot decrease below existing member count."*

---

# Skill Share: Live Demo Guide

This guide walks through testing and presenting the **Skill Share** feature in Campus Connect.

---

## 1. Setup & Seeding Demo Data

Ensure your presenter account email is configured in `server/.env`:

```bash
# In server/.env
DEMO_USER_EMAIL=your-account@college.edu
```

Run the seed script from the project root:

```bash
cd server
npm run seed:demo -- --yes
```

> **Note:** The seed script creates 8 fictional students (`@demo.invalid`) and realistic skill posts across Programming, Design, Music, Languages, etc., with incoming requests, confirmed connections, and scheduled study sessions.

---

## 2. Click-by-Click Demo Script

### Step 1: Browse & Search Skills
1. Click **Skill Share** in the sidebar navigation or visit `/skills`.
2. Notice the page title **Skill Share** (Lora Bold) and the primary action **Share a skill**.
3. Use the **Category Chips** (`All`, `Programming`, `Design`, etc.):
   - Click **Design** or use keyboard arrow keys. The selected chip shows a soft-green background, primary border, and a checkmark icon.
4. Toggle the **Teaching | Learning** segmented switch to view posts by intent.
5. In the **Search Bar**, type `Python` or `Figma`. Observe real-time filtering over title, tags, description, and author.

### Step 2: Post a Skill
1. In the top right, click **Share a skill** (navigates to `/skills/new`).
2. Select post type: **"I can teach this"**.
3. Enter title: `Mobile App Development with Flutter` (max 80 chars).
4. Select category: `Programming`.
5. Add tags: Type `Flutter`, press `Enter`. Type `Dart`, press `Enter`.
6. Enter description: `Hands-on guidance on cross-platform mobile app development, state management, and animations.`
7. Enter availability: `Fridays after 4 PM`.
8. Click **Post**. Notice the toast **"Post published"** and transition to `/skills/:id`.

### Step 3: Request to Connect (As a Learner)
1. Navigate back to `/skills` (Explore).
2. Find an open post by a peer (e.g. `[Demo] Interactive UI Animation with Framer Motion` by Diya Patel).
3. Click **Request to connect** (or **Offer to help** on a learning post).
4. The native dialog / mobile sheet opens with the skill title preview and a default friendly message.
5. Click **Send request**.
6. Observe the immediate transition to disabled **Request sent** and toast notification.

### Step 4: Manage Incoming Requests & Confirm Connections
1. Click the **My Skill Share** tab (observe the pending request count badge).
2. Under the **Requests** tab, inspect the **Incoming** list:
   - Notice requests from Diya Patel and Rohan Rao on your React post.
   - Click **Confirm** on Diya's request. Toast **"Request confirmed"** appears, and the connection moves to **Confirmed**.
   - Click **Decline** on another request. ConfirmModal asks: *"Decline this request?"*. Confirming marks it declined.

### Step 5: Schedule a Session
1. Switch to the **Confirmed** sub-tab in My Skill Share.
2. Locate the confirmed connection with Diya Patel.
3. Click **Set up session**.
4. A modal appears with participant avatars:
   - Enter session title: `Figma Component Systems & Auto-Layout`
   - Select date and time (past dates disabled).
   - Enter location: `Library 2nd Floor Study Room B` (helper: *"Pick a public place on campus."*)
   - Notice the notice: *"Both of you will get reminders 24 hours and 1 hour before."*
5. Click **Save session**.
6. The card updates to display the date calendar tile, time, location, and a badge **Upcoming**.

### Step 6: Post Lifecycle (Close, Reopen, Delete)
1. Switch to the **My posts** tab.
2. For any of your active posts, click **Close** $\rightarrow$ status updates to **Closed**. Click **Reopen** $\rightarrow$ status returns to **Open**.
3. Click **Delete** $\rightarrow$ ConfirmModal asks: *"Delete this post? Pending requests will be cancelled."*
4. Confirm deletion $\rightarrow$ the post is removed.

---

## 3. What to Say About Unfinished / Held Parts

1. **Automatic Matches from Profile**:
   > *"Matching algorithms comparing student profile skills to learning requests are designed. They will be surfaced in a dedicated Matches tab once campus profile skill tagging reaches university-wide coverage."*
2. **Directed 1-on-1 Requests**:
   > *"Currently, posts are public campus broadcasts. Sending skill share proposals directly to an individual classmate profile is scheduled alongside the direct messaging service."*
3. **Session Reminders & Notifications**:
   > *"The session form displays reminder notices ('24h and 1h before'). In production, these are connected to email/SMS webhooks in the notifications service."*
4. **Home Feed Integration**:
   > *"Top skill opportunities will appear in a curated card on the main campus feed, allowing 1-click connection directly from the home dashboard."*

---

## 4. Cleaning Up Demo Data

After completing your demonstration, clean up all demo posts, memberships, skill connections, sessions, and test accounts by running:

```bash
cd server
npm run seed:demo:remove -- --yes
```

This safely deletes only `@demo.invalid` accounts, notifications, and posts starting with `[Demo]`, preserving all real user data and settings.

---

# Home Dashboard & Core Experience: Live Demo Guide

This guide walks through testing and presenting the **Home Dashboard**, recommendation engine, upcoming sessions, peer matching, notifications, and campus search.

---

## 1. Setup & Seeding Demo Data

Ensure `DEMO_USER_EMAIL` is configured in `server/.env`:
```bash
DEMO_USER_EMAIL=presenter@college.edu
```

Seed the demo environment with aligned presenter skills:
```bash
cd server
npm run seed:demo -- --yes --presenter-skills
```

> **What this seeds:**
> - Presenter skills configured: Teach (`React`, `Git`), Learn (`Python`, `Figma`).
> - 8 fictional students (`@demo.invalid`) verified with realistic overlapping skill sets.
> - 21 rich campus posts (teams + skills) showing varied recommendation reasons.
> - Upcoming session starting in ~2 hours at `Tech Hub Lounge, Hall B` and another tomorrow.
> - High-priority unread notifications (session reminder, skill request, join request).
> - Team request ending in 3 days.

---

## 2. Click-by-Click Demo Script

### Step 1: Recommended Feed & Smart Badges
1. Log in and navigate to **Home** (`/`).
2. Notice the page title **Home** (Lora Bold) and the recommended feed cards.
3. Observe the server-computed **reason lines** on each card:
   - *"Matches React, Git"* (skill match with presenter skills).
   - *"Teaches Figma, which you want to learn"*.
   - *"Ending in 3 days"* (urgency boost).
   - *"From your department"*.
4. Notice the sentence-case badges (`Team request`, `Teaching`, `Learning`, `2 spots left`).

### Step 2: Feed Filtering, Deadlines, & Sorting
1. Click **Team requests** chip: feed instantly isolates open team postings.
2. Check the **Ending soon** filter in the right column: notice only teams with `apply_by` within 7 days in `Asia/Kolkata` time appear.
3. Select a department from the dropdown (e.g. `Computer Science`).
4. Toggle sort between **Recommended** (blending freshness, skill overlap, department, and spots left) and **Latest** (strict chronological).
5. Scroll down to test pagination: click **Load more posts** to verify stable snapshot pagination (`asOf` boundary without duplicates).

### Step 3: Inline Feed Actions
1. On an open team post hosted by another student, click **Request to join**:
   - Status updates instantly to **Request sent** with a confirmation toast.
2. On an open skill post, click **Connect**:
   - The connection modal opens cleanly. Submit the message to request a session.
3. For posts where the presenter is host, notice the trash button allowing quick deletion within 24 hours.

### Step 4: Your Upcoming Sessions & People You May Connect With
1. Look at the right column **Your Upcoming Sessions** card:
   - Observe the session scheduled for today (~2h away) with title, time, and location (`Tech Hub Lounge, Hall B`).
   - Click **View all** or **Details** to navigate to `/sessions`.
2. Look at the **People You May Connect With** card:
   - Observe peer recommendations based on mutual skill complementarity (e.g., student teaches Figma which you want to learn).
   - Click the dismiss button (cross) on one suggestion: the recommendation vanishes instantly and persists across refreshes.
   - Click **View profile** on any student card to open their public profile (`/profile/:id`).

### Step 5: Public Student Profile (`/profile/:id`)
1. On another user's profile, notice:
   - Profile name (Lora Bold), round Avatar, department, year, member since date (`YYYY-MM`), active posts count.
   - Skills they teach, skills they want to learn, and interests.
   - Personal contact details and sensitive fields are hidden for campus privacy.

### Step 6: Dynamic Notice Strip & Top Bar Notifications
1. Notice the **Notice Strip** banner above the Home page header:
   - Displays the highest priority alert: *"Upcoming session: React Architecture & Code Walkthrough starts in 2 hours."*
   - Click the 44px dismiss button: notice dismisses cleanly without layout shift and persists in `sessionStorage`.
2. Look at the top navbar bell:
   - Displays a dynamic badge with the unread count (`3`).
   - Click the bell icon: navigates directly to `/notifications`.
3. On the **Notifications** page:
   - View unread items highlighted with priority icons and relative timestamps.
   - Click **Mark all as read**: unread badge clears and items update in place.

### Step 7: Campus Search (`/search`)
1. In the top navigation bar, type `Figma` or `React` and press Enter.
2. Navigates to `/search?q=...` displaying 3 curated sections:
   - **People**: matching students with avatars and skill badges.
   - **Team Requests**: matching teams with role needs and event names.
   - **Skill Posts**: matching teaching/learning posts with category tags.

---

## 3. What to Say About Unfinished / Held Parts
1. **Google Calendar Sync**:
   > *"The UI surfaces session times in campus timezone. Direct Google Calendar OAuth sync is held until the external Google Workspace API keys are configured."*
2. **Push & SMS Alerts**:
   > *"The notification engine processes real-time in-app alerts and polling. Push and SMS notifications are held pending campus telephony provider integration."*
3. **Direct Chat**:
   > *"Connecting over skills creates structured session requests. Real-time direct chat is held for a future messaging milestone."*



