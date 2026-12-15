# BUILDPULSE — TECHNICAL REQUIREMENTS DOCUMENT (TRD)

**Document ID:** BP-TRD-001
**Version:** 1.1 (Expanded Phase 1 Blueprint)
**Baseline Reference:** [BuildPulse_TRD.md](../BuildPulse_TRD.md)
**Architecture Style:** Modular Client–Server (PERN + Prisma ORM)
**Database:** PostgreSQL
**External Integration:** GitHub REST API (v3 / `2022-11-28`)
**Status:** Phase 1 — Technical Design (Pending Approval)

---

## Table of Contents

1. [Technical Overview](#1-technical-overview)
2. [Technology Stack and Justification](#2-technology-stack-and-justification)
3. [High-Level Architecture](#3-high-level-architecture)
4. [Low-Level Architecture](#4-low-level-architecture)
5. [Frontend Architecture](#5-frontend-architecture)
6. [Backend Architecture](#6-backend-architecture)
7. [Database Architecture](#7-database-architecture)
8. [External API Integration (GitHub REST API)](#8-external-api-integration-github-rest-api)
9. [Authentication Architecture](#9-authentication-architecture)
10. [Authorization Strategy](#10-authorization-strategy)
11. [Recommendation Engine Design (Skill-to-Issue Matching)](#11-recommendation-engine-design-skill-to-issue-matching)
12. [Repository Health Scoring Design](#12-repository-health-scoring-design)
13. [Contribution Readiness Scoring Design](#13-contribution-readiness-scoring-design)
14. [API Design Principles](#14-api-design-principles)
15. [Error Handling Strategy](#15-error-handling-strategy)
16. [Validation Strategy](#16-validation-strategy)
17. [Security Requirements](#17-security-requirements)
18. [Performance Requirements](#18-performance-requirements)
19. [Logging and Monitoring Strategy](#19-logging-and-monitoring-strategy)
20. [Testing Strategy](#20-testing-strategy)
21. [Deployment Architecture](#21-deployment-architecture)
22. [Environment Configuration](#22-environment-configuration)
23. [Technical Constraints](#23-technical-constraints)
24. [Future Scalability Considerations](#24-future-scalability-considerations)

---

## 1. Technical Overview

BuildPulse is designed as a decoupled, three-tier client–server web application with an external GitHub integration boundary:

- **Client (Presentation Tier):** Single-page React.js application styled with Tailwind CSS, using Recharts for analytics visualization and communicating exclusively with the BuildPulse REST API over HTTPS.
- **Server (Application Tier):** Modular Node.js + Express.js REST API (`v1`) responsible for authentication, authorization, input validation, GitHub API orchestration, caching, deterministic scoring engines, contribution management, and analytics aggregation.
- **Persistence (Data Tier):** Relational PostgreSQL database accessed strictly through Prisma ORM, storing user-owned records alongside time-stamped caches of public GitHub repository and issue snapshots.

No AI or LLM services exist in Phase 1. All intelligence—skill matching, repository health, and contribution readiness—is implemented as **pure, deterministic, unit-tested TypeScript/JavaScript rule engines** with explicit missing-data handling.

---

## 2. Technology Stack and Justification

The stack below is finalized per project constraints:

| Layer | Technology | Justification |
|---|---|---|
| **Frontend Framework** | **React.js** | Component-driven UI ideal for multi-view dashboards, workspace cards, and interactive filters with broad ecosystem support. |
| **Styling** | **Tailwind CSS** | Utility-first styling enables rapid responsive layouts (`mobile/tablet/desktop`) and clean `class`-based Light/Dark theme switching. |
| **Charts** | **Recharts** | Composable React chart primitives (bar, area, pie/donut) well-suited for weekly activity and language distribution dashboards. |
| **Backend Runtime** | **Node.js** | Shared JavaScript/TypeScript language across frontend and backend; non-blocking I/O handles concurrent GitHub API fetches cleanly. |
| **API Framework** | **Express.js** | Lightweight, well-understood middleware pipeline (`auth -> validate -> controller -> errorHandler`) for structured REST APIs. |
| **Database** | **PostgreSQL** | Strong relational integrity (foreign keys, unique constraints, transactions) for user ownership, skills M:N, and structured analytics aggregations—superior to MongoDB for relational tracking. |
| **ORM** | **Prisma ORM** | Type-safe schema modeling, deterministic SQL migrations, clean relational joins, and explicit enum/index definitions. |
| **Auth & Security** | **JWT + bcrypt** | Industry-standard stateless/signed session tokens and salted adaptive password hashing. |
| **External Data** | **GitHub REST API** | Official REST endpoints for public repositories, issues, comments, commits, PRs, and community profile docs without requiring GraphQL complexity in MVP. |
| **Testing** | **Vitest or Jest + Supertest + Postman** | Fast unit tests for scoring/validation logic, HTTP integration tests via Supertest, and manual collection verification in Postman. *(Provisional recommendation: **Vitest** for speed and ESM compatibility—pending approval.)* |
| **Deployment** | **Vercel (FE), Render (BE), Neon/Supabase (DB)** | Low-friction managed hosting with separate environment boundaries and TLS out of the box. *(Provisional DB host recommendation: **Neon** serverless PostgreSQL for Prisma connection pooling—pending approval.)* |

---

## 3. High-Level Architecture

BuildPulse enforces strict separation of concerns:

```text
[Browser / React SPA (Vercel)]
        │  HTTPS + JSON (/api/v1/*)
        ▼
[Express.js REST API (Render)]
   ├── Middleware (CORS, Helmet, Rate Limit, Auth JWT, Validate, Error Handler)
   ├── Feature Modules (Auth, Profile, Discovery, Match, Health, Readiness, Workspace, Analytics)
   ├── External Gateway (GitHubService + Cache Policy) ──HTTPS──► [GitHub REST API]
   └── Data Access Layer (Prisma Client)
        │  TLS / SQL
        ▼
[PostgreSQL (Neon / Supabase)]
```

*Detailed Mermaid architecture diagrams are maintained in [system-architecture.md](../03-system-design/system-architecture.md).*

---

## 4. Low-Level Architecture

Every backend domain follows a strict 4-layer dependency direction (`Routes -> Controllers -> Services -> Repositories/Prisma`):

| Layer | Responsibility | Prohibited Actions |
|---|---|---|
| **Routes** (`*.routes.js`) | Maps HTTP verb + path, attaches auth/validation middleware, delegates to controller. | No `req/res` formatting logic, no Prisma queries, no business rules. |
| **Controllers** (`*.controller.js`) | Extracts validated params/body/userId, invokes service(s), formats standard JSON envelope (`200/201/204`). | No direct Prisma calls, no scoring math, no direct GitHub `fetch` calls. |
| **Services** (`*.service.js`) | Enforces ownership checks, orchestrates transactions, executes deterministic scoring rules, manages cache TTLs. | No Express `req`/`res` objects; throws typed domain `AppError` instances. |
| **Repositories** (`*.repository.js`) | Encapsulates Prisma Client queries, projections, pagination, and aggregations. | No HTTP status codes or external API calls. |
| **Integrations** (`github/*.js`) | Wraps GitHub REST API calls, headers, timeout handling, rate-limit parsing, and response normalization. | No database ownership logic. |

---

## 5. Frontend Architecture

The frontend uses a **feature-sliced React structure** (`frontend/src/features/*`) separating reusable UI primitives (`components/ui`) from domain modules (`auth`, `profile`, `discovery`, `recommendations`, `repository-health`, `readiness`, `workspace`, `analytics`).

Key architectural rules:
- **Route Protection:** Public routes (`/`, `/login`, `/register`) vs. `<ProtectedRoute>` wrapper for `/dashboard`, `/profile`, `/discover`, `/issues/:owner/:repo/:number`, `/recommendations`, `/workspace`, `/workspace/:id`, and `/analytics`.
- **Canonical Issue Route Standard:** Resolve the earlier draft mismatch (`/issues/:id`) by standardizing on `/issues/:owner/:repo/:number` across both frontend routes and backend API calls so issues can be inspected directly from discovery before/without needing a local database UUID.
- **Server-State vs. UI-State:** Auth context + theme context globally; feature-level hooks manage API fetching, loading skeletons, error banners, and empty states.

*Full page map, component hierarchy, and theme architecture are detailed in [frontend-architecture.md](../03-system-design/frontend-architecture.md).*

---

## 6. Backend Architecture

Proposed backend folder structure:

```text
backend/
└── src/
    ├── config/           # env validation, cors, prisma client, constants
    ├── middleware/       # auth.middleware, validate.middleware, rateLimit, errorHandler
    ├── errors/           # AppError hierarchy (ValidationError, AuthError, ForbiddenError, etc.)
    ├── modules/
    │   ├── auth/         # register, login, logout, me, (optional github oauth)
    │   ├── profile/      # developer profile, skills catalog, user skills
    │   ├── discovery/    # repository & issue search, details, normalized views
    │   ├── scoring/      # pure rule engines: skillMatch, repoHealth, readiness
    │   ├── savedIssues/  # bookmark CRUD
    │   ├── workspace/    # contributions, status history, notes, pull requests
    │   └── analytics/    # overview, activity, language aggregations, growth insights
    ├── integrations/
    │   └── github/       # GitHubClient, rateLimitTracker, normalizers, cacheService
    ├── utils/            # response helpers, logger, date/week helpers
    ├── app.js            # Express app wiring
    └── server.js         # HTTP listener + graceful shutdown
```

---

## 7. Database Architecture

BuildPulse uses **PostgreSQL + Prisma ORM** with strict relational modeling:
- **Owned User Domain:** `User`, `DeveloperProfile`, `UserSkill`, `SavedIssue`, `Contribution`, `ContributionStatusHistory` *(recommended addition)*, `ContributionNote`, `PullRequest`.
- **Shared Reference Catalog:** `Skill` (seeded normalized skill dictionary).
- **External Snapshot Cache:** `Repository`, `Issue` (keyed by GitHub numeric ID and `fullName`/`(repositoryId, issueNumber)` with `lastFetchedAt`).

*Full ER diagram, normalization analysis, indexing strategy, and complete initial `schema.prisma` are documented in [database-design.md](../03-system-design/database-design.md).*

---

## 8. External API Integration (GitHub REST API)

### 8.1 Realistic GitHub REST API Endpoints Used

BuildPulse only relies on fields actually exposed by GitHub REST API v3:

| Purpose | GitHub REST Endpoint | Key Fields Returned & Used | Important GitHub Reality / Caveats |
|---|---|---|---|
| **Search Repositories** | `GET /search/repositories` | `id`, `full_name`, `description`, `language`, `topics`, `stargazers_count`, `forks_count`, `open_issues_count`, `archived`, `pushed_at`, `html_url` | Capped at 1,000 search results; Search API rate limit is **30 req/min** authenticated. |
| **Repository Metadata** | `GET /repos/{owner}/{repo}` | Same as above + `license`, `default_branch`, `updated_at`, `disabled` | `language` can be `null` (e.g., docs/config repos). |
| **Repository Languages** | `GET /repos/{owner}/{repo}/languages` | Map of `{ "TypeScript": 45200, "CSS": 1200 }` (bytes of code) | Optional enrichment; used carefully without over-fetching on list views. |
| **Search Issues** | `GET /search/issues` | `id`, `number`, `title`, `body`, `labels[]`, `state`, `comments`, `assignee`, `created_at`, `updated_at`, `repository_url`, `html_url` | Must include `is:issue is:open` in `q` to exclude pull requests! Does **not** return parent repo `language` directly in issue item—must resolve or fetch repo metadata. |
| **Repo Open Issues** | `GET /repos/{owner}/{repo}/issues` | Same issue fields + `pull_request` key if PR | **Crucial:** GitHub's `/issues` endpoint returns both issues and PRs; filter out any item where `item.pull_request !== undefined`. |
| **Issue Comments** | `GET /repos/{owner}/{repo}/issues/{number}/comments` | `user.login`, `author_association` (`MEMBER`, `OWNER`, `CONTRIBUTOR`, `NONE`), `created_at`, `body` | Fetches recent context (limit `per_page=10–30`) for readiness analysis. |
| **Recent Commits** | `GET /repos/{owner}/{repo}/commits?since={iso}&per_page=30` | Commit SHA, `commit.author.date` | Returns `409` on empty repositories—must handle gracefully. |
| **Recent PRs** | `GET /repos/{owner}/{repo}/pulls?state=all&sort=updated&direction=desc&per_page=30` | `state`, `created_at`, `updated_at`, `merged_at` | `merged_at !== null` indicates merged PRs. |
| **Community Profile** | `GET /repos/{owner}/{repo}/community/profile` | `files.contributing`, `files.code_of_conduct`, `files.readme`, `files.license`, `health_percentage` | Returns `404` if disabled/unavailable; treat `404` or missing fields as unavailable/not detected, never crash. |
| **Authenticated GitHub User** | `GET /user` (OAuth only) | `id`, `login`, `avatar_url`, `html_url` | Requires user OAuth token (`read:user` scope only). |

### 8.2 Rate Limits & Request Management

- **Rate Limits:**
  - Unauthenticated IP quota: `60 requests/hour` (unsuitable for shared backend).
  - Server PAT / GitHub App / OAuth user token quota: `5,000 requests/hour` (Core REST) and `30 requests/minute` (Search API).
- **Mitigations:**
  1. Backend configures a server-side `GITHUB_API_TOKEN` for public discovery requests when user OAuth token is absent (keeps token off the frontend, boosts limit from 60 to 5,000/hr).
  2. Read `X-RateLimit-Remaining` and `X-RateLimit-Reset` on every GitHub response. If remaining drops below a safety threshold (e.g., `< 20`), serve cached data and warn the client.
  3. Enforce an HTTP timeout (`8,000 ms` default) on outbound GitHub calls.
  4. Never trigger per-item N+1 GitHub calls during issue search listing; fetch full repo health / comment details lazily on the Issue Detail page (`/issues/:owner/:repo/:number`) or batch-enrich from PostgreSQL cache.

### 8.3 Caching Policy (Provisional Recommendation)

PostgreSQL acts as the MVP cache layer (`Repository` and `Issue` tables + optional `RepositoryHealthSnapshot` fields):

| Cached Data Type | Recommended TTL | Refresh Behavior |
|---|---|---|
| Repository Metadata & Languages | **6 hours** | Serve cache if `now - lastFetchedAt < 6h`; allow manual `?refresh=true` throttled to once per 5 min per repo. |
| Repository Health Evaluation | **6 hours** | Stored with `healthEvaluatedAt` timestamp; recomputed only when stale or manually refreshed. |
| Issue Details & Comments Snapshot | **1 hour** | Re-fetched when stale on detail view; `lastFetchedAt` always returned to UI. |
| Search Query Results | **5–10 minutes** *(in-memory LRU cache, optional)* | Prevents redundant Search API calls (30 req/min limit) on pagination back/forward. |

---

## 9. Authentication Architecture

### 9.1 Credential Security
- Passwords hashed via `bcrypt` with cost factor `12` (minimum `10`).
- Emails normalized (`trim().toLowerCase()`) before uniqueness lookup and storage.
- Generic login error (`"Invalid email or password"`) prevents user enumeration.

### 9.2 Session & JWT Strategy (Provisional Recommendation — Pending Approval D-02)
- **Recommended Strategy:** **HttpOnly, Secure, SameSite=Lax Cookie** carrying a signed short-lived access JWT (e.g., `15m`–`1h`) + optional HttpOnly refresh token (`7d`), OR a single `24h` HttpOnly cookie for MVP simplicity paired with CSRF origin/custom-header verification.
- **Why HttpOnly Cookie over `localStorage`:** Prevents XSS scripts from reading the JWT.
- **Cross-Origin Deployment Note (Vercel + Render):** Because Vercel (`app.buildpulse...`) and Render (`api.buildpulse...`) may sit on different subdomains/domains, cross-site cookies require `SameSite=None; Secure` (plus explicit CORS `credentials: true` and `Origin` allowlisting), OR a Vercel rewrite proxy (`/api/* -> Render`), OR `Authorization: Bearer` header if cross-site third-party cookie blocking in Safari/browsers poses issues. **This trade-off is flagged in [technical-decisions.md](../03-system-design/technical-decisions.md) for final approval.**

### 9.3 GitHub Account Connection (Provisional Recommendation — Pending Approval D-03/D-04)
- **Recommended Approach:** Standard **GitHub OAuth App** requesting minimal scope (`read:user`) solely to verify the developer's GitHub username (`login`, `githubId`) and display connection status.
- Public issue discovery works **immediately after BuildPulse login** using the backend's `GITHUB_API_TOKEN`, even before a user connects their GitHub account (`D-04`).
- If stored at all, any user OAuth access token is encrypted at rest (`AES-256-GCM`) and cleared on disconnect.

---

## 10. Authorization Strategy

- **Single MVP Role:** `DEVELOPER` (enum on `User`, extensible later).
- **Mandatory Backend Ownership Guard:** Every private query (`SavedIssue`, `Contribution`, `ContributionNote`, `PullRequest`, `DeveloperProfile`) includes `WHERE userId = authenticatedUserId` or verifies `record.userId === req.user.id`.
- **Fail-Closed Policy:** Missing `req.user` fails with `401`. Cross-user access fails with `403` (or `404` when intentionally avoiding ID probing—standardized consistently in `api-specification.md`).

---

## 11. Recommendation Engine Design (Skill-to-Issue Matching)

> [!NOTE]
> **Provisional Specification (`scoringVersion: "match-v1.0"` — Pending Approval D-05):** Exact weights below are documented with rationale and designed to be configurable in a central constants module.

### 11.1 Design Principles
1. **Deterministic & Pure:** Given `(developerProfile, userSkills, issue, repository)`, the engine produces the exact same output every time.
2. **No Silent Assumptions:** Missing repository `language`, empty `body`, or empty `topics` contribute `0` positive points and are explicitly flagged in `missingSignals[]`.
3. **Explainable Output:** Every point awarded maps to a human-readable reason string.

### 11.2 Normalization & Keyword Dictionary
- Maintain a curated **Skill Normalization Map** linking canonical `Skill.slug` values to known aliases and ecosystems (e.g., `react` → `["react", "reactjs", "react.js", "jsx", "tsx"]`; `postgresql` → `["postgres", "postgresql", "psql", "pg"]`).
- Extract candidate technical terms from:
  1. `repository.primaryLanguage`
  2. `repository.topics[]`
  3. `issue.labels[]`
  4. `issue.title` + `issue.body` (case-insensitive boundary-aware token match against the Skill Normalization Map).

### 11.3 Scoring Rubric (100 Points Total)

| Component | Max Weight | Rule & Rationale |
|---|---|---|
| **1. Primary Language Match** | **40 pts** | `40` if `repository.primaryLanguage` matches a user skill (`PROFICIENT`: 40, `COMFORTABLE`: 35, `LEARNING`: 30); `20` if it matches a user's secondary language/interest ecosystem; `0` if absent or unknown. *Rationale: Repo primary language is the strongest indicator of whether the user can read/write code in the project.* |
| **2. Issue & Topic Technical Overlap** | **30 pts** | Extract detected skills from issue title/body + repo topics (`detectedSkills`). Award `min(30, round(30 * (matchedCount / detectedCount)))`. If `detectedSkills` is empty, award `0` and note `"No specific framework/tool keywords detected"`. *Rationale: Captures library/framework alignment beyond base language (e.g., Prisma, Tailwind, Docker).* |
| **3. Experience & Beginner Signal Alignment** | **20 pts** | For `BEGINNER`: `+20` if labeled `good first issue` / `documentation` / `starter`; `+10` if `help wanted`; `0` if unlabeled. For `INTERMEDIATE`: `+20` for `help wanted` / `enhancement` / `bug`; `+15` for `good first issue`. For `ADVANCED`: `+20` for complex/architecture/performance issues or general open issues. *Rationale: Aligns scope suitability without assuming `good first issue` guarantees simplicity.* |
| **4. Interest Area Alignment** | **10 pts** | `+10` if repo topics or issue labels/keywords intersect `developerProfile.areasOfInterest` (e.g., `Frontend`, `Testing`, `Documentation`, `API`). *Rationale: Personalizes ranking when technical skills tie.* |

### 11.4 Skill Gap Detection & Output Structure
- `skillGaps`: Set difference `detectedSkills - userSkillSlugs`. Example: Repo uses `TypeScript` and issue mentions `Docker` + `Vitest`; user has `TypeScript` → `matchedSkills: ["TypeScript"]`, `skillGaps: ["Docker", "Vitest"]`.
- **Return Contract:**
  ```json
  {
    "scoringVersion": "match-v1.0",
    "score": 75,
    "tier": "GOOD_MATCH",
    "matchedSkills": ["JavaScript", "React"],
    "skillGaps": ["Vitest"],
    "reasons": [
      "+40: Repository primary language (JavaScript) matches your Proficient skill",
      "+15: Issue text references React (1 of 2 detected technologies)",
      "+20: 'good first issue' label aligns with your Beginner experience level"
    ],
    "missingSignals": [],
    "disclaimer": "Deterministic rule-based estimate; verify issue requirements before starting."
  }
  ```

---

## 12. Repository Health Scoring Design

> [!NOTE]
> **Provisional Specification (`scoringVersion: "health-v1.0"` — Pending Approval D-06):** Designed to evaluate maintenance signals fairly while distinguishing unavailable data from inactivity.

### 12.1 Guardrail: Archived / Disabled Override
If `repository.isArchived === true` or `repository.isDisabled === true`, immediately flag `status: "ARCHIVED_INACTIVE"` and cap/set `score: 0` with reason `"Repository is marked archived/disabled on GitHub"`.

### 12.2 Weighted Indicator Rubric (Available-Weight Normalization)

To ensure **missing API data never silently acts as negative evidence**, each indicator has a maximum point value and an `available` boolean. If an indicator could not be fetched (e.g., `404` on `/community/profile` or `409` on empty repo commits), it is excluded from the denominator (`availableMaxWeight`), and `dataCompleteness` (e.g., `4/5 indicators available`) is reported alongside the score!

| Indicator | Max Weight | Scoring Tiers & Rationale |
|---|---|---|
| **1. Recent Commit Activity** | **30 pts** | Based on days since latest commit & commits in past 90 days: `<= 14d` (`30`), `15–45d` (`22`), `46–90d` (`12`), `> 90d` (`4`). *Rationale: Active commits indicate ongoing codebase life.* |
| **2. Recent Pull Request Activity** | **25 pts** | Based on PRs merged/updated in past 90 days: `>= 5 merged PRs` (`25`), `1–4 merged PRs` (`18`), `open active PRs only` (`10`), `0 recent PRs` (`3`). *Rationale: Merged PRs show maintainers actively review and accept external/team code.* |
| **3. Recent Issue Activity** | **20 pts** | Based on issues updated/closed in past 90 days: active triage (`20`), moderate (`12`), stagnant (`4`). *Rationale: Shows issues are triaged rather than ignored.* |
| **4. Contribution Documentation** | **15 pts** | From `/community/profile`: `CONTRIBUTING.md` present (`+8`), `README` (`+4`), `CODE_OF_CONDUCT` or `LICENSE` (`+3`). *Rationale: Clear contributor docs dramatically lower onboarding friction.* |
| **5. Maintenance Hygiene** | **10 pts** | Non-archived (`+5`), reasonable `pushed_at` recency (`+5`). *Rationale: Basic operational hygiene.* |

$$\text{healthScore} = \text{round}\left(\frac{\sum \text{earnedPoints}_{\text{available}}}{\sum \text{maxPoints}_{\text{available}}} \times 100\right)$$

If fewer than 2 indicators are available (`availableMaxWeight < 40`), status returns `"INSUFFICIENT_DATA"` instead of a misleading percentage.

---

## 13. Contribution Readiness Scoring Design

> [!NOTE]
> **Provisional Specification (`scoringVersion: "readiness-v1.0"` — Pending Approval D-07):** Evaluates whether an issue has enough actionable context to start, NOT whether the underlying engineering problem is easy.

### 13.1 Indicator Rubric (100 Points Total)

| Indicator | Max Weight | Heuristics & Rationale |
|---|---|---|
| **1. Description Clarity** | **25 pts** | `body.length >= 200 chars` (`+10`), structured markdown (headings/lists/paragraphs) (`+8`), references files, endpoints, or code blocks (`` `...` `` / ```` ``` ````) (`+7`). *Rationale: Concrete context prevents guesswork.* |
| **2. Reproduction / Current State Info** | **20 pts** | Detects reproduction headers/phrases (`steps to reproduce`, `repro`, `current behavior`, `stack trace`, `environment`) (`+20`). If issue is explicitly tagged `enhancement` or `documentation` (where repro steps don't apply), evaluate `motivation / proposed solution` keywords instead (`+20`). *Rationale: Avoids unfairly penalizing feature/docs issues for lacking bug repro steps.* |
| **3. Acceptance Criteria / Expected Outcome** | **20 pts** | Detects `- [ ]` task checkboxes, `expected behavior`, `acceptance criteria`, `requirements`, or numbered deliverables (`+20`). *Rationale: Defines "done" clearly.* |
| **4. Label & Claim Signals** | **15 pts** | Base `10` pts; `+5` for clarifying labels (`good first issue`, `help wanted`, `bug`, `documentation`); `-10` penalty if warning labels exist (`blocked`, `needs-triage`, `needs-repro`, `duplicate`, `wontfix`, `stale`) or if `assignee !== null` (already claimed!). *Rationale: Protects beginners from working on blocked or already-assigned issues.* |
| **5. Discussion Context** | **10 pts** | `1–10` comments with maintainer/member participation (`+10`); `0` comments on clear spec (`+6`); `> 25` comments (`+4` + caution flag `"Long discussion thread—read carefully for scope changes"`). |
| **6. Developer Skill Compatibility** | **10 pts** | Scaled from the user's Skill-Match Score (`round(matchScore * 0.10)`) when evaluated for an authenticated user (or omitted/neutral if evaluated generically). |

### 13.2 Output Caveats
Always emit:
- `presentSignals[]` (e.g., `"Acceptance checklist detected"`, `"Unassigned"`)
- `missingOrRiskSignals[]` (e.g., `"No reproduction steps detected"`, `"Issue already has 1 assignee"`)
- `disclaimer`: `"A high readiness score means the issue is well-documented, not that the code fix is simple."`

---

## 14. API Design Principles

- **Base Path:** `/api/v1`
- **Resource Naming:** Plural nouns (`/contributions`, `/saved-issues`), nested sub-resources (`/contributions/:id/notes`, `/contributions/:id/pull-requests`), and explicit GitHub proxy paths (`/github/issues/:owner/:repo/:number`).
- **Standard Envelope:**
  - Success: `{ "success": true, "message": "...", "data": ..., "meta": { ... } }`
  - Error: `{ "success": false, "message": "...", "error": { "code": "ERROR_CODE", "details": [...] } }`
- **HTTP Status Codes:** `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, `502`, `503`.
- **Pagination:** Query params `?page=1&limit=20` (capped at `limit <= 50`) returning `meta: { page, limit, total, hasNextPage }`.

*Complete endpoint contracts are specified in [api-specification.md](../03-system-design/api-specification.md).*

---

## 15. Error Handling Strategy

- **Centralized Express Error Middleware:** Catches synchronous and `async` errors (`express` 5 or `asyncHandler` wrapper).
- **Custom `AppError` Classes:**
  - `ValidationError` (`422` / `400`)
  - `AuthenticationError` (`401`)
  - `AuthorizationError` (`403`)
  - `NotFoundError` (`404`)
  - `ConflictError` (`409`)
  - `RateLimitError` (`429`)
  - `ExternalServiceError` (`502` / `503` for GitHub API failures/timeouts)
- **Prisma Error Mapping:** Map `P2002` (unique constraint violation) → `409 Conflict`; `P2025` (record not found) → `404 Not Found`; connection errors → `503 Service Unavailable`.
- **Production Safety:** Never return `err.stack`, SQL queries, or internal env names in API responses when `NODE_ENV === "production"`.

---

## 16. Validation Strategy

- **Dual-Layer Validation:**
  - **Backend (Authoritative):** Schema-based validation middleware (e.g., **Zod** — *provisional recommendation*) validating `req.body`, `req.query`, and `req.params`, stripping unknown fields (`strict`/`strip`) to prevent mass-assignment attacks.
  - **Frontend (UX):** Client-side field validation mirroring backend rules for instant feedback.
- **Domain-Specific Validators:**
  - GitHub `owner`/`repo` regex (`^[a-zA-Z0-9_.-]+$`) to prevent path traversal or URL injection in outbound GitHub requests.
  - PR URL validation verifying `https://github.com/<owner>/<repo>/pull/<number>` format.
  - Enum validation for `ExperienceLevel` and `ContributionStatus`.

---

## 17. Security Requirements

1. **Transport & Headers:** HTTPS in production; `helmet` security headers; strict `CORS` allowlist (`FRONTEND_URL`).
2. **Authentication & Passwords:** `bcrypt` cost >= 12; signed JWT with explicit `exp` and algorithm pinning (`HS256`).
3. **Rate Limiting:** Tiered Express rate limiters:
   - Auth endpoints (`/auth/login`, `/auth/register`): strict (e.g., 10 requests / 15 min per IP).
   - GitHub proxy / discovery endpoints: moderate (e.g., 60 requests / min per user).
   - General API: standard protection.
4. **Injection & SSRF Prevention:** Parameterized Prisma queries only (no raw unescaped SQL); strict `owner`/`repo` character validation before building GitHub API paths.
5. **Secret Hygiene:** `.env` gitignored; `.env.example` committed; zero secrets in frontend `VITE_*` variables.
6. **OAuth State & Token Hygiene (if OAuth enabled):** Cryptographic `state` parameter stored in short-lived signed cookie/session to prevent OAuth CSRF.

---

## 18. Performance Requirements

- **Database Indexing:** Composite and single-column indexes on `userId`, `status`, `updatedAt`, `githubId`, `fullName`, and `lastFetchedAt`.
- **Query Discipline:** Use Prisma `select` / `include` narrowly; avoid N+1 loops; run analytics aggregations via PostgreSQL `GROUP BY` / Prisma `groupBy` & `count` rather than loading all rows into Node memory.
- **External API Discipline:** Cache GitHub responses in PostgreSQL; cap list page sizes (`<= 30` issues per page); abort slow GitHub fetches at `8s`.
- **Frontend Optimization:** Route-based lazy loading (`React.lazy`) for heavy pages (e.g., `/analytics` with Recharts); debounced search inputs (`400ms`).
- **Baseline Targets:** Targets (p95 response times for local DB vs. GitHub-backed routes) will be benchmarked on staging before finalizing SLA numbers.

---

## 19. Logging and Monitoring Strategy

- **Structured JSON Logging** (e.g., `pino` or `winston` in production, pretty logs in dev):
  - Request ID correlation (`X-Request-Id`), HTTP method, path, status code, durationMs.
  - Structured events for: auth failures, GitHub rate-limit warnings (`remaining < 100`), GitHub `5xx`/timeouts, unhandled exceptions.
- **PII / Secret Redaction:** Explicitly redact `password`, `authorization`, `cookie`, `token`, and `GITHUB_API_TOKEN` from all log serializers.
- **Health Endpoint:** `GET /api/v1/health` verifies Express uptime and executes a lightweight PostgreSQL `SELECT 1` probe for Render health checks.

---

## 20. Testing Strategy

| Test Level | Tooling | Scope & Key Assertions |
|---|---|---|
| **Backend Unit Tests** | Vitest (or Jest) | Skill-Match scoring, Repo Health scoring (including missing data & archived override), Readiness heuristics, Zod validators, normalization helpers. |
| **Backend Integration / API Tests** | Supertest + Test PostgreSQL | Auth registration/login/401, ownership isolation (User A vs User B `403`/`404`), duplicate `SavedIssue` `409`, workspace CRUD + status transitions, analytics queries. |
| **Mocked GitHub Client Tests** | Vitest + `msw` / `nock` | `200` success, PR exclusion from `/issues`, `403`/`429` rate limit handling, `404` missing `community/profile`, `409` empty repo commits, `8s` timeout recovery. |
| **Frontend Component Tests** | Vitest + React Testing Library | Auth forms validation, `<ProtectedRoute>` redirect, Theme toggle, Loading/Error/Empty states, Workspace status updates. |
| **Manual / Contract Verification** | Postman | Full `/api/v1` collection verifying response envelopes and status codes against `api-specification.md`. |

---

## 21. Deployment Architecture

| Component | Hosting Platform | Notes |
|---|---|---|
| **Frontend SPA** | **Vercel** | Static Vite/React build; SPA fallback rewrite (`/* -> /index.html`); `VITE_API_BASE_URL` configured per environment. |
| **Backend REST API** | **Render** | Node.js Web Service; runs `prisma migrate deploy` as release/pre-deploy command; health check pointing to `/api/v1/health`. |
| **PostgreSQL Database** | **Neon or Supabase** | Managed PostgreSQL with TLS (`sslmode=require`) and connection pooling (`DATABASE_URL` + `DIRECT_URL` for Prisma migrations). |

---

## 22. Environment Configuration

### Backend (`.env.example`)
```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/buildpulse?sslmode=require
DIRECT_URL=postgresql://user:password@host:5432/buildpulse?sslmode=require
JWT_SECRET=replace-with-strong-256-bit-secret
JWT_EXPIRES_IN=1d
FRONTEND_URL=http://localhost:5173
GITHUB_API_TOKEN=ghp_optional_server_pat_for_public_discovery
GITHUB_CLIENT_ID=optional_oauth_client_id
GITHUB_CLIENT_SECRET=optional_oauth_client_secret
GITHUB_OAUTH_CALLBACK_URL=http://localhost:5000/api/v1/auth/github/callback
TOKEN_ENCRYPTION_KEY=optional_32_byte_hex_for_oauth_token_encryption
```

### Frontend (`.env.example`)
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 23. Technical Constraints

1. **Strict PERN + Prisma Stack:** No GraphQL servers, Redis clusters, message queues, or Python microservices in MVP.
2. **No AI in MVP:** Scoring and insights must remain deterministic TypeScript/JavaScript rules.
3. **GitHub API Reality:** Cannot access private repositories; cannot bypass GitHub's 30 req/min Search API limit without caching; cannot retrieve historical contribution verification without user OAuth/webhooks (deferred).
4. **Browser Cookie Constraints:** Cross-domain cookie sessions between `vercel.app` and `onrender.com` require explicit `SameSite=None; Secure` or custom domain / rewrite proxy alignment.

---

## 24. Future Scalability Considerations

1. **Distributed Caching:** Swap PostgreSQL/in-memory search cache behind the `CacheService` interface for **Redis** when concurrent user volume grows.
2. **Background Sync Jobs:** Introduce scheduled background workers (e.g., BullMQ/cron) to refresh popular repository health snapshots and optionally verify `PR_SUBMITTED` → `MERGED` states via GitHub API/webhooks in Phase 2.
3. **GitHub GraphQL API:** Migrate multi-signal repository health fetching (`commits`, `issues`, `PRs`) from 4 REST calls to 1 GraphQL query once query complexity justifies it.
4. **Full-Text Search:** Leverage PostgreSQL `tsvector` / GIN indexes over cached repositories and issues for instant offline filtering.
5. **Hybrid Intelligence:** Layer optional semantic/LLM explanations on top of the existing deterministic scoring engine without breaking explainability guarantees.
