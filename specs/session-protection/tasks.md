# Tasks: Session Protection for Platform Features

**Input**: Design documents from `/specs/session-protection/`

**Prerequisites**: `plan.md`, `spec.md`, US-001 and US-002 implemented (`apps/web`, `apps/api`, `packages/shared-types`)

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) tasks included per constitution and plan testing strategy. Acceptance verification per GR-043.

**Organization**: Tasks grouped by implementation phase and user story. Builds on existing US-001/US-002 auth infrastructure — no greenfield scaffold required.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US4]` per spec.md)

---

## Phase 1: Foundation — Identity & Decorator

**Purpose**: JWT `displayName` claim, shared types, and `@CurrentUser()` decorator required before `/auth/me` and stub modules

**Plan reference**: Phase 1 — Foundation

- [ ] T001 [P] Add `displayName` to `JwtPayload` in `apps/api/src/modules/auth/types/jwt-payload.ts` (NA-004, OQ-03a)
- [ ] T002 [US3] Extend `AuthService.login` in `apps/api/src/modules/auth/auth.service.ts` to include `displayName` in JWT payload (NA-004, FR-004)
- [ ] T003 [P] Add `MeResponseData` type (alias or extension of `AuthUser`) in `packages/shared-types/src/auth.ts` (FR-004)
- [ ] T004 [US3] Create `@CurrentUser()` param decorator in `apps/api/src/common/decorators/current-user.decorator.ts` using `createParamDecorator` over `request.user` (FR-006)
- [ ] T005 [P] [US3] Unit test login JWT payload includes `displayName` in `apps/api/test/unit/auth/authenticate-user.spec.ts` (GR-040, NA-004)
- [ ] T006 [P] [US3] Unit test `@CurrentUser()` returns `JwtPayload` in `apps/api/test/unit/auth/current-user.decorator.spec.ts` (GR-040, FR-006)
- [ ] T007 [P] Rebuild shared types package: `npm run build -w @ux-validator/shared-types` after type changes (plan Dependencies)

**Checkpoint**: JWT carries `displayName`; `@CurrentUser()` decorator available for controllers

---

## Phase 2: User Story 3 — Authenticated Identity Available (Priority: P1) 🎯

**Goal**: `GET /auth/me` returns profile from JWT; frontend can fetch and expose identity

**Independent Test**: Login → `GET /auth/me` returns id, email, displayName, roles matching login user; `useAuth().user` populated on protected pages

**Requirements**: FR-004, FR-005, FR-006, SC-003, SC-005

**Plan reference**: Phase 2 — User Story 3

### Tests for User Story 3

- [ ] T008 [P] [US3] Unit test `AuthService.getMe` maps `sub` → `id` with email, displayName, roles in `apps/api/test/unit/auth/auth.service.me.spec.ts` (GR-040, FR-004)
- [ ] T009 [P] [US3] Integration test `GET /auth/me` returns 200 with valid token in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, SC-003)
- [ ] T010 [P] [US3] Integration test login `user` object matches `GET /auth/me` `data` in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, SC-003)
- [ ] T011 [P] [US3] Unit test `auth.service.getMe()` unwraps profile in `apps/web/tests/unit/auth.service.me.test.ts` (GR-040, FR-005)

### Implementation for User Story 3

- [ ] T012 [US3] Implement `AuthService.getMe(payload: JwtPayload)` in `apps/api/src/modules/auth/auth.service.ts` (FR-004, OQ-03a)
- [ ] T013 [US3] Add `GET /auth/me` to `AuthController` using `@CurrentUser()` in `apps/api/src/modules/auth/auth.controller.ts` (FR-004, FR-006)
- [ ] T014 [P] [US3] Add `getMe()` to `apps/web/services/auth.service.ts` calling `GET /auth/me` (FR-004, GR-001)
- [ ] T015 [P] [US3] Add optional `useMe` TanStack Query hook in `apps/web/hooks/useMe.ts` wrapping `getMe()` (FR-005 enhancement; PA-005)
- [ ] T016 [US3] Verify `useAuth().user` exposes id, email, displayName, roles from login session in `apps/web/hooks/useAuth.ts` — no regression (FR-005 CONFIRMED)

**Checkpoint**: US-003 AC2 partially testable — identity available via API and frontend session

---

## Phase 3: User Story 1 — Unauthenticated Access Blocked on API (Priority: P1)

**Goal**: Protected API endpoints return 401 without auth; stub modules return 501 when authenticated

**Independent Test**: Call `GET /auth/me` and all stub routes without token → 401; with valid token on stubs → 501

**Requirements**: FR-001, FR-002, FR-008, FR-010, SC-002

**Plan reference**: Phase 3 — User Story 1

### Tests for User Story 1

- [ ] T017 [P] [US1] Integration test `GET /auth/me` returns 401 without token in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, FR-001)
- [ ] T018 [P] [US1] Integration test public `POST /auth/login` and `GET /health` succeed without auth in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, FR-002)
- [ ] T019 [P] [US1] Integration test stub Figma routes return 401 without auth, 501 with auth in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, FR-008, SC-002)
- [ ] T020 [P] [US1] Integration test stub validation routes return 401/501 in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, FR-008)
- [ ] T021 [P] [US1] Integration test stub report routes return 401/501 in `apps/api/test/integration/session-protection.e2e-spec.ts` (GR-041, FR-008)
- [ ] T022 [P] [US1] Unit test `FigmaController` returns 501 for authenticated mock user in `apps/api/test/unit/figma/figma.controller.spec.ts` (GR-040)
- [ ] T023 [P] [US1] Unit test `ValidationController` returns 501 for authenticated mock user in `apps/api/test/unit/validation/validation.controller.spec.ts` (GR-040)
- [ ] T024 [P] [US1] Unit test `ReportController` returns 501 for authenticated mock user in `apps/api/test/unit/report/report.controller.spec.ts` (GR-040)

### Implementation for User Story 1

- [ ] T025 [US1] Create `FigmaModule` and `FigmaController` with stub `GET/PUT/DELETE /figma/connection` returning 501 when authed in `apps/api/src/modules/figma/` (FR-008)
- [ ] T026 [US1] Create `ValidationModule` and `ValidationController` with stub `POST /validations`, `GET /validations`, `GET /validations/:jobId` in `apps/api/src/modules/validation/` (FR-008)
- [ ] T027 [US1] Create `ReportModule` and `ReportController` with stub `GET /reports/:reportId`, `GET /reports/:reportId/export` in `apps/api/src/modules/report/` (FR-008)
- [ ] T028 [US1] Register `FigmaModule`, `ValidationModule`, `ReportModule` in `apps/api/src/app.module.ts` (FR-008)
- [ ] T029 [US1] Ensure stub controllers have no `@Public()` decorator — rely on global `AuthGuard` (FR-001, FR-002)
- [ ] T030 [US1] Use structured 501 error envelope `{ code: 'NOT_IMPLEMENTED', message: '...' }` in stub handlers (plan API Design, PA-004)
- [ ] T031 [P] [US1] Add minimal Supertest app bootstrap for integration tests in `apps/api/test/integration/session-protection.e2e-spec.ts` if harness missing (PA-007, GR-041)

**Checkpoint**: US-003 AC1 API testable — 401 without auth on all protected contract endpoints

---

## Phase 4: User Story 2 — Unauthenticated Access Blocked on Frontend Routes (Priority: P1)

**Goal**: New protected UI routes redirect unauthenticated visitors to login with message

**Independent Test**: Visit `/validations`, `/reports/uuid`, `/settings` without session → `/login?reason=auth_required` with message

**Requirements**: FR-003, FR-007, SC-004

**Plan reference**: Phase 4 — User Story 2

### Tests for User Story 2

- [ ] T032 [P] [US2] E2E test unauthenticated `/validations` redirects to login with message in `apps/web/tests/e2e/session-protection.spec.ts` (GR-042, SC-004)
- [ ] T033 [P] [US2] E2E test unauthenticated `/reports/{id}` redirects to login in `apps/web/tests/e2e/session-protection.spec.ts` (GR-042, SC-004)
- [ ] T034 [P] [US2] E2E test unauthenticated `/settings` redirects to login in `apps/web/tests/e2e/session-protection.spec.ts` (GR-042, SC-004)
- [ ] T035 [P] [US2] E2E test `/login` accessible without redirect loop in `apps/web/tests/e2e/session-protection.spec.ts` (spec edge case)

### Implementation for User Story 2

- [ ] T036 [US2] Create placeholder `apps/web/app/(protected)/validations/page.tsx` under `RouteGuard` layout (FR-007, GR-013)
- [ ] T037 [US2] Create placeholder `apps/web/app/(protected)/validations/[jobId]/page.tsx` (FR-007)
- [ ] T038 [US2] Create placeholder `apps/web/app/(protected)/reports/[reportId]/page.tsx` (FR-007)
- [ ] T039 [US2] Create placeholder `apps/web/app/(protected)/settings/page.tsx` (FR-007)
- [ ] T040 [P] [US2] Use `ResponsiveLayout` and semantic `<main>`/`<h1>` on placeholder pages (GR-010, GR-014)
- [ ] T041 [P] [US2] Add optional dashboard nav links to validations/reports/settings in `apps/web/app/(protected)/dashboard/page.tsx` (plan Navigation PROPOSED)

**Checkpoint**: US-003 AC1 frontend testable — all `(protected)/` routes gate unauthenticated access

---

## Phase 5: User Story 4 — Protected Module Scaffold (Priority: P2)

**Goal**: Prove `@CurrentUser()` wiring in stub handlers; document default global auth for new modules

**Independent Test**: Authenticated stub call uses `@CurrentUser()` payload; new controllers without `@Public()` are auto-protected

**Requirements**: US-4 acceptance scenarios, SC-005

**Plan reference**: Phase 5 — User Story 4

### Tests for User Story 4

- [ ] T042 [P] [US4] Unit test at least one stub controller receives `@CurrentUser()` payload in handler in `apps/api/test/unit/validation/validation.controller.spec.ts` (FR-006, SC-005)
- [x] T043 [P] [US4] Integration test revoked and expired tokens return 401 on protected endpoint in `apps/api/test/integration/session-protection.spec.ts` (inherits US-002, spec US1 scenario 3)

### Implementation for User Story 4

- [ ] T044 [US4] Wire `@CurrentUser()` in at least one stub handler (e.g. `ValidationController`) — use `payload.sub` without logging (FR-006, FR-009)
- [ ] T045 [US4] Add inline JSDoc on `@CurrentUser()` decorator describing downstream ownership usage for US-004+ in `apps/api/src/common/decorators/current-user.decorator.ts` (SC-005)

**Checkpoint**: Decorator proven in production code path; downstream stories can import pattern

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: E2E identity journey, documentation, governance compliance, regression

**Plan reference**: Phase 6 — Polish

- [ ] T046 E2E authenticated user visits protected routes and sees placeholder content in `apps/web/tests/e2e/session-protection.spec.ts` (GR-042, SC-004)
- [ ] T047 E2E login → protected page → `useAuth().user` email visible in `apps/web/tests/e2e/session-protection.spec.ts` (GR-042, SC-003)
- [x] T048 [P] Add OpenAPI/Swagger annotations for `GET /auth/me` and stub endpoints in controllers (GR-023)
- [x] T049 Secure logging audit — verify tokens and Authorization headers not logged in auth flow (FR-009, GR-033) — see `secure-logging-audit.md`
- [x] T050 Build acceptance criteria verification matrix mapping US-003 scenarios to passing tests (GR-043, SC-001) — see `acceptance-matrix.md`
- [ ] T051 [P] Regression: US-001 login E2E still passes in `apps/web/tests/e2e/login.spec.ts` (US-001 regression)
- [ ] T052 [P] Regression: US-002 logout E2E still passes in `apps/web/tests/e2e/logout.spec.ts` (US-002 regression)
- [ ] T053 [P] Extend `AuthGuard` unit tests for missing/malformed Bearer token in `apps/api/test/unit/auth/auth.guard.spec.ts` (FR-001, spec edge cases)

**Checkpoint**: All FR-001–FR-010 addressed; SC-001–SC-005 verifiable; ready for implementation review

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Foundation)**: No feature dependencies beyond US-001/US-002 — **BLOCKS Phases 2–5**
- **Phase 2 (US3)**: Depends on Phase 1
- **Phase 3 (US1)**: Depends on Phase 1; can parallel with Phase 2 after T001–T004
- **Phase 4 (US2)**: Depends on Phase 1 only (frontend routes independent of API stubs)
- **Phase 5 (US4)**: Depends on Phase 3 stub modules
- **Phase 6 (Polish)**: Depends on Phases 2–5

### User Story Dependencies

| Story | Priority | Depends On | Can Parallel With |
|-------|----------|------------|-------------------|
| US3 — Authenticated Identity | P1 | Phase 1 | US1 API stubs (after foundation) |
| US1 — API Protection | P1 | Phase 1 | US3, US2 |
| US2 — Frontend Route Protection | P1 | Phase 1 | US1, US3 |
| US4 — Module Scaffold | P2 | US1 stubs | US2, US3 |

### Within Each User Story

1. Tests written and failing before implementation (where TDD applies)
2. Shared types before API/frontend consumers
3. Backend service before controller
4. Frontend service before hooks
5. Story checkpoint before next priority

### Parallel Opportunities

- Phase 1: T001, T003, T005–T007 in parallel after types agreed
- Phase 2: T008–T011 tests in parallel; T014–T015 parallel with T012–T013
- Phase 3: T017–T024 tests in parallel; T025–T027 module creation in parallel
- Phase 4: T032–T035 E2E in parallel; T036–T039 pages in parallel
- Phase 6: T048, T051–T053 in parallel

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 + 3)

1. Complete Phase 1: Foundation (JWT displayName, `@CurrentUser()`, shared types)
2. Complete Phase 2: US3 — `GET /auth/me` and identity
3. Complete Phase 3: US1 — API stub modules + 401 integration tests
4. Complete Phase 4: US2 — protected frontend routes + E2E redirects
5. **STOP and VALIDATE**: Integration + E2E for US-003 AC1 and AC2
6. Add Phases 5–6 for scaffold proof, polish, regression

### Incremental Delivery

1. Foundation → identity primitives
2. US3 → `GET /auth/me` + frontend identity (AC2)
3. US1 → API 401 enforcement (AC1 API)
4. US2 → frontend route gates (AC1 UI)
5. US4 → decorator proof in stubs
6. Polish → E2E, OpenAPI, acceptance matrix

---

## Definition of Done

- [ ] All functional requirements FR-001–FR-010 implemented
- [ ] Both US-003 acceptance criteria pass automated tests (SC-001, GR-043)
- [ ] Unit tests for identity mapping and stub controllers (GR-040)
- [ ] Integration tests for 401/501 matrix on protected endpoints (GR-041, SC-002)
- [ ] E2E protected route redirect and authenticated access journeys (GR-042, SC-004)
- [ ] No tokens or Authorization headers in logs (GR-033, FR-009)
- [ ] `@CurrentUser()` available for downstream modules (SC-005)
- [ ] US-001 login and US-002 logout regression passes (T051, T052)
- [ ] `review-report.md` completed before PR merge (GR-063)

---

## Evidence Reviewed

| Artifact | Path | Use |
|----------|------|-----|
| Feature specification | `specs/session-protection/spec.md` | FR-001–FR-010, user stories |
| Implementation plan | `specs/session-protection/plan.md` | Phases, file paths, testing |
| US-001 / US-002 implementation | `apps/web/`, `apps/api/` | Extension baseline |
| API contract | `docs/architecture/api-contract.md` | Endpoint shapes, auth rules |
| Constitution | `.specify/memory/constitution.md` | GR-001–GR-095 |

---

## Open Questions / Discovery Tasks

| ID | Task | Status | Affects Tasks |
|----|------|--------|---------------|
| OQ-01 | Authentication provider | **Resolved** | — (US-001) |
| OQ-03a | `GET /auth/me` data source | **Resolved** | T001–T002, T012–T013 |
| — | 501 vs 200 for stub responses | **Non-blocking** | T030 — plan uses 501 (PA-004) |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 Foundation | FR-006, NA-004, OQ-03a | Phase 1 | plan Technical Approach |
| Phase 2 US3 | FR-004, FR-005, FR-006 | Phase 2 | US-003 AC2 |
| Phase 3 US1 | FR-001, FR-002, FR-008, FR-010 | Phase 3 | US-003 AC1 API |
| Phase 4 US2 | FR-003, FR-007 | Phase 4 | US-003 AC1 UI |
| Phase 5 US4 | FR-006, SC-005 | Phase 5 | spec US-4 |
| Phase 6 Polish | SC-001, FR-009, GR-023 | Phase 6 | plan Testing |
| T005–T011, T022–T024 Unit tests | GR-040 | Testing Strategy | constitution |
| T009–T021, T031 Integration | GR-041 | Testing Strategy | plan.md |
| T032–T035, T046–T047 E2E | GR-042 | Testing Strategy | plan.md |
