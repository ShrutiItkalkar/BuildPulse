# BUILDPULSE — BACKEND REST API SPECIFICATION

**Document ID:** BP-SYS-005
**Version:** 1.0
**Base Prefix:** `/api/v1`
**Content Type:** `application/json`
**Related Docs:** [TRD.md](../02-technical/TRD.md) · [user-roles.md](./user-roles.md) · [database-design.md](./database-design.md)

---

## 1. Global API Conventions

### 1.1 Standard Response Envelopes

**Success Envelope:**
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "hasNextPage": true
  }
}
```
*(Note: `meta` is included on paginated or freshness-annotated responses.)*

**Error Envelope:**
```json
{
  "success": false,
  "message": "Validation failed",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "email", "message": "Must be a valid email address" }
    ]
  }
}
```

### 1.2 Standard Error Codes & HTTP Statuses

| HTTP Status | Error Code | When Returned |
|---|---|---|
| `400` | `BAD_REQUEST` | Malformed JSON or structurally invalid request |
| `401` | `AUTHENTICATION_REQUIRED` / `INVALID_CREDENTIALS` | Missing, expired, or invalid JWT / bad login credentials |
| `403` | `FORBIDDEN_RESOURCE_ACCESS` | Authenticated user attempts to access/mutate another user's private record |
| `404` | `RESOURCE_NOT_FOUND` | Requested entity or GitHub repo/issue does not exist |
| `409` | `RESOURCE_CONFLICT` | Duplicate email, duplicate `SavedIssue`, duplicate `Contribution`, or duplicate PR URL |
| `422` | `VALIDATION_ERROR` | Schema validation failed (missing required field, invalid enum, bad URL) |
| `429` | `RATE_LIMIT_EXCEEDED` | BuildPulse endpoint limiter or upstream GitHub rate limit exceeded |
| `500` | `INTERNAL_SERVER_ERROR` | Unhandled server exception (stack traces never exposed in production) |
| `502` / `503` | `GITHUB_API_ERROR` / `SERVICE_UNAVAILABLE` | Upstream GitHub failure, timeout, or database unavailability |

### 1.3 Common Validation Rules
- **UUID Params (`:id`, `:noteId`, `:prId`):** Must be valid UUID v4.
- **GitHub Params (`:owner`, `:repo`):** Must match `^[a-zA-Z0-9_.-]{1,100}$`; `:number` must be a positive integer.
- **Pagination:** `page >= 1` (default `1`), `1 <= limit <= 50` (default `20`).

---

## 2. System Health Endpoint

### `GET /api/v1/health`
- **Purpose:** Readiness/liveness check for deployment monitoring (Render).
- **Auth:** Public.
- **Params / Body:** None.
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Service is healthy",
    "data": {
      "status": "ok",
      "database": "connected",
      "timestamp": "2026-12-14T02:00:00.000Z"
    }
  }
  ```
- **Error Responses:** `503 SERVICE_UNAVAILABLE` if PostgreSQL probe fails.

---

## 3. Module 1: Authentication & GitHub Connection

### `POST /api/v1/auth/register`
- **Purpose:** Register a new Developer account and initialize an empty `DeveloperProfile`.
- **Auth:** Public (IP rate-limited: 10 req / 15 min).
- **Validation:** `email` (valid email, max 255), `password` (min 8 chars, max 72, at least 1 letter & 1 number), `displayName` (2–100 chars).
- **Request Body:**
  ```json
  {
    "email": "aarav@example.edu",
    "password": "StrongPassword123",
    "displayName": "Aarav Sharma"
  }
  ```
- **Success (`201 Created`):** Sets HttpOnly session cookie (per Decision D-02) and returns user summary (never `passwordHash`).
  ```json
  {
    "success": true,
    "message": "Account registered successfully",
    "data": {
      "user": {
        "id": "uuid",
        "email": "aarav@example.edu",
        "role": "DEVELOPER",
        "displayName": "Aarav Sharma"
      }
    }
  }
  ```
- **Errors:** `409 RESOURCE_CONFLICT` (email already registered), `422 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/login`
- **Purpose:** Authenticate an existing user.
- **Auth:** Public (IP rate-limited: 10 req / 15 min).
- **Validation:** `email` (valid email), `password` (non-empty string).
- **Request Body:**
  ```json
  {
    "email": "aarav@example.edu",
    "password": "StrongPassword123"
  }
  ```
- **Success (`200 OK`):** Same user object structure + session cookie/token.
- **Errors:** `401 INVALID_CREDENTIALS` (`"Invalid email or password"`), `422 VALIDATION_ERROR`, `429 RATE_LIMIT_EXCEEDED`.

### `POST /api/v1/auth/logout`
- **Purpose:** Clear active authentication cookie/session.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):** `{ "success": true, "message": "Logged out successfully", "data": null }`
- **Errors:** `401 AUTHENTICATION_REQUIRED`.

### `GET /api/v1/auth/me`
- **Purpose:** Retrieve current authenticated user identity and basic profile summary for session hydration.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Authenticated user retrieved",
    "data": {
      "id": "uuid",
      "email": "aarav@example.edu",
      "role": "DEVELOPER",
      "profile": {
        "displayName": "Aarav Sharma",
        "experienceLevel": "BEGINNER",
        "githubConnected": false,
        "githubUsername": null,
        "themePreference": "SYSTEM"
      }
    }
  }
  ```
- **Errors:** `401 AUTHENTICATION_REQUIRED`.

### `GET /api/v1/auth/github/connect` *(Provisional — Pending D-03)*
- **Purpose:** Initiates GitHub OAuth flow (`scope=read:user`) with cryptographic `state` parameter.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`302 Found`):** Redirects browser to `https://github.com/login/oauth/authorize?...`.
- **Errors:** `401 AUTHENTICATION_REQUIRED`, `503` if OAuth client env vars not configured.

### `GET /api/v1/auth/github/callback` *(Provisional — Pending D-03)*
- **Purpose:** Validates OAuth `state`, exchanges `code` for GitHub user identity, stores `githubUserId` & `githubUsername` on `DeveloperProfile`.
- **Auth:** Authenticated (`DEVELOPER`) + valid signed OAuth `state` cookie.
- **Query Params:** `code` (string), `state` (string).
- **Success (`302 Found`):** Redirects to `${FRONTEND_URL}/profile?github=connected`.
- **Errors:** `403` state mismatch, `502 GITHUB_API_ERROR`.

### `DELETE /api/v1/auth/github/disconnect` *(Provisional — Pending D-03)*
- **Purpose:** Clears GitHub connection fields and encrypted token from the user's `DeveloperProfile`.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):** `{ "success": true, "message": "GitHub account disconnected", "data": { "githubConnected": false } }`.

---

## 4. Module 1 (Continued): Developer Profile & Skills

### `GET /api/v1/profile`
- **Purpose:** Retrieve full developer profile and associated skills.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Profile retrieved successfully",
    "data": {
      "displayName": "Aarav Sharma",
      "bio": "CS sophomore exploring React and Node.js",
      "experienceLevel": "BEGINNER",
      "areasOfInterest": ["Frontend", "Testing"],
      "preferredLanguages": ["JavaScript", "TypeScript"],
      "preferredLabels": ["good first issue", "help wanted"],
      "themePreference": "DARK",
      "githubUsername": "aarav-dev",
      "githubConnected": true,
      "skills": [
        { "skillId": "uuid", "name": "JavaScript", "slug": "javascript", "category": "LANGUAGE", "proficiency": "COMFORTABLE" }
      ]
    }
  }
  ```
- **Errors:** `401 AUTHENTICATION_REQUIRED`.

### `PUT /api/v1/profile`
- **Purpose:** Update profile metadata, experience level, interests, and preferences.
- **Auth:** Authenticated (`DEVELOPER`).
- **Validation:** `displayName` (2–100 chars), `bio` (optional, max 500), `experienceLevel` (`BEGINNER|INTERMEDIATE|ADVANCED`), `areasOfInterest` (array <= 15 strings), `preferredLanguages` (array <= 10 strings), `preferredLabels` (array <= 10 strings), `themePreference` (`LIGHT|DARK|SYSTEM`), `githubUsername` (optional manual handle `^[a-zA-Z0-9-]{1,39}$` when not OAuth-locked).
- **Success (`200 OK`):** Returns updated profile object.
- **Errors:** `401`, `422 VALIDATION_ERROR`.

### `GET /api/v1/skills`
- **Purpose:** List available normalized skills from the `Skill` catalog.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `?search=react&category=FRAMEWORK` (optional).
- **Success (`200 OK`):** Array of `{ id, name, slug, category }`.

### `PUT /api/v1/profile/skills`
- **Purpose:** Replace the authenticated user's selected skills atomically.
- **Auth:** Authenticated (`DEVELOPER`).
- **Validation:** `skills` array (max 30 items) of `{ skillId: uuid, proficiency: "LEARNING"|"COMFORTABLE"|"PROFICIENT" }`; no duplicate `skillId` values; all `skillId`s must exist in `Skill`.
- **Request Body:**
  ```json
  {
    "skills": [
      { "skillId": "uuid-js", "proficiency": "PROFICIENT" },
      { "skillId": "uuid-react", "proficiency": "COMFORTABLE" }
    ]
  }
  ```
- **Success (`200 OK`):** Returns updated `skills` list.
- **Errors:** `401`, `422 VALIDATION_ERROR` (unknown `skillId` or duplicate entries).

---

## 5. Module 2: GitHub Integration & Smart Discovery

### `GET /api/v1/github/repositories`
- **Purpose:** Search public GitHub repositories via backend proxy.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `q` (optional search keywords), `language` (optional), `sort` (`stars|updated`, default `updated`), `page` (default `1`), `limit` (default `20`, max `30`).
- **Success (`200 OK`):** Paginated list of normalized repositories with `lastFetchedAt`.
- **Errors:** `401`, `422`, `429 RATE_LIMIT_EXCEEDED`, `502 GITHUB_API_ERROR`.

### `GET /api/v1/github/repositories/:owner/:repo`
- **Purpose:** Get normalized public metadata for a single GitHub repository (cached 6h).
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `refresh` (`true|false`, optional).
- **Success (`200 OK`):** Repository DTO including `id`, `githubRepoId` (string), `fullName`, `primaryLanguage`, `topics`, `stargazersCount`, `forksCount`, `isArchived`, `hasContributingGuide`, `htmlUrl`, `lastFetchedAt`, `isStale`.
- **Errors:** `401`, `404 RESOURCE_NOT_FOUND`, `422`, `429`, `502`.

### `GET /api/v1/github/issues`
- **Purpose:** Search open public GitHub issues (strictly excluding pull requests) with language and label filters.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `q` (optional keywords), `language` (optional), `labels` (comma-separated, e.g., `good first issue,help wanted`), `sort` (`updated|created|comments`, default `updated`), `page` (default `1`), `limit` (default `20`, max `30`).
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Issues retrieved successfully",
    "data": [
      {
        "issueId": "uuid-cached-issue",
        "repository": {
          "owner": "expressjs",
          "name": "express",
          "fullName": "expressjs/express",
          "primaryLanguage": "JavaScript"
        },
        "issueNumber": 5432,
        "title": "Improve error message for invalid middleware",
        "labels": [{ "name": "good first issue", "color": "7057ff" }],
        "state": "open",
        "commentsCount": 3,
        "isAssigned": false,
        "htmlUrl": "https://github.com/expressjs/express/issues/5432",
        "githubUpdatedAt": "2026-12-10T10:00:00.000Z",
        "lastFetchedAt": "2026-12-14T02:00:00.000Z",
        "isSaved": false,
        "isTracked": false
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 140, "hasNextPage": true }
  }
  ```
- **Errors:** `401`, `422`, `429`, `502`.

### `GET /api/v1/github/issues/:owner/:repo/:number`
- **Purpose:** Retrieve full normalized issue details + parent repository summary + user bookmark/tracking status (`isSaved`, `contributionId`).
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `refresh` (`true|false`, optional).
- **Success (`200 OK`):** Full issue DTO (`title`, `body`, `labels`, `commentsCount`, `assigneeLogin`, `authorLogin`, `htmlUrl`, `lastFetchedAt`) + parent `repository` DTO.
- **Errors:** `401`, `404 RESOURCE_NOT_FOUND` (also returned if `:number` refers to a PR rather than an issue), `422`, `502`.

### `GET /api/v1/github/connection`
- **Purpose:** Check user's GitHub account connection status and backend GitHub API readiness.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):** `{ "connected": true, "githubUsername": "aarav-dev", "connectedAt": "..." }`.

---

## 6. Module 3: Recommendations & Skill Matching

### `GET /api/v1/recommendations`
- **Purpose:** Return personalized, rule-ranked open issues tailored to the developer's profile, skills, and interests.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `page` (default `1`), `limit` (default `15`, max `30`), `minScore` (0–100, optional).
- **Success (`200 OK`):** List of issues each accompanied by `{ matchScore, tier, matchedSkills, skillGaps, reasons, missingSignals, scoringVersion }`. Returns empty array with guidance message if user has zero skills configured.
- **Errors:** `401`, `429`, `502`.

### `GET /api/v1/recommendations/:owner/:repo/:number`
- **Purpose:** Calculate detailed skill-match analysis for a specific GitHub issue against the current user's profile.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):** Full `SkillMatchResult` object (`scoringVersion: "match-v1.0"`, `score`, `tier`, `matchedSkills`, `skillGaps`, `reasons`, `missingSignals`, `disclaimer`).
- **Errors:** `401`, `404`, `422`, `502`.

---

## 7. Module 4: Repository Health Analyzer

### `GET /api/v1/repositories/:owner/:repo/health`
- **Purpose:** Evaluate and return evidence-based repository health score (`health-v1.0`) and indicator breakdown.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `refresh` (`true|false`, throttled).
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Repository health evaluated",
    "data": {
      "scoringVersion": "health-v1.0",
      "fullName": "expressjs/express",
      "healthScore": 86,
      "status": "HEALTHY_ACTIVE",
      "dataCompleteness": { "availableIndicators": 5, "totalIndicators": 5 },
      "indicators": {
        "commits": { "available": true, "score": 30, "max": 30, "evidence": "18 commits in last 30 days; last commit 2 days ago" },
        "pullRequests": { "available": true, "score": 25, "max": 25, "evidence": "12 PRs merged in last 90 days" },
        "issues": { "available": true, "score": 16, "max": 20, "evidence": "Active triage within 14 days" },
        "documentation": { "available": true, "score": 15, "max": 15, "evidence": "CONTRIBUTING.md, README, LICENSE detected" },
        "maintenance": { "available": true, "score": 10, "max": 10, "evidence": "Not archived; recently pushed" }
      },
      "missingIndicators": [],
      "lastEvaluatedAt": "2026-12-14T02:00:00.000Z",
      "disclaimer": "Informational activity assessment based on available GitHub indicators; not a guarantee of repository quality."
    }
  }
  ```
- **Errors:** `401`, `404`, `422`, `429`, `502`.

---

## 8. Module 5: Contribution Readiness Analyzer

### `GET /api/v1/issues/:owner/:repo/:number/readiness`
- **Purpose:** Evaluate issue clarity, repro steps, acceptance criteria, labels, discussion context, and user skill compatibility (`readiness-v1.0`).
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `refresh` (`true|false`, optional).
- **Success (`200 OK`):** Returns `{ scoringVersion, readinessScore, tier, breakdown, presentSignals, missingOrRiskSignals, evaluatedAt, disclaimer }`.
- **Errors:** `401`, `404`, `422`, `429`, `502`.

---

## 9. Module 2/6: Saved Issues

### `GET /api/v1/saved-issues`
- **Purpose:** List authenticated user's saved/bookmarked issues.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `page` (default `1`), `limit` (default `20`).
- **Success (`200 OK`):** Paginated list of saved items joined with `Issue` and `Repository` metadata + `isTracked` boolean.

### `POST /api/v1/saved-issues`
- **Purpose:** Bookmark a GitHub issue for the authenticated user (ensuring issue snapshot exists in DB).
- **Auth:** Authenticated (`DEVELOPER`).
- **Validation:** Either `{ issueId: uuid }` OR `{ owner, repo, issueNumber }`.
- **Request Body:** `{ "owner": "expressjs", "repo": "express", "issueNumber": 5432 }`
- **Success (`201 Created`):** Created `SavedIssue` record.
- **Errors:** `401`, `404` (GitHub issue not found), `409 RESOURCE_CONFLICT` (already saved), `422`.

### `DELETE /api/v1/saved-issues/:id`
- **Purpose:** Remove a saved issue bookmark owned by the authenticated user.
- **Auth:** Authenticated (`DEVELOPER`) + ownership check.
- **Success (`204 No Content`):** Empty body.
- **Errors:** `401`, `403 FORBIDDEN_RESOURCE_ACCESS`, `404 RESOURCE_NOT_FOUND`.

---

## 10. Module 6: Contribution Workspace, Notes & Pull Requests

### `GET /api/v1/contributions`
- **Purpose:** List the authenticated user's tracked contributions with optional status/language filters.
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `status` (`INTERESTED|PLANNING|IN_PROGRESS|PR_SUBMITTED|MERGED`, optional), `language` (optional), `page`, `limit`.
- **Success (`200 OK`):** Paginated list of contributions with nested `issue`, `repository`, PR count, and note count.

### `POST /api/v1/contributions`
- **Purpose:** Create a tracked contribution record (starting at `INTERESTED` by default) and log initial `ContributionStatusHistory`.
- **Auth:** Authenticated (`DEVELOPER`).
- **Validation:** `{ issueId: uuid }` OR `{ owner, repo, issueNumber }`; optional `status` (`ContributionStatus`, default `INTERESTED`).
- **Success (`201 Created`):** Created contribution DTO.
- **Errors:** `401`, `404`, `409 RESOURCE_CONFLICT` (already tracking this issue), `422`.

### `GET /api/v1/contributions/:id`
- **Purpose:** Retrieve full details of one owned contribution including issue snapshot, notes, pull requests, and status history timeline.
- **Auth:** Authenticated (`DEVELOPER`) + ownership check.
- **Success (`200 OK`):** Full contribution detail DTO.
- **Errors:** `401`, `403`, `404`.

### `PATCH /api/v1/contributions/:id`
- **Purpose:** Manually update contribution status (`INTERESTED`..`MERGED`) inside a DB transaction, appending to `ContributionStatusHistory` and updating `startedAt` / `submittedAt` / `mergedAt` timestamps as appropriate.
- **Auth:** Authenticated (`DEVELOPER`) + ownership check.
- **Validation:** `{ status: ContributionStatus }`.
- **Success (`200 OK`):** Updated contribution DTO.
- **Errors:** `401`, `403`, `404`, `422`.

### `DELETE /api/v1/contributions/:id`
- **Purpose:** Delete an owned contribution record (cascades its notes, PR links, and status history; leaves cached `Issue` intact).
- **Auth:** Authenticated (`DEVELOPER`) + ownership check.
- **Success (`204 No Content`):** Empty body.
- **Errors:** `401`, `403`, `404`.

### Notes Endpoints
- **`POST /api/v1/contributions/:id/notes`** (`201 Created`) — Body: `{ "content": "string (1..10000 chars)" }`. Requires ownership of `:id`.
- **`GET /api/v1/contributions/:id/notes`** (`200 OK`) — Lists notes ordered by `createdAt DESC`. Requires ownership of `:id`.
- **`PATCH /api/v1/contributions/:id/notes/:noteId`** (`200 OK`) — Body: `{ "content": "string" }`. Verifies ownership of `:id` AND `note.contributionId === :id`.
- **`DELETE /api/v1/contributions/:id/notes/:noteId`** (`204 No Content`) — Verifies ownership and parent match.

### Pull Request Reference Endpoints
- **`POST /api/v1/contributions/:id/pull-requests`** (`201 Created`) — Body: `{ "prUrl": "https://github.com/owner/repo/pull/123", "title": "optional", "notes": "optional" }`. Validates strict GitHub PR URL regex `^https://github\.com/[a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+/pull/\d+/?$`, extracts `prNumber`, checks uniqueness `(contributionId, prUrl)`.
- **`GET /api/v1/contributions/:id/pull-requests`** (`200 OK`) — Lists attached PR references for the owned contribution.
- **`DELETE /api/v1/contributions/:id/pull-requests/:prId`** (`204 No Content`) — Verifies ownership and parent match.

---

## 11. Module 7: Developer Analytics

### `GET /api/v1/analytics/overview`
- **Purpose:** Return high-level KPI totals, status counts, and rule-based growth insights computed solely from the authenticated user's tracked records.
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Analytics overview retrieved",
    "data": {
      "isSelfTrackedData": true,
      "disclaimer": "Metrics reflect your self-tracked BuildPulse workspace records and are not independently verified against GitHub.",
      "summary": {
        "totalTracked": 8,
        "savedIssuesCount": 14,
        "issuesAttempted": 5,
        "prsSubmitted": 3,
        "contributionsMerged": 2
      },
      "byStatus": {
        "INTERESTED": 2,
        "PLANNING": 1,
        "IN_PROGRESS": 2,
        "PR_SUBMITTED": 1,
        "MERGED": 2
      },
      "insights": [
        "JavaScript is your most tracked language (5 of 8 contributions).",
        "2 of 3 submitted PRs are marked as merged."
      ]
    }
  }
  ```

### `GET /api/v1/analytics/activity`
- **Purpose:** Return weekly contribution activity series (default last 12 weeks, UTC ISO week buckets — pending Decision D-14).
- **Auth:** Authenticated (`DEVELOPER`).
- **Query Params:** `weeks` (integer `4..52`, default `12`).
- **Success (`200 OK`):** Array of `{ weekStart: "2026-11-30", createdCount, statusUpdatesCount, mergedCount }` plus `isSelfTrackedData: true`.

### `GET /api/v1/analytics/languages`
- **Purpose:** Return contribution breakdown grouped by parent `Repository.primaryLanguage` (or `"Unknown"` when `null`).
- **Auth:** Authenticated (`DEVELOPER`).
- **Success (`200 OK`):** Array of `{ language, count, percentage, mergedCount }` sorted descending by `count`, plus `isSelfTrackedData: true`.
