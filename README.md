# Campus Connect

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-v24.x-green.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-v18.x-blue.svg)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-v4.x-lightgrey.svg)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Local%20%2F%20Atlas-forestgreen.svg)](https://www.mongodb.com/)

A real-time campus community web platform designed for student collaboration, peer skill-sharing, hackathon team formation, and intelligent campus assistance.

---

## Screenshots Placeholder

<!-- Screenshots will be added here once UI layers are finalized -->

> _UI Mockups and Screenshots will be placed here._

---

## Tech Stack

- **Frontend**: React (Vite), React Router, Vanilla CSS with design tokens.
- **Backend**: Node.js, Express (ES Modules).
- **Database**: MongoDB with Mongoose (Localhost / MongoDB Atlas).
- **Authentication**: JWT access + refresh tokens in `httpOnly` cookies, bcrypt password hashing.
- **AI Engine**: Google Gemini API via server-side function calling.
- **Documentation**: Markdown in `/docs/CampusConnect.md`, exported to `/docs/CampusConnect.pdf`.

---

## Monorepo Architecture

```
campus-connect/
├── client/          # Frontend application (React + Vite)
├── server/          # Backend REST API (Node.js + Express)
├── docs/            # Project documentation and PDF export
├── .planning/       # GSD spec-driven workflow tracking
├── .env.example     # Environment variable template
└── package.json     # Monorepo workspaces configuration
```

---

## Getting Started (Local Development)

### 1. Prerequisites

- **Node.js**: v18+ or v20+ LTS (Tested on Node v24)
- **npm**: v9+ (Tested on npm 11)
- **MongoDB**: Local MongoDB instance running on `mongodb://127.0.0.1:27017`

### 2. Installation

Clone the repository and install all dependencies across the workspace:

```bash
git clone https://github.com/amoghabmsce/Campus-Connect.git
cd "Campus-Connect"
npm install
```

### 3. Environment Configuration

Copy the template environment files for both server and client:

```bash
# In the root directory:
cp .env.example server/.env
cp .env.example client/.env
```

Ensure `server/.env` contains your local database URI:

```
MONGO_URI=mongodb://127.0.0.1:27017/campus_connect
```

### 4. Running the Development Server

Run client and server concurrently with a single command:

```bash
npm run dev
```

- **Frontend Client**: Accessible at `http://localhost:5173`
- **Backend API**: Accessible at `http://localhost:5000`
- **Health Check**: `http://localhost:5000/api/health`

### 5. Running Linters & Tests

```bash
npm run lint
npm run test
```

### 6. Exporting Documentation to PDF

Compile the comprehensive documentation `/docs/CampusConnect.md` to PDF:

```bash
npm run docs:pdf
```

---

## License

This project is licensed under the [MIT License](LICENSE).
