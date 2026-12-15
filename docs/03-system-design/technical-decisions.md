# BUILDPULSE — TECHNICAL DECISION REGISTER

**Document ID:** BP-SYS-007
**Version:** 1.0
**Baseline Reference:** [BuildPulse_TRD.md](../BuildPulse_TRD.md) (Sections 25 & 26)
**Status:** Phase 1 Review — Contains Finalized & Unresolved Decisions

---

## Part 1: Finalized Architectural Decisions (ADRs)

### ADR-001: PERN Stack & Separate Frontend/Backend Deployment
- **Decision:** Use React.js + Tailwind CSS + Recharts (Vercel) decoupled from Node.js + Express.js (Render) and PostgreSQL (Neon/Supabase).
- **Reason:** Matches project constraints, enforces clean REST API boundaries, and allows independent scaling and deployment of UI and API.
- **Alternatives Considered:** Monolithic Next.js full-stack app; Django/FastAPI backend.
- **Advantages:** Clear separation of concerns, interview-friendly REST architecture, reusable API for future clients.
- **Disadvantages:** Cross-origin CORS/cookie setup required between Vercel and Render; cold starts on Render starter tiers.
- **Consequences:** All shared contracts must be explicitly documented in `api-specification.md`; `/api/v1/health` probe is mandatory.

### ADR-002: PostgreSQL + Prisma ORM Instead of MongoDB
- **Decision:** Use relational PostgreSQL with Prisma ORM.
- **Reason:** BuildPulse manages strongly relational ownership graphs (`User` → `Contribution` → `Note`/`PullRequest`/`StatusHistory`, M:N `UserSkill`) and analytics aggregations (`GROUP BY` language/week).
- **Alternatives Considered:** MongoDB + Mongoose.
- **Advantages:** Foreign-key integrity, unique constraints (`(userId, issueId)`), transactional updates, type-safe migrations.
- **Disadvantages:** Requires explicit schema migrations for structural changes.
- **Consequences:** `JSONB` is restricted selectively to variable GitHub snapshots (`labels`, `healthBreakdown`), never replacing relational keys.

### ADR-003: Modular Layered Backend Architecture
- **Decision:** Enforce `Routes -> Controllers -> Services -> Repositories -> Prisma` plus an isolated `integrations/github` gateway.
- **Reason:** Prevents business logic and GitHub API calls from leaking into route handlers and makes scoring engines unit-testable without HTTP or DB mocks.
- **Alternatives Considered:** Fat Express controllers querying Prisma directly.
- **Advantages:** High maintainability, easy unit testing, clean error propagation.
- **Disadvantages:** More files/boilerplate per feature module.
- **Consequences:** Code reviews must reject direct Prisma or `fetch` calls inside routes or controllers.

### ADR-004: Deterministic Rule-Based Intelligence (No AI in MVP)
- **Decision:** Implement Skill Matching, Repository Health, and Contribution Readiness using transparent, versioned, rule-based algorithms.
- **Reason:** Guarantees explainability, deterministic testability, zero LLM API costs/latency, and strict adherence to Phase 1 rules.
- **Alternatives Considered:** LLM prompt scoring, vector embeddings.
- **Advantages:** Every score includes exact point-by-point reasoning; zero hallucination risk.
- **Disadvantages:** Keyword extraction relies on a curated Skill Normalization Dictionary rather than semantic NLP.
- **Consequences:** Scoring rules are versioned (`match-v1.0`, `health-v1.0`, `readiness-v1.0`) and isolated as pure functions.

### ADR-005: Backend-Proxied GitHub REST API with PostgreSQL Caching
- **Decision:** All GitHub REST API requests execute strictly from the backend using a server token (or optional user OAuth), caching `Repository` and `Issue` snapshots in PostgreSQL with `lastFetchedAt`.
- **Reason:** Protects credentials, solves the 60 req/hr unauthenticated limit, prevents per-render N+1 API bursts, and keeps a single source of truth for freshness.
- **Alternatives Considered:** Direct browser-to-GitHub API calls; Redis caching in MVP.
- **Advantages:** No extra Redis infrastructure needed in MVP; stale-cache fallback protects UX during GitHub rate limits.
- **Disadvantages:** Cached metadata can lag behind GitHub up to the configured TTL.
- **Consequences:** UI must always display `lastFetchedAt` freshness and provide a throttled manual refresh option.

### ADR-006: `BigInt` for GitHub Numeric IDs & `ContributionStatusHistory` Addition
- **Decision:** Store GitHub IDs (`githubRepoId`, `githubIssueId`, `githubUserId`) as PostgreSQL `BIGINT` (`BigInt`), and add `ContributionStatusHistory` alongside the 10 proposed entities.
- **Reason:** GitHub's newer repo/issue IDs exceed 32-bit `Int` limits (`2^31 - 1`), and `FR-048` / `FR-055` require accurate historical stage transition timestamps without conflating note edits with status progress.
- **Alternatives Considered:** `Int` IDs (risk of overflow crash); overwriting `updatedAt` on `Contribution` without history.
- **Advantages:** Future-proof ID storage; true chronological workspace history and accurate weekly activity metrics.
- **Disadvantages:** JSON responses must serialize `BigInt` fields to strings (or omit internal `BigInt` when UUID suffices).
- **Consequences:** Add a central `BigInt` JSON serializer helper in Express response utilities.

### ADR-007: Canonical Issue Detail Route (`/issues/:owner/:repo/:number`)
- **Decision:** Standardize the frontend route as `/issues/:owner/:repo/:number` (instead of `/issues/:id`).
- **Reason:** Matches the backend API (`/github/issues/:owner/:repo/:number`), works for newly discovered GitHub issues before local DB UUIDs are known, and produces readable shareable URLs.
- **Alternatives Considered:** Internal UUID `/issues/:id`.
- **Advantages:** Zero mismatch between Discovery API links and Frontend Router.
- **Disadvantages:** Slight URL length increase.
- **Consequences:** Frontend router and all discovery card links must use `owner/repo/number`.

---

## Part 2: Unresolved Decisions Requiring Your Approval

The 14 open questions identified in `BuildPulse_TRD.md` (Section 26) plus schema/UX clarifications are consolidated below with **provisional recommendations**. Please review and approve or adjust before Phase 2 begins.

| ID | Topic | Provisional Recommendation | Alternatives | Impact if Changed |
|---|---|---|---|---|
| **D-01** | **Email Verification & Password Recovery** | **Defer email verification & forgot-password email delivery to Post-MVP** (no SMTP service required in Phase 1). | Integrate Resend/Nodemailer + reset tokens in MVP. | Adds SMTP provider config, email templates, and token expiry tables. |
| **D-02** | **JWT Storage & Browser Session Strategy** | **HttpOnly, Secure Cookie** (`SameSite=Lax` with Vercel rewrite proxy OR `SameSite=None; Secure` + CORS origin check) with `24h` JWT expiration. | `localStorage` + `Authorization: Bearer` header (simpler cross-origin, weaker against XSS). | Affects `apiClient`, CORS setup, logout endpoint, and CSRF protections. |
| **D-03** | **GitHub Account Connection Method** | **GitHub OAuth App** with minimal `read:user` scope (`FR-011`) to verify username and profile connection. | **GitHub App** (heavier setup, finer permissions) OR manual username entry only without OAuth. | Changes `/auth/github/*` endpoints and env secrets. |
| **D-04** | **Public Browsing Without BuildPulse Login** | **Require BuildPulse login for `/discover` and analyzers**, while allowing logged-in users to browse GitHub **without** connecting a personal GitHub OAuth account. | Allow unauthenticated Public Visitors to browse `/discover` (higher risk of draining shared backend GitHub quota). | Changes `user-roles.md` and route protection on `/discover`. |
| **D-05** | **Exact Skill-Match Scoring Weights** | Approve provisional **`match-v1.0`** rubric (`40` primary language, `30` tech overlap, `20` experience/label fit, `10` interests). | Equal weights (`25/25/25/25`) or configurable user weights. | Updates `SkillMatchingService` constants and unit test expectations. |
| **D-06** | **Exact Repository Health Weights** | Approve provisional **`health-v1.0`** rubric (`30` commits, `25` PRs, `20` issues, `15` docs, `10` hygiene) with available-weight normalization & archived override. | Strict unweighted checklist or require all 5 indicators. | Updates `RepositoryHealthService` constants and tests. |
| **D-07** | **Exact Contribution Readiness Weights** | Approve provisional **`readiness-v1.0`** rubric (`25` clarity, `20` repro/motivation, `20` acceptance criteria, `15` labels/assignee, `10` discussion, `10` skill fit). | Separate issue-clarity score from skill-fit score entirely. | Updates `ContributionReadinessService` and UI card breakdown. |
| **D-08** | **Cache TTL & Refresh Policy** | **6 hours** for Repository metadata & Health; **1 hour** for Issue details/comments; manual `?refresh=true` throttled to 1/5 min. | Shorter TTL (`15–30 min`) or on-demand live fetch always. | Impacts GitHub rate-limit consumption and freshness UX. |
| **D-09** | **Separate Saved Issues vs. Contributions Lifecycle** | **Keep separate** (`SavedIssue` = bookmark; `Contribution` = tracked workflow), with a 1-click "Promote to Contribution" action. | Merge into a single table with `SAVED` status (mixes passive bookmarks into analytics). | Simplifies schema slightly but complicates analytics denominator. |
| **D-10** | **Multiple Pull Requests per Contribution** | **Support multiple `PullRequest` rows** (`1:N`) per contribution. | Store a single `prUrl` column directly on `Contribution`. | Dropping `PullRequest` table loses multi-PR support and PR metadata. |
| **D-11** | **Account Deletion & Data Export** | **Include `DELETE /api/v1/profile/account` in Phase 1.1 / Post-MVP** unless privacy compliance requires it at launch (Cascade rules are already ready in Prisma). | Implement self-service account deletion immediately in MVP. | Adds 1 password-confirmed endpoint and confirmation modal. |
| **D-12** | **Final Hosted PostgreSQL Provider** | **Neon PostgreSQL** (generous serverless tier, native Prisma `directUrl` + pooled URL workflow). | **Supabase PostgreSQL**. | Only affects connection string configuration, not schema or queries. |
| **D-13** | **Final Automated Test Framework** | **Vitest + Supertest + React Testing Library** (single fast runner across Vite React frontend and Node backend). | **Jest** on backend + Vitest on frontend. | Changes devDependencies and test script syntax slightly. |
| **D-14** | **Analytics Time Zone & Activity Week Definition** | **Standardize weekly buckets on UTC ISO weeks (Mon–Sun)** in MVP, labeled clearly in the UI. | Accept client IANA `tz` query param (`America/...`, `Asia/Kolkata`) in PostgreSQL `AT TIME ZONE`. | Adds timezone offset parameter to `GET /analytics/activity`. |
