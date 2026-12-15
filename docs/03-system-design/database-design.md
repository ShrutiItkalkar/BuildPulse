# BUILDPULSE — DATABASE DESIGN & PRISMA SCHEMA

**Document ID:** BP-SYS-004
**Version:** 1.0
**Database Engine:** PostgreSQL 15+
**ORM:** Prisma ORM
**Related Docs:** [PRD.md](../01-product/PRD.md) · [TRD.md](../02-technical/TRD.md) · [api-specification.md](./api-specification.md)

---

## 1. Entity Review & Justification

The baseline TRD proposed 10 entities:
`User`, `DeveloperProfile`, `Skill`, `UserSkill`, `Repository`, `Issue`, `SavedIssue`, `Contribution`, `ContributionNote`, `PullRequest`.

### Entity Audit Outcome

| Entity | Disposition | Rationale |
|---|---|---|
| `User` | **Kept** | Core authentication identity, role, email, and bcrypt password hash. |
| `DeveloperProfile` | **Kept** | Separates mutable developer career attributes, interests, and GitHub connection details (1:1) from core auth credentials. |
| `Skill` | **Kept** | Canonical, normalized skill dictionary (`slug`, `name`, `category`) ensuring consistent matching between profiles and issues. |
| `UserSkill` | **Kept** | Explicit M:N join table allowing per-user `proficiency` (`LEARNING`, `COMFORTABLE`, `PROFICIENT`) and timestamps. |
| `Repository` | **Kept** | Deduplicated public GitHub repository snapshot + cached health evaluation and `lastFetchedAt`. |
| `Issue` | **Kept** | Deduplicated public GitHub issue snapshot + cached readiness snapshot and `lastFetchedAt`. |
| `SavedIssue` | **Kept** | Lightweight bookmarking separate from active contribution tracking (`User` wants to remember an issue without committing to it in analytics). |
| `Contribution` | **Kept** | Active user-owned workspace tracking record across the 5 lifecycle stages (`INTERESTED` → `MERGED`). |
| `ContributionNote` | **Kept** | Multiple timestamped personal notes per contribution (setup steps, debugging logs, approach notes). |
| `PullRequest` | **Kept** | Supports 0, 1, or multiple manually attached PR URLs per contribution (e.g., follow-up PRs or split fixes). |
| **`ContributionStatusHistory`** | **Added (1 Entity)** | **Justification:** `FR-048` requires viewing *contribution history* and `FR-055` requires *weekly activity* analytics. Storing only `status` and `updatedAt` on `Contribution` overwrites prior stage timestamps and conflates editing a note with progressing a contribution. An append-only `ContributionStatusHistory` table provides a clean audit trail of stage transitions. |

---

## 2. Entity Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--|| DeveloperProfile : "has 1:1"
    User ||--o{ UserSkill : "possesses"
    Skill ||--o{ UserSkill : "referenced by"
    User ||--o{ SavedIssue : "bookmarks"
    User ||--o{ Contribution : "owns"
    Repository ||--o{ Issue : "contains"
    Issue ||--o{ SavedIssue : "bookmarked in"
    Issue ||--o{ Contribution : "tracked by"
    Contribution ||--o{ ContributionNote : "has notes"
    Contribution ||--o{ PullRequest : "links PRs"
    Contribution ||--o{ ContributionStatusHistory : "logs transitions"

    User {
        uuid id PK
        string email UK
        string passwordHash
        enum role
        datetime createdAt
        datetime updatedAt
    }

    DeveloperProfile {
        uuid id PK
        uuid userId FK,UK
        string displayName
        string bio
        enum experienceLevel
        string[] areasOfInterest
        string[] preferredLanguages
        enum themePreference
        bigint githubUserId UK
        string githubUsername
        boolean githubConnected
        datetime githubConnectedAt
        datetime updatedAt
    }

    Skill {
        uuid id PK
        string name UK
        string slug UK
        string category
    }

    UserSkill {
        uuid id PK
        uuid userId FK
        uuid skillId FK
        enum proficiency
        datetime createdAt
    }

    Repository {
        uuid id PK
        bigint githubRepoId UK
        string owner
        string name
        string fullName UK
        string primaryLanguage
        string[] topics
        int stargazersCount
        boolean isArchived
        int healthScore
        jsonb healthBreakdown
        datetime healthEvaluatedAt
        datetime lastFetchedAt
    }

    Issue {
        uuid id PK
        bigint githubIssueId UK
        uuid repositoryId FK
        int issueNumber
        string title
        text body
        string state
        jsonb labels
        int commentsCount
        string assigneeLogin
        string htmlUrl
        int readinessScore
        jsonb readinessBreakdown
        datetime lastFetchedAt
    }

    SavedIssue {
        uuid id PK
        uuid userId FK
        uuid issueId FK
        datetime createdAt
    }

    Contribution {
        uuid id PK
        uuid userId FK
        uuid issueId FK
        enum status
        datetime startedAt
        datetime submittedAt
        datetime mergedAt
        datetime createdAt
        datetime updatedAt
    }

    ContributionNote {
        uuid id PK
        uuid contributionId FK
        text content
        datetime createdAt
        datetime updatedAt
    }

    PullRequest {
        uuid id PK
        uuid contributionId FK
        string prUrl
        int prNumber
        string title
        text notes
        datetime submittedAt
    }

    ContributionStatusHistory {
        uuid id PK
        uuid contributionId FK
        enum fromStatus
        enum toStatus
        datetime changedAt
    }
```

---

## 3. Cardinality & Ownership Definitions

| Relationship | Cardinality | Ownership & Referential Action |
|---|---|---|
| `User` → `DeveloperProfile` | `1 : 1` | Owned by `User`; `onDelete: Cascade` |
| `User` → `UserSkill` ← `Skill` | `M : N` (via `UserSkill`) | Owned by `User`; `User` `Cascade`, `Skill` `Restrict` (prevent deleting in-use catalog skill) |
| `User` → `SavedIssue` | `1 : N` | Strictly owned by `User`; `onDelete: Cascade` |
| `User` → `Contribution` | `1 : N` | Strictly owned by `User`; `onDelete: Cascade` |
| `Repository` → `Issue` | `1 : N` | Shared public cache; `onDelete: Cascade` if repo cache purged (only when unreferenced by user records, or `Restrict`) |
| `Issue` → `SavedIssue` | `1 : N` | `onDelete: Restrict` (never silently wipe a user's saved bookmark when refreshing cache) |
| `Issue` → `Contribution` | `1 : N` | `onDelete: Restrict` (protects user contribution history even if issue closes on GitHub) |
| `Contribution` → `ContributionNote` | `1 : N` | Owned via `Contribution`; `onDelete: Cascade` |
| `Contribution` → `PullRequest` | `1 : N` | Owned via `Contribution`; `onDelete: Cascade` |
| `Contribution` → `ContributionStatusHistory` | `1 : N` | Owned via `Contribution`; `onDelete: Cascade` |

---

## 4. Keys, Unique Constraints, and Indexing Strategy

### 4.1 Critical Data-Type Decision: `BigInt` for GitHub IDs
Modern GitHub repository and issue numeric IDs exceed the 32-bit signed integer maximum (`2,147,483,647`). Storing `githubRepoId`, `githubIssueId`, and `githubUserId` as PostgreSQL `BIGINT` (`BigInt` in Prisma) prevents numeric overflow errors. (JSON API serializers must convert `BigInt` to `string` cleanly.)

### 4.2 Unique Constraints

| Table | Constraint | Purpose |
|---|---|---|
| `User` | `email` | One account per normalized email |
| `DeveloperProfile` | `userId`, `githubUserId` | Strict 1:1 profile; prevents two accounts binding the same GitHub ID |
| `Skill` | `slug`, `name` | Canonical deduplicated skill catalog |
| `UserSkill` | `(userId, skillId)` | Prevents duplicate skill entries on one profile |
| `Repository` | `githubRepoId`, `fullName` | Single cached row per GitHub repository |
| `Issue` | `githubIssueId`, `(repositoryId, issueNumber)` | Single cached row per GitHub issue |
| `SavedIssue` | `(userId, issueId)` | Prevents duplicate bookmarks (`BR-004`) |
| `Contribution` | `(userId, issueId)` | Prevents duplicate active workspace entries for the same issue (`BR-005`) |
| `PullRequest` | `(contributionId, prUrl)` | Prevents attaching the exact same PR URL twice to one contribution |

### 4.3 Indexing Recommendations

| Table | Index | Query Pattern Supported |
|---|---|---|
| `Repository` | `(primaryLanguage)`, `(lastFetchedAt)` | Language filtering and cache TTL checks |
| `Issue` | `(repositoryId, state)`, `(lastFetchedAt)`, `(githubUpdatedAt)` | Open issue lookups and cache freshness |
| `SavedIssue` | `(userId, createdAt)` | Listing user's saved issues newest-first |
| `Contribution` | `(userId, status)`, `(userId, updatedAt)` | Workspace status tabs/board & dashboard overview |
| `ContributionNote` | `(contributionId, createdAt)` | Chronological notes loading |
| `PullRequest` | `(contributionId)` | Fetching PRs attached to a contribution |
| `ContributionStatusHistory` | `(contributionId, changedAt)` | Weekly activity aggregations & timeline |

---

## 5. Normalization & Data Separation Analysis

- **Third Normal Form (3NF) Adherence:**
  - `Contribution` and `SavedIssue` **do not** store `issueTitle`, `repoFullName`, or `language`. Those attributes reside solely in `Issue` and `Repository`, eliminating update anomalies and duplicate GitHub strings.
  - Skills are normalized into `Skill` + `UserSkill` instead of a free-text `String[]` on `DeveloperProfile`, enabling deterministic matching and future skill metadata without data drift.
- **Selective Use of `JSONB`:**
  - `Issue.labels` (`[{ name, color }]`), `Repository.healthBreakdown`, and `Issue.readinessBreakdown` use `JSONB` because GitHub label payloads and nested evidence objects are variable-shape snapshots read as whole units rather than relational join targets.
- **Clear Boundary Between GitHub Facts & User Data:**
  - `Repository` and `Issue` represent **public GitHub state** (read-only to users, refreshed via `GitHubService`).
  - `DeveloperProfile`, `SavedIssue`, `Contribution`, `ContributionNote`, `PullRequest`, and `ContributionStatusHistory` represent **private user-owned state**.

---

## 6. Data Retention and Caching Considerations

1. **Orphaned Cache Pruning:** Cached `Repository` and `Issue` rows that are **not** referenced by any `SavedIssue` or `Contribution` and have `lastFetchedAt` older than `30 days` can be safely purged by a maintenance script/job without affecting any user data (`onDelete: Restrict` protects referenced issues).
2. **Closed GitHub Issues:** If a cached issue closes on GitHub while a user has it in `Contribution`, the `Issue.state` snapshot updates to `"closed"` on refresh, while the user's `Contribution` record and notes remain completely intact.
3. **OAuth Token Storage (if enabled):** `githubAccessTokenEnc` on `DeveloperProfile` is nullable, AES-256-GCM encrypted at the application layer, and nulled immediately upon GitHub disconnect (`FR-011`).

---

## 7. Complete Initial Prisma Schema (PostgreSQL)

> [!NOTE]
> Blueprint artifact for review prior to Phase 2 implementation. Do not run migrations during Phase 1.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

// ==========================================
// ENUMS
// ==========================================

enum UserRole {
  DEVELOPER
}

enum ExperienceLevel {
  BEGINNER
  INTERMEDIATE
  ADVANCED
}

enum SkillProficiency {
  LEARNING
  COMFORTABLE
  PROFICIENT
}

enum ThemePreference {
  LIGHT
  DARK
  SYSTEM
}

enum ContributionStatus {
  INTERESTED
  PLANNING
  IN_PROGRESS
  PR_SUBMITTED
  MERGED
}

// ==========================================
// USER & PROFILE DOMAIN
// ==========================================

model User {
  id           String   @id @default(uuid()) @db.Uuid
  email        String   @unique @db.VarChar(255)
  passwordHash String   @map("password_hash") @db.VarChar(255)
  role         UserRole @default(DEVELOPER)
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  profile       DeveloperProfile?
  skills        UserSkill[]
  savedIssues   SavedIssue[]
  contributions Contribution[]

  @@map("users")
}

model DeveloperProfile {
  id                   String          @id @default(uuid()) @db.Uuid
  userId               String          @unique @map("user_id") @db.Uuid
  displayName          String          @map("display_name") @db.VarChar(100)
  bio                  String?         @db.VarChar(500)
  experienceLevel      ExperienceLevel @default(BEGINNER) @map("experience_level")
  areasOfInterest      String[]        @default([]) @map("areas_of_interest")
  preferredLanguages   String[]        @default([]) @map("preferred_languages")
  preferredLabels      String[]        @default(["good first issue", "help wanted"]) @map("preferred_labels")
  themePreference      ThemePreference @default(SYSTEM) @map("theme_preference")

  // Optional GitHub Connection (FR-011)
  githubUserId         BigInt?         @unique @map("github_user_id") @db.BigInt
  githubUsername       String?         @map("github_username") @db.VarChar(100)
  githubConnected      Boolean         @default(false) @map("github_connected")
  githubConnectedAt    DateTime?       @map("github_connected_at")
  githubAccessTokenEnc String?         @map("github_access_token_enc") @db.Text

  createdAt            DateTime        @default(now()) @map("created_at")
  updatedAt            DateTime        @updatedAt @map("updated_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("developer_profiles")
}

model Skill {
  id        String   @id @default(uuid()) @db.Uuid
  name      String   @unique @db.VarChar(80)
  slug      String   @unique @db.VarChar(80)
  category  String   @db.VarChar(50) // e.g., "LANGUAGE", "FRAMEWORK", "DATABASE", "TOOLING"
  createdAt DateTime @default(now()) @map("created_at")

  userSkills UserSkill[]

  @@index([category])
  @@map("skills")
}

model UserSkill {
  id          String           @id @default(uuid()) @db.Uuid
  userId      String           @map("user_id") @db.Uuid
  skillId     String           @map("skill_id") @db.Uuid
  proficiency SkillProficiency @default(COMFORTABLE)
  createdAt   DateTime         @default(now()) @map("created_at")

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  skill Skill @relation(fields: [skillId], references: [id], onDelete: Restrict)

  @@unique([userId, skillId])
  @@index([userId])
  @@map("user_skills")
}

// ==========================================
// GITHUB PUBLIC CACHE DOMAIN (READ-ONLY TO USERS)
// ==========================================

model Repository {
  id                    String    @id @default(uuid()) @db.Uuid
  githubRepoId          BigInt    @unique @map("github_repo_id") @db.BigInt
  owner                 String    @db.VarChar(100)
  name                  String    @db.VarChar(150)
  fullName              String    @unique @map("full_name") @db.VarChar(255)
  description           String?   @db.Text
  primaryLanguage       String?   @map("primary_language") @db.VarChar(80)
  languagesMap          Json?     @map("languages_map") @db.JsonB
  topics                String[]  @default([])
  stargazersCount       Int       @default(0) @map("stargazers_count")
  forksCount            Int       @default(0) @map("forks_count")
  openIssuesCount       Int       @default(0) @map("open_issues_count")
  licenseName           String?   @map("license_name") @db.VarChar(100)
  isArchived            Boolean   @default(false) @map("is_archived")
  isDisabled            Boolean   @default(false) @map("is_disabled")
  hasContributingGuide  Boolean?  @map("has_contributing_guide")
  htmlUrl               String    @map("html_url") @db.VarChar(500)
  githubPushedAt        DateTime? @map("github_pushed_at")

  // Cached Repository Health Evaluation (Module 4)
  healthScore           Int?      @map("health_score")
  healthStatus          String?   @map("health_status") @db.VarChar(40)
  healthBreakdown       Json?     @map("health_breakdown") @db.JsonB
  healthEvaluatedAt     DateTime? @map("health_evaluated_at")

  lastFetchedAt         DateTime  @default(now()) @map("last_fetched_at")
  createdAt             DateTime  @default(now()) @map("created_at")
  updatedAt             DateTime  @updatedAt @map("updated_at")

  issues Issue[]

  @@index([primaryLanguage])
  @@index([lastFetchedAt])
  @@map("repositories")
}

model Issue {
  id                 String    @id @default(uuid()) @db.Uuid
  githubIssueId      BigInt    @unique @map("github_issue_id") @db.BigInt
  repositoryId       String    @map("repository_id") @db.Uuid
  issueNumber        Int       @map("issue_number")
  title              String    @db.VarChar(500)
  body               String?   @db.Text
  state              String    @db.VarChar(20) // "open" | "closed"
  labels             Json      @default("[]") @db.JsonB // Array of { name, color }
  commentsCount      Int       @default(0) @map("comments_count")
  assigneeLogin      String?   @map("assignee_login") @db.VarChar(100)
  authorLogin        String?   @map("author_login") @db.VarChar(100)
  htmlUrl            String    @map("html_url") @db.VarChar(500)
  githubCreatedAt    DateTime  @map("github_created_at")
  githubUpdatedAt    DateTime  @map("github_updated_at")

  // Cached Generic Readiness Snapshot (Module 5 - skill compatibility added dynamically per user)
  readinessBaseScore Int?      @map("readiness_base_score")
  readinessBreakdown Json?     @map("readiness_breakdown") @db.JsonB
  readinessEvaluatedAt DateTime? @map("readiness_evaluated_at")

  lastFetchedAt      DateTime  @default(now()) @map("last_fetched_at")
  createdAt          DateTime  @default(now()) @map("created_at")
  updatedAt          DateTime  @updatedAt @map("updated_at")

  repository    Repository     @relation(fields: [repositoryId], references: [id], onDelete: Cascade)
  savedIssues   SavedIssue[]
  contributions Contribution[]

  @@unique([repositoryId, issueNumber])
  @@index([repositoryId, state])
  @@index([githubUpdatedAt])
  @@index([lastFetchedAt])
  @@map("issues")
}

// ==========================================
// USER CONTRIBUTION WORKSPACE DOMAIN (STRICT OWNERSHIP)
// ==========================================

model SavedIssue {
  id        String   @id @default(uuid()) @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  issueId   String   @map("issue_id") @db.Uuid
  createdAt DateTime @default(now()) @map("created_at")

  user  User  @relation(fields: [userId], references: [id], onDelete: Cascade)
  issue Issue @relation(fields: [issueId], references: [id], onDelete: Restrict)

  @@unique([userId, issueId])
  @@index([userId, createdAt])
  @@map("saved_issues")
}

model Contribution {
  id          String             @id @default(uuid()) @db.Uuid
  userId      String             @map("user_id") @db.Uuid
  issueId     String             @map("issue_id") @db.Uuid
  status      ContributionStatus @default(INTERESTED)
  startedAt   DateTime?          @map("started_at")
  submittedAt DateTime?          @map("submitted_at")
  mergedAt    DateTime?          @map("merged_at")
  createdAt   DateTime           @default(now()) @map("created_at")
  updatedAt   DateTime           @updatedAt @map("updated_at")

  user          User                        @relation(fields: [userId], references: [id], onDelete: Cascade)
  issue         Issue                       @relation(fields: [issueId], references: [id], onDelete: Restrict)
  notes         ContributionNote[]
  pullRequests  PullRequest[]
  statusHistory ContributionStatusHistory[]

  @@unique([userId, issueId])
  @@index([userId, status])
  @@index([userId, updatedAt])
  @@map("contributions")
}

model ContributionNote {
  id             String   @id @default(uuid()) @db.Uuid
  contributionId String   @map("contribution_id") @db.Uuid
  content        String   @db.Text
  createdAt      DateTime @default(now()) @map("created_at")
  updatedAt      DateTime @updatedAt @map("updated_at")

  contribution Contribution @relation(fields: [contributionId], references: [id], onDelete: Cascade)

  @@index([contributionId, createdAt])
  @@map("contribution_notes")
}

model PullRequest {
  id             String    @id @default(uuid()) @db.Uuid
  contributionId String    @map("contribution_id") @db.Uuid
  prUrl          String    @map("pr_url") @db.VarChar(500)
  prNumber       Int?      @map("pr_number")
  title          String?   @db.VarChar(255)
  notes          String?   @db.Text
  submittedAt    DateTime  @default(now()) @map("submitted_at")
  createdAt      DateTime  @default(now()) @map("created_at")
  updatedAt      DateTime  @updatedAt @map("updated_at")

  contribution Contribution @relation(fields: [contributionId], references: [id], onDelete: Cascade)

  @@unique([contributionId, prUrl])
  @@index([contributionId])
  @@map("pull_requests")
}

model ContributionStatusHistory {
  id             String              @id @default(uuid()) @db.Uuid
  contributionId String              @map("contribution_id") @db.Uuid
  fromStatus     ContributionStatus? @map("from_status")
  toStatus       ContributionStatus  @map("to_status")
  changedAt      DateTime            @default(now()) @map("changed_at")

  contribution Contribution @relation(fields: [contributionId], references: [id], onDelete: Cascade)

  @@index([contributionId, changedAt])
  @@map("contribution_status_history")
}
```
