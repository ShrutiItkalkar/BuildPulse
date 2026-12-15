# BuildPulse

**Discover opportunities. Build skills. Make contributions. Track your growth.**

BuildPulse is an open-source contribution intelligence and career growth platform designed for college students, beginner/intermediate developers, and internship/placement candidates. It brings smart GitHub issue discovery, explainable rule-based skill matching, evidence-based repository health analysis, contribution readiness evaluation, lifecycle tracking, and developer analytics into one unified web application.

---

## Core User Journey

$$\text{DISCOVER} \rightarrow \text{EVALUATE} \rightarrow \text{PLAN} \rightarrow \text{CONTRIBUTE} \rightarrow \text{TRACK} \rightarrow \text{GROW}$$

---

## Technology Stack (Finalized)

- **Frontend:** React.js (Vite) · React Router · Tailwind CSS · Recharts (planned)
- **Backend:** Node.js (ESM) · Express.js · Zod
- **Database:** PostgreSQL · Prisma ORM *(Milestone 2.2)*
- **Security:** JWT · bcrypt · Schema Input Validation · Ownership Authorization *(Milestones 2.3–2.4)*
- **Testing:** Vitest · Supertest · React Testing Library

---

## Current Project Phase: Phase 2 — Milestone 2.1 (Project Initialization)

Milestone 2.1 establishes the decoupled `frontend/` and `backend/` project foundation, environment templates, centralized error handling, CORS configuration, `/api/v1/health` liveness endpoint, and initial Vitest test suites.

### Repository Structure

```text
BuildPulse/
├── backend/                  # Express.js REST API (ESM)
│   ├── src/
│   │   ├── config/           # Env validation (Zod) & CORS policy
│   │   ├── errors/           # AppError hierarchy
│   │   ├── middleware/       # 404 & centralized error handler
│   │   ├── modules/health/   # GET /api/v1/health (routes -> controller -> service)
│   │   ├── utils/            # Standard JSON response helpers
│   │   ├── app.js            # Express app wiring
│   │   └── server.js         # HTTP listener & graceful shutdown
│   ├── tests/                # Vitest + Supertest integration tests
│   └── .env.example
├── frontend/                 # React + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── app/              # Router & layouts
│   │   ├── features/landing/ # Minimal health-check landing page & RTL tests
│   │   ├── services/         # apiClient & healthApi
│   │   └── styles/           # Tailwind CSS entrypoint
│   └── .env.example
└── docs/                     # Phase 1 Product, Technical & System Design Blueprint
```

---

## Local Setup & Running (Milestone 2.1)

### Prerequisites
- Node.js 20+ (verified with Node v24.14.0)
- npm 10+

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev            # Starts API at http://localhost:5000
```

Verify health endpoint:
```bash
curl http://localhost:5000/api/v1/health
```

Run backend tests:
```bash
npm test
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev            # Starts Vite app at http://localhost:5173
```

Run frontend tests & production build:
```bash
npm test
npm run build
```

---

## Phase 1 Blueprint Documentation

Start reading here: **[docs/README.md](./docs/README.md)**

- [Product Requirements Document (PRD)](./docs/01-product/PRD.md)
- [Technical Requirements Document (TRD)](./docs/02-technical/TRD.md)
- [System Architecture](./docs/03-system-design/system-architecture.md)
- [Database Design & Prisma Schema](./docs/03-system-design/database-design.md)
- [REST API Specification](./docs/03-system-design/api-specification.md)
- [Frontend Architecture](./docs/03-system-design/frontend-architecture.md)
- [User Roles & Permissions](./docs/03-system-design/user-roles.md)
- [User Workflows](./docs/03-system-design/user-workflows.md)
- [Technical Decision Register & Open Approvals](./docs/03-system-design/technical-decisions.md)
