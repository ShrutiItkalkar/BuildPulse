# BUILDPULSE — PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Document ID:** BP-PRD-001
**Version:** 1.1 (Expanded Phase 1 Blueprint)
**Baseline Reference:** [BuildPulse_PRD.md](../BuildPulse_PRD.md)
**Project Type:** Full-Stack Web Application (PERN + Prisma ORM)
**Product Category:** Open-Source Contribution Intelligence & Career Growth Platform
**Primary Audience:** College students, beginner developers, intermediate developers, and placement/internship candidates
**Status:** Phase 1 — Requirements & System Design (Pending Approval)

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Problem Statement](#2-problem-statement)
3. [Product Vision](#3-product-vision)
4. [Goals and Objectives](#4-goals-and-objectives)
5. [Target Audience](#5-target-audience)
6. [User Personas](#6-user-personas)
7. [User Roles](#7-user-roles)
8. [Product Scope](#8-product-scope)
9. [In-Scope Features (MVP vs. Post-MVP)](#9-in-scope-features-mvp-vs-post-mvp)
10. [Out-of-Scope Features](#10-out-of-scope-features)
11. [Detailed Functional Requirements](#11-detailed-functional-requirements)
12. [Non-Functional Requirements](#12-non-functional-requirements)
13. [Detailed Feature Specifications](#13-detailed-feature-specifications)
14. [User Stories](#14-user-stories)
15. [Acceptance Criteria](#15-acceptance-criteria)
16. [Complete User Journeys](#16-complete-user-journeys)
17. [Business Rules](#17-business-rules)
18. [Success Metrics](#18-success-metrics)
19. [Assumptions and Constraints](#19-assumptions-and-constraints)
20. [Risks and Dependencies](#20-risks-and-dependencies)
21. [MVP Definition & Completion Criteria](#21-mvp-definition--completion-criteria)

---

## 1. Product Overview

**BuildPulse** (*"Discover opportunities. Build skills. Make contributions. Track your growth."*) is an open-source contribution intelligence and career growth platform built on the PERN stack (PostgreSQL, Express.js, React.js, Node.js) with Prisma ORM and GitHub REST API integration.

BuildPulse addresses the end-to-end friction developers face when participating in open source by combining five core capabilities in a single unified workspace:

1. **Smart Opportunity Discovery:** Searching and filtering public GitHub repositories and open issues by language, labels (`good first issue`, `help wanted`), and keywords.
2. **Explainable Skill-to-Issue Matching:** Deterministic, rule-based matching between a developer's technical profile and issue/repository metadata, highlighting matched skills and skill gaps without opaque AI black boxes.
3. **Evidence-Based Analysis:**
   - **Repository Health Analyzer:** Evaluates recent commit, issue, and pull request activity alongside contribution guidelines (`CONTRIBUTING.md`) and community indicators, explicitly distinguishing missing data from negative evidence.
   - **Contribution Readiness Analyzer:** Evaluates issue clarity, reproduction steps, acceptance criteria, labels, discussion context, and skill compatibility to surface potential blockers before a developer invests hours.
4. **Contribution Workspace & Lifecycle Tracker:** A personal tracker moving opportunities through five defined statuses (`Interested` → `Planning` → `In Progress` → `PR Submitted` → `Merged`), complete with personal notes and PR link references.
5. **Developer Analytics & Growth Dashboard:** Visualizes tracked contribution progress, language distribution, weekly activity, and growth insights—clearly labeling manually tracked data as self-reported rather than independently verified GitHub telemetry.

> [!IMPORTANT]
> BuildPulse complements GitHub rather than replacing it. GitHub remains the system of record for public repositories, issues, and pull requests; BuildPulse is the developer's personal intelligence, evaluation, and tracking layer.

---

## 2. Problem Statement

Developers—particularly college students, self-taught learners, and early-career engineers preparing for internships and placements—struggle to break into and sustain open-source contributions.

Seven specific pain points define this gap:

| # | Pain Point | Impact on Developer |
|---|---|---|
| 1 | **Skill mismatch during discovery** | Developers waste hours browsing GitHub search results that require unfamiliar frameworks, domain knowledge, or tooling. |
| 2 | **Misleading beginner labels** | Issues tagged `good first issue` or `help wanted` are frequently outdated, already solved, vague, or far harder than advertised. |
| 3 | **Stale or unmaintained repositories** | Developers invest effort into writing a patch only to discover maintainers have not merged PRs or responded to issues in months. |
| 4 | **Poor issue clarity & hidden blockers** | Issues lacking reproduction steps, acceptance criteria, or context lead to stalled attempts and discouraging maintainer feedback. |
| 5 | **Fragmented opportunity tracking** | Bookmarked tabs, spreadsheets, and GitHub stars do not support structured workflow states, implementation notes, or linked PRs across multiple repositories. |
| 6 | **Lack of progress visibility** | Without a consolidated contribution history, developers struggle to reflect on consistency or demonstrate open-source work during internship/placement interviews. |
| 7 | **Unclear technical growth trajectory** | Developers cannot easily see which languages they contribute to most or which recurring skill gaps block them from tackling higher-impact issues. |

---

## 3. Product Vision

To make open-source contribution **accessible, transparent, organized, and measurable**—guiding developers smoothly across the entire contribution lifecycle:

$$\text{DISCOVER} \rightarrow \text{EVALUATE} \rightarrow \text{PLAN} \rightarrow \text{CONTRIBUTE} \rightarrow \text{TRACK} \rightarrow \text{GROW}$$

Instead of blindly picking random issues, every BuildPulse user knows *why* an issue fits their skills, *how active* the repository is, *how ready* the issue specification is, *where* their contribution stands, and *how* their skills are evolving over time.

---

## 4. Goals and Objectives

### 4.1 Primary Product Goals (MVP)

| Goal ID | Goal | Measurable Objective |
|---|---|---|
| **PG-01** | Accelerate relevant issue discovery | Enable developers to search, filter, and inspect public GitHub issues within one unified interface. |
| **PG-02** | Provide explainable skill matching | Compute deterministic 0–100 skill-match scores with explicit matched skills and skill-gap explanations. |
| **PG-03** | Prevent wasted effort on dead repos | Deliver an evidence-based Repository Health breakdown with freshness timestamps and missing-data indicators. |
| **PG-04** | Surface issue ambiguity early | Deliver a Contribution Readiness assessment highlighting description clarity, repro steps, acceptance criteria, and discussion context. |
| **PG-05** | Centralize contribution management | Support a 5-stage manual contribution tracker with notes, PR references, and history. |
| **PG-06** | Visualize developer growth | Provide accurate, honest analytics charts derived from stored user contribution records. |

### 4.2 Secondary Product Goals

- Help students build a structured contribution portfolio for internships and campus placements.
- Encourage consistent weekly contribution habits without manipulative gamification.
- Highlight recurring skill gaps so developers know what technologies to learn next.
- Maintain strict clarity between GitHub-fetched public facts and user-entered tracking data.

---

## 5. Target Audience

BuildPulse targets five overlapping segments:

1. **College & University Students:** Learning software engineering outside coursework and seeking real-world codebase exposure.
2. **Beginner Open-Source Developers:** Comfortable with basic syntax/Git, intimidated by large repositories and unclear issues.
3. **Intermediate Developers:** Looking to contribute efficiently across multiple tech stacks without manually vetting every repository.
4. **Internship & Placement Candidates:** Building credible engineering portfolios and needing organized records of issues attempted and PRs merged.
5. **Independent Open-Source Enthusiasts:** Seeking structured discovery and tracking across personal learning goals.

---

## 6. User Personas

> Note: Personas represent behavioral archetypes for UX and product decisions; they are **not** separate permission roles.

### Persona 1: Aarav — The First-Time Student Contributor (Beginner)
- **Background:** 2nd-year Computer Science undergraduate; knows JavaScript, basic React, HTML/CSS, and Git basics. Never submitted an external PR.
- **Frustrations:** GitHub search feels overwhelming; terrified of picking an issue that turns out to require Docker/Kubernetes or an unresponsive maintainer.
- **Goals:** Find genuinely clear `good first issue` tickets in JavaScript/React repositories with active maintainers and `CONTRIBUTING.md` guides.
- **Key BuildPulse Modules Used:** Profile & Skills, Smart Discovery, Skill Match Explanations, Repository Health, Contribution Readiness.

### Persona 2: Priya — The Multi-Stack Builder (Intermediate)
- **Background:** Final-year student / junior developer working with TypeScript, Node.js, PostgreSQL, and Python. Has 4–5 merged PRs across small libraries.
- **Frustrations:** Wastes time opening 15 browser tabs to check commit recency, PR merge cadence, and comment threads before choosing an issue.
- **Goals:** Filter issues quickly by language and label, compare readiness and repo health side-by-side, and organize 3–4 concurrent contributions with technical notes.
- **Key BuildPulse Modules Used:** Advanced Search/Filters, Personalized Recommendations, Contribution Workspace, Notes & PR Tracking.

### Persona 3: Rohan — The Placement-Focused Senior (Career Growth)
- **Background:** Preparing for software engineering internships and campus placements in 4 months; wants demonstrable open-source impact across backend and full-stack repos.
- **Frustrations:** Forgets which issues he started, loses track of PR links across forks, and cannot summarize his language/activity progression for interviews.
- **Goals:** Maintain a clean pipeline from `Interested` to `Merged`, document key learnings in contribution notes, and review weekly activity & language charts.
- **Key BuildPulse Modules Used:** Contribution Workspace, Contribution History, Developer Analytics & Growth Dashboard.

---

## 7. User Roles

In alignment with Phase 1 architectural simplicity, BuildPulse MVP defines **two access states** and **one authenticated application role**:

| Role | Authentication State | Summary of Capabilities |
|---|---|---|
| **Public Visitor** | Unauthenticated | Views landing page, platform overview, light/dark theme toggle, registration, and login pages. Cannot access personalized features, saved issues, workspace, or analytics. |
| **Developer** | Authenticated (JWT) | Full access to personal profile, skill management, GitHub account connection, repository/issue discovery, recommendations, analyzers, saved issues, contribution workspace, and personal analytics—strictly scoped to own private records. |

*Full permission matrices and public vs. authenticated boundary policies are specified in [user-roles.md](../03-system-design/user-roles.md).*

> [!NOTE]
> An **Admin** role and administrative dashboard are explicitly **excluded** from the initial MVP. Seeded skills and system configuration are managed via backend migrations/seed scripts.

---

## 8. Product Scope

### 8.1 Scope Philosophy
BuildPulse MVP focuses on delivering a **complete, reliable, explainable single-player workflow**—from discovering an issue to tracking a merged PR—using deterministic rules and the GitHub REST API. Complex automation (AI recommendations, webhook-driven automatic PR verification, social feeds) is intentionally deferred so the core intelligence and tracking experience is rock-solid, testable, and maintainable.

### 8.2 Distinction: GitHub Data vs. User-Entered Data
Every screen and API contract enforces a strict boundary:
- **GitHub Public Data (Cached & Read-Only):** Repository metadata, languages, stars/forks, recent commits/PRs/issues, `CONTRIBUTING.md` presence, issue body, labels, comments count, state, HTML URLs. Always carries a `lastFetchedAt` freshness timestamp.
- **User-Entered BuildPulse Data (Owned & Editable):** Profile details, skills, experience level, saved issues, contribution statuses (`INTERESTED`..`MERGED`), personal notes, attached PR URLs, and derived analytics.

---

## 9. In-Scope Features (MVP vs. Post-MVP)

| Feature Area | MVP (Phase 1 Scope) | Post-MVP / Future Enhancement |
|---|---|---|
| **Auth & Profile** | Email/password registration & login, bcrypt + JWT, profile management, skills, experience level, interests, GitHub account connection (`FR-011`) | Password reset via email, account deletion/export *(provisional: under review for MVP)*, multi-provider OAuth |
| **Discovery** | GitHub REST API repository & issue search, language/label/`good first issue`/`help wanted` filters, detail view, save/unsave issues, error & rate-limit feedback | Trending feed, saved search alerts, GraphQL batch sync |
| **Skill Matching** | Deterministic rule-based match score (0–100), matched skills list, skill gap list, ranked recommendations, transparent explanation | Embeddings/AI semantic matching, collaborative filtering |
| **Repo Health** | Commit, issue, PR recency indicators, `CONTRIBUTING.md` & maintenance checks, transparent health score + missing data flags + timestamp | Maintainer median response-time histogram, bus-factor analysis |
| **Readiness** | Description clarity, repro steps, acceptance criteria, labels, discussion context, skill compatibility, readiness score + risk explanation | AI code-path localization, difficulty estimation from diff complexity |
| **Workspace** | 5-stage manual status pipeline (`Interested` → `Planning` → `In Progress` → `PR Submitted` → `Merged`), personal notes, PR URL tracking, history | Automatic GitHub webhook/polling status sync & PR merge verification |
| **Analytics** | Total tracked, in-progress/attempted, PRs submitted, merged, language breakdown, weekly activity charts (Recharts), growth insights | Verified GitHub contribution badges, streaks, exportable PDF portfolio |
| **UI / UX** | Responsive desktop/tablet/mobile layouts, light & dark themes, accessible forms, clear loading/empty/error states | Keyboard command palette, browser extension |

---

## 10. Out-of-Scope Features

The following are explicitly **out of scope** for the initial MVP:
1. **AI / LLM integrations** (AI issue summarization, AI code fixes, LLM-based matching).
2. **Automatic PR creation or code editing** inside BuildPulse.
3. **Automatic issue assignment** on GitHub.
4. **Automatic verification of PR merge status** via GitHub webhooks or background polling (all MVP contribution statuses are manual).
5. **Social networking, chat, comments, or team workspaces.**
6. **Public leaderboards, badges, points, or gamification streaks.**
7. **Native iOS/Android mobile apps** (responsive web only).
8. **Paid subscription tiers / billing.**
9. **Administrative analytics dashboard.**

---

## 11. Detailed Functional Requirements

### Module 1: Authentication and Developer Profile

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-001** | The system shall allow new users to register using email, password, and display name. | Must Have | MVP |
| **FR-002** | The system shall allow registered users to log in with email and password. | Must Have | MVP |
| **FR-003** | The system shall validate all registration and login inputs on both client and server (email format, password strength, required fields). | Must Have | MVP |
| **FR-004** | The system shall securely hash user passwords using bcrypt before storage and never store or log plain-text passwords. | Must Have | MVP |
| **FR-005** | The system shall protect authenticated API endpoints and frontend routes, rejecting unauthenticated requests with HTTP `401`. | Must Have | MVP |
| **FR-006** | Users shall be able to log out, clearing or invalidating their active client session. | Must Have | MVP |
| **FR-007** | Authenticated users shall be able to create, view, and update their developer profile (display name, bio/headline, GitHub username, preferences). | Must Have | MVP |
| **FR-008** | Users shall be able to add and remove technical skills (with optional proficiency level) from a curated skill catalog or supported normalized skills. | Must Have | MVP |
| **FR-009** | Users shall be able to select and update their experience level (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`). | Must Have | MVP |
| **FR-010** | Users shall be able to select and update their technical areas of interest (e.g., Frontend, Backend, DevTools, Documentation, Testing, CLI). | Must Have | MVP |
| **FR-011** | Users shall be able to connect or disconnect a GitHub account through an approved secure OAuth integration. *(Provisional details pending Decision D-03/D-04.)* | Should Have | MVP |

### Module 2: GitHub Integration and Smart Issue Discovery

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-012** | The system shall retrieve public repository metadata from the GitHub REST API via the backend integration service. | Must Have | MVP |
| **FR-013** | The system shall retrieve open public issues (excluding pull requests returned by GitHub's issues endpoint) from the GitHub REST API. | Must Have | MVP |
| **FR-014** | Users shall be able to search for public repositories by keyword, topic, or owner/repo name with pagination. | Must Have | MVP |
| **FR-015** | Users shall be able to search for open issues by keyword query with pagination. | Must Have | MVP |
| **FR-016** | Users shall be able to filter issues by primary programming language where repository metadata provides language information. | Must Have | MVP |
| **FR-017** | Users shall be able to filter issues by one or more GitHub labels. | Must Have | MVP |
| **FR-018** | Users shall have quick-filter presets to discover issues labeled `good first issue` or `help wanted`. | Must Have | MVP |
| **FR-019** | The system shall display structured issue details (title, body, labels, state, comments count, timestamps, GitHub URL) and parent repository details (name, primary language, stars, forks, URL). | Must Have | MVP |
| **FR-020** | Authenticated users shall be able to bookmark/save and unsave issues for later review without duplicating saved records. | Must Have | MVP |
| **FR-021** | The system shall clearly communicate GitHub API errors, rate-limit exhaustion, timeouts, and unavailable data without crashing the UI. | Must Have | MVP |

### Module 3: Skill-to-Issue Matching Engine

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-022** | The system shall compare the authenticated developer's skills, experience level, and interests against repository language, issue labels, and issue description technical keywords. | Must Have | MVP |
| **FR-023** | The system shall calculate a deterministic `0–100` skill-match score using documented, versioned rule-based weights. | Must Have | MVP |
| **FR-024** | The system shall rank discovered or candidate issues by skill-match score (with deterministic tie-breaking). | Must Have | MVP |
| **FR-025** | The system shall return a human-readable explanation listing matched skills, matched interests/experience signals, and rule contributions. | Must Have | MVP |
| **FR-026** | The system shall identify potential skill gaps (technologies mentioned in the repository or issue that are absent from the user's profile). | Must Have | MVP |
| **FR-027** | Authenticated users shall be able to view a dedicated Personalized Recommendations feed tailored to their profile. | Must Have | MVP |

### Module 4: Repository Health Analyzer

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-028** | The system shall retrieve and normalize public repository metadata (archived flag, license, open issues count, pushed/updated dates, forks, stars). | Must Have | MVP |
| **FR-029** | The system shall evaluate recent commit activity (e.g., commits within the past 30/90 days) where accessible via GitHub REST API. | Must Have | MVP |
| **FR-030** | The system shall evaluate recent issue activity (e.g., recently opened/updated/closed issues). | Must Have | MVP |
| **FR-031** | The system shall evaluate recent pull request activity (e.g., recently opened or merged pull requests). | Must Have | MVP |
| **FR-032** | The system shall check for contribution guidelines (`CONTRIBUTING.md`, code of conduct, README) via GitHub's community profile / contents endpoints where accessible. | Must Have | MVP |
| **FR-033** | The system shall calculate a deterministic `0–100` Repository Health Score with a categorical summary (e.g., Active, Moderate, Low Activity, Archived/Inactive) and a `lastEvaluatedAt` timestamp. | Must Have | MVP |
| **FR-034** | The system shall display individual indicator breakdowns and plain-language explanations with supporting evidence (counts, dates). | Must Have | MVP |
| **FR-035** | The system shall explicitly identify missing, inaccessible, or truncated indicator data and ensure missing data is never mislabeled as negative quality. | Must Have | MVP |

### Module 5: Contribution Readiness Analyzer

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-036** | The system shall evaluate issue description clarity using deterministic structural heuristics (length, formatting/sections, code/file references). | Must Have | MVP |
| **FR-037** | The system shall detect whether reproduction steps or environment details are present in the issue body. | Must Have | MVP |
| **FR-038** | The system shall detect whether acceptance criteria, expected behavior, or task checklists are present. | Must Have | MVP |
| **FR-039** | The system shall evaluate relevant issue labels (clarity/type labels such as `bug`, `enhancement`, `documentation`, `good first issue`, or blocking labels like `blocked`, `needs-triage`). | Must Have | MVP |
| **FR-040** | The system shall incorporate discussion context (comment count, maintainer/author participation, recent activity, assignee status). | Must Have | MVP |
| **FR-041** | The system shall calculate a deterministic `0–100` Contribution Readiness Score combining issue clarity heuristics and developer skill compatibility. | Must Have | MVP |
| **FR-042** | The system shall explain potential difficulties, missing context (e.g., "No reproduction steps detected", "Issue already has an assignee"), and caveats. | Must Have | MVP |

### Module 6: Contribution Workspace and Tracker

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-043** | Users shall be able to promote a saved or discovered issue into an active Contribution tracking record in their workspace. | Must Have | MVP |
| **FR-044** | Users shall be able to view, filter, and organize their tracked contributions by status (`INTERESTED`, `PLANNING`, `IN_PROGRESS`, `PR_SUBMITTED`, `MERGED`). | Must Have | MVP |
| **FR-045** | Users shall be able to manually update a contribution's status across the 5 defined stages. | Must Have | MVP |
| **FR-046** | Users shall be able to create, view, edit, and delete personal markdown/plain-text notes attached to a contribution. | Must Have | MVP |
| **FR-047** | Users shall be able to attach, view, and remove pull request URLs (with optional PR title/number/notes) on a contribution. | Must Have | MVP |
| **FR-048** | Users shall be able to view chronological contribution history (timestamps of creation, status changes, and PR submissions). | Must Have | MVP |
| **FR-049** | Users shall be able to edit and delete their own contribution records, with strict backend ownership enforcement. | Must Have | MVP |

### Module 7: Developer Analytics and Growth Dashboard

| ID | Requirement | Priority | Release |
|---|---|---|---|
| **FR-050** | The system shall display total tracked contributions (excluding or distinguishing pure unstarted bookmarks vs. workspace items). | Must Have | MVP |
| **FR-051** | The system shall display total issues attempted (contributions reaching `IN_PROGRESS`, `PR_SUBMITTED`, or `MERGED`). | Must Have | MVP |
| **FR-052** | The system shall display total pull requests submitted (contributions in `PR_SUBMITTED`/`MERGED` or total attached PR records). | Must Have | MVP |
| **FR-053** | The system shall display total contributions manually marked as `MERGED`. | Must Have | MVP |
| **FR-054** | The system shall display language-wise distribution of tracked contributions based on parent repository primary language where available. | Must Have | MVP |
| **FR-055** | The system shall display weekly contribution activity (created/updated/status-progressed items over time) using configurable or UTC-standardized weeks. | Must Have | MVP |
| **FR-056** | The system shall visualize contribution status funnel, language distribution, and weekly activity using interactive Recharts visualizations. | Must Have | MVP |
| **FR-057** | The system shall generate rule-based personal growth insights (e.g., top active language, completion conversion rate, common skill gaps) while clearly labeling all metrics as self-tracked data. | Must Have | MVP |

---

## 12. Non-Functional Requirements

| ID | Category | Requirement | Verification Method |
|---|---|---|---|
| **NFR-001** | Security | Passwords must be hashed with bcrypt (cost factor >= 10) before persistence. | Unit & integration tests |
| **NFR-002** | Security | All private API routes must validate a signed, unexpired JWT and reject unauthorized calls (`401`/`403`). | Supertest integration suite |
| **NFR-003** | Authorization | Ownership checks must be enforced at the service/repository layer so User A can never read, modify, or delete User B's private records. | Authorization integration tests |
| **NFR-004** | Security | GitHub API tokens, OAuth client secrets, and JWT secrets must remain strictly server-side and never be exposed to frontend bundles or logs. | Env audit & code review |
| **NFR-005** | Validation | All request bodies, query strings, and URL parameters must be validated against strict schemas before entering business logic. | Validation unit & API tests |
| **NFR-006** | Reliability | All API errors must return a standardized JSON error envelope without stack traces in production. | Error-handler tests |
| **NFR-007** | Usability | UI must be fully responsive across mobile (`>= 375px`), tablet (`>= 768px`), and desktop (`>= 1280px`) viewports. | Responsive layout review |
| **NFR-008** | Usability | UI must support user-selectable Light and Dark themes with accessible color contrast (WCAG AA target). | Theme & contrast check |
| **NFR-009** | Maintainability | Backend must follow a modular layered architecture (`routes -> controllers -> services -> repositories`). | Architecture review |
| **NFR-010** | Maintainability | Frontend must use feature-oriented modules and reusable UI primitives. | Codebase review |
| **NFR-011** | Data Integrity | PostgreSQL schema must enforce foreign keys, unique constraints, and transactional integrity where multi-table writes occur. | Prisma schema & DB tests |
| **NFR-012** | Quality | Core business logic (auth, ownership, scoring engines, workspace CRUD) must have automated Vitest/Jest + Supertest tests. | CI/local test suite |
| **NFR-013** | Resilience | GitHub REST API failures, timeouts, and `403`/`429` rate-limit responses must degrade gracefully using cached data when available or clear retry messaging. | Mocked GitHub API tests |
| **NFR-014** | Transparency | Cached repository and issue data must store and display `lastFetchedAt` freshness timestamps. | API & UI inspection |
| **NFR-015** | UX Feedback | Asynchronous operations (loading, saving, updating status, empty states, errors) must show immediate, accessible user feedback. | Component tests |
| **NFR-016** | Accessibility | Forms, modals, navigation, and theme controls must support semantic HTML, labels, keyboard navigation, and focus states. | Accessibility checklist |
| **NFR-017** | Configuration | Environment-specific secrets and URLs must be loaded via environment variables with `.env.example` templates committed. | Repo inspection |
| **NFR-018** | Deployability | Frontend, backend, and database must deploy cleanly to Vercel, Render, and Neon/Supabase PostgreSQL respectively. | Deployment checklist |

---

## 13. Detailed Feature Specifications

### 13.1 Developer Profile & Skills (`FR-007` – `FR-011`)
- **Fields:** `displayName`, `bio`, `githubUsername`, `experienceLevel` (`BEGINNER` | `INTERMEDIATE` | `ADVANCED`), `areasOfInterest` (multi-select tags e.g., `Frontend`, `Backend`, `APIs`, `Testing`, `Documentation`, `DevTools`, `Databases`), `preferences` (preferred languages, target labels, theme preference).
- **Skill Management:** Users select from a seeded, normalized `Skill` catalog (e.g., `JavaScript`, `TypeScript`, `React`, `Node.js`, `PostgreSQL`, `Python`, `Java`, `Docker`, `CSS`, `Git`) with optional proficiency (`LEARNING`, `COMFORTABLE`, `PROFICIENT`). Normalized slugs prevent `"React.js"` vs `"reactjs"` mismatches in the matching engine.
- **GitHub Connection:** Shows connection status (`Connected as @username` or `Not connected`). Disconnect revokes stored token reference (if OAuth is used) and clears connection metadata cleanly.

### 13.2 Smart Issue Discovery (`FR-012` – `FR-021`)
- **Search Modes:**
  - *Repository Search:* Query string, language filter, minimum stars, sort (`stars`, `updated`), pagination.
  - *Issue Search:* Query string, language filter (mapped to GitHub search `language:` qualifier), label filter (`good first issue`, `help wanted`, `bug`, `documentation`, custom labels), state (`open` default), sort (`updated`, `created`, `comments`), pagination.
- **Issue Card Data:** Issue title, `owner/repo`, `#number`, issue labels, repository primary language badge, created/updated relative dates, comment count, assignee indicator (whether already claimed), external GitHub link, "Save Issue" toggle, and quick "Analyze / View Details" action.
- **Freshness Banner:** Displays `"Data fetched from GitHub at <timestamp>"` and an optional manual refresh action (rate-limit protected).

### 13.3 Skill-to-Issue Matching (`FR-022` – `FR-027`)
- **Inputs:** User's skills + experience level + interests vs. Repository primary language + repository topics + issue labels + extracted technical keywords from issue title/body.
- **Outputs:**
  - `matchScore` (`0–100`) and tier (`Strong Match`, `Good Match`, `Partial Match`, `Stretch Opportunity`).
  - `matchedSkills[]`: Skills present in both profile and issue/repo context.
  - `skillGaps[]`: Recognized technologies found in issue/repo that the user has not added to their profile.
  - `explanation`: Bullet-point breakdown showing exact points earned per signal (e.g., `+40: Repository primary language (JavaScript) matches your skill`, `+20: Issue mentions React/Tailwind`).
- **Guardrail:** Explicitly states *"Rule-based compatibility estimate; not a guarantee of issue difficulty or completion."*

### 13.4 Repository Health Analyzer (`FR-028` – `FR-035`)
- **Evaluated Dimensions:**
  1. **Commit Recency:** Days since last commit / commit count in last 30 & 90 days.
  2. **Issue Activity:** Open vs. recently active/updated issues.
  3. **Pull Request Activity:** Recent PRs opened/merged in the last 90 days.
  4. **Contribution Readiness Docs:** Presence of `CONTRIBUTING.md`, `README`, `CODE_OF_CONDUCT`, and license via GitHub community profile API.
  5. **Repository Maintenance State:** Whether repository is `archived` or `disabled` (immediate low/inactive flag).
- **Outputs:** `healthScore` (`0–100`), status label (`Healthy & Active`, `Moderately Active`, `Low Recent Activity`, `Archived / Inactive`, `Insufficient Data`), indicator-by-indicator table with raw evidence counts/dates, missing-data list, `lastEvaluatedAt`, and disclaimer.

### 13.5 Contribution Readiness Analyzer (`FR-036` – `FR-042`)
- **Evaluated Dimensions:**
  1. **Description Clarity:** Word count, presence of structured headings/lists, code blocks or file path references.
  2. **Reproduction Steps:** Detection of repro sections/keywords (`steps to reproduce`, `repro`, `current behavior`, `expected behavior`).
  3. **Acceptance Criteria:** Detection of task lists (`- [ ]`), `acceptance criteria`, `requirements`, `expected outcome`.
  4. **Label Signals:** Helpful labels (`good first issue`, `bug`, `documentation`) vs. warning labels (`blocked`, `needs-repro`, `stale`, `wontfix`).
  5. **Discussion & Claim Context:** Comment count, whether an assignee already exists, and how recently comments occurred.
  6. **Developer Skill Compatibility:** Incorporates user's match score when requested by an authenticated user.
- **Outputs:** `readinessScore` (`0–100`), readiness tier (`Ready to Attempt`, `Needs Clarification`, `High Uncertainty`), itemized checklist (Present / Missing / Caution), potential difficulties (e.g., *"Issue is already assigned to another contributor"*), and explicit disclaimer (*"High clarity does not guarantee low technical difficulty"*).

### 13.6 Contribution Workspace (`FR-043` – `FR-049`)
- **Separation of Saved Issues vs. Contributions:**
  - **Saved Issue:** Lightweight bookmark (`SavedIssue`) for issues the user wants to revisit.
  - **Contribution:** Active tracked work item (`Contribution`) linked to an issue (and optionally promoted from a Saved Issue), with lifecycle status:
    1. `INTERESTED`
    2. `PLANNING`
    3. `IN_PROGRESS`
    4. `PR_SUBMITTED`
    5. `MERGED`
- **Workspace Views:** Status-grouped board or filterable list view, plus a dedicated Contribution Detail page (`/workspace/:id`) housing:
  - Cached issue & repository snapshot + external GitHub links.
  - Manual status selector + status change log.
  - Personal notes CRUD (markdown/plain-text notes for reproduction findings, environment setup, approach).
  - Pull Request reference list (`prUrl`, `prNumber`, `title`, optional notes).

### 13.7 Developer Analytics & Growth Dashboard (`FR-050` – `FR-057`)
- **KPI Summary Cards:** Total Tracked Contributions, Issues Attempted, PRs Submitted, Marked as Merged.
- **Visualizations (Recharts):**
  - *Status Funnel / Breakdown Bar Chart:* Count per lifecycle stage.
  - *Language Distribution Chart:* Donut/bar chart of contributions grouped by parent repository primary language (with `"Unknown"` bucket if GitHub reports `null`).
  - *Weekly Activity Chart:* Time-series bar/area chart of contribution activity across recent weeks.
- **Growth Insights Panel:** Deterministic insights (e.g., *"3 of your 5 tracked issues use TypeScript"*, *"2 contributions have been in Planning for >14 days"*, *"Most common skill gap across saved issues: Docker"*).
- **Mandatory Honesty Notice:** Persistent banner/caption: *"Statistics reflect your self-tracked BuildPulse workspace records and are not automatically verified against GitHub."*

---

## 14. User Stories

| Story ID | Role | User Story | Linked FRs |
|---|---|---|---|
| **US-001** | Public Visitor | As a developer, I want to register and log in securely so that my profile, saved issues, and contribution records remain private and persistent. | FR-001–FR-006 |
| **US-002** | Developer | As a developer, I want to maintain my technical skills, experience level, and interests so that BuildPulse understands what I know and want to work on. | FR-007–FR-011 |
| **US-003** | Developer | As a developer, I want to search and filter public GitHub repositories and open issues by language and labels so that I can quickly find relevant opportunities. | FR-012–FR-021 |
| **US-004** | Developer | As a developer, I want to see a transparent skill-match score, matched skills, and skill gaps for each issue so that I understand why an opportunity is recommended. | FR-022–FR-027 |
| **US-005** | Developer | As a developer, I want to inspect a repository's health indicators before starting work so that I do not waste time on abandoned or archived projects. | FR-028–FR-035 |
| **US-006** | Developer | As a developer, I want to evaluate an issue's readiness and missing information so that I can spot unclear requirements or existing assignees early. | FR-036–FR-042 |
| **US-007** | Developer | As a developer, I want to save issues, track contributions across stages, write personal notes, and attach PR URLs so that my open-source work stays organized. | FR-043–FR-049 |
| **US-008** | Developer | As a developer, I want to view charts and summaries of my tracked contributions, languages, and weekly activity so that I can measure my growth over time. | FR-050–FR-057 |

---

## 15. Acceptance Criteria

### Auth & Profile (`US-001`, `US-002`)
- **AC-001:** Submitting valid email, password (>= 8 chars, complexity rules), and display name creates a `User` and empty/default `DeveloperProfile` in PostgreSQL with a bcrypt-hashed password and returns `201 Created`.
- **AC-002:** Registering with an already-used email returns `409 Conflict` with a safe error message; invalid inputs return `400`/`422` validation details.
- **AC-003:** Logging in with valid credentials returns an authenticated session; invalid password or unknown email returns generic `401 Unauthorized` without revealing which field failed.
- **AC-004:** Accessing any protected API route without a valid JWT returns `401 Unauthorized`; accessing another user's contribution returns `403 Forbidden`.
- **AC-005:** Adding/removing skills and updating experience level persists across logout and subsequent login.

### Discovery & Matching (`US-003`, `US-004`)
- **AC-006:** Issue search returns paginated open issues (excluding PRs) with title, repository name, labels, language (if available), timestamps, and valid GitHub HTML URL.
- **AC-007:** Filtering by `good first issue`, `help wanted`, or programming language updates results accordingly; empty results render a clear empty state.
- **AC-008:** GitHub API rate-limit (`403`/`429`) or network failure displays an understandable user-facing error banner and falls back to cached records where applicable.
- **AC-009:** Skill-match computation returns identical outputs for identical inputs (deterministic), includes `matchedSkills` and `skillGaps`, and never counts missing repository/issue data as a positive match.

### Analyzers (`US-005`, `US-006`)
- **AC-010:** Repository Health analysis renders individual indicators (commits, issues, PRs, `CONTRIBUTING.md`, archived status), evidence counts/dates, `lastEvaluatedAt`, and explicitly flags any unavailable data.
- **AC-011:** Archived repositories automatically reflect an inactive/archived warning regardless of past stars.
- **AC-012:** Contribution Readiness analysis flags missing reproduction steps, missing acceptance criteria, blocking labels, or existing GitHub assignees, and includes a disclaimer that clarity does not guarantee trivial difficulty.

### Workspace & Analytics (`US-007`, `US-008`)
- **AC-013:** Saving the same issue twice by the same user does not create duplicate `SavedIssue` rows (returns existing record or `409 Conflict` cleanly).
- **AC-014:** Promoting an issue to the workspace creates a `Contribution` owned by the authenticated user with default or chosen valid status (`INTERESTED`..`MERGED`).
- **AC-015:** Users can add, edit, and delete notes and attach/remove valid GitHub PR URLs on their own contributions; requests targeting another user's contribution ID fail with `403`/`404`.
- **AC-016:** Analytics endpoints compute totals, language counts, and weekly buckets strictly from the authenticated user's persisted `Contribution` and `PullRequest` records, render empty states when zero contributions exist, and display the self-tracked data notice.

---

## 16. Complete User Journeys

1. **Onboarding & Profile Setup:** Public Visitor lands on `/` → registers at `/register` → redirected to `/profile` (or onboarding prompt on `/dashboard`) → sets experience level (`BEGINNER`), selects skills (`JavaScript`, `React`, `CSS`), saves interests (`Frontend`, `Documentation`), optionally connects GitHub account.
2. **Guided Issue Discovery & Evaluation:** Developer opens `/recommendations` or `/discover` → filters by `good first issue` + `JavaScript` → clicks an interesting issue to open `/issues/:owner/:repo/:number` → inspects Skill Match (`82/100`, gap: `Jest`), Repository Health (`78/100`, active commits 6 days ago, `CONTRIBUTING.md` present), and Contribution Readiness (`74/100`, clear repro steps, unassigned).
3. **Saving → Planning → Contributing → Merging:** Developer clicks **Save Issue** (`SavedIssue`) → clicks **Start Tracking** (`Contribution` created with `INTERESTED`) → opens `/workspace/:id` → moves status to `PLANNING` and writes setup notes → moves to `IN_PROGRESS` while coding → opens PR on GitHub, returns to BuildPulse, attaches PR URL, updates status to `PR_SUBMITTED` → after maintainer merges on GitHub, updates status to `MERGED`.
4. **Growth Review:** Developer visits `/analytics` → sees `12` tracked, `6` attempted, `3` PRs submitted, `2` marked merged, Recharts breakdown showing `JavaScript` (60%) and `TypeScript` (40%), weekly activity trend, and skill-gap insights guiding what to learn next.

*(Visual Mermaid sequence and flow diagrams for each journey are documented in [user-workflows.md](../03-system-design/user-workflows.md).)*

---

## 17. Business Rules

| ID | Rule |
|---|---|
| **BR-001** | Every user account must have a unique ID and unique normalized (lowercase) email address. |
| **BR-002** | Each `User` has at most one `DeveloperProfile` (1:1 ownership). |
| **BR-003** | A `User` may associate with zero or more normalized `Skill` records via `UserSkill` without duplicate `(userId, skillId)` pairs. |
| **BR-004** | A `User` cannot create duplicate `SavedIssue` records for the same cached `Issue` (`unique(userId, issueId)`). |
| **BR-005** | A `User` cannot create duplicate active `Contribution` records for the same `Issue` (`unique(userId, issueId)` — *provisional recommendation: prevents tracking confusion; users update the existing record instead*). |
| **BR-006** | All `SavedIssue`, `Contribution`, `ContributionNote`, and `PullRequest` records must belong to an authenticated `User`; private record access/mutation is strictly restricted to the owner. |
| **BR-007** | Initial MVP contribution status transitions are manual; BuildPulse does not auto-sync PR merge states from GitHub. |
| **BR-008** | Every scoring algorithm (Skill Match, Repo Health, Contribution Readiness) must be deterministic, versioned, and documented with clear rationale. |
| **BR-009** | Missing GitHub API data must never be silently scored as a positive match or treated as proof of poor repository quality; it must be reported as unavailable. |
| **BR-010** | GitHub remains the external source of truth for public repository/issue state; BuildPulse caches snapshots solely to reduce API pressure and improve responsiveness. |
| **BR-011** | All cached GitHub entities (`Repository`, `Issue`) must store a `lastFetchedAt` timestamp and expose freshness to the user. |
| **BR-012** | Analytics must explicitly disclose that counts and merged statuses are derived from user-tracked records rather than independently verified GitHub events. |
| **BR-013** | Issues returned by GitHub's `/issues` endpoint that contain a `pull_request` object are pull requests, not issues, and must be excluded from issue discovery. |
| **BR-014** | A `Contribution` may store zero, one, or multiple `PullRequest` references (supporting follow-up or split PRs per issue). |

---

## 18. Success Metrics

Because BuildPulse is an educational/career growth platform, post-launch MVP metrics track **funnel progression and system reliability**:

| Category | Metric | Target / Signal |
|---|---|---|
| **Activation** | % of registered users who complete skills + experience level in profile | High completion indicates smooth onboarding |
| **Discovery** | Searches executed per active session; issues viewed per search | Validates filter usefulness |
| **Evaluation Engagement** | % of viewed issues where user inspects Repo Health / Readiness tabs | Measures value of intelligence layer |
| **Conversion** | Saved issues → Tracked contributions (`INTERESTED`+) → `PR_SUBMITTED` → `MERGED` | Measures real-world open-source follow-through |
| **Reliability** | GitHub API error rate (`403`/`429`/`5xx`) and cache hit ratio | Validates rate-limit resilience |
| **Stability** | Unhandled backend `500` error rate | Target near zero |

---

## 19. Assumptions and Constraints

### Assumptions
1. Users have basic familiarity with Git/GitHub concepts (fork, branch, PR URL).
2. Target open-source repositories are **public** GitHub repositories.
3. Most developers can evaluate and update their own contribution statuses honestly.
4. Initial deployment will serve student/early-adopter traffic volumes compatible with Neon/Supabase free-to-starter tiers, Render web services, and Vercel.

### Technical & Product Constraints
1. **Finalized Stack:** React + Tailwind CSS + Recharts, Node.js + Express.js, PostgreSQL + Prisma ORM, JWT + bcrypt, GitHub REST API.
2. **No AI in MVP:** All scoring, gap detection, and growth insights must be rule-based.
3. **GitHub REST API Limits:** Unauthenticated requests are capped at 60/hour; authenticated server token or OAuth requests are capped at 5,000/hour (Search API is separately capped at 30 requests/minute).
4. **Data Availability:** GitHub issue objects do not include a `language` field directly; language comes from the parent repository's primary `language` or `/languages` map.

---

## 20. Risks and Dependencies

| Risk / Dependency | Likelihood | Impact | Mitigation Strategy |
|---|---|---|---|
| **GitHub API Rate Limit Exhaustion** | High | High | Backend-only proxy, PostgreSQL caching with TTLs (`lastFetchedAt`), conditional requests (`ETag`/`If-None-Match` where feasible), server PAT/OAuth token usage, pagination limits. |
| **GitHub Search API 30 req/min Cap** | Medium | Medium | Debounced frontend search inputs, caching identical query hashes briefly, encouraging filter refinement before refetching. |
| **Incomplete/Ambiguous Issue Data** | High | Medium | Readiness Analyzer explicitly surfaces missing sections instead of guessing; missing data labeled `"Unavailable"`. |
| **Inaccurate or Gamed Scoring Perception** | Medium | Medium | Transparent rule-based score breakdown showing exact point contributions and disclaimers on every score card. |
| **External GitHub Downtime / Timeouts** | Low | High | Request timeouts (`8–10s`), graceful `502`/`503` error envelopes, stale-cache fallback with clear freshness warning. |
| **Unauthorized Access to Private Notes/Tracking** | Low | Critical | Mandatory JWT middleware + service-layer `userId` ownership assertions + automated authorization tests. |
| **Render Cold Starts (Free/Starter Tier)** | Medium | Low | Lightweight `/api/v1/health` endpoint and clear loading states on initial frontend load. |

---

## 21. MVP Definition & Completion Criteria

The BuildPulse MVP is ready for implementation sign-off and release when all 12 criteria are satisfied:

1. Secure registration, login, logout, and protected routes work end-to-end (`FR-001`–`FR-006`).
2. Developer profile, normalized skills, experience level, interests, and approved GitHub connection flow work (`FR-007`–`FR-011`).
3. GitHub repository and issue discovery supports search, language/label filters, pagination, and clear error states (`FR-012`–`FR-021`).
4. Rule-based Skill-to-Issue Matching generates deterministic, explainable scores and skill gaps (`FR-022`–`FR-027`).
5. Repository Health Analyzer evaluates commit/issue/PR recency and docs with explicit missing-data handling (`FR-028`–`FR-035`).
6. Contribution Readiness Analyzer evaluates issue clarity, repro steps, acceptance criteria, labels, and discussion context (`FR-036`–`FR-042`).
7. Saved issues and 5-stage Contribution Workspace (with notes, PR URLs, history, ownership checks) work reliably (`FR-043`–`FR-049`).
8. Developer Analytics dashboard renders accurate Recharts visualizations with self-tracked disclaimers (`FR-050`–`FR-057`).
9. UI is responsive across mobile/tablet/desktop and supports Light and Dark themes (`NFR-007`, `NFR-008`).
10. Automated unit, integration, authorization, scoring, and mocked GitHub API tests pass (`NFR-012`).
11. Database migrations and seed data (canonical skills) run cleanly on PostgreSQL (`NFR-011`).
12. Frontend (Vercel), Backend (Render), and PostgreSQL (Neon/Supabase) deployment configurations are verified (`NFR-018`).
