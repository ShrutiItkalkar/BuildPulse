# BUILDPULSE — USER JOURNEY AND WORKFLOW DIAGRAMS

**Document ID:** BP-SYS-002
**Version:** 1.0
**Related Docs:** [PRD.md](../01-product/PRD.md) · [TRD.md](../02-technical/TRD.md) · [system-architecture.md](./system-architecture.md)

---

## 1. End-to-End Core Journey

$$\text{DISCOVER} \rightarrow \text{EVALUATE} \rightarrow \text{PLAN} \rightarrow \text{CONTRIBUTE} \rightarrow \text{TRACK} \rightarrow \text{GROW}$$

```mermaid
flowchart LR
    D["1. DISCOVER (Search & Match)"] --> E["2. EVALUATE (Repo Health & Readiness)"]
    E --> P["3. PLAN (Save & Take Notes)"]
    P --> C["4. CONTRIBUTE (Fork, Code & Submit PR on GitHub)"]
    C --> T["5. TRACK (Attach PR URL & Update Status)"]
    T --> G["6. GROW (Review Analytics & Skill Gaps)"]
```

---

## 2. Registration and Login Flow

Covers `US-001` and `FR-001`–`FR-006`.

```mermaid
sequenceDiagram
    actor Visitor as Public Visitor
    participant UI as React Auth UI
    participant API as Express Auth API
    participant DB as PostgreSQL

    Visitor->>UI: Opens /register and submits email, password, displayName
    UI->>UI: Client-side format validation
    UI->>API: POST /api/v1/auth/register
    API->>API: Validate schema & normalize email
    API->>DB: Check existing User by email
    alt Email already exists
        DB-->>API: Existing user found
        API-->>UI: 409 Conflict ("Email already registered")
        UI-->>Visitor: Show inline validation error
    else Email available
        API->>API: Hash password with bcrypt (cost >= 12)
        API->>DB: Transaction: Create User + DeveloperProfile
        DB-->>API: User & Profile created
        API->>API: Sign JWT session token
        API-->>UI: 201 Created + Set session / user payload
        UI-->>Visitor: Redirect to /profile or /dashboard
    end

    Note over Visitor,DB: Returning User Login
    Visitor->>UI: Opens /login and submits email + password
    UI->>API: POST /api/v1/auth/login
    API->>DB: Find User by normalized email
    API->>API: bcrypt.compare(password, passwordHash)
    alt Invalid email or password
        API-->>UI: 401 Unauthorized ("Invalid email or password")
        UI-->>Visitor: Display generic error
    else Valid credentials
        API->>API: Sign JWT session token
        API-->>UI: 200 OK + Authenticated session
        UI-->>Visitor: Redirect to /dashboard
    end
```

---

## 3. Developer Profile Creation & Skill Setup Flow

Covers `US-002` and `FR-007`–`FR-011`.

```mermaid
flowchart TD
    Start["Developer navigates to /profile"] --> Fetch["GET /api/v1/profile & GET /api/v1/skills"]
    Fetch --> Form["Display current profile, experience level, interests & skill catalog"]
    Form --> EditProfile["Update displayName, bio, experienceLevel, areasOfInterest"]
    EditProfile --> SaveProfile["PUT /api/v1/profile"]
    SaveProfile --> ValidProfile{"Valid payload?"}
    ValidProfile -- "No" --> ShowErr["Display field-level 422 errors"]
    ValidProfile -- "Yes" --> PersistProfile["Update DeveloperProfile in PostgreSQL"]
    PersistProfile --> EditSkills["Select/remove skills + proficiency levels"]
    EditSkills --> SaveSkills["PUT /api/v1/profile/skills"]
    SaveSkills --> TxSkills["DB Transaction: replace UserSkill rows for userId"]
    TxSkills --> OptionalGH{"Connect GitHub account?"}
    OptionalGH -- "Yes" --> OAuth["Redirect to GitHub OAuth -> Callback verifies login"]
    OptionalGH -- "No" --> Done["Profile ready for Personalized Recommendations"]
    OAuth --> Done
```

---

## 4. Issue Discovery Flow

Covers `US-003` and `FR-012`–`FR-021`, enforcing GitHub reality rules (excluding pull requests returned by `/issues` and tracking freshness timestamps).

```mermaid
flowchart TD
    Open["Developer opens /discover"] --> Input["Enter query + filters (language, labels, good first issue, help wanted)"]
    Input --> Req["GET /api/v1/github/issues?q=...&language=...&labels=...&page=1"]
    Req --> CacheCheck{"Recent search/cache valid?"}
    CacheCheck -- "Yes" --> ReturnCached["Return normalized issues + lastFetchedAt"]
    CacheCheck -- "No" --> CallGH["Backend calls GitHub Search API (is:issue is:open)"]
    CallGH --> GHStatus{"GitHub Response?"}
    GHStatus -- "403 / 429 Rate Limit" --> Fallback{"Stale DB cache available?"}
    Fallback -- "Yes" --> StaleResp["Return cached issues + rate-limit freshness warning"]
    Fallback -- "No" --> ErrBanner["Return 429/503 -> UI shows retry guidance"]
    GHStatus -- "5xx / Timeout" --> ErrBanner
    GHStatus -- "200 OK" --> FilterPR["Filter out any item with pull_request property"]
    FilterPR --> Upsert["Normalize & upsert Repository + Issue snapshots with lastFetchedAt"]
    Upsert --> Render["Render Issue Cards (title, repo, labels, language, GitHub link, Save button)"]
    Render --> Inspect["Developer clicks an issue -> Navigate to /issues/:owner/:repo/:number"]
```

---

## 5. Personalized Issue Recommendation Flow

Covers `US-004` and `FR-022`–`FR-027`.

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant UI as Recommendations Page
    participant API as Recommendations Controller
    participant ProfileSvc as Profile & Skills Service
    participant MatchEngine as SkillMatchingService
    participant GH as GitHub / Cache Layer

    Dev->>UI: Opens /recommendations
    UI->>API: GET /api/v1/recommendations
    API->>ProfileSvc: Load DeveloperProfile + UserSkills
    alt User has zero skills configured
        ProfileSvc-->>API: Empty skill set
        API-->>UI: 200 OK (empty list + prompt to add skills in /profile)
        UI-->>Dev: Show "Add your skills to unlock tailored matches"
    else Skills present
        API->>GH: Fetch candidate open issues matching user languages/interests
        GH-->>API: Normalized Issues + Parent Repositories
        loop For each candidate issue
            API->>MatchEngine: evaluateMatch(profile, skills, issue, repo)
            MatchEngine->>MatchEngine: Normalize tokens -> compute 0-100 score -> identify matchedSkills & skillGaps -> build reasons[]
        end
        MatchEngine-->>API: Sorted recommendations (highest score first)
        API-->>UI: 200 OK + Ranked issues with score breakdown & disclaimer
        UI-->>Dev: Display ranked cards with Match %, Matched Skills, and Skill Gaps
    end
```

---

## 6. Repository Health Evaluation Flow

Covers `US-005` and `FR-028`–`FR-035`, explicitly separating missing data from negative evidence.

```mermaid
flowchart TD
    Trigger["Developer opens /issues/:owner/:repo/:number (Health Tab)"] --> Req["GET /api/v1/repositories/:owner/:repo/health"]
    Req --> Cache{"Health snapshot cached < 6h & !refresh?"}
    Cache -- "Yes" --> ReturnCache["Return cached health evaluation + lastEvaluatedAt"]
    Cache -- "No" --> FetchParallel["Backend fetches: repo metadata, recent commits, recent PRs, recent issues, community profile"]
    FetchParallel --> ArchiveCheck{"isArchived or isDisabled?"}
    ArchiveCheck -- "Yes" --> ArchivedOut["Score = 0, Status = ARCHIVED_INACTIVE, Explain archival"]
    ArchiveCheck -- "No" --> IndicatorLoop["Evaluate each indicator; mark unavailable if 404/409/timeout"]
    IndicatorLoop --> Sufficient{"At least 2 weighted indicators available?"}
    Sufficient -- "No" --> InsuffOut["Status = INSUFFICIENT_DATA, list missing indicators"]
    Sufficient -- "Yes" --> CalcScore["Normalize score across available weights only (0-100)"]
    CalcScore --> Persist["Save health snapshot + lastEvaluatedAt to Repository table"]
    Persist --> Display["UI renders score, evidence table, missing-data badges & non-guarantee disclaimer"]
```

---

## 7. Contribution Readiness Evaluation Flow

Covers `US-006` and `FR-036`–`FR-042`.

```mermaid
flowchart TD
    Trigger["Developer inspects Readiness Panel on /issues/:owner/:repo/:number"] --> Req["GET /api/v1/issues/:owner/:repo/:number/readiness"]
    Req --> LoadData["Load cached/fresh Issue, Comments (sample), Parent Repo & User Skills"]
    LoadData --> Heuristics["Run deterministic heuristics"]
    Heuristics --> H1["1. Description clarity (length, markdown structure, code/file refs)"]
    Heuristics --> H2["2. Repro steps (or motivation/proposal if enhancement/docs)"]
    Heuristics --> H3["3. Acceptance criteria / expected behavior / checklists"]
    Heuristics --> H4["4. Labels & Assignee check (good first issue vs blocked / already assigned)"]
    Heuristics --> H5["5. Discussion context (comment count & maintainer participation)"]
    Heuristics --> H6["6. User skill compatibility (from SkillMatchingService)"]
    H1 & H2 & H3 & H4 & H5 & H6 --> Aggregate["Compute 0-100 Readiness Score + presentSignals[] + missingOrRiskSignals[]"]
    Aggregate --> Resp["Return score, checklist, potential difficulties & clarity disclaimer"]
```

---

## 8. Saving and Tracking Contributions Flow

Covers `US-007` and `FR-043`–`FR-049`, including manual status lifecycle and ownership checks.

```mermaid
stateDiagram-v2
    [*] --> Discovered: Search / Recommendation
    Discovered --> SavedIssue: Save Issue (Bookmark)
    Discovered --> INTERESTED: Start Tracking Directly
    SavedIssue --> INTERESTED: Promote to Workspace Contribution
    INTERESTED --> PLANNING: Read codebase & write approach notes
    PLANNING --> IN_PROGRESS: Fork, branch & implement fix on GitHub
    IN_PROGRESS --> PR_SUBMITTED: Open PR on GitHub & attach PR URL
    PR_SUBMITTED --> MERGED: Maintainer merges PR; user updates status manually
    MERGED --> [*]

    note right of PR_SUBMITTED
        All status transitions in MVP
        are manual user updates.
        Multiple PR URLs supported.
    end note
```

```mermaid
sequenceDiagram
    actor Dev as Developer
    participant UI as Workspace UI
    participant API as Workspace API
    participant DB as PostgreSQL

    Dev->>UI: Clicks "Save Issue" on issue card
    UI->>API: POST /api/v1/saved-issues { owner, repo, issueNumber }
    API->>DB: Ensure Issue cached; insert SavedIssue(userId, issueId)
    API-->>UI: 201 Created (or 409 if already saved)

    Dev->>UI: Clicks "Track in Workspace"
    UI->>API: POST /api/v1/contributions { issueId, status: "INTERESTED" }
    API->>DB: Transaction: Insert Contribution + initial ContributionStatusHistory
    API-->>UI: 201 Created -> Navigate to /workspace/:id

    Dev->>UI: Adds note & moves status to IN_PROGRESS
    UI->>API: POST /api/v1/contributions/:id/notes & PATCH /api/v1/contributions/:id
    API->>DB: Verify contribution.userId === req.user.id; save note & status history
    API-->>UI: 200 OK

    Dev->>UI: Submits PR on GitHub; attaches PR URL & marks PR_SUBMITTED -> MERGED
    UI->>API: POST /api/v1/contributions/:id/pull-requests & PATCH /api/v1/contributions/:id
    API->>DB: Verify ownership; insert PullRequest; update status & mergedAt
    API-->>UI: 200 OK -> Reflected in Analytics
```

---

## 9. Developer Analytics Flow

Covers `US-008` and `FR-050`–`FR-057`, guaranteeing honest distinction between self-tracked data and verified GitHub activity.

```mermaid
flowchart LR
    Open["Developer opens /analytics"] --> Calls["Parallel API calls:\n1. GET /analytics/overview\n2. GET /analytics/activity\n3. GET /analytics/languages"]
    Calls --> Auth["Verify JWT & scope queries to req.user.id"]
    Auth --> Agg["PostgreSQL / Prisma aggregations over Contribution + PullRequest + Issue/Repository"]
    Agg --> CheckEmpty{"Total contributions == 0?"}
    CheckEmpty -- "Yes" --> EmptyState["Return zeroed overview + empty arrays -> UI renders onboarding CTA"]
    CheckEmpty -- "No" --> Insights["Generate rule-based growth insights (top language, stalled items, conversion rate)"]
    Insights --> Render["Render KPI cards + Recharts (Status, Weekly Activity, Language Distribution)"]
    Render --> Banner["Always display 'Self-tracked workspace data (not GitHub-verified)' notice"]
```
