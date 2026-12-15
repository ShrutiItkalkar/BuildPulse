# BUILDPULSE — USER ROLES AND PERMISSIONS

**Document ID:** BP-SYS-001
**Version:** 1.0
**Related Docs:** [PRD.md](../01-product/PRD.md) · [TRD.md](../02-technical/TRD.md) · [api-specification.md](./api-specification.md)

---

## 1. Role Design Philosophy

BuildPulse follows the **Principle of Least Complexity** for its initial MVP:

- Only **one authenticated application role** exists in the database and authorization layer: **`DEVELOPER`**.
- An **unauthenticated state** (**Public Visitor**) covers pre-login marketing, onboarding, and authentication screens.
- **No Administrator Role or Admin Dashboard** is included in Phase 1. Seeded reference records (the canonical `Skill` catalog) are managed through version-controlled Prisma seed scripts rather than an in-app admin UI.
- **Personas vs. Roles:** *Beginner Developer*, *Intermediate Developer*, and *Placement-Focused Student* defined in the PRD are UX personas—all three share the exact same `DEVELOPER` role and permission set.

---

## 2. Role & Access State Definitions

| Access State / Role | Stored in DB? | Description |
|---|---|---|
| **Public Visitor** | No (Unauthenticated) | Any browser visitor without a valid JWT session. Limited to public landing info, authentication endpoints, and API health status. |
| **Developer (`DEVELOPER`)** | Yes (`UserRole.DEVELOPER`) | Registered, authenticated user. Can use all discovery, analysis, recommendation, workspace, and analytics capabilities, strictly scoped to their own private records. |

---

## 3. Public vs. Authenticated Operations

> [!NOTE]
> **Provisional Decision (D-04 — Pending Approval):** In alignment with `BuildPulse_PRD.md` Section 7 (*"Personalized features require authentication; Public Visitor views landing page, product info, register or login"*) and `BuildPulse_TRD.md` Section 7 (`/discover` marked `Protected`), all GitHub discovery and analyzer routes require **BuildPulse authentication**, protecting the shared backend `GITHUB_API_TOKEN` quota from anonymous scraping. However, a logged-in Developer can browse public GitHub issues **immediately without connecting a personal GitHub OAuth account**. (If you prefer public unauthenticated access to `/discover`, see Decision D-04 in [technical-decisions.md](./technical-decisions.md).)

### 3.1 Public Operations (No Authentication Required)

| Operation | Frontend Route | Backend Endpoint | Notes |
|---|---|---|---|
| View landing page & product overview | `/` | — | Static marketing & feature explanation |
| Toggle Light / Dark theme | Any public route | — | Stored in `localStorage` |
| Register a new developer account | `/register` | `POST /api/v1/auth/register` | Rate-limited per IP |
| Log in to an existing account | `/login` | `POST /api/v1/auth/login` | Rate-limited per IP |
| System health probe | — | `GET /api/v1/health` | Used by Render / uptime monitors |

### 3.2 Authenticated Operations (`DEVELOPER` Role Required)

All authenticated operations require a valid, unexpired JWT verified by `authMiddleware`:

| Module | Capability | Frontend Route | Backend Endpoint(s) | Ownership Scope |
|---|---|---|---|---|
| **Auth** | View current user, logout, connect/disconnect GitHub | `/dashboard`, `/profile` | `GET /auth/me`, `POST /auth/logout`, `/auth/github/*` | Self only |
| **Profile** | Read/update profile, experience level, interests, skills | `/profile` | `GET/PUT /profile`, `GET /skills`, `PUT /profile/skills` | Self only (`userId = req.user.id`) |
| **Discovery** | Search public repos & open issues, view issue details | `/discover`, `/issues/:owner/:repo/:number` | `GET /github/repositories*`, `GET /github/issues*`, `GET /github/connection` | Public GitHub data via backend proxy |
| **Recommendations** | View personalized ranked issues & issue skill-match breakdown | `/recommendations`, `/issues/:owner/:repo/:number` | `GET /recommendations*` | Computed using own profile/skills |
| **Analyzers** | Evaluate repository health & contribution readiness | `/issues/:owner/:repo/:number` | `GET /repositories/:owner/:repo/health`, `GET /issues/:owner/:repo/:number/readiness` | Public GitHub data + own skills (readiness) |
| **Saved Issues** | Save, list, and unsave bookmarked issues | `/discover`, `/workspace` | `GET/POST /saved-issues`, `DELETE /saved-issues/:id` | Strict owner-only |
| **Workspace** | Create, view, update status, edit, delete contributions; manage notes & PR URLs | `/workspace`, `/workspace/:id` | `GET/POST /contributions`, `GET/PATCH/DELETE /contributions/:id`, `.../notes*`, `.../pull-requests*` | Strict owner-only |
| **Analytics** | View personal tracked contribution KPIs, charts, insights | `/analytics`, `/dashboard` | `GET /analytics/overview`, `/analytics/activity`, `/analytics/languages` | Aggregated strictly over own records |

---

## 4. Resource Ownership & Authorization Matrix

BuildPulse enforces **Object-Level Authorization (BOLA/IDOR prevention)** on the backend for every user-owned resource:

| Resource | Owner Key | Create | Read List | Read One | Update | Delete |
|---|---|---|---|---|---|---|
| `User` | `id` | Public (`/register`) | Denied | Self only (`/auth/me`) | Via Profile/Auth only | *Deferred / Provisional (D-11)* |
| `DeveloperProfile` | `userId` | Auto-created on register | Denied | Self only | Self only | Cascade on User |
| `UserSkill` | `userId` | Self only | Self only | Self only | Self only (`PUT /profile/skills`) | Self only |
| `Skill` (Catalog) | Global Reference | Seed / Migration only | Authenticated (`GET /skills`) | Authenticated | Denied | Denied |
| `Repository` / `Issue` (Cache) | Global Public Cache | Backend GitHubService only | Authenticated (via Discovery) | Authenticated | Backend refresh only | Denied |
| `SavedIssue` | `userId` | Self only | Self (`WHERE userId`) | Self (`userId === req.user.id`) | N/A | Self (`userId === req.user.id`) |
| `Contribution` | `userId` | Self only | Self (`WHERE userId`) | Self (`userId === req.user.id`) | Self (`userId === req.user.id`) | Self (`userId === req.user.id`) |
| `ContributionNote` | `contribution.userId` | Contribution owner only | Contribution owner only | Contribution owner only | Contribution owner only | Contribution owner only |
| `PullRequest` | `contribution.userId` | Contribution owner only | Contribution owner only | Contribution owner only | Contribution owner only | Contribution owner only |

---

## 5. Authorization Enforcement Rules

1. **Never Trust Client-Supplied `userId`:** Ownership is always derived from the verified JWT payload (`req.user.id`), never from `req.body.userId` or query parameters.
2. **Backend-First Security:** Frontend route guards (`<ProtectedRoute>`) improve UX only; all security boundaries are enforced in Express middleware and Prisma repository queries.
3. **Nested Resource Ownership Check:** When accessing `/contributions/:id/notes/:noteId` or `/contributions/:id/pull-requests/:prId`, the backend verifies both `contribution.userId === req.user.id` **and** `child.contributionId === contribution.id`.
4. **Consistent Unauthorized vs. Forbidden Responses:**
   - Missing, malformed, or expired JWT → `401 Unauthorized` (`AUTHENTICATION_REQUIRED`).
   - Authenticated user attempting to access/modify another user's resource → `403 Forbidden` (`FORBIDDEN_RESOURCE_ACCESS`) or `404` when avoiding existence disclosure (standardized in [api-specification.md](./api-specification.md)).
