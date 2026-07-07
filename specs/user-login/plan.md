# Implementation Plan: User Login

**Branch**: `001-user-login` | **Date**: July 3, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/user-login/spec.md`

## Summary

Enable UX Designers to authenticate securely and access the platform workspace. This feature delivers the BRD §6 step 1 entry point: a responsive, accessible login page; email/password credential submission; secure authentication via `LocalCredentialsAuthAdapter` + JWT (ADR-003, **CONFIRMED**); 1-day session expiry; and clear loading/error feedback.

**Technical approach (CONFIRMED — stakeholder decisions July 3, 2026):**

- **Frontend (Next.js 15+ App Router):** Login page at `app/(auth)/login/`, `LoginForm` component, `auth.service.ts` calling `POST /auth/login`, `useAuth` hook with React Context session state, and `RouteGuard` for protected routes per `frontend-architecture.puml`.
- **Backend (NestJS 11):** `auth` module with `AuthController`, `AuthenticateUser` use case, `LocalCredentialsAuthAdapter` + `@nestjs/jwt` Passport strategy, global auth guard for protected endpoints.
- **Database (PostgreSQL 16+):** `users` table with `password_hash` (bcrypt); seed `roles` / `user_roles` for response `roles` array per `database-schema.md` and ADR-010.
- **API:** `POST /auth/login` per `api-contract.md` — email/password request, JWT `accessToken` + `expiresIn: 86400` + user profile response, 401 on invalid credentials.

**Resolved decisions:** OQ-01 → local email/password + JWT; OQ-01a → 1-day session (`JWT_EXPIRES_IN=86400`).

---

## Technical Context

**Language/Version**: TypeScript strict mode — Node.js 22 LTS (backend), React 19 / Next.js 15+ (frontend) — **PROPOSED** per `tech-stack.md`

**Primary Dependencies**: NestJS 11, `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, `bcrypt`, Next.js App Router, TanStack Query v5, Tailwind CSS + shadcn/ui, class-validator (backend DTOs)

**Storage**: PostgreSQL 16+ — **CONFIRMED** per ADR-010 and stakeholder decision — `users`, `roles`, `user_roles` tables per `database-schema.md`

**Testing**: Vitest (frontend unit), Jest (backend unit), Supertest + Testcontainers (integration), Playwright (E2E login journey per GR-042) — **PROPOSED** per `tech-stack.md` and `implementation-guidelines.md`

**Target Platform**: Web application (mobile/tablet/desktop responsive) — **CONFIRMED** (GR-010, BRD journey)

**Project Type**: Monorepo web application (`apps/web` + `apps/api`) — **PROPOSED** per ADR-009 and `implementation-guidelines.md`

**Performance Goals**: Login page interactive within 5s (GR-050); `POST /auth/login` average response < 500ms (GR-051) — **PROPOSED** governance defaults

**Constraints**: No secrets in source control (GR-032); no passwords/tokens in logs (GR-033); WCAG AA on login page (GR-014); generic invalid-credential messaging (spec NA-005)

**Scale/Scope**: Single feature — 1 public page, 1 API endpoint, auth infrastructure foundation for all downstream protected features; no logout (`POST /auth/logout`), registration, MFA, or RBAC enforcement beyond authentication gating

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Auth logic in `auth.service`, `useAuth`, backend use case | Enforce in code review; no credential validation in `LoginForm` beyond display |
| Feature-based organization | GR-005 | **Pass** (planned) | `apps/web/components/auth/`, `apps/api/src/modules/auth/` | Follow `implementation-guidelines.md` structure |
| Responsive design | GR-010 | **Pass** (planned) | Login page mobile/tablet/desktop | `ResponsiveLayout` wrapper |
| Loading states | GR-011 | **Pass** (planned) | FR-009, US-4 | Disable submit + spinner during mutation |
| Meaningful errors | GR-012 | **Pass** (planned) | FR-007, FR-008 | `ErrorAlert` with user-safe messages |
| WCAG AA | GR-014 | **Pass** (planned) | FR-016 | shadcn accessible primitives, `aria-live` on errors |
| Input validation | GR-020 | **Pass** (planned) | FR-003 | Client Zod + server class-validator DTO |
| Consistent API responses | GR-021 | **Pass** (planned) | Standard envelope in `api-contract.md` | Response interceptor |
| No unhandled exceptions | GR-022 | **Pass** (planned) | FR-008 | Global exception filter |
| Auth on protected resources | GR-030 | **Pass** (planned) | FR-012 | `RouteGuard` (frontend) + `AuthGuard` (backend) |
| Secure logging | GR-033 | **Pass** (planned) | FR-013 | Redact `Authorization` header; never log request body passwords |
| Unit tests for business logic | GR-040 | **Pass** (planned) | Auth use case, adapter | 80% target on auth domain |
| Integration tests for API/DB | GR-041 | **Pass** (planned) | `POST /auth/login` + users table | Testcontainers PostgreSQL |
| E2E for critical journey | GR-042 | **Pass** (planned) | SC-006 | Playwright login → dashboard |
| Acceptance criteria verified | GR-043 | **Pass** (planned) | SC-001 | Map all US-001 scenarios to tests |
| Anti-hallucination | GR-093 | **Pass** | CONFIRMED vs PROPOSED labeled | OQ-01/OQ-01a resolved July 3, 2026 |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix below | — |
| Assumption governance | GR-095 | **Pass** | Planning Assumptions section | BA-001 flagged blocking |

**Post-design re-check:** No constitution violations. ADR-003 adapter retained for future IdP flexibility; `LocalCredentialsAuthAdapter` + JWT confirmed for US-001.

---

## Project Structure

### Documentation (this feature)

```text
specs/user-login/
├── spec.md              # Feature specification (input)
├── plan.md              # This file
└── tasks.md             # Phase 2 output (NOT created by plan generator)
```

### Source Code (repository root)

**Status:** Source structure **not present** in repository. Structure below is **PROPOSED** per `implementation-guidelines.md`.

```text
ux-validator/
├── apps/
│   ├── web/                              # Next.js frontend
│   │   ├── app/
│   │   │   ├── (auth)/login/page.tsx     # FR-001 login page
│   │   │   ├── (protected)/dashboard/    # Post-login workspace (NA-002)
│   │   │   └── layout.tsx
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── LoginForm.tsx
│   │   │   │   ├── AuthProvider.tsx
│   │   │   │   └── RouteGuard.tsx
│   │   │   ├── layout/
│   │   │   │   └── ResponsiveLayout.tsx
│   │   │   └── ui/                       # shadcn primitives
│   │   ├── hooks/
│   │   │   └── useAuth.ts
│   │   ├── services/
│   │   │   ├── api.ts                    # Axios instance + interceptors
│   │   │   └── auth.service.ts
│   │   ├── lib/
│   │   │   └── auth-storage.ts           # Token persistence (PROPOSED)
│   │   └── tests/
│   │       ├── unit/
│   │       └── e2e/login.spec.ts
│   └── api/                              # NestJS backend
│       ├── src/
│       │   ├── modules/
│       │   │   └── auth/
│       │   │       ├── auth.module.ts
│       │   │       ├── auth.controller.ts
│       │   │       ├── auth.service.ts     # AuthenticateUser use case
│       │   │       ├── dto/
│       │   │       │   └── login.dto.ts
│       │   │       ├── adapters/
│       │   │       │   ├── auth-adapter.interface.ts
│       │   │       │   └── local-credentials.adapter.ts  # PROPOSED default
│       │   │       └── strategies/
│       │   │           └── jwt.strategy.ts               # @nestjs/jwt — CONFIRMED
│       │   ├── common/
│       │   │   ├── guards/auth.guard.ts
│       │   │   ├── filters/http-exception.filter.ts
│       │   │   ├── interceptors/response-envelope.interceptor.ts
│       │   │   └── pipes/validation.pipe.ts
│       │   └── infrastructure/
│       │       └── database/
│       │           ├── entities/user.entity.ts
│       │           └── repositories/user.repository.ts
│       └── test/
│           ├── unit/auth/
│           └── integration/auth/login.e2e-spec.ts
├── packages/
│   └── shared-types/
│       └── src/auth.ts                   # LoginRequest, LoginResponse DTOs
└── infra/
    └── migrations/
        └── 001_create_users_roles.sql    # users, roles, user_roles seed
```

**Structure Decision:** Monorepo with `apps/web` (Next.js) and `apps/api` (NestJS) per ADR-009. User Login touches only the `auth` module and frontend auth feature slice; shared DTOs in `packages/shared-types`.

---

## Complexity Tracking

No constitution violations. ADR-003 pluggable adapter is justified by blocking OQ-01; simpler hard-coded provider rejected per `architecture-decisions.md`.

---

## Technical Approach

### Confirmed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Login is journey entry | UX Designer must authenticate before platform access | BRD §6 step 1, §7.1 (CONFIRMED) |
| Secure authentication required | Reject invalid credentials; protect resources | BRD §8 Security (CONFIRMED) |
| Governance | Loading, errors, validation, accessibility, E2E | Constitution GR-010–014, GR-020–022, GR-030, GR-033, GR-042–043 |
| Pluggable auth | Adapter pattern without domain coupling | ADR-003 (PROPOSED), FR-014, spec NA-001 |

### Proposed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Stack | Next.js + NestJS + PostgreSQL | `tech-stack.md`, ADR-009, ADR-010 |
| Login API | `POST /auth/login` with email/password | `api-contract.md` (PROPOSED) |
| Session mechanism | JWT Bearer `accessToken` + `expiresIn: 86400` (1 day); memory + `sessionStorage`; `Authorization` header | **CONFIRMED** — `api-contract.md`, RD-002 |
| Default adapter | `LocalCredentialsAuthAdapter` — bcrypt verify against `users.password_hash` | **CONFIRMED** — RD-001 |
| Post-login redirect | Dashboard / Home (`/dashboard`) | `frontend-architecture.puml`, spec NA-002 |
| Protected routes | All `(protected)/*` routes behind `RouteGuard`; backend all routes except `POST /auth/login`, `GET /health` | `api-contract.md`, FR-012 |

### Missing evidence

| Item | Status |
|------|--------|
| Auth provider | **CONFIRMED** — local email/password + JWT (OQ-01 resolved) |
| Session/token expiry | **CONFIRMED** — 1 day / `JWT_EXPIRES_IN=86400` (OQ-01a resolved) |
| Inactive user login behavior | **NOT EVIDENCED** — deferred per spec edge cases |
| Return-to-intended-route after login | **ASSUMPTION NA-006** — redirect to workspace, not original URL |

### Authentication flow (PROPOSED)

```text
1. User submits email + password on LoginForm
2. useAuth.login() → auth.service.login() → POST /auth/login
3. AuthController validates DTO (GR-020)
4. AuthenticateUser use case → AuthAdapter.authenticate(credentials)
5. Adapter: lookup users by email → verify password_hash (or IdP validation)
6. On success: issue token (JWT PROPOSED) + map user + roles
7. Response envelope: { accessToken, expiresIn, user }
8. Frontend stores token; AuthProvider sets session state
9. Redirect to /dashboard (FR-005)
10. Subsequent requests: Authorization Bearer header; RouteGuard checks session
```

---

## Architecture Impact

### Frontend

| Impact | Detail |
|--------|--------|
| New route | `(auth)/login` — public, no `RouteGuard` |
| New components | `LoginForm`, `AuthProvider`, `RouteGuard` |
| New hook | `useAuth` — login mutation, session state, isAuthenticated |
| New service | `auth.service.ts` — `login(email, password)` |
| Protected layout | Wrap `(protected)/*` with `RouteGuard` + `AppShell` |
| API client | Auth interceptor attaches Bearer token; 401 → clear session, redirect login |

### Backend

| Impact | Detail |
|--------|--------|
| New module | `auth` — controller, service, adapter, guard |
| New use case | `AuthenticateUser` per `backend-architecture.puml` |
| Global guard | `AuthGuard` on all controllers except `@Public()` login/health |
| Infrastructure | `UserRepository` for credential lookup |

### Database

| Impact | Detail |
|--------|--------|
| New tables | `users`, `roles`, `user_roles` (minimal seed for login response) |
| Migration | `001_create_users_roles.sql` |
| Seed data | Default `user` role; optional dev test user (not in production seed) |

### Infrastructure

| Impact | Detail |
|--------|--------|
| Environment vars | `JWT_SECRET`, `JWT_EXPIRES_IN=86400`, `DATABASE_URL` (PostgreSQL) — GR-032 |
| Docker Compose | PostgreSQL service for local dev — **PROPOSED**, not yet in repo |

### AI Components

Not applicable to User Login.

---

## Components

### Frontend — Create

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `app/(auth)/login/page.tsx` | Login route shell | FR-001, FR-015 |
| `LoginForm.tsx` | Email/password fields, submit, validation display | FR-002, FR-003, FR-009 |
| `AuthProvider.tsx` | Session context provider | FR-010 |
| `RouteGuard.tsx` | Redirect unauthenticated to `/login` | FR-012 |
| `useAuth.ts` | Login mutation, session read, logout placeholder | FR-004, FR-009, GR-001 |
| `auth.service.ts` | HTTP `POST /auth/login` | FR-002, GR-001 |
| `api.ts` | Axios instance, auth interceptor | FR-010, FR-013 |
| `auth-storage.ts` | JWT in memory + `sessionStorage` | FR-010; **CONFIRMED** per RD-001 |

### Backend — Create

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `AuthController` | `POST /auth/login` endpoint | FR-002, FR-004 |
| `LoginDto` | Email/password validation | FR-003, GR-020 |
| `AuthenticateUser` (AuthService) | Orchestrate adapter + token issuance | FR-004, FR-014 |
| `AuthAdapter` interface | `authenticate(credentials): AuthResult` | FR-014, ADR-003 |
| `LocalCredentialsAuthAdapter` | Email/password against `users.password_hash` | FR-004; **CONFIRMED** |
| `JwtStrategy` / token service | Issue and validate JWT; 86400s expiry | FR-010, FR-011; **CONFIRMED** |
| `AuthGuard` | Protect routes | FR-012, GR-030 |
| `UserRepository` | Find user by email, load roles | FR-004 |
| `HttpExceptionFilter` | Map errors to envelope | FR-008, GR-022 |
| `ResponseEnvelopeInterceptor` | Standard success shape | GR-021 |

### Shared — Create

| Component | Responsibility |
|-----------|----------------|
| `packages/shared-types/src/auth.ts` | `LoginRequest`, `LoginResponse`, `AuthUser` types aligned with `api-contract.md` |

---

## Data Model Changes

### New entities (PROPOSED)

**`users`** — per `database-schema.md`

| Column | Login relevance |
|--------|-----------------|
| `id`, `email`, `display_name` | Returned in login response `user` object |
| `password_hash` | Used by `LocalCredentialsAuthAdapter` (CONFIRMED) |
| `external_subject_id` | Reserved for future SSO/OAuth adapter swap (ADR-003) |
| `status` | `active` / `inactive` — login behavior for `inactive` **NOT EVIDENCED** |

**`roles`** + **`user_roles`** — populate `user.roles` array in API response (PROPOSED seed: `user`)

### Relationships

- `users` 1:N `user_roles` N:1 `roles`

### Validation rules

| Field | Rules |
|-------|-------|
| `email` | Required, valid email format, max 255 chars |
| `password` | Required, non-empty, min length **NEEDS CLARIFICATION** (not in spec; PROPOSED: 8 chars) |

### Migration requirements

- Initial migration creates `users`, `roles`, `user_roles` with indexes per `database-schema.md`
- Seed `roles` (`admin`, `user`); no production user seed

---

## API Design

### Endpoints (in scope)

#### `POST /auth/login` (PROPOSED — `api-contract.md`)

| Attribute | Detail |
|-----------|--------|
| Auth | None (public) |
| Request | `{ "email": string, "password": string }` |
| Success 200 | `{ success: true, data: { accessToken, expiresIn, user: { id, email, displayName, roles } } }` |
| Error 400 | Validation failure — `VALIDATION_ERROR` |
| Error 401 | Invalid credentials — generic message (FR-007, NA-005) |
| Error 500 | System error — user-safe message (FR-008, GR-022) |

### Out of scope (separate stories)

- `POST /auth/logout` (US-002)
- `GET /auth/me` (session refresh — future)

### Request/response models

Defined in `packages/shared-types` and mirrored as NestJS DTOs with class-validator.

### Error handling

| Scenario | HTTP | `error.code` | Message |
|----------|------|--------------|---------|
| Empty/invalid email | 400 | `VALIDATION_ERROR` | Field-level details |
| Invalid credentials | 401 | `INVALID_CREDENTIALS` | Generic: "Invalid email or password" |
| DB/service failure | 500 | `AUTH_UNAVAILABLE` | "Unable to sign in. Please try again." |
| Inactive account | **NEEDS CLARIFICATION** | — | Not specified in spec |

---

## UI / UX Changes

### New screens

| Screen | Route | Description |
|--------|-------|-------------|
| Login Page | `/login` | Centered form, logo, email/password, submit, error alert, loading state |

### Updated screens

| Screen | Change |
|--------|--------|
| `(protected)/*` layouts | Wrapped with `RouteGuard` |

### Navigation

- Unauthenticated access to `/dashboard`, `/validations/*`, `/reports/*`, `/settings` → redirect `/login`
- Authenticated user on `/login` → redirect `/dashboard` (spec edge case assumption)
- Post-login → `/dashboard` (main application workspace, NA-002)

### Forms

- Email (type=email, autocomplete=username)
- Password (type=password, autocomplete=current-password)
- Client-side required-field validation before API call (FR-003)
- Submit disabled during in-flight request (FR-009, US-4)

### Accessibility (FR-016, GR-014)

- Keyboard-operable form and submit
- Visible focus indicators (shadcn defaults)
- `aria-invalid` + `aria-describedby` on field errors
- `role="alert"` / `aria-live="polite"` on form-level error
- Sufficient color contrast on error states

### Responsive behaviour (FR-015, GR-010)

- Mobile: full-width form, adequate touch targets (min 44px)
- Tablet/desktop: constrained max-width card, centered layout

---

## Security Considerations

| Area | Approach | Governance |
|------|----------|------------|
| Authentication | Pluggable adapter; default local bcrypt | BRD §8, ADR-003, GR-030 |
| Authorization | Authentication-only gating (no RBAC matrix) | FR-012; GR-031 deferred to OQ-05 |
| Input validation | Server + client boundary validation | GR-020 |
| Sensitive data | Never log passwords, tokens, or auth headers | GR-033, FR-013 |
| Secrets | `JWT_SECRET` via env/secret manager | GR-032 |
| Invalid credential response | Generic message; no email/password enumeration | NA-005 |
| Token storage | memory + `sessionStorage` for JWT Bearer | FR-010; **CONFIRMED** |
| HTTPS | TLS in all non-local environments | BRD §8 |
| Password hashing | bcrypt | **CONFIRMED** |

### Security risks

- XSS exfiltrating token from localStorage — mitigate with httpOnly cookie if OQ-01 permits
- Default JWT secret in dev — enforce env validation at startup

---

## Performance Considerations

| Target | Approach |
|--------|----------|
| Page interactive < 5s (GR-050) | Minimal login bundle; lazy-load protected routes |
| Login API < 500ms (GR-051) | Indexed `users.email` lookup; bcrypt cost factor tuned (PROPOSED: 10–12) |
| No N+1 (GR-052) | Single query: user + roles JOIN for login response |

No caching required for login. Pagination not applicable.

---

## Testing Strategy

### Unit Tests

| Target | Cases |
|--------|-------|
| `AuthenticateUser` use case | Valid credentials → token; invalid → 401; inactive user (if defined) |
| `LocalCredentialsAuthAdapter` | Password verify success/failure |
| `LoginDto` validation | Missing email, invalid format, empty password |
| `useAuth` hook | Login success sets session; failure sets error |
| `LoginForm` | Renders fields; shows validation errors; disables during loading |

Governance: GR-040 (80% target on auth business logic).

### Integration Tests

| Target | Cases |
|--------|-------|
| `POST /auth/login` | 200 with valid seeded user; 401 invalid password; 400 malformed body |
| Database | User lookup by email; roles loaded |
| Auth guard | Protected endpoint returns 401 without token |

Governance: GR-041. Tooling: Supertest + Testcontainers PostgreSQL.

### End-to-End Tests

| Journey | Steps |
|---------|-------|
| Successful login (SC-002, SC-006) | Visit `/login` → enter valid credentials → land `/dashboard` → session persists |
| Failed login (SC-003) | Invalid credentials → error visible → remain on `/login` |
| Protected route gate (SC-005) | Visit `/dashboard` unauthenticated → redirect `/login` |
| Loading state (US-4) | Submit → button disabled/spinner → resolve |

Governance: GR-042. Tooling: Playwright.

### Acceptance Tests

Map all US-001 acceptance scenarios (SC-001 / GR-043):

| Scenario | Test type |
|----------|-----------|
| US-1 AC1 — valid login + redirect | E2E |
| US-1 AC2 — invalid credentials | E2E + integration |
| US-1 AC3 — session on protected routes | E2E |
| US-4 — loading state | E2E + unit |
| US-5 — unauthenticated blocked | E2E |
| Edge — empty fields | Unit + E2E |
| Edge — system error | Integration (mock DB failure) |

### Regression Tests

- Auth guard does not block `POST /auth/login` or `GET /health`
- Response envelope shape matches `api-contract.md`

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Source repo not scaffolded | Medium — no baseline apps | Phase 0 monorepo bootstrap before feature work |
| Token in sessionStorage XSS risk | Medium | Document CSP; consider httpOnly cookie in future hardening |
| Inactive user behavior undefined | Low | Default: treat as invalid credentials (generic 401) until stakeholder confirms |
| bcrypt latency under load | Low | Tune cost factor; meets GR-051 for single-user login |

---

## Dependencies

### Internal Dependencies

| Dependency | Notes |
|------------|-------|
| Monorepo scaffold (`apps/web`, `apps/api`, `packages/shared-types`) | **PROPOSED** — not yet in repo |
| `implementation-guidelines.md` folder conventions | Structure reference |
| `api-contract.md` response envelope | Shared interceptor pattern |

### External Services

| Service | Notes |
|---------|-------|
| PostgreSQL | **PROPOSED** — user persistence |
| External IdP (Auth0, Clerk, SAML) | Deferred — ADR-003 adapter allows future swap; not selected for US-001 |

### Third-party Libraries (PROPOSED)

| Library | Purpose |
|---------|---------|
| `@nestjs/jwt` + `passport-jwt` | Token issuance — **CONFIRMED** |
| `bcrypt` | Password hashing (local adapter) |
| `class-validator`, `class-transformer` | DTO validation |
| `axios` | Frontend API client |
| `@tanstack/react-query` | Login mutation in `useAuth` |
| `zod` | Client-side form validation |
| `playwright` | E2E |
| `testcontainers` | Integration DB |

### Infrastructure Dependencies

| Item | Notes |
|------|-------|
| Docker Compose PostgreSQL | Local dev |
| `JWT_SECRET`, `DATABASE_URL` env vars | GR-032 |
| CI pipeline (GitHub Actions) | GR-070–072 — **PROPOSED**, not in repo |

### Story dependencies

None — US-001 has no upstream story dependencies (CF-008).

---

## Implementation Phases

Organized by prioritized user stories from `spec.md`. Each phase is independently testable.

### Phase 0: Setup / Foundation

- Scaffold monorepo (`apps/web`, `apps/api`, `packages/shared-types`) per ADR-009
- Configure ESLint, Prettier, TypeScript strict, Docker Compose with PostgreSQL
- Database migration: `users`, `roles`, `user_roles` + role seed
- Shared auth types in `packages/shared-types`
- Global exception filter + response envelope interceptor
- Dev seed user for local testing (non-production)

**Delivers:** Runnable empty apps with database ready.

### Phase 1: User Story 1 — Successful Login (P1 / MVP)

- Backend: `AuthAdapter` interface, `LocalCredentialsAuthAdapter`, `POST /auth/login`, JWT issuance (**PROPOSED**)
- Frontend: Login page, `LoginForm`, `auth.service`, `useAuth`, `AuthProvider`
- Post-login redirect to `/dashboard` (minimal placeholder page)
- Unit + integration tests for happy path

**Delivers:** FR-001, FR-002, FR-004, FR-005, FR-010 (partial — token issued).

### Phase 2: User Story 2 — Failed Login (P1)

- 401 handling with generic error message
- Client error display via `ErrorAlert`
- Validation error path (400)
- Tests: SC-003

**Delivers:** FR-006, FR-007, FR-008 (credential failure path).

### Phase 3: User Story 3 — Session on Protected Routes (P1)

- `RouteGuard` on all `(protected)/*` routes
- API auth guard on protected endpoints
- Token attachment via interceptor
- Session persistence across navigation
- Expiry handling (**configurable; full test pending OQ-01a**)

**Delivers:** FR-010, FR-011 (partial), FR-012, SC-004 (partial).

### Phase 4: User Story 4 — Login Request Feedback (P2)

- Loading spinner / disabled submit during mutation
- Prevent duplicate submissions

**Delivers:** FR-009.

### Phase 5: User Story 5 — Unauthenticated Protected Access (P2)

- Redirect unauthenticated users to `/login`
- Authenticated user visiting `/login` → redirect `/dashboard`

**Delivers:** FR-012, SC-005.

### Phase 6: Polish / Cross-cutting

- WCAG AA audit on login page (FR-016)
- Responsive layout verification (FR-015)
- E2E full login journey (GR-042, SC-006)
- OpenAPI annotation for `POST /auth/login` (GR-023)
- Secure logging audit (GR-033)

**Delivers:** NFR compliance, SC-001, documentation.

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/user-login/spec.md` | Requirements, user stories, OQ-01/OQ-01a |
| Constitution | `.specify/memory/constitution.md` | Governance gates GR-001–GR-095 |
| Plan template | `.specify/templates/plan-template.md` | Document structure |
| API contract | `docs/architecture/api-contract.md` | `POST /auth/login` shape |
| Database schema | `docs/architecture/database-schema.md` | `users` table |
| Tech stack | `docs/architecture/tech-stack.md` | Next.js, NestJS, PostgreSQL, testing tools |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Folder structure, layering |
| ADR-003 | `docs/architecture/architecture-decisions.md` | Pluggable auth adapter |
| Frontend architecture | `docs/architecture/frontend-architecture.puml` | LoginForm, AuthProvider, RouteGuard, useAuth |
| Backend architecture | `docs/architecture/backend-architecture.puml` | AuthenticateUser use case, UserRepository |
| Repository structure | Workspace glob | **Confirmed:** no `apps/` source yet — docs/specs only |

---

## Planning Assumptions

### Blocking

| ID | Assumption | Label |
|----|------------|-------|
| PA-001 | Local email/password + JWT confirmed (OQ-01 resolved) | **CONFIRMED** — July 3, 2026 |
| PA-002 | `JWT_EXPIRES_IN=86400` (1 day) confirmed (OQ-01a resolved) | **CONFIRMED** — July 3, 2026 |

### Non-blocking

| ID | Assumption | Label |
|----|------------|-------|
| PA-003 | Post-login destination is `/dashboard` (main application workspace) | **ASSUMPTION** — spec NA-002 |
| PA-004 | Generic "Invalid email or password" for all auth failures | **ASSUMPTION** — spec NA-005 |
| PA-005 | Redirect to workspace after login from protected-route gate, not return URL | **ASSUMPTION** — spec NA-006 |
| PA-006 | Authenticated user visiting `/login` redirects to `/dashboard` | **ASSUMPTION** — spec edge case |
| PA-007 | Minimum password length 8 characters for validation | **PROPOSED** — not in spec |
| PA-008 | Inactive `users.status` returns generic 401 until behavior defined | **PROPOSED** — spec defers |
| PA-009 | JWT Bearer token stored in memory + `sessionStorage` for Phase 1 | **PROPOSED** — revisitable per OQ-01 |

---

## Open Questions

| ID | Question | Blocking | Plan impact |
|----|----------|----------|-------------|
| OQ-01 | Authentication provider | **Resolved** — local email/password + JWT |
| OQ-01a | Session expiry | **Resolved** — 1 day (`JWT_EXPIRES_IN=86400`) |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
|----------------|------------------------|----------|--------|
| FR-001 | `app/(auth)/login/page.tsx` public route | spec, frontend-architecture.puml | Planned |
| FR-002 | `LoginForm` + `POST /auth/login` body | api-contract.md; OQ-01 | Planned (PROPOSED shape) |
| FR-003 | Zod client + `LoginDto` server validation | GR-020 | Planned |
| FR-004 | `AuthenticateUser` + `AuthAdapter` | ADR-003, backend-architecture.puml | Planned |
| FR-005 | Redirect to `/dashboard` on success | spec NA-002 | Planned |
| FR-006 | Adapter returns failure → 401 | api-contract.md | Planned |
| FR-007 | Generic error `ErrorAlert`, stay on login | GR-012 | Planned |
| FR-008 | Exception filter → user-safe errors | GR-022 | Planned |
| FR-009 | Loading state + disabled submit in `LoginForm` | GR-011 | Planned |
| FR-010 | JWT issuance + `AuthProvider` session state | api-contract.md | Planned (PROPOSED) |
| FR-011 | Token expiry (86400s) + RouteGuard session check | RD-002 | Planned |
| FR-012 | `RouteGuard` + `AuthGuard` | GR-030 | Planned |
| FR-013 | Logger redaction; no password in logs | GR-033 | Planned |
| FR-014 | `AuthAdapter` interface + injectable implementations | ADR-003 | Planned |
| FR-015 | `ResponsiveLayout` on login page | GR-010 | Planned |
| FR-016 | shadcn a11y + aria-live errors | GR-014 | Planned |
| SC-001 | All US-001 scenarios in test suite | GR-043 | Planned |
| SC-002 | E2E successful login | US-001 AC1 | Planned |
| SC-003 | E2E/integration invalid credentials | US-001 AC2 | Planned |
| SC-004 | E2E session continuity until expiry | OQ-01a | Planned — **NEEDS CLARIFICATION** |
| SC-005 | E2E protected route redirect | GR-030 | Planned |
| SC-006 | Playwright login journey | GR-042 | Planned |

---

## Ready for Task Generator

| Check | Status |
|-------|--------|
| All FR-001–FR-016 mapped | Yes |
| Constitution gates evaluated | Yes |
| PROPOSED vs CONFIRMED labeled | Yes |
| OQ-01 and OQ-01a marked NEEDS CLARIFICATION | Yes |
| No tasks.md generated | Yes |
| Architecture aligned with Next.js + NestJS + PostgreSQL | Yes |
| ADR-003 adapter approach documented | Yes |
| Testing strategy covers unit, integration, E2E | Yes |

**Recommendation:** Task generator may proceed. Flag tasks depending on OQ-01/OQ-01a as blocked or configurable until stakeholder resolution.
