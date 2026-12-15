# BuildPulse Documentation Index

Welcome to the Phase 1 engineering documentation for **BuildPulse**.

> [!NOTE]
> The original baseline drafts ([BuildPulse_PRD.md](./BuildPulse_PRD.md) and [BuildPulse_TRD.md](./BuildPulse_TRD.md)) are preserved untouched for reference. The canonical Phase 1 blueprint documents are organized below.

## Directory Structure

| Document | Path | Purpose |
|---|---|---|
| **Product Requirements Document (PRD)** | [01-product/PRD.md](./01-product/PRD.md) | Vision, personas, scope, functional/non-functional requirements (`FR-001`–`FR-057`, `NFR-001`–`NFR-018`), user stories, acceptance criteria, business rules, risks, MVP criteria |
| **Technical Requirements Document (TRD)** | [02-technical/TRD.md](./02-technical/TRD.md) | PERN + Prisma stack, layered architecture, GitHub REST API integration, caching, security, deterministic scoring specifications (`match-v1.0`, `health-v1.0`, `readiness-v1.0`), testing & deployment |
| **User Roles & Permissions** | [03-system-design/user-roles.md](./03-system-design/user-roles.md) | Public vs. `DEVELOPER` boundaries, object-level ownership matrix, authorization rules |
| **User Journey & Workflow Diagrams** | [03-system-design/user-workflows.md](./03-system-design/user-workflows.md) | Mermaid workflow and sequence diagrams for all 8 core user journeys |
| **System Architecture** | [03-system-design/system-architecture.md](./03-system-design/system-architecture.md) | High-level, low-level, request lifecycle, GitHub cache/rate-limit, auth, and recommendation engine Mermaid diagrams |
| **Database Design & Prisma Schema** | [03-system-design/database-design.md](./03-system-design/database-design.md) | Entity audit, ER diagram, cardinality, indexes, normalization, caching policy, and initial PostgreSQL `schema.prisma` |
| **Backend REST API Specification** | [03-system-design/api-specification.md](./03-system-design/api-specification.md) | Complete `/api/v1` REST contracts, payloads, error codes, and validation rules |
| **Frontend Architecture** | [03-system-design/frontend-architecture.md](./03-system-design/frontend-architecture.md) | Page map, protected routes, component hierarchy, state/API strategy, loading/error/empty states, responsive & Light/Dark theme architecture |
| **Technical Decision Register** | [03-system-design/technical-decisions.md](./03-system-design/technical-decisions.md) | Architectural Decision Records (ADRs) and the 14 unresolved decisions (`D-01`–`D-14`) awaiting approval |

## Phase 1 Status
- **Implementation Code:** Not started (Phase 1 Blueprint only).
- **Next Gate:** Review and approve unresolved decisions `D-01`–`D-14` in [technical-decisions.md](./03-system-design/technical-decisions.md) before initializing the codebase in Phase 2.
