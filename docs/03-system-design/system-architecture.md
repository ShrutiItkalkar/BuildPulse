# BUILDPULSE — SYSTEM ARCHITECTURE

**Document ID:** BP-SYS-003
**Version:** 1.0
**Related Docs:** [TRD.md](../02-technical/TRD.md) · [database-design.md](./database-design.md) · [api-specification.md](./api-specification.md)

---

## 1. High-Level System Architecture

BuildPulse uses a decoupled client–server PERN architecture deployed across managed cloud platforms, with the Express backend acting as the sole gateway to PostgreSQL and the GitHub REST API.

```mermaid
flowchart TD
    User["Developer Browser"] -->|"HTTPS / React SPA"| Vercel["Frontend Hosting (Vercel)\nReact + Tailwind CSS + Recharts"]
    Vercel -->|"HTTPS REST JSON (/api/v1)\nCookies or Bearer JWT"| Render["Backend Hosting (Render)\nNode.js + Express.js API"]

    subgraph BackendCore["BuildPulse Express Application"]
        MW["Middleware Pipeline\nCORS · Helmet · RateLimit · Auth · Zod"]
        Modules["Domain Modules\nAuth · Profile · Discovery · Scoring · Workspace · Analytics"]
        Gateway["GitHub Integration Gateway\nRate-Limit Guard · Normalizer · Cache Policy"]
        MW --> Modules
        Modules --> Gateway
    end

    Render --- BackendCore
    Modules -->|"Prisma ORM (TLS / SQL)"| DB[("PostgreSQL\nNeon or Supabase")]
    Gateway -->|"Read/Write Cached Snapshots"| DB
    Gateway -->|"HTTPS REST API v3\n(Server Token / User OAuth)"| GitHub["GitHub REST API"]
```

---

## 2. Low-Level Component Architecture

Inside the backend and frontend, components obey strict directional dependencies so business logic and scoring engines remain pure, isolated, and easily testable.

```mermaid
flowchart LR
    subgraph Frontend["React Frontend (src/)"]
        Pages["Route Pages & Layouts"]
        Feat["Feature Modules\n(discovery, workspace, analytics, etc.)"]
        Hooks["Feature Hooks & ApiClient"]
        UI["Reusable UI Primitives & ThemeProvider"]
        Pages --> Feat
        Feat --> Hooks
        Feat --> UI
    end

    subgraph Backend["Express Backend (src/)"]
        Routes["Routes Layer\n(*.routes.js)"]
        Ctrl["Controllers Layer\n(*.controller.js)"]
        Svc["Services Layer\n(*.service.js)"]
        Scoring["Pure Scoring Engines\n(SkillMatch, RepoHealth, Readiness)"]
        Repo["Data Access Layer\n(*.repository.js / Prisma)"]
        GHClient["GitHub Gateway\n(GitHubClient + Normalizers)"]

        Routes --> Ctrl
        Ctrl --> Svc
        Svc --> Scoring
        Svc --> Repo
        Svc --> GHClient
        GHClient --> Repo
    end

    Hooks -->|"JSON / HTTPS"| Routes
    Repo -->|"SQL"| PG[("PostgreSQL")]
    GHClient -->|"HTTPS"| GHAPI["GitHub REST API"]
```

---

## 3. Frontend–Backend Communication Flow

Standard request lifecycle demonstrating middleware order, validation, ownership verification, and uniform JSON response envelopes.

```mermaid
sequenceDiagram
    participant Client as React ApiClient
    participant CORS as CORS & Helmet
    participant RL as Rate Limiter
    participant Auth as Auth Middleware (JWT)
    participant Val as Validation Middleware (Zod)
    participant Ctrl as Controller
    participant Svc as Domain Service
    participant DB as Prisma / PostgreSQL
    participant Err as Error Handler

    Client->>CORS: HTTPS Request (/api/v1/contributions/:id)
    CORS->>RL: Origin allowed
    RL->>Auth: Within rate quota
    Auth->>Auth: Verify JWT signature & expiration
    alt Missing or Invalid JWT
        Auth-->>Err: Throw AuthenticationError (401)
        Err-->>Client: { success: false, error: { code: "AUTHENTICATION_REQUIRED" } }
    else Valid JWT (req.user populated)
        Auth->>Val: Pass req
        Val->>Val: Validate params/query/body schemas
        alt Validation Failed
            Val-->>Err: Throw ValidationError (422)
            Err-->>Client: { success: false, error: { code: "VALIDATION_ERROR", details: [...] } }
        else Valid Input
            Val->>Ctrl: Execute controller
            Ctrl->>Svc: Call service(req.user.id, validatedData)
            Svc->>DB: Query record by id
            alt Record belongs to another user
                Svc-->>Err: Throw AuthorizationError (403)
                Err-->>Client: 403 Forbidden
            else Record owned by req.user.id
                DB-->>Svc: Domain entity
                Svc-->>Ctrl: DTO
                Ctrl-->>Client: 200 OK { success: true, data: ... }
            end
        end
    end
```

---

## 4. GitHub API Integration & Caching Flow

Protects GitHub rate limits (`5,000 req/hr` core, `30 req/min` search) while maintaining transparency via `lastFetchedAt` timestamps and graceful degradation.

```mermaid
flowchart TD
    Req["Service requests Repo / Issue / Health data"] --> CheckCache["Query PostgreSQL Repository / Issue cache"]
    CheckCache --> IsFresh{"Cached & within TTL?\n(Repo/Health: 6h, Issue: 1h)\n& !forceRefresh"}
    IsFresh -- "Yes" --> ReturnFresh["Return cached record (isStale: false, lastFetchedAt)"]
    IsFresh -- "No" --> CheckQuota{"Internal rate-limit tracker:\nX-RateLimit-Remaining > 20?"}
    CheckQuota -- "No" --> HasStale{"Stale cache exists?"}
    HasStale -- "Yes" --> ReturnStale["Return stale cache (isStale: true, warning: 'Rate limit low')"]
    HasStale -- "No" --> RateErr["Throw RateLimitError (429 / 503)"]
    CheckQuota -- "Yes" --> CallGH["HTTP GET to GitHub REST API (timeout: 8000ms)"]
    CallGH --> ParseHeaders["Update X-RateLimit-Remaining & Reset"]
    ParseHeaders --> RespOK{"HTTP Status?"}
    RespOK -- "200 OK" --> Normalize["Normalize response (exclude PRs from /issues, extract fields)"]
    Normalize --> UpsertDB["Upsert cache snapshot + lastFetchedAt in PostgreSQL"]
    UpsertDB --> ReturnLive["Return fresh normalized data"]
    RespOK -- "404 Not Found" --> Handle404["Mark resource/community-file unavailable or return 404"]
    RespOK -- "403 / 429 / 5xx / Timeout" --> HasStale
```

---

## 5. Authentication Flow (Email/Password + Optional GitHub OAuth)

```mermaid
flowchart TD
    subgraph EmailAuth["Primary Authentication (Email + Password)"]
        R1["POST /auth/register"] --> R2["Validate + Hash password (bcrypt)"]
        R2 --> R3["Create User + DeveloperProfile"]
        R3 --> R4["Sign JWT (userId, role)"]
        R4 --> R5["Issue Session (HttpOnly Cookie / Token per D-02)"]

        L1["POST /auth/login"] --> L2["Lookup User + bcrypt.compare"]
        L2 --> R4
    end

    subgraph GitHubOAuth["Optional GitHub Account Connection (FR-011)"]
        G1["Authenticated User clicks 'Connect GitHub'"] --> G2["GET /api/v1/auth/github/connect"]
        G2 --> G3["Generate cryptographic state token (short-lived signed cookie)"]
        G3 --> G4["Redirect to github.com/login/oauth/authorize (scope=read:user)"]
        G4 --> G5["GitHub redirects to /api/v1/auth/github/callback?code=...&state=..."]
        G5 --> G6{"Verify state matches signed cookie?"}
        G6 -- "No" --> G7["Abort 403 CSRF mismatch"]
        G6 -- "Yes" --> G8["Exchange code for token (server-to-server)"]
        G8 --> G9["GET https://api.github.com/user -> extract githubId & login"]
        G9 --> G10["Save githubId + githubUsername on DeveloperProfile (+ encrypted token if retained)"]
        G10 --> G11["Redirect to Frontend /profile?github=connected"]
    end
```

---

## 6. Recommendation Engine Flow

Deterministic, versioned (`match-v1.0`), rule-based matching pipeline with zero AI dependencies.

```mermaid
flowchart TD
    In1["Developer Profile\n(skills + proficiency, experienceLevel, interests)"] --> Prep
    In2["Candidate Issues + Parent Repos\n(primaryLanguage, topics, labels, title, body)"] --> Prep

    Prep["1. Normalize Terms\nMap aliases via Skill Normalization Dictionary\n(e.g., 'reactjs' -> 'react')"] --> Extract["2. Extract Issue Technical Signals\nScan repo language, topics, labels, title, body"]
    Extract --> ScoreCalc["3. Apply Weighted Rubric (0-100)\n- Primary Language (40)\n- Technical Overlap (30)\n- Experience & Label Fit (20)\n- Interest Alignment (10)"]
    ScoreCalc --> GapCalc["4. Compute Skill Gaps\ndetectedSkills MINUS userSkills"]
    GapCalc --> MissingCheck["5. Flag Missing Signals\n(e.g., repo.language == null -> +0 pts, explicit note)"]
    MissingCheck --> Explain["6. Build Human-Readable Reasons[] & Disclaimer"]
    Explain --> Sort["7. Sort Descending by Score\nTie-break: recent updated_at -> issueNumber"]
    Sort --> Out["Return Ranked Recommendations"]
```
