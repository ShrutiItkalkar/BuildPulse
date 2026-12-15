# BUILDPULSE — FRONTEND ARCHITECTURE

**Document ID:** BP-SYS-006
**Version:** 1.0
**Stack:** React.js · Tailwind CSS · Recharts
**Related Docs:** [PRD.md](../01-product/PRD.md) · [TRD.md](../02-technical/TRD.md) · [api-specification.md](./api-specification.md)

---

## 1. Application Page Map & Route Structure

> [!NOTE]
> **Route Consistency Resolution:** Earlier draft notes used `/issues/:id` in the route table while the API used `/github/issues/:owner/:repo/:number`. BuildPulse standardizes on **`/issues/:owner/:repo/:number`** so users can open, bookmark, and refresh issue analysis pages directly from GitHub search results without requiring an internal database UUID beforehand.

| Route | Access | Layout | Primary Purpose |
|---|---|---|---|
| `/` | Public | `PublicLayout` | Landing page, product overview, core journey preview, CTA to Register/Login |
| `/login` | Public (Redirects to `/dashboard` if logged in) | `AuthLayout` | Email/password login form |
| `/register` | Public (Redirects to `/dashboard` if logged in) | `AuthLayout` | Developer registration form |
| `/dashboard` | Protected | `AppShellLayout` | Developer home: onboarding checklist, top skill matches, active workspace summary, quick KPIs |
| `/profile` | Protected | `AppShellLayout` | Edit profile, experience level, interests, normalized skill selector, theme & GitHub connection |
| `/discover` | Protected | `AppShellLayout` | Search repositories & open issues with language/label/`good first issue`/`help wanted` filters |
| `/issues/:owner/:repo/:number` | Protected | `AppShellLayout` | Issue overview + 3 analysis tabs/panels: Skill Match, Repository Health, Contribution Readiness + Save/Track actions |
| `/recommendations` | Protected | `AppShellLayout` | Personalized rule-ranked issues with score badges, matched skills, skill gaps, and explanations |
| `/workspace` | Protected | `AppShellLayout` | Tabbed Saved Issues & 5-stage Contribution Tracker (`Interested` → `Merged`) |
| `/workspace/:id` | Protected | `AppShellLayout` | Single contribution detail: manual status transition, history timeline, notes CRUD, PR URLs |
| `/analytics` | Protected | `AppShellLayout` | Developer growth dashboard with Recharts visualizations, insights, and self-tracked disclaimer |
| `*` | Public / Protected | Appropriate layout | Friendly 404 Not Found page |

---

## 2. Protected Routes Architecture

1. **`AuthProvider` Hydration:** On app mount, `AuthProvider` calls `GET /api/v1/auth/me` once to check session validity and sets `status: "loading" | "authenticated" | "unauthenticated"`.
2. **`<ProtectedRoute />` Guard:**
   - While `status === "loading"`: renders a full-page accessible loading skeleton (prevents flash-redirect to `/login` on page refresh).
   - If `status === "unauthenticated"`: redirects via `<Navigate to="/login" state={{ from: location }} replace />`.
   - If `status === "authenticated"`: renders `<Outlet />` inside `<AppShellLayout />`.
3. **`<PublicOnlyRoute />` Guard:** Prevents logged-in users from seeing `/login` or `/register`, redirecting cleanly to `/dashboard`.
4. **Security Reminder:** Route guards only control UI navigation; real data protection is enforced by the Express JWT middleware (`401`) and ownership checks (`403`).

---

## 3. Layout Architecture

### 3.1 `PublicLayout`
- Clean top navbar: BuildPulse brand mark, theme toggle, Login button, Register CTA.
- Responsive hero + feature sections + footer.

### 3.2 `AppShellLayout` (Authenticated Workspace)
- **Desktop (`>= 1024px`):** Persistent left sidebar (`240px`) with navigation links (`Dashboard`, `Discover`, `Recommendations`, `Workspace`, `Analytics`, `Profile`), active route highlight, and sticky top header showing user avatar/initials, GitHub connection indicator, and theme toggle.
- **Tablet / Mobile (`< 1024px`):** Collapsible slide-over drawer triggered by hamburger menu button in the top bar; single-column content stacking with comfortable touch targets (`>= 44px`).

---

## 4. Component Hierarchy & Folder Structure

```text
frontend/src/
├── app/
│   ├── router.jsx              # Route definitions & ProtectedRoute/PublicOnlyRoute
│   ├── providers/
│   │   ├── AuthProvider.jsx
│   │   └── ThemeProvider.jsx
│   └── layouts/
│       ├── PublicLayout.jsx
│       ├── AuthLayout.jsx
│       └── AppShellLayout.jsx
├── components/
│   ├── ui/                     # Button, Input, Select, Badge, Card, Modal, Tabs, Skeleton, Alert
│   ├── common/                 # ThemeToggle, Pagination, DataFreshnessBadge, DisclaimerBanner, EmptyState
│   └── charts/                 # Recharts wrapper primitives with theme-aware tokens
├── features/
│   ├── auth/                   # LoginForm, RegisterForm, authApi
│   ├── profile/                # ProfileForm, SkillSelector, GitHubConnectCard, profileApi
│   ├── discovery/              # SearchFilterBar, IssueCard, RepoCard, IssueDetailView, discoveryApi
│   ├── recommendations/        # RecommendationCard, MatchBreakdownPanel, SkillGapChips, recApi
│   ├── repository-health/      # RepoHealthCard, IndicatorRow, healthApi
│   ├── readiness/              # ReadinessChecklist, ReadinessScoreCard, readinessApi
│   ├── workspace/              # WorkspaceBoard, ContributionRow, StatusSelector, NotesPanel, PrLinksPanel, HistoryTimeline
│   └── analytics/              # KpiCards, StatusBarChart, WeeklyActivityChart, LanguagePieChart, InsightsPanel
├── hooks/                      # useDebounce, usePagination, useAsyncState
├── services/
│   └── apiClient.js            # Fetch/Axios wrapper, base URL, 401 handler, error normalizer
└── utils/                      # formatDate, validators, constants
```

```mermaid
flowchart TD
    App["App"] --> Theme["ThemeProvider"]
    Theme --> Auth["AuthProvider"]
    Auth --> Router["React Router"]

    Router --> Pub["PublicLayout\n(/, /login, /register)"]
    Router --> Guard["ProtectedRoute"]
    Guard --> Shell["AppShellLayout"]

    Shell --> Dash["DashboardPage"]
    Shell --> Prof["ProfilePage"]
    Shell --> Disc["DiscoverPage"]
    Shell --> Detail["IssueDetailPage\n(/issues/:owner/:repo/:number)"]
    Shell --> Rec["RecommendationsPage"]
    Shell --> Work["WorkspacePage & DetailPage"]
    Shell --> Analyt["AnalyticsPage"]

    Detail --> MatchPanel["MatchBreakdownPanel"]
    Detail --> HealthPanel["RepoHealthCard"]
    Detail --> ReadyPanel["ReadinessScoreCard"]
```

---

## 5. Key Reusable Components

| Component | Responsibility |
|---|---|
| `<ScoreBadge score tier />` | Displays `0–100` score with accessible color + text label (`Strong`, `Moderate`, `Low`)—never relies on color alone. |
| `<DataFreshnessBadge timestamp isStale onRefresh />` | Shows `"Updated 12m ago"` (`lastFetchedAt`), highlights stale fallback warnings, and triggers throttled refresh. |
| `<DisclaimerBanner variant />` | Renders mandatory honesty notices (rule-based score caveat, self-tracked analytics disclaimer). |
| `<EmptyState icon title description action />` | Standardized guidance card when filters return 0 results, profile has no skills, or workspace is empty. |
| `<ErrorBanner code message onRetry />` | Distinguishes GitHub rate limits (`429`), upstream unavailability (`502/503`), and validation errors (`422`). |
| `<LoadingSkeleton variant />` | Card, table, and detail-page skeletons matching final layout dimensions to prevent layout shift. |

---

## 6. State Management & API Communication Strategy

- **Global Context (Minimal):**
  - `AuthContext`: current user summary, login/logout/refreshUser actions.
  - `ThemeContext`: `light | dark | system` state synchronized with `document.documentElement.classList` and `localStorage`.
- **Feature-Level Server State:**
  - Custom hooks (`useIssueSearch`, `useContributionDetail`, `useAnalytics`) encapsulate loading, error, data, and `AbortController` cleanup on unmount or rapid filter change.
  - No global Redux store is necessary for MVP; URL search params (`useSearchParams`) store `/discover` filters (`q`, `language`, `labels`, `page`) so filtered views are shareable and survive back-navigation.
- **API Client (`services/apiClient.js`):**
  - Prepends `import.meta.env.VITE_API_BASE_URL`.
  - Attaches `credentials: "include"` (or `Authorization` header per final Decision D-02).
  - Unwraps `{ success, data, meta }` on `2xx`; throws structured `ApiClientError(status, code, message, details)` on `4xx/5xx`.
  - On unexpected `401` during an active session, clears client auth state and redirects to `/login`.

---

## 7. Form Validation Strategy

- **Client-Side Mirroring:** Every form (`Register`, `Login`, `Profile`, `Add Note`, `Attach PR URL`) runs immediate field-level validation on blur/submit mirroring backend constraints (email regex, min password length 8, GitHub PR URL pattern `https://github.com/<owner>/<repo>/pull/<number>`).
- **Server Error Mapping:** If backend returns `422 VALIDATION_ERROR` with `error.details[]`, form state maps each `{ field, message }` directly onto the corresponding input error slot, preserving user input.

---

## 8. Loading, Error, and Empty States Matrix

| Screen | Loading State | Empty State | Error State |
|---|---|---|---|
| **Discover** | 6 issue card skeletons | *"No open issues matched your filters. Try removing a label or broadening your language filter."* | Rate-limit / GitHub timeout banner with Retry button (and stale notice if cached results shown) |
| **Recommendations** | 5 ranked card skeletons | If 0 profile skills: *"Add your technical skills in Profile to unlock personalized recommendations."* | Clear API error banner |
| **Issue Detail Analyzers** | Tab-specific skeletons for Health & Readiness | Missing sections explicitly listed as `"Not detected"` or `"Unavailable from GitHub"` | `404` *"Issue not found or is a Pull Request"* + Back to Discover link |
| **Workspace** | Table/board skeletons | *"No tracked contributions yet. Explore Discover or Recommendations to start your first contribution!"* | Inline retry alert; optimistic UI rollback if `PATCH` fails |
| **Analytics** | Chart card skeletons | Zero-state KPIs + CTA *"Track your first issue to start visualizing growth"* | Error card with Retry button |

---

## 9. Responsive Layout & Theme Architecture

### 9.1 Responsive Breakpoints (Tailwind CSS)
- **Mobile (`default`, `< 640px`):** Single-column stacked cards, collapsible drawer nav, horizontal scroll or stacked tabs in Workspace, full-width buttons.
- **Tablet (`md`, `>= 768px`):** 2-column grids for KPI cards and analyzer breakdowns; compact filter bar.
- **Desktop (`lg`/`xl`, `>= 1024px`):** Fixed sidebar + fluid main container (`max-w-7xl`), 2-column Issue Detail layout (issue body left, Match/Health/Readiness summary cards right), side-by-side Recharts panels.

### 9.2 Light and Dark Theme Architecture
- **Mechanism:** Tailwind `darkMode: "class"` toggling `.dark` on `<html>`.
- **Semantic Color Tokens:** Use CSS custom properties (e.g., `--bg-canvas`, `--bg-surface`, `--text-primary`, `--border-subtle`, `--accent-primary`) mapped into Tailwind utilities so components never hardcode conflicting light/dark hex colors.
- **Persistence:** Read initial theme before first paint (inline/early check from `localStorage` or `window.matchMedia('(prefers-color-scheme: dark)')`) to avoid white flash; sync authenticated user's `themePreference` via `PUT /profile` when changed.
- **Chart Integration:** Recharts axes, gridlines, and tooltips read theme-aware CSS variables or `ThemeContext` palette so charts remain legible in both Light and Dark modes.
