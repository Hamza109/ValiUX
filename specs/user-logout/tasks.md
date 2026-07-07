# Tasks: User Logout

**Input**: Design documents from `/specs/user-logout/`

**Prerequisites**: `plan.md`, `spec.md`, US-001 implemented (`apps/web`, `apps/api`, `packages/shared-types`)

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) tasks included per constitution and plan testing strategy. Acceptance verification per GR-043.

**Organization**: Tasks grouped by user story. Builds on existing US-001 auth infrastructure — no greenfield scaffold required.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US4]`)

---

## Phase 1: Foundation — Token Revocation Infrastructure

**Purpose**: Database and JWT infrastructure required before logout endpoint and client flow

**Plan reference**: Phase 1 — Token Revocation Infrastructure

- [ ] T001 Create SQL migration `infra/migrations/002_create_token_revocations.sql` with `jti` PK, `user_id`, `expires_at`, `revoked_at`, index on `expires_at` (plan Data Model, FR-006)
- [ ] T002 Run migration against local PostgreSQL and verify table exists (plan Infrastructure)
- [ ] T003 [P] Create `TokenRevocation` entity in `apps/api/src/infrastructure/database/entities/token-revocation.entity.ts` (FR-006)
- [ ] T004 Implement `TokenRevocationRepository` in `apps/api/src/infrastructure/database/repositories/token-revocation.repository.ts` with `revoke(jti, userId, expiresAt)` and `isRevoked(jti)` (FR-006, GR-052)
- [ ] T005 [US1] Extend `AuthService.login` in `apps/api/src/modules/auth/auth.service.ts` to include `jti: randomUUID()` in JWT payload (FR-007)
- [ ] T006 [US1] Extend `JwtStrategy.validate` in `apps/api/src/modules/auth/strategies/jwt.strategy.ts` to reject tokens whose `jti` exists in `token_revocations` (FR-006)
- [ ] T007 [P] [US1] Unit test JWT payload includes `jti` in `apps/api/test/unit/auth/auth.service.login.spec.ts` (GR-040, FR-007)
- [ ] T008 [P] [US1] Unit test `TokenRevocationRepository.isRevoked` in `apps/api/test/unit/auth/token-revocation.repository.spec.ts` (GR-040)
- [ ] T009 [P] [US1] Unit test `JwtStrategy` rejects revoked `jti` in `apps/api/test/unit/auth/jwt.strategy.spec.ts` (GR-040, FR-006)

**Checkpoint**: Login issues JWT with `jti`; revoked tokens fail JWT validation

---

## Phase 2: User Story 1 — Successful Logout (Priority: P1) 🎯

**Goal**: Authenticated user selects logout; session invalidated server and client; redirected to login

**Independent Test**: Login → sign out → land on `/login?reason=signed_out` with no client session; old token returns 401

**Requirements**: FR-001, FR-002, FR-003, FR-004, FR-005, FR-006

**Plan reference**: Phase 2 — User Story 1

### Tests for User Story 1

- [ ] T010 [P] [US1] Unit test `AuthService.logout` inserts revocation record in `apps/api/test/unit/auth/auth.service.logout.spec.ts` (GR-040, FR-006)
- [ ] T011 [P] [US1] Integration test `POST /auth/logout` returns 204 with valid token in `apps/api/test/integration/auth/logout.e2e-spec.ts` (GR-041, FR-005)
- [ ] T012 [P] [US1] Integration test token unusable after logout in `apps/api/test/integration/auth/logout.e2e-spec.ts` (GR-041, SC-004)
- [ ] T013 [P] [US1] Unit test `useAuth.logout` clears session on success in `apps/web/tests/unit/useAuth.logout.test.ts` (GR-040, FR-003)

### Implementation for User Story 1

- [ ] T014 [US1] Implement `AuthService.logout(jti, userId, exp)` recording revocation in `apps/api/src/modules/auth/auth.service.ts` (FR-006)
- [ ] T015 [US1] Add `POST /auth/logout` to `AuthController` returning 204 No Content in `apps/api/src/modules/auth/auth.controller.ts` (FR-002, FR-005)
- [ ] T016 [US1] Register `TokenRevocationRepository` in `auth.module.ts` (FR-006)
- [ ] T017 [P] [US1] Add `logout()` to `apps/web/services/auth.service.ts` calling `POST /auth/logout` (FR-002, GR-001)
- [ ] T018 [US1] Add logout mutation with `isLoggingOut` state to `apps/web/hooks/useAuth.ts` (FR-002, FR-011)
- [ ] T019 [US1] Replace client-only logout in `apps/web/components/auth/AuthProvider.tsx` — call service, `clearSession()`, `router.replace('/login?reason=signed_out')` (FR-003, FR-004)
- [ ] T020 [US1] Wire dashboard sign-out button to `useAuth.logout` with disabled state while `isLoggingOut` in `apps/web/app/(protected)/dashboard/page.tsx` (FR-001, FR-011)

**Checkpoint**: US-002 AC1 testable — logout invalidates session and redirects to login

---

## Phase 3: User Story 2 — Post-Logout Protected Route Access (Priority: P1)

**Goal**: After logout, protected routes redirect to login with appropriate message

**Independent Test**: Logout → navigate to `/dashboard` → `/login?reason=auth_required` with message visible

**Requirements**: FR-008, FR-009, SC-003, SC-004

**Plan reference**: Phase 3 — User Story 2

### Tests for User Story 2

- [ ] T021 [P] [US2] Unit test login page renders `signed_out` message in `apps/web/tests/unit/login.page.test.tsx` (GR-040, FR-009)
- [ ] T022 [P] [US2] Unit test login page renders `auth_required` message in `apps/web/tests/unit/login.page.test.tsx` (GR-040, FR-009)
- [ ] T023 [P] [US2] E2E test post-logout `/dashboard` redirects with message in `apps/web/tests/e2e/logout.spec.ts` (GR-042, SC-003)

### Implementation for User Story 2

- [ ] T024 [US2] Update `RouteGuard` in `apps/web/components/auth/RouteGuard.tsx` to redirect to `/login?reason=auth_required` (FR-008)
- [ ] T025 [US2] Add informational banner to `apps/web/app/(auth)/login/page.tsx` reading `reason` search param — `signed_out` / `auth_required` copy per spec NA-003 (FR-009, GR-012)
- [ ] T026 [US2] Add `role="status"` `aria-live="polite"` to login info banner for screen readers (FR-009, GR-014)
- [ ] T027 [US2] Update `api.ts` 401 interceptor to append `?reason=auth_required` when redirecting from protected API calls (FR-008; align with RouteGuard)

**Checkpoint**: US-002 AC2 testable — post-logout protected access shows login message

---

## Phase 4: User Story 3 — Logout Resilience (Priority: P2)

**Goal**: Client session cleared and user redirected even when logout API fails

**Independent Test**: Simulate `POST /auth/logout` failure → user still on login with no session

**Requirements**: FR-010

**Plan reference**: Phase 4 — User Story 3

### Tests for User Story 3

- [ ] T028 [P] [US3] Unit test `useAuth.logout` clears session when API throws in `apps/web/tests/unit/useAuth.logout.test.ts` (GR-040, FR-010)
- [ ] T029 [P] [US3] E2E test logout with API unavailable still clears session in `apps/web/tests/e2e/logout.spec.ts` (GR-042, FR-010)

### Implementation for User Story 3

- [ ] T030 [US3] Wrap logout flow in try/catch/finally in `useAuth.ts` — `clearSession()` and redirect in `finally` block (FR-010, GR-022)
- [ ] T031 [US3] Guard `api.ts` 401 interceptor to skip redirect loop when pathname is `/login` or logout in progress (FR-010)

**Checkpoint**: Logout resilient to API failures; user never stuck authenticated on shared device

---

## Phase 5: User Story 4 — Logout Control Accessibility (Priority: P2)

**Goal**: Sign out operable via keyboard; loading state perceivable

**Independent Test**: Tab to sign out → Enter → logout completes

**Requirements**: FR-013, SC-006

**Plan reference**: Phase 5 — User Story 4

### Tests for User Story 4

- [ ] T032 [P] [US4] Unit test sign-out button has accessible name and is not disabled by default in `apps/web/tests/unit/dashboard.page.test.tsx` (GR-040, FR-013)
- [ ] T033 [P] [US4] E2E keyboard activation of sign-out in `apps/web/tests/e2e/logout.spec.ts` (GR-042, SC-006)

### Implementation for User Story 4

- [ ] T034 [US4] Verify sign-out button uses semantic `<button>`, visible focus ring, `aria-busy` when `isLoggingOut` in `dashboard/page.tsx` (FR-013, GR-014)

**Checkpoint**: WCAG AA logout control verified

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: E2E journey, documentation, governance compliance

**Plan reference**: Phase 6 — Polish

- [ ] T035 E2E full logout journey in `apps/web/tests/e2e/logout.spec.ts`: login → sign out → message → protected redirect → message (GR-042, SC-005)
- [ ] T036 [P] Add OpenAPI/Swagger annotation for `POST /auth/logout` in `auth.controller.ts` (GR-023)
- [ ] T037 Secure logging audit — verify tokens, `jti`, and auth headers not logged during logout (FR-012, GR-033)
- [ ] T038 Build acceptance criteria verification matrix mapping US-002 scenarios to passing tests (GR-043, SC-001)
- [ ] T039 [P] Regression test: `POST /auth/login` still works after `jti` payload change in `apps/api/test/integration/auth/login.e2e-spec.ts` (US-001 regression)
- [ ] T040 [P] Regression test: unauthenticated `POST /auth/logout` returns 401 in `apps/api/test/integration/auth/logout.e2e-spec.ts` (FR-005)

**Checkpoint**: All FR-001–FR-013 addressed; SC-001–SC-006 verifiable; ready for implementation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Foundation)**: No feature dependencies beyond US-001 — **BLOCKS Phases 2–3**
- **Phase 2 (US1)**: Depends on Phase 1
- **Phase 3 (US2)**: Depends on Phase 2 (logout flow exists)
- **Phase 4 (US3)**: Depends on Phase 2
- **Phase 5 (US4)**: Depends on Phase 2
- **Phase 6 (Polish)**: Depends on Phases 2–5

### User Story Dependencies

| Story | Priority | Depends On | Can Parallel With |
|-------|----------|------------|-------------------|
| US1 — Successful Logout | P1 | Phase 1 | — |
| US2 — Post-Logout Protected Access | P1 | US1 | US3, US4 (after US1) |
| US3 — Logout Resilience | P2 | US1 | US2, US4 |
| US4 — Logout Accessibility | P2 | US1 | US2, US3 |

### Within Each User Story

1. Tests written and failing before implementation
2. Backend repository/entity before service
3. Service before controller
4. Frontend service before hook
5. Hook before page/guard updates
6. Story checkpoint before next priority

### Parallel Opportunities

- Phase 1: T003, T007–T009 in parallel after T001–T002
- Phase 2: T010–T013 tests in parallel; T017 parallel with backend T014–T016 after T004
- Phase 3: T021–T023 in parallel
- Phase 6: T036, T039–T040 in parallel

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Complete Phase 1: Foundation (migration, jti, denylist)
2. Complete Phase 2: US1 — successful logout
3. Complete Phase 3: US2 — post-logout message
4. **STOP and VALIDATE**: Integration + E2E for US-002 AC1 and AC2
5. Add Phases 4–6 for resilience, a11y, polish

### Incremental Delivery

1. Foundation → revocation infrastructure
2. US1 → core logout (AC1)
3. US2 → protected route message (AC2)
4. US3 → API failure resilience
5. US4 → accessibility verification
6. Polish → E2E, OpenAPI, acceptance matrix

---

## Definition of Done

- [ ] All functional requirements FR-001–FR-013 implemented
- [ ] Both US-002 acceptance criteria pass automated tests (SC-001, GR-043)
- [ ] Unit tests for logout business logic (GR-040)
- [ ] Integration tests for `POST /auth/logout` and revoked token 401 (GR-041)
- [ ] E2E logout journey passes (GR-042, SC-005)
- [ ] No tokens or `jti` in logs (GR-033)
- [ ] Sign-out control WCAG AA compliant (GR-014)
- [ ] US-001 login regression passes (T039)
- [ ] `review-report.md` completed before PR merge (GR-063)

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/user-logout/spec.md` | FR-001–FR-013, user stories |
| Implementation plan | `specs/user-logout/plan.md` | Phases, file paths, testing |
| US-001 implementation | `apps/web/`, `apps/api/` | Extension baseline |
| API contract | `docs/architecture/api-contract.md` | POST /auth/logout |
| Constitution | `.specify/memory/constitution.md` | GR-001–GR-095 |

---

## Open Questions / Discovery Tasks

| ID | Task | Status | Affects Tasks |
|----|------|--------|---------------|
| OQ-02a | Server-side revocation mechanism | **Resolved** — PostgreSQL denylist | T001–T006, T014 |
| OQ-02b | Login page message copy | **Resolved** — spec NA-003 | T025 |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 Foundation | FR-006, FR-007 | Phase 1 | plan Data Model |
| Phase 2 US1 | FR-001–FR-006 | Phase 2 | US-002 AC1 |
| Phase 3 US2 | FR-008, FR-009 | Phase 3 | US-002 AC2 |
| Phase 4 US3 | FR-010 | Phase 4 | spec US-3 |
| Phase 5 US4 | FR-013 | Phase 5 | GR-014 |
| Phase 6 Polish | SC-001, SC-005, GR-023, GR-033 | Phase 6 | plan Testing |
| T007–T009, T010 Unit tests | GR-040 | Testing Strategy | constitution |
| T011–T012, T040 Integration | GR-041 | Testing Strategy | plan.md |
| T023, T029, T033, T035 E2E | GR-042 | Testing Strategy | plan.md |
