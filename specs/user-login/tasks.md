# Tasks: User Login

**Input**: Design documents from `/specs/user-login/`

**Prerequisites**: `plan.md`, `spec.md`, `docs/architecture/api-contract.md`, `docs/architecture/database-schema.md`, `docs/architecture/implementation-guidelines.md`

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) tasks included per constitution and plan testing strategy. Acceptance verification per GR-043.

**Organization**: Tasks grouped by user story for independent implementation and testing. Greenfield repository — no `apps/` source exists yet.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US5]`)
- **[BLOCKED]**: No longer applicable — OQ-01/OQ-01a resolved July 3, 2026

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Monorepo scaffold and developer tooling for greenfield project

**Plan reference**: Phase 0 — Setup / Foundation

- [ ] T001 Create monorepo root `package.json` with workspaces for `apps/web`, `apps/api`, `packages/shared-types` per `implementation-guidelines.md` (ADR-009)
- [ ] T002 [P] Scaffold Next.js 15+ App Router app in `apps/web/` with TypeScript strict mode (plan Technical Context)
- [ ] T003 [P] Scaffold NestJS 11 API app in `apps/api/` with TypeScript strict mode (plan Technical Context)
- [ ] T004 [P] Scaffold `packages/shared-types/` package with build config and `src/index.ts` barrel export
- [ ] T005 [P] Configure root ESLint, Prettier, and TypeScript strict settings (GR-071)
- [ ] T006 [P] Add `infra/docker-compose.yml` with PostgreSQL 16+ service for local development (plan Infrastructure)
- [ ] T007 [P] Create `.env.example` at repo root with `DATABASE_URL` (PostgreSQL), `JWT_SECRET`, `JWT_EXPIRES_IN=86400` — no secrets committed (GR-032)
- [ ] T008 [P] Configure Vitest for `apps/web/tests/unit/` (plan Testing)
- [ ] T009 [P] Configure Jest for `apps/api/test/unit/` (plan Testing)
- [ ] T010 [P] Configure Playwright in `apps/web/tests/e2e/` with base URL and auth journey project (GR-042)
- [ ] T011 [P] Initialize shadcn/ui primitives in `apps/web/components/ui/` (plan UI stack)
- [x] T012 Record stakeholder decisions: local email/password + JWT (OQ-01), 1-day session `JWT_EXPIRES_IN=86400` (OQ-01a); reflected in `specs/user-login/spec.md` RD-001/RD-002

**Checkpoint**: Runnable empty frontend and backend apps; local PostgreSQL available via Docker Compose

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story work

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

**Plan reference**: Phase 0 — database, shared types, global API infrastructure

- [ ] T013 Create SQL migration `infra/migrations/001_create_users_roles.sql` with `users`, `roles`, `user_roles` tables, indexes per `database-schema.md` (plan Data Model)
- [ ] T014 Configure database migration runner in `apps/api/` (TypeORM or chosen ORM — align with `tech-stack.md` PostgreSQL per ADR-010)
- [ ] T015 [P] Create `User` entity in `apps/api/src/infrastructure/database/entities/user.entity.ts` mapping `users` columns (FR-004)
- [ ] T016 [P] Create `Role` and `UserRole` entities in `apps/api/src/infrastructure/database/entities/` (plan Data Model)
- [ ] T017 Implement `UserRepository` in `apps/api/src/infrastructure/database/repositories/user.repository.ts` with `findByEmailWithRoles()` single JOIN query — no N+1 (GR-052, plan Performance)
- [ ] T018 [P] Define shared auth DTOs in `packages/shared-types/src/auth.ts`: `LoginRequest`, `LoginResponse`, `AuthUser` aligned with `api-contract.md` POST `/auth/login` (FR-002)
- [ ] T019 [P] Implement global `HttpExceptionFilter` in `apps/api/src/common/filters/http-exception.filter.ts` mapping exceptions to user-safe envelope (FR-008, GR-022)
- [ ] T020 [P] Implement `ResponseEnvelopeInterceptor` in `apps/api/src/common/interceptors/response-envelope.interceptor.ts` per `api-contract.md` (GR-021)
- [ ] T021 [P] Configure global `ValidationPipe` in `apps/api/src/common/pipes/validation.pipe.ts` (GR-020)
- [ ] T022 Configure structured logging in `apps/api/src/infrastructure/logging/` with `Authorization` header and request-body password redaction (FR-013, GR-033)
- [ ] T023 Create `health` module with `GET /health` in `apps/api/src/modules/health/health.controller.ts` (plan API — public endpoint)
- [ ] T024 Seed `roles` table (`admin`, `user`) via `infra/migrations/001_create_users_roles.sql` or `infra/seeds/roles.sql` (plan Data Model)
- [ ] T025 Create dev-only seed script `infra/seeds/dev-test-user.sql` with bcrypt-hashed test user and `user` role assignment — excluded from production deploy (plan Phase 0)
- [ ] T026 [P] Create Axios API client in `apps/web/services/api.ts` with base URL from env (plan Frontend)
- [ ] T027 [P] Create `ResponsiveLayout` wrapper in `apps/web/components/layout/ResponsiveLayout.tsx` for auth and protected shells (FR-015, GR-010)
- [x] T028 Document resolved `JWT_EXPIRES_IN=86400` (1 day) in `.env.example` and plan; OQ-01a closed (PA-002)

**Checkpoint**: Database migrated and seeded; API boots with health endpoint, envelope, validation, and secure logging; shared types published

---

## Phase 3: User Story 1 — Successful Login (Priority: P1) 🎯 MVP

**Goal**: UX Designer submits valid credentials, receives authenticated session, and lands on main application workspace

**Independent Test**: Submit valid credentials on `/login` → redirect to `/dashboard` with session recognized

**Requirements**: FR-001, FR-002, FR-004, FR-005, FR-010 (partial), FR-014

**Plan reference**: Phase 1 — User Story 1

### Tests for User Story 1

> Write tests first; ensure they FAIL before implementation (GR-040, GR-041)

- [ ] T029 [P] [US1] Unit test `AuthenticateUser` happy path in `apps/api/test/unit/auth/authenticate-user.spec.ts` — valid credentials return token and user (GR-040, SC-002)
- [ ] T030 [P] [US1] Unit test `LocalCredentialsAuthAdapter` password verify in `apps/api/test/unit/auth/local-credentials.adapter.spec.ts` (GR-040)
- [ ] T031 [P] [US1] Integration test `POST /auth/login` 200 with seeded dev user in `apps/api/test/integration/auth/login.e2e-spec.ts` using Testcontainers PostgreSQL (GR-041)
- [ ] T032 [P] [US1] Unit test `useAuth` login success sets session in `apps/web/tests/unit/useAuth.test.ts` (GR-040)
- [ ] T033 [P] [US1] Unit test `LoginForm` renders email/password fields in `apps/web/tests/unit/LoginForm.test.tsx` (GR-040)

### Implementation for User Story 1

- [ ] T034 [P] [US1] Create `AuthAdapter` interface in `apps/api/src/modules/auth/adapters/auth-adapter.interface.ts` with `authenticate(credentials): AuthResult` (FR-014, ADR-003)
- [ ] T035 [US1] Implement `LocalCredentialsAuthAdapter` in `apps/api/src/modules/auth/adapters/local-credentials.adapter.ts` — bcrypt verify against `users.password_hash` (FR-004; RD-001)
- [ ] T036 [US1] Implement JWT token service in `apps/api/src/modules/auth/strategies/jwt.strategy.ts` and token issuance helper with `expiresIn: 86400` (FR-010, FR-011; RD-001, RD-002)
- [ ] T037 [US1] Create `LoginDto` in `apps/api/src/modules/auth/dto/login.dto.ts` with email/password class-validator rules (FR-003, GR-020)
- [ ] T038 [US1] Implement `AuthenticateUser` use case in `apps/api/src/modules/auth/auth.service.ts` — orchestrate adapter, issue token, map user + roles (FR-004, FR-014)
- [ ] T039 [US1] Create `AuthController` with `POST /auth/login` in `apps/api/src/modules/auth/auth.controller.ts` (FR-002, FR-004)
- [ ] T040 [US1] Wire `auth.module.ts` in `apps/api/src/modules/auth/auth.module.ts` — register adapter, JWT module, controller, service (FR-014)
- [ ] T041 [P] [US1] Implement `auth.service.ts` `login(email, password)` calling `POST /auth/login` in `apps/web/services/auth.service.ts` (FR-002, GR-001)
- [ ] T042 [US1] Implement token persistence in `apps/web/lib/auth-storage.ts` — memory + `sessionStorage` for JWT Bearer (FR-010; RD-001)
- [ ] T043 [US1] Create `AuthProvider` session context in `apps/web/components/auth/AuthProvider.tsx` (FR-010)
- [ ] T044 [US1] Create `useAuth` hook in `apps/web/hooks/useAuth.ts` with TanStack Query login mutation and session state (FR-004, GR-001)
- [ ] T045 [P] [US1] Create `LoginForm` in `apps/web/components/auth/LoginForm.tsx` with email/password fields and submit handler delegating to `useAuth` — no business logic in component (FR-002, FR-003, GR-001)
- [ ] T046 [US1] Create login page at `apps/web/app/(auth)/login/page.tsx` wrapped in `ResponsiveLayout` (FR-001, FR-015)
- [ ] T047 [P] [US1] Create placeholder dashboard page at `apps/web/app/(protected)/dashboard/page.tsx` as post-login workspace (FR-005, NA-002)
- [ ] T048 [US1] Implement post-login redirect to `/dashboard` in `useAuth` on successful mutation (FR-005)

**Checkpoint**: Valid credentials authenticate; token issued; user redirected to `/dashboard`; US-001 AC1 testable

---

## Phase 4: User Story 2 — Failed Login with Invalid Credentials (Priority: P1)

**Goal**: Invalid or malformed credentials produce meaningful errors; user remains on login page without session

**Independent Test**: Submit invalid credentials → generic error visible → still on `/login` → protected routes inaccessible

**Requirements**: FR-003, FR-006, FR-007, FR-008

**Plan reference**: Phase 2 — User Story 2

### Tests for User Story 2

- [ ] T049 [P] [US2] Integration test `POST /auth/login` returns 401 with generic message for wrong password in `apps/api/test/integration/auth/login.e2e-spec.ts` (GR-041, SC-003, FR-007)
- [ ] T050 [P] [US2] Integration test `POST /auth/login` returns 400 `VALIDATION_ERROR` for malformed body in `apps/api/test/integration/auth/login.e2e-spec.ts` (GR-041, FR-003)
- [ ] T051 [P] [US2] Unit test `LoginDto` rejects missing email, invalid format, empty password in `apps/api/test/unit/auth/login.dto.spec.ts` (GR-040, FR-003)
- [ ] T052 [P] [US2] Unit test `useAuth` login failure sets error state in `apps/web/tests/unit/useAuth.test.ts` (GR-040, FR-007)

### Implementation for User Story 2

- [ ] T053 [US2] Map adapter authentication failure to 401 `INVALID_CREDENTIALS` with generic message "Invalid email or password" in `auth.service.ts` — no email/password enumeration (FR-006, FR-007, NA-005)
- [ ] T054 [US2] Map validation failures to 400 `VALIDATION_ERROR` with field details via `ValidationPipe` and exception filter (FR-003, FR-008)
- [ ] T055 [US2] Map DB/service failures to 500 `AUTH_UNAVAILABLE` user-safe message in `HttpExceptionFilter` (FR-008, GR-022)
- [ ] T056 [P] [US2] Add client-side Zod schema for email/password required-field validation in `apps/web/components/auth/LoginForm.tsx` before API call (FR-003, GR-020)
- [ ] T057 [US2] Display form-level errors via accessible alert in `LoginForm` — `role="alert"`, `aria-live="polite"` (FR-007, FR-016)
- [ ] T058 [US2] Wire `useAuth` mutation error to `LoginForm` error display; keep user on `/login` on failure (FR-007)
- [ ] T059 [PROPOSED] [US2] Treat `users.status = inactive` as generic 401 until behavior defined — implement in `LocalCredentialsAuthAdapter` (plan PA-008; NOT EVIDENCED in spec)

**Checkpoint**: Invalid credentials and validation errors show meaningful messages; user stays on login; SC-003 verifiable

---

## Phase 5: User Story 3 — Session Recognition on Protected Routes (Priority: P1)

**Goal**: Authenticated session persists across protected routes until expiry; expired sessions require re-login

**Independent Test**: Login once → navigate protected routes without re-auth → after expiry, protected access redirects to login

**Requirements**: FR-010, FR-011, FR-012

**Plan reference**: Phase 3 — User Story 3

### Tests for User Story 3

- [ ] T060 [P] [US3] Integration test protected endpoint returns 401 without Bearer token in `apps/api/test/integration/auth/auth-guard.e2e-spec.ts` (GR-041, FR-012)
- [ ] T061 [P] [US3] Integration test protected endpoint returns 200 with valid token in `apps/api/test/integration/auth/auth-guard.e2e-spec.ts` (GR-041, FR-010)
- [ ] T062 [P] [US3] E2E test session persists navigating `/dashboard` after login in `apps/web/tests/e2e/login.spec.ts` (GR-042, SC-004 partial)
- [ ] T063 [US3] E2E test session expiry forces re-login in `apps/web/tests/e2e/session-expiry.spec.ts` — use test override for short TTL; production `JWT_EXPIRES_IN=86400` (FR-011, SC-004)

### Implementation for User Story 3

- [ ] T064 [US3] Implement `AuthGuard` in `apps/api/src/common/guards/auth.guard.ts` validating JWT on protected routes (FR-012, GR-030)
- [ ] T065 [US3] Create `@Public()` decorator in `apps/api/src/common/decorators/public.decorator.ts` and apply to `POST /auth/login` and `GET /health` (FR-012)
- [ ] T066 [US3] Register global `AuthGuard` in `apps/api/src/main.ts` with JWT Passport strategy (FR-012; RD-001)
- [ ] T067 [US3] Configure `JWT_EXPIRES_IN=86400` env validation at startup and include `expiresIn: 86400` in login response per `api-contract.md` (FR-011, PA-002)
- [ ] T068 [US3] Create `RouteGuard` in `apps/web/components/auth/RouteGuard.tsx` redirecting unauthenticated users to `/login` (FR-012)
- [ ] T069 [US3] Wrap `apps/web/app/(protected)/layout.tsx` with `RouteGuard` and `AuthProvider` (FR-011, FR-012)
- [ ] T070 [US3] Add auth request interceptor in `apps/web/services/api.ts` attaching `Authorization: Bearer` token (FR-010)
- [ ] T071 [US3] Add 401 response interceptor in `apps/web/services/api.ts` — clear session and redirect to `/login` (FR-011 partial)
- [ ] T072 [US3] Implement client-side session expiry check using `expiresIn: 86400` from login response in `AuthProvider` (FR-011)

**Checkpoint**: Protected routes require auth; session survives navigation; expiry at 1 day (86400s)

---

## Phase 6: User Story 4 — Login Request Feedback (Priority: P2)

**Goal**: Clear loading feedback during authentication; prevent duplicate submissions

**Independent Test**: Submit credentials → loading state visible → submit disabled until complete

**Requirements**: FR-009, GR-011

**Plan reference**: Phase 4 — User Story 4

### Tests for User Story 4

- [ ] T073 [P] [US4] Unit test `LoginForm` disables submit and shows spinner while `useAuth` mutation pending in `apps/web/tests/unit/LoginForm.test.tsx` (GR-040, FR-009)
- [ ] T074 [P] [US4] E2E test submit button disabled during in-flight login in `apps/web/tests/e2e/login.spec.ts` (GR-042, US-4)

### Implementation for User Story 4

- [ ] T075 [US4] Add loading spinner and disabled submit button to `LoginForm` bound to `useAuth` `isPending` state (FR-009, GR-011)
- [ ] T076 [US4] Guard against duplicate login submissions in `useAuth` — ignore or debounce concurrent `login()` calls (FR-009)

**Checkpoint**: Loading state perceivable; duplicate submits prevented; US-4 acceptance scenarios pass

---

## Phase 7: User Story 5 — Unauthenticated Access to Protected Routes (Priority: P2)

**Goal**: Unauthenticated visitors cannot view protected content; redirected to authenticate

**Independent Test**: Visit `/dashboard` without login → redirect `/login`; after login from gate, land on workspace

**Requirements**: FR-012, SC-005

**Plan reference**: Phase 5 — User Story 5

### Tests for User Story 5

- [ ] T077 [P] [US5] E2E test unauthenticated `/dashboard` redirects to `/login` in `apps/web/tests/e2e/login.spec.ts` (GR-042, SC-005)
- [ ] T078 [P] [US5] E2E test login from protected-route redirect lands on `/dashboard` per NA-006 in `apps/web/tests/e2e/login.spec.ts` (SC-005, PA-005)

### Implementation for User Story 5

- [ ] T079 [US5] Verify `RouteGuard` blocks all `(protected)/*` routes: `/dashboard`, `/validations/*`, `/reports/*`, `/settings` — add stub routes if needed for test coverage (FR-012)
- [ ] T080 [US5] Redirect authenticated user visiting `/login` to `/dashboard` in `apps/web/app/(auth)/login/page.tsx` (edge case, PA-006)

**Checkpoint**: Unauthenticated access denied; SC-005 verifiable; US-5 acceptance scenarios pass

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: NFR compliance, full journey coverage, documentation, deployment readiness

**Plan reference**: Phase 6 — Polish / Cross-cutting

- [ ] T081 [P] WCAG AA audit on login page — keyboard operability, focus indicators, `aria-invalid`/`aria-describedby` on field errors (FR-016, GR-014)
- [ ] T082 [P] Responsive layout verification on login page for mobile, tablet, desktop using `ResponsiveLayout` — min 44px touch targets on mobile (FR-015, GR-010)
- [ ] T083 E2E full critical login journey in `apps/web/tests/e2e/login.spec.ts`: visit `/login` → valid login → `/dashboard` → session persists → invalid login error → unauthenticated gate (GR-042, SC-006)
- [ ] T084 [P] Add OpenAPI/Swagger annotation for `POST /auth/login` in `auth.controller.ts` (GR-023)
- [ ] T085 Secure logging audit — verify passwords, tokens, and auth headers never logged in API and frontend (FR-013, GR-033)
- [ ] T086 [P] Create CI workflow `.github/workflows/ci.yml` running lint, unit, integration, and E2E on PR (GR-070, GR-071, GR-072)
- [ ] T087 Performance smoke test: login page interactive within 5s (GR-050); `POST /auth/login` average < 500ms with indexed email lookup and bcrypt cost 10–12 (GR-051)
- [ ] T088 Build acceptance criteria verification matrix mapping all US-001 scenarios to passing tests (GR-043, SC-001)
- [ ] T089 Document environment variables and rollback plan for auth feature in `docs/architecture/` or feature README — no secrets in docs (GR-080, GR-032)
- [ ] T090 Regression test: `POST /auth/login` and `GET /health` remain accessible without auth token after global guard enabled (plan Regression Tests)
- [ ] T091 Regression test: login response envelope matches `api-contract.md` shape (GR-021)

**Checkpoint**: All FR-001–FR-016 addressed; SC-001–SC-006 verifiable; ready for `review-report.md` (GR-063)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — **BLOCKS all user stories**
- **Phase 3 (US1)**: Depends on Phase 2 — MVP target
- **Phase 4 (US2)**: Depends on Phase 3 (login endpoint and form exist)
- **Phase 5 (US3)**: Depends on Phase 3 (token issuance); partial parallel with Phase 4
- **Phase 6 (US4)**: Depends on Phase 3 (`LoginForm` and `useAuth` exist)
- **Phase 7 (US5)**: Depends on Phase 5 (`RouteGuard` and protected layout)
- **Phase 8 (Polish)**: Depends on Phases 3–7

### User Story Dependencies

| Story | Priority | Depends On | Can Parallel With |
|-------|----------|------------|-------------------|
| US1 — Successful Login | P1 | Foundational | — |
| US2 — Failed Login | P1 | US1 | US3 (after US1) |
| US3 — Session on Protected Routes | P1 | US1 | US2 (after US1) |
| US4 — Login Request Feedback | P2 | US1 | US2, US3 |
| US5 — Unauthenticated Access | P2 | US3 | US4 |

### Within Each User Story

1. Tests written and failing before implementation
2. Backend adapter/interface before use case
3. Use case before controller
4. Frontend service before hook
5. Hook before form/page
6. Story checkpoint before next priority

### Parallel Opportunities

- All Phase 1 tasks marked `[P]` (T002–T011)
- Phase 2 entities T015–T016, infrastructure T018–T021, frontend T026–T027
- Per-story test tasks marked `[P]` can run in parallel
- Phase 8 audit tasks T081–T082, T084, T086 can run in parallel

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (resolve or proceed with PROPOSED OQ-01 defaults for local auth)
4. **STOP and VALIDATE**: Integration + unit tests for happy path; manual login to `/dashboard`
5. Demo MVP before error handling and route guards

### Incremental Delivery

1. Setup + Foundational → database and API shell ready
2. US1 → successful login MVP (FR-001, FR-002, FR-004, FR-005, FR-010 partial)
3. US2 → failure paths (FR-006–FR-008)
4. US3 → session and guards (FR-011, FR-012)
5. US4 → loading UX (FR-009)
6. US5 → unauthenticated gate polish (SC-005)
7. Polish → E2E, a11y, CI, deployment readiness

### Parallel Team Strategy

1. Team completes Phases 1–2 together
2. After Foundational:
   - Developer A: US1 backend (T034–T040)
   - Developer B: US1 frontend (T041–T048)
3. After US1 merges: US2 and US3 in parallel
4. US4 and US5 after US3 `RouteGuard` exists

---

## Definition of Done

- [ ] All functional requirements FR-001–FR-016 implemented or explicitly deferred with stakeholder sign-off
- [ ] All US-001 acceptance scenarios pass automated tests (SC-001, GR-043)
- [ ] Unit tests for auth business logic at ≥ 80% coverage (GR-040)
- [ ] Integration tests for `POST /auth/login` and auth guard pass (GR-041)
- [ ] E2E critical login journey passes (GR-042, SC-006)
- [ ] No passwords, tokens, or secrets in logs or source control (GR-032, GR-033)
- [ ] Login page WCAG AA and responsive on mobile/tablet/desktop (GR-010, GR-014)
- [ ] CI pipeline passes lint, build, and tests (GR-070–GR-072)
- [x] OQ-01 and OQ-01a resolved (local email/password + JWT; 1-day session)
- [ ] `review-report.md` completed before PR merge (GR-063)

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/user-login/spec.md` | User stories, FR-001–FR-016, OQ-01/OQ-01a |
| Implementation plan | `specs/user-login/plan.md` | Phases, file paths, testing strategy |
| Constitution | `.specify/memory/constitution.md` | GR-001–GR-095 governance gates |
| Tasks template | `.specify/templates/tasks-template.md` | Document structure |
| API contract | `docs/architecture/api-contract.md` | `POST /auth/login` request/response |
| Database schema | `docs/architecture/database-schema.md` | `users`, `roles`, `user_roles` |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` | Monorepo structure, layering |
| Tech stack | `docs/architecture/tech-stack.md` | Next.js, NestJS, PostgreSQL, test tools |
| Repository state | Workspace glob | **Confirmed**: no `apps/` source — greenfield |

---

## Open Questions / Discovery Tasks

| ID | Task | Status | Affects Tasks |
|----|------|--------|---------------|
| OQ-01 | Authentication provider | **Resolved** — local email/password + JWT | T012 (done) |
| OQ-01a | Session/token expiry | **Resolved** — 1 day (`JWT_EXPIRES_IN=86400`) | T028 (done) |
| Inactive user login | Behavior NOT EVIDENCED in spec | **Deferred** | T059 (PROPOSED generic 401) |
| Password min length | PROPOSED 8 chars (PA-007) | **Non-blocking** | T037, T056 |
| Return-to-intended-route | NA-006 — redirect to workspace only | **Non-blocking** | T078 |

**Recommended resolution order**: Close OQ-01 before T035–T042; close OQ-01a before T063, T067, T072.

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 Setup | Infrastructure dependency | Phase 0 | plan.md Dependencies |
| T013–T017 Database | FR-004, key entities | Phase 0, Data Model | `database-schema.md` |
| T018 Shared types | FR-002 | Phase 0 | `api-contract.md` |
| T019–T022 API infra | FR-008, FR-013 | Phase 0 | GR-021, GR-022, GR-033 |
| Phase 3 US1 | FR-001–FR-005, FR-010, FR-014 | Phase 1 | spec US-1, plan Components |
| Phase 4 US2 | FR-003, FR-006–FR-008 | Phase 2 | spec US-2, SC-003 |
| Phase 5 US3 | FR-010–FR-012 | Phase 3 | spec US-3, SC-004 |
| Phase 6 US4 | FR-009 | Phase 4 | spec US-4, GR-011 |
| Phase 7 US5 | FR-012, SC-005 | Phase 5 | spec US-5, GR-030 |
| Phase 8 Polish | FR-015, FR-016, SC-001, SC-006 | Phase 6 | GR-010, GR-014, GR-042, GR-043 |
| T029–T033, T049–T052 Unit tests | GR-040 | Testing Strategy | constitution |
| T031, T049–T050, T060–T061 Integration | GR-041 | Testing Strategy | plan.md |
| T062–T063, T074, T077–T078, T083 E2E | GR-042, SC-006 | Testing Strategy | plan.md |
| T012, T035–T036, T042, T066 OQ-01 | FR-002, FR-014; BA-001 | Open Questions | spec OQ-01 |
| T028, T063, T067, T072 OQ-01a | FR-011, SC-004 | Open Questions | spec OQ-01a |
