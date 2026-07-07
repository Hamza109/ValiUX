# Implementation Plan: Session Protection for Platform Features

**Branch**: `003-session-protection` | **Date**: July 3, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/session-protection/spec.md`

## Summary

Enforce authentication across all platform validation and reporting features (US-003). Unauthenticated API callers receive HTTP 401 with the standard error envelope (GR-030); unauthenticated frontend visitors are redirected to `/login?reason=auth_required`. Authenticated users have identity (id, email, displayName, roles) available via `GET /auth/me`, `useAuth().user`, and a typed `@CurrentUser()` decorator for downstream ownership enforcement.

**Technical approach:**

- **Backend (NestJS):** Extend JWT login payload with `displayName`; add `GET /auth/me` and `@CurrentUser()` decorator; scaffold `figma`, `validation`, and `report` modules with stub controllers protected by the existing global `AuthGuard` (no `@Public()`).
- **Frontend (Next.js):** Scaffold `(protected)/validations`, `(protected)/reports`, and `(protected)/settings` placeholder pages under existing `RouteGuard`; add `auth.service.getMe()` and optional session hydration hook; `useAuth().user` already exposes identity from login session (CONFIRMED).
- **Shared types:** Add `MeResponseData` / `AuthenticatedUser` DTOs in `packages/shared-types`.
- **Tests:** Unit + integration tests for 401 without auth on `GET /auth/me` and stub endpoints; E2E for protected route redirects and authenticated identity.

**Resolved decisions:** OQ-03a → JWT claims (including `displayName`) are the `GET /auth/me` data source; no DB round-trip (spec NA-001, NA-004).

---

## Technical Context

**Language/Version**: TypeScript strict mode — Node.js 22 LTS (backend), React 19 / Next.js 15+ (frontend) — **CONFIRMED** per US-001/US-002 implementation

**Primary Dependencies**: NestJS 11, `@nestjs/jwt`, Next.js App Router, TanStack Query v5, Axios, Tailwind + shadcn/ui — **CONFIRMED** from `apps/web`, `apps/api`

**Storage**: PostgreSQL 16+ — **CONFIRMED**; US-003 adds no new tables (identity from JWT claims)

**Testing**: Vitest (frontend unit), Jest (backend unit), Supertest + Testcontainers (integration — **PROPOSED** for stub endpoint tests), Playwright (E2E) — **CONFIRMED** per US-001 stack; integration test folder not yet present in `apps/api/test/`

**Target Platform**: Web application (mobile/tablet/desktop) — **CONFIRMED** (GR-010)

**Project Type**: Monorepo (`apps/web` + `apps/api` + `packages/shared-types`) — **CONFIRMED**

**Performance Goals**: `GET /auth/me` < 200ms (spec NFR); auth guard overhead < 10ms excluding revocation DB lookup (CONFIRMED — US-002); API average < 500ms (GR-051)

**Constraints**: No tokens in logs (GR-033); WCAG AA on redirect messages (GR-014); authentication only — no RBAC 403 (NA-003, deferred to US-004)

**Scale/Scope**: Auth scaffolding feature — 1 new API endpoint (`GET /auth/me`), 3 stub API modules, 3 placeholder frontend routes, `@CurrentUser()` decorator, JWT payload extension, automated 401/identity tests; builds on implemented US-001/US-002

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | `GET /auth/me` in `AuthService`; stubs return 501 from controllers | Placeholder pages are presentational only |
| Single responsibility | GR-002 | **Pass** (planned) | Auth identity in `auth` module; feature stubs in own modules | One controller per domain stub |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend global `AuthGuard`, `RouteGuard`, `useAuth` | No parallel auth mechanism |
| No circular dependencies | GR-004 | **Pass** (planned) | Stub modules depend on `common/` only | Register modules in `AppModule` |
| Feature-based organization | GR-005 | **Pass** (planned) | `modules/figma`, `validation`, `report`; `(protected)/` routes | Match `implementation-guidelines.md` |
| Responsive design | GR-010 | **Pass** (planned) | Placeholder pages use `ResponsiveLayout` | Inherit dashboard pattern |
| Loading states | GR-011 | **Pass** (planned) | `RouteGuard` loading state exists | Optional `useMe` query loading |
| Meaningful errors | GR-012 | **Pass** (planned) | 401 envelope via `AuthGuard`; login `auth_required` message | Existing `auth-messages.ts` |
| Empty states | GR-013 | **N/A** | Stub pages show "coming soon" guidance | Placeholder copy |
| WCAG AA | GR-014 | **Pass** (planned) | Login redirect banner inherits US-002 | `aria-live` on login page |
| Input validation | GR-020 | **N/A** | Stub endpoints accept no body on GET | Future stories add DTOs |
| Consistent API responses | GR-021 | **Pass** (planned) | `GET /auth/me` uses success envelope | Response interceptor exists |
| No unhandled exceptions | GR-022 | **Pass** (planned) | Stub handlers return structured 501 | Global exception filter |
| API documentation | GR-023 | **Pass** (planned) | OpenAPI annotations on `GET /auth/me` and stubs | Phase 6 polish |
| Auth on protected resources | GR-030 | **Pass** (planned) | Global `AuthGuard`; no `@Public()` on stubs | FR-001, FR-008 |
| Authorization (RBAC) | GR-031 | **Deferred** | NA-003 — US-004 scope | Stubs do not enforce ownership yet |
| Secure logging | GR-033 | **Pass** (planned) | FR-009; no Authorization header logging | Audit existing logger |
| Unit tests for business logic | GR-040 | **Pass** (planned) | `AuthService.getMe`, `@CurrentUser`, stub controllers | FR-010 |
| Integration tests for API | GR-041 | **Pass** (planned) | 401/200 on `/auth/me` and stub routes | New integration specs |
| E2E for critical journey | GR-042 | **Pass** (planned) | Protected route redirect + identity | Playwright specs |
| Acceptance criteria verified | GR-043 | **Pass** (planned) | SC-001–SC-005 mapped | Requirement Coverage Matrix |
| Anti-hallucination | GR-093 | **Pass** | CONFIRMED vs PROPOSED labeled throughout | — |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix; Evidence Reviewed | — |
| Assumption governance | GR-095 | **Pass** | Planning Assumptions section | OQ-03a resolved |

**Post-design re-check:** No constitution violations. RBAC (GR-031) explicitly deferred per spec NA-003. JWT `displayName` extension is a minimal US-001-compatible change justified by OQ-03a resolution and GR-051 (no DB hit on `/auth/me`).

---

## Project Structure

### Documentation (this feature)

```text
specs/session-protection/
├── spec.md              # Feature specification (input)
├── plan.md              # This file
├── tasks.md             # Task generator output (not created by plan)
└── review-report.md     # PR readiness output (future)
```

### Source Code (repository root)

**Status:** US-001/US-002 auth foundation **IMPLEMENTED**; US-003 gaps identified via codebase inspection (July 3, 2026).

```text
ux-validator/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   │   ├── (auth)/login/                    # CONFIRMED — public; redirects authed users
│   │   │   ├── (protected)/
│   │   │   │   ├── layout.tsx                   # CONFIRMED — RouteGuard wrapper
│   │   │   │   ├── dashboard/page.tsx           # CONFIRMED — protected
│   │   │   │   ├── validations/
│   │   │   │   │   ├── page.tsx                 # PROPOSED — placeholder list
│   │   │   │   │   └── [jobId]/page.tsx         # PROPOSED — placeholder detail
│   │   │   │   ├── reports/
│   │   │   │   │   └── [reportId]/page.tsx      # PROPOSED — placeholder detail
│   │   │   │   └── settings/page.tsx            # PROPOSED — placeholder
│   │   │   └── page.tsx                         # CONFIRMED — root redirect
│   │   ├── components/auth/
│   │   │   ├── AuthProvider.tsx                 # CONFIRMED
│   │   │   └── RouteGuard.tsx                   # CONFIRMED — ?reason=auth_required
│   │   ├── hooks/
│   │   │   ├── useAuth.ts                       # CONFIRMED — user from session
│   │   │   └── useMe.ts                         # PROPOSED — TanStack Query for GET /auth/me
│   │   ├── services/
│   │   │   ├── api.ts                           # CONFIRMED — Bearer interceptor, 401 clear
│   │   │   └── auth.service.ts                  # EXTEND — getMe()
│   │   ├── lib/auth-storage.ts                  # CONFIRMED — StoredSession.user
│   │   └── tests/
│   │       ├── unit/useMe.test.tsx              # PROPOSED
│   │       └── e2e/session-protection.spec.ts   # PROPOSED
│   └── api/
│       ├── src/
│       │   ├── app.module.ts                    # EXTEND — register stub modules
│       │   ├── common/
│       │   │   ├── guards/auth.guard.ts         # CONFIRMED — global JWT + revocation
│       │   │   └── decorators/
│       │   │       ├── public.decorator.ts      # CONFIRMED
│       │   │       └── current-user.decorator.ts # PROPOSED — FR-006
│       │   └── modules/
│       │       ├── auth/
│       │       │   ├── auth.controller.ts       # EXTEND — GET /auth/me
│       │       │   ├── auth.service.ts          # EXTEND — getMe(); displayName in JWT
│       │       │   └── types/jwt-payload.ts     # EXTEND — displayName claim
│       │       ├── figma/
│       │       │   ├── figma.module.ts          # PROPOSED
│       │       │   └── figma.controller.ts      # PROPOSED — stub GET/PUT/DELETE
│       │       ├── validation/
│       │       │   ├── validation.module.ts     # PROPOSED
│       │       │   └── validation.controller.ts # PROPOSED — stub POST/GET
│       │       ├── report/
│       │       │   ├── report.module.ts         # PROPOSED
│       │       │   └── report.controller.ts     # PROPOSED — stub GET/export
│       │       └── health/health.controller.ts  # CONFIRMED — @Public()
│       └── test/
│           ├── unit/auth/
│           │   ├── auth.guard.spec.ts           # CONFIRMED
│           │   ├── auth.service.me.spec.ts      # PROPOSED
│           │   └── current-user.decorator.spec.ts # PROPOSED
│           └── integration/
│               └── session-protection.e2e-spec.ts # PROPOSED — 401/200 matrix
├── packages/shared-types/src/
│   └── auth.ts                                  # EXTEND — MeResponseData
```

**Structure Decision:** Extend existing US-001/US-002 auth slice; add three NestJS feature modules and three frontend route groups per `implementation-guidelines.md`. No new packages or infrastructure.

---

## Complexity Tracking

No constitution violations. Three stub modules add surface area but are required by FR-008 and US-4 to prevent future auth regressions as EPIC-02+ ships. Simpler alternative (rely only on global guard without stubs) rejected because spec SC-002 requires 100% of `api-contract.md` protected endpoints to return 401 without auth.

---

## Technical Approach

### Confirmed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Global API auth | `AuthGuard` on all routes; `@Public()` opt-out | `apps/api/src/common/guards/auth.guard.ts` |
| JWT validation + revocation | `JwtService.verify` + `TokenRevocationRepository.isRevoked` | US-002 implemented |
| Public endpoints | `POST /auth/login`, `GET /health` only | `api-contract.md`, `health.controller.ts`, `auth.controller.ts` |
| Frontend route protection | `(protected)/layout.tsx` → `RouteGuard` → `/login?reason=auth_required` | `RouteGuard.tsx`, US-002 |
| Client session | `sessionStorage` via `auth-storage.ts`; `useAuth().user` | US-001 |
| 401 client handling | Axios interceptor clears session + redirect | `apps/web/services/api.ts` |
| Login redirect for authed users | `/login` → `/dashboard` when session valid | US-001 (CONFIRMED in spec edge cases) |

### Proposed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| `GET /auth/me` data source | Map `request.user` JWT claims to profile DTO | OQ-03a resolved; NA-001 |
| JWT `displayName` claim | Add at login issuance alongside `sub`, `email`, `roles`, `jti` | NA-004; current payload lacks `displayName` |
| `@CurrentUser()` decorator | Extract `JwtPayload` from `request.user` via `createParamDecorator` | FR-006; spec US-3 |
| Stub API responses | HTTP 501 with `{ code: 'NOT_IMPLEMENTED', message: '...' }` in error envelope for authenticated callers | US-4 acceptance scenarios |
| Stub frontend pages | Minimal placeholder with page title and "coming soon" copy under `ResponsiveLayout` | FR-007; GR-013 guidance |
| Optional `useMe` hook | TanStack Query calling `GET /auth/me` on protected layout mount to validate/hydrate session | FR-005 enhancement; not required if login session suffices |

### Identity flow (PROPOSED)

```text
1. User logs in → AuthService.login signs JWT with { sub, email, roles, displayName, jti }
2. Client stores user object in sessionStorage (unchanged shape)
3. Protected API request → AuthGuard verifies JWT → request.user = JwtPayload
4. GET /auth/me → AuthService.getMe(payload) → { id: sub, email, displayName, roles }
5. Controller uses @CurrentUser() payload → stub/feature handlers read payload.sub for ownership (US-004+)
6. Frontend protected page → RouteGuard passes → useAuth().user available from session
7. Optional: useMe() refetches GET /auth/me to confirm server-side session still valid
```

### Gap analysis (CONFIRMED — codebase inspection July 3, 2026)

| Capability | Status | US-003 action |
|------------|--------|---------------|
| Global `AuthGuard` | **IMPLEMENTED** | No change |
| `RouteGuard` + `/dashboard` | **IMPLEMENTED** | Extend routes |
| `GET /auth/me` | **NOT IMPLEMENTED** | Add endpoint |
| `@CurrentUser()` decorator | **NOT IMPLEMENTED** | Add decorator |
| JWT `displayName` in payload | **NOT IMPLEMENTED** | Extend login |
| `figma` / `validation` / `report` modules | **NOT IMPLEMENTED** | Scaffold stubs |
| `(protected)/validations`, `/reports`, `/settings` | **NOT IMPLEMENTED** | Scaffold pages |
| Integration tests for protected endpoints | **NOT IMPLEMENTED** | Add test suite |

---

## Architecture Impact

### Frontend

| Impact | Detail |
|--------|--------|
| `app/(protected)/validations/` | New placeholder list + `[jobId]` detail pages (FR-007) |
| `app/(protected)/reports/[reportId]/` | New placeholder report page (FR-007) |
| `app/(protected)/settings/` | New placeholder settings page (FR-007) |
| `auth.service.ts` | Add `getMe(): Promise<AuthUser>` (FR-004, FR-005) |
| `hooks/useMe.ts` | **PROPOSED** — optional TanStack Query wrapper for session validation |
| `useAuth.ts` | No structural change; `user` already exposed (CONFIRMED) |
| `RouteGuard.tsx` | No change; new routes inherit `(protected)/layout.tsx` |
| Navigation | **PROPOSED** — add links in dashboard header to validations/reports/settings (minimal) |

### Backend

| Impact | Detail |
|--------|--------|
| `AuthController` | Add `GET /auth/me` (protected) |
| `AuthService.login` | Add `displayName` to JWT payload (OQ-03a) |
| `AuthService.getMe` | Map `JwtPayload` → `MeResponseData` |
| `jwt-payload.ts` | Add `displayName: string` |
| `current-user.decorator.ts` | New `@CurrentUser()` param decorator (FR-006) |
| `FigmaModule` | Stub `GET/PUT/DELETE /figma/connection` |
| `ValidationModule` | Stub `POST /validations`, `GET /validations`, `GET /validations/:jobId` |
| `ReportModule` | Stub `GET /reports/:reportId`, `GET /reports/:reportId/export` |
| `AppModule` | Import `FigmaModule`, `ValidationModule`, `ReportModule` |

### Database

| Impact | Detail |
|--------|--------|
| Schema changes | **None** — identity served from JWT claims (OQ-03a) |
| Migrations | **None** |

### Infrastructure

| Impact | Detail |
|--------|--------|
| Environment | **None** — uses existing `JWT_SECRET`, `JWT_EXPIRES_IN` |
| Deployment | **None** |

---

## Components

### Frontend — Create / Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `validations/page.tsx` | Placeholder validations list | FR-007, GR-010 |
| `validations/[jobId]/page.tsx` | Placeholder job detail | FR-007 |
| `reports/[reportId]/page.tsx` | Placeholder report view | FR-007 |
| `settings/page.tsx` | Placeholder settings | FR-007 |
| `auth.service.ts` | `getMe()` HTTP call | FR-004, FR-005 |
| `useMe.ts` | Optional query hook | FR-005 (enhancement) |
| `useAuth.ts` | Expose `user` from session | FR-005 (CONFIRMED) |
| `RouteGuard.tsx` | Redirect unauthenticated | FR-003 (CONFIRMED) |

### Backend — Create / Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `AuthController.getMe` | `GET /auth/me` → 200 profile | FR-004 |
| `AuthService.getMe` | Map JWT payload to DTO | FR-004, OQ-03a |
| `AuthService.login` | Include `displayName` in JWT | NA-004 |
| `CurrentUser` decorator | Inject `JwtPayload` into handlers | FR-006 |
| `FigmaController` | Stub connection endpoints; 501 when authed | FR-008 |
| `ValidationController` | Stub validation endpoints; 501 when authed | FR-008 |
| `ReportController` | Stub report endpoints; 501 when authed | FR-008 |
| `AuthGuard` | Reject unauthenticated (no change) | FR-001, FR-002 (CONFIRMED) |

### Shared — Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `packages/shared-types/auth.ts` | `MeResponseData` type (alias of `AuthUser` or dedicated) | FR-004 |

---

## Data Model Changes

**None required.**

Identity is derived from JWT claims at runtime:

| Claim | Maps to API field |
|-------|-------------------|
| `sub` | `id` |
| `email` | `email` |
| `displayName` | `displayName` (new JWT claim) |
| `roles` | `roles` |

### Validation rules (PROPOSED)

- `displayName` required in JWT at login (non-empty string from `User` entity)
- `GET /auth/me` returns 401 if `request.user` absent (handled by `AuthGuard`)

---

## API Design

### Endpoints — New / Extended

#### `GET /auth/me` (PROPOSED — `api-contract.md`)

| Attribute | Detail |
|-----------|--------|
| Auth | Required — Bearer JWT |
| Request body | None |
| Success 200 | `{ success: true, data: { id, email, displayName, roles } }` |
| Error 401 | Missing/invalid/expired/revoked token — `UNAUTHORIZED` |

**Implementation:** `AuthController.getMe(@CurrentUser() user: JwtPayload)` → `AuthService.getMe(user)`.

#### `POST /auth/login` — JWT payload extension

| Change | Detail |
|--------|--------|
| JWT claims | Add `displayName: string` to signed payload |
| Response | Unchanged — `accessToken`, `expiresIn`, `user` |

### Endpoints — Stub modules (PROPOSED — `api-contract.md`)

All routes **protected** (no `@Public()`). Unauthenticated → **401**. Authenticated → **501 Not Implemented** with standard error envelope.

| Module | Method | Path | Stub behavior |
|--------|--------|------|---------------|
| Figma | GET | `/figma/connection` | 501 `NOT_IMPLEMENTED` |
| Figma | PUT | `/figma/connection` | 501 `NOT_IMPLEMENTED` |
| Figma | DELETE | `/figma/connection` | 501 `NOT_IMPLEMENTED` |
| Validation | POST | `/validations` | 501 `NOT_IMPLEMENTED` |
| Validation | GET | `/validations` | 501 `NOT_IMPLEMENTED` |
| Validation | GET | `/validations/:jobId` | 501 `NOT_IMPLEMENTED` |
| Report | GET | `/reports/:reportId` | 501 `NOT_IMPLEMENTED` |
| Report | GET | `/reports/:reportId/export` | 501 `NOT_IMPLEMENTED` |

**Note:** Use `@CurrentUser()` in at least one stub handler to prove decorator wiring (e.g., log-free assertion in unit test).

### Public endpoints (CONFIRMED — unchanged)

| Method | Path | Auth |
|--------|------|------|
| POST | `/auth/login` | None (`@Public()`) |
| GET | `/health` | None (`@Public()`) |

### Error handling

| Scenario | HTTP | Code |
|----------|------|------|
| No Authorization header | 401 | `UNAUTHORIZED` |
| Malformed/expired/revoked token | 401 | `UNAUTHORIZED` |
| Authenticated stub call | 501 | `NOT_IMPLEMENTED` |
| Valid `GET /auth/me` | 200 | — |

---

## UI / UX Changes

### New screens (PROPOSED placeholders)

| Route | Purpose |
|-------|---------|
| `/validations` | Validations list placeholder |
| `/validations/[jobId]` | Job detail placeholder |
| `/reports/[reportId]` | Report view placeholder |
| `/settings` | Settings placeholder |

### Updated screens

| Screen | Change |
|--------|--------|
| Dashboard | Optional nav links to new protected routes |

### Navigation (PROPOSED)

- All new routes under `(protected)/layout.tsx` → inherit `RouteGuard`
- Unauthenticated direct navigation → `/login?reason=auth_required` with US-002 message copy

### Accessibility (GR-014)

- Placeholder pages: semantic `<main>`, `<h1>`, focusable content
- Login redirect message: inherits `aria-live="polite"` from US-002 login banner
- No redirect loops: `/login` remains outside `(protected)/`

---

## Security Considerations

| Area | Approach | Governance |
|------|----------|------------|
| API auth boundary | Global `AuthGuard` on all non-`@Public()` routes | GR-030, FR-001 |
| Token revocation | Inherited from US-002 denylist check | GR-030 |
| Identity in responses | No password hashes or secrets in `/auth/me` | GR-033 |
| Logging | Never log `Authorization` header or access tokens | FR-009, GR-033 |
| RBAC / ownership | Deferred — stubs do not filter by `sub` yet | NA-003, GR-031 deferred |
| Client session expiry | `auth-storage.ts` treats expired `expiresAt` as unauthenticated | CONFIRMED edge case |

### Security risks

| Risk | Mitigation |
|------|------------|
| Stale `displayName` in JWT after profile update | Acceptable for MVP; US-004+ may add refresh or shorter TTL |
| Stub 501 leaks feature existence | Acceptable — auth still required; no data exposed |
| JWT size growth from `displayName` | Negligible; monitor if roles list grows |

---

## Performance Considerations

| Target | Approach |
|--------|----------|
| `GET /auth/me` < 200ms | No DB lookup — read `request.user` only (OQ-03a) |
| Auth guard < 10ms + revocation lookup | Existing `AuthGuard` pattern (CONFIRMED) |
| Stub endpoints | Constant-time 501 response; no I/O |
| No N+1 (GR-052) | No DB queries in US-003 scope |

---

## Testing Strategy

### Unit Tests

| Target | Cases |
|--------|-------|
| `AuthService.getMe` | Maps `sub` → `id`; includes email, displayName, roles |
| `AuthService.login` | JWT payload includes `displayName` |
| `CurrentUser` decorator | Returns `request.user`; undefined without guard |
| `FigmaController` / `ValidationController` / `ReportController` | 501 for authenticated mock user |
| `auth.guard.spec.ts` | Extend: missing header → 401; malformed token → 401 (existing partial coverage) |
| `useMe` hook (if added) | Returns user on success; handles 401 |

### Integration Tests

| Target | Cases |
|--------|-------|
| `GET /auth/me` | 401 without token; 401 with expired/revoked token; 200 with valid token + correct profile |
| `POST /auth/login`, `GET /health` | 200/204 without auth (public) |
| Stub endpoints (each) | 401 without token; 501 with valid token |
| Profile consistency | Login response `user` matches `GET /auth/me` `data` |

**Test location (PROPOSED):** `apps/api/test/integration/session-protection.e2e-spec.ts` using Supertest + Testcontainers (follow US-001/US-002 patterns when integration harness exists).

### End-to-End Tests

| Journey | Steps |
|---------|-------|
| Unauthenticated route gate (SC-004) | Visit `/validations`, `/reports/uuid`, `/settings` without session → login with `auth_required` message |
| Authenticated access (SC-003) | Login → visit protected routes → pages render; `useAuth().user` populated |
| API identity (SC-003) | Login → call `GET /auth/me` via UI or test helper → profile matches |
| Public routes unaffected | Visit `/login`, verify no auth required; health endpoint reachable |

**Test location (PROPOSED):** `apps/web/tests/e2e/session-protection.spec.ts`

### Acceptance Tests

| Scenario | Test type |
|----------|-----------|
| US-003 AC1 (API 401) | Integration |
| US-003 AC1 (frontend redirect) | E2E |
| US-003 AC2 (identity) | Integration + E2E |
| US-4 stub scaffold | Integration |
| Edge: revoked token post-logout | Integration (inherits US-002) |

### Regression Tests

| Target | Cases |
|--------|-------|
| US-001 login flow | Existing `login.spec.ts` passes |
| US-002 logout flow | Existing `logout.spec.ts` passes |
| Dashboard protection | Existing behavior unchanged |

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| JWT lacks `displayName` until login updated | High — blocks FR-004 | Phase 1 includes login payload change |
| Integration test harness missing | Medium — delays GR-041 | Add minimal Supertest app bootstrap in Phase 6 |
| Stub route prefix mismatch with API global prefix | Medium — 404 vs 401 | Confirm `/v1` prefix in `main.ts` matches contract |
| `displayName` JWT staleness after DB update | Low | Document limitation; future refresh endpoint |
| Over-scoping stub business logic | Medium — delays MVP | Strict 501 placeholders only (NA-002) |
| Frontend placeholder routes without nav | Low — E2E uses direct URL | E2E navigates by URL |

---

## Dependencies

### Internal Dependencies

| Dependency | Status |
|------------|--------|
| US-001 (login, AuthGuard, RouteGuard, session) | **IMPLEMENTED** |
| US-002 (logout, revocation, redirect messages) | **IMPLEMENTED** |
| `packages/shared-types` | **IMPLEMENTED** — extend |
| Global API prefix `/v1` | **CONFIRMED** — verify in `main.ts` |

### External Services

None beyond existing PostgreSQL (revocation only; no new queries for US-003).

### Story dependencies

| Story | Relationship |
|-------|--------------|
| US-001 | **Required** — implemented |
| US-002 | **Required** — implemented |
| US-004 | **Downstream** — depends on `@CurrentUser()` and identity |

---

## Implementation Phases

### Phase 1: Foundation — Identity & Decorator

- Extend `JwtPayload` with `displayName`
- Update `AuthService.login` to include `displayName` in JWT
- Add `CurrentUser` param decorator in `common/decorators/`
- Add `MeResponseData` to `packages/shared-types`
- Unit tests for login payload and decorator

**Files:** `jwt-payload.ts`, `auth.service.ts`, `current-user.decorator.ts`, `packages/shared-types/src/auth.ts`

**Delivers:** FR-006 foundation, OQ-03a, NA-004.

### Phase 2: User Story 3 — Authenticated Identity (P1)

- `AuthService.getMe(payload)` mapper
- `GET /auth/me` on `AuthController`
- `auth.service.getMe()` on frontend
- **Optional:** `useMe` hook for session validation
- Integration test: 200 profile; unit test mapper

**Files:** `auth.controller.ts`, `auth.service.ts` (web), `hooks/useMe.ts`

**Delivers:** FR-004, FR-005, SC-003, SC-005.

### Phase 3: User Story 1 — API Protection (P1)

- Scaffold `FigmaModule`, `ValidationModule`, `ReportModule`
- Stub controllers with 501 for authenticated requests
- Register modules in `AppModule`
- Integration tests: 401 without auth on `/auth/me` + all stub routes
- Unit tests per stub controller

**Files:** `apps/api/src/modules/{figma,validation,report}/*`, `app.module.ts`, `test/integration/session-protection.e2e-spec.ts`

**Delivers:** FR-001, FR-002, FR-008, FR-010 (API), SC-002.

### Phase 4: User Story 2 — Frontend Route Protection (P1)

- Create `(protected)/validations/`, `reports/`, `settings/` placeholder pages
- Verify `RouteGuard` redirect for each route
- E2E: unauthenticated redirect with `auth_required` message

**Files:** `apps/web/app/(protected)/validations/**`, `reports/**`, `settings/**`, `tests/e2e/session-protection.spec.ts`

**Delivers:** FR-003, FR-007, SC-004.

### Phase 5: User Story 4 — Protected Module Scaffold (P2)

- Document `@CurrentUser()` usage in stub controller (code comment or internal doc — not new markdown file unless requested)
- Prove decorator in at least one stub handler
- Verify new controllers without `@Public()` are auto-protected

**Delivers:** US-4 acceptance scenarios, global guard default behavior.

### Phase 6: Polish & Validation

- OpenAPI annotations for `GET /auth/me` and stubs (GR-023)
- Secure logging audit — no token/header logging (FR-009, GR-033)
- Regression: US-001 login + US-002 logout E2E green
- Acceptance matrix verification (GR-043, SC-001)
- Optional dashboard nav links to new routes

**Delivers:** SC-001, FR-009, GR-023, GR-033.

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/session-protection/spec.md` | Requirements FR-001–FR-010 |
| US-001 / US-002 specs & plans | `specs/user-login/`, `specs/user-logout/` | Auth patterns, session model |
| API contract | `docs/architecture/api-contract.md` | Endpoint shapes, auth rules |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Folder structure, layer rules |
| Constitution | `.specify/memory/constitution.md` | Governance gates |
| AuthGuard | `apps/api/src/common/guards/auth.guard.ts` | CONFIRMED global protection |
| Auth module | `apps/api/src/modules/auth/` | Extension point; no `/me` yet |
| JWT payload | `apps/api/src/modules/auth/types/jwt-payload.ts` | Missing `displayName` |
| RouteGuard | `apps/web/components/auth/RouteGuard.tsx` | CONFIRMED redirect pattern |
| useAuth | `apps/web/hooks/useAuth.ts` | CONFIRMED `user` exposure |
| auth-storage | `apps/web/lib/auth-storage.ts` | CONFIRMED session model |
| shared-types | `packages/shared-types/src/auth.ts` | DTO extension point |
| App module | `apps/api/src/app.module.ts` | Only auth + health modules registered |
| Reference plan depth | `specs/user-logout/plan.md` | Plan structure and style |

---

## Planning Assumptions

| ID | Assumption | Label |
|----|------------|-------|
| PA-001 | JWT claims (with `displayName`) sufficient for `GET /auth/me` — no DB lookup | **CONFIRMED** — OQ-03a resolved |
| PA-002 | Validation/report/Figma features are stubs only in US-003 | **CONFIRMED** — NA-002 |
| PA-003 | RBAC 403 enforcement deferred to US-004 | **CONFIRMED** — NA-003 |
| PA-004 | Stub authenticated responses use HTTP 501 `NOT_IMPLEMENTED` | **PROPOSED** — US-4 scenarios |
| PA-005 | `useMe` hook is optional; login session satisfies FR-005 | **ASSUMPTION** — `useAuth().user` already populated |
| PA-006 | API global prefix is `/v1` matching frontend `NEXT_PUBLIC_API_URL` | **ASSUMPTION** — verify in `main.ts` |
| PA-007 | Integration tests use Supertest + Testcontainers pattern from US-001 plan | **PROPOSED** — harness not yet in repo |
| PA-008 | Placeholder frontend pages need no TanStack Query data fetching | **ASSUMPTION** — static copy only |

---

## Open Questions

| ID | Question | Blocking | Plan impact |
|----|----------|----------|-------------|
| OQ-01 | Auth provider | **Resolved** | Local JWT (US-001) |
| OQ-03a | `GET /auth/me` data source | **Resolved** | JWT claims + `displayName` at login |
| — | Exact 501 vs 200 placeholder for stubs | **Non-blocking** | Plan uses 501; stakeholder may prefer 200 empty payload |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
|----------------|------------------------|----------|--------|
| FR-001 | Global `AuthGuard` + stub modules without `@Public()` | `auth.guard.ts`, Phase 3 | Planned |
| FR-002 | `@Public()` only on login + health | `public.decorator.ts`, `health.controller.ts` | Planned (CONFIRMED existing) |
| FR-003 | `RouteGuard` on all `(protected)/` routes | `RouteGuard.tsx`, Phase 4 | Planned (CONFIRMED for dashboard) |
| FR-004 | `GET /auth/me` + `AuthService.getMe` | `api-contract.md`, Phase 2 | Planned |
| FR-005 | `useAuth().user` + optional `useMe` | `useAuth.ts`, Phase 2 | Planned (partial CONFIRMED) |
| FR-006 | `@CurrentUser()` decorator | `current-user.decorator.ts`, Phase 1 | Planned |
| FR-007 | `(protected)/validations`, `reports`, `settings` pages | `implementation-guidelines.md`, Phase 4 | Planned |
| FR-008 | Figma/validation/report stub modules | `api-contract.md`, Phase 3 | Planned |
| FR-009 | Logger redaction audit | Phase 6 | Planned |
| FR-010 | Integration tests 401 matrix | Phase 3, Phase 6 | Planned |
| SC-001 | Acceptance test matrix | Phase 6 | Planned |
| SC-002 | 100% protected contract endpoints return 401 w/o auth | Phase 3 integration tests | Planned |
| SC-003 | `GET /auth/me` matches login user | Phase 2 integration test | Planned |
| SC-004 | All `(protected)/` routes redirect unauthenticated | Phase 4 E2E | Planned |
| SC-005 | `@CurrentUser()` documented for downstream | Phase 5 | Planned |

---

## Ready for Task Generator

| Check | Status |
|-------|--------|
| All FR-001–FR-010 mapped | Yes |
| Constitution gates evaluated | Yes |
| PROPOSED vs CONFIRMED labeled | Yes |
| No blocking open questions | Yes |
| Builds on implemented US-001/US-002 | Yes |
| Testing strategy defined | Yes |
| Gap analysis reflects codebase inspection | Yes |

**Recommendation:** Task generator may proceed.
