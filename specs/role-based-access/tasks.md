# Tasks: Role-Based Resource Access

**Input**: Design documents from `/specs/role-based-access/`

**Prerequisites**: `plan.md`, `spec.md`, US-001/US-002/US-003 implemented (`apps/web`, `apps/api`, `packages/shared-types`)

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) tasks included per constitution and plan testing strategy. Acceptance verification per GR-043.

**Organization**: Tasks grouped by implementation phase and user story. Builds on US-003 auth scaffolding — no greenfield auth required.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US4]` per spec.md)

---

## Phase 1: Foundation — Database, Entities & Seeds

**Purpose**: Persist validation jobs and reports with `user_id` for ownership enforcement

**Plan reference**: Phase 1 — Database & Entities

- [x] T001 Create migration `infra/migrations/003_create_validation_jobs_reports.sql` with `validation_jobs` and `reports` tables per `database-schema.md` (FR-005, NA-001)
- [x] T002 [P] Create `ValidationJobEntity` in `apps/api/src/infrastructure/database/entities/validation-job.entity.ts` (FR-005)
- [x] T003 [P] Create `ReportEntity` in `apps/api/src/infrastructure/database/entities/report.entity.ts` (FR-005)
- [x] T004 [P] Create `ValidationJobRepository` with `findById(id)` and `findByUserId(userId, pagination)` in `apps/api/src/infrastructure/database/repositories/validation-job.repository.ts` (FR-003, FR-006)
- [x] T005 [P] Create `ReportRepository` with `findById(id)` in `apps/api/src/infrastructure/database/repositories/report.repository.ts` (FR-002, FR-006)
- [x] T006 Register entities in TypeORM config / `DatabaseModule` in `apps/api/src/infrastructure/database/database.module.ts` (FR-005)
- [x] T007 Create dev seed `infra/seeds/dev-test-user-b.sql` — User B (`designer-b@test.com` / `password123`) with `user` role (NA-003)
- [x] T008 Create dev seed `infra/seeds/dev-test-resources.sql` — one validation job + report per User A and User B with known UUIDs (NA-003, integration tests)
- [x] T009 Extend `apps/api/src/scripts/migrate.ts` to apply new seed files after migrations (NA-003)
- [x] T010 Run migration locally and verify tables exist via `npm run migrate` (or project equivalent) (plan Dependencies)

**Checkpoint**: DB tables exist; two users with disjoint fixture jobs/reports in dev seed

---

## Phase 2: Core — Ownership Service & Roles Guard

**Purpose**: Reusable authorization primitives before controller wiring

**Plan reference**: Phase 2 — Ownership & Roles

- [x] T011 [P] Add `FORBIDDEN` error code constant in `packages/shared-types/src/api-errors.ts` (FR-008, GR-021)
- [x] T012 [US3] Create `ResourceOwnershipService` in `apps/api/src/common/services/resource-ownership.service.ts` with `assertJobOwner(userId, jobId)` and `assertReportOwner(userId, reportId)` throwing `ForbiddenException({ code: 'FORBIDDEN', message })` or `NotFoundException` (FR-001, FR-002, FR-006, FR-008, FR-009)
- [x] T013 [US3] Create `@Roles(...roles)` decorator in `apps/api/src/common/decorators/roles.decorator.ts` (FR-007)
- [x] T014 [US3] Create `RolesGuard` in `apps/api/src/common/guards/roles.guard.ts` checking JWT `roles` against required roles (FR-007, OQ-05 MVP)
- [x] T015 [P] [US3] Unit test `ResourceOwnershipService` — 403 on wrong owner, 404 on missing in `apps/api/test/unit/common/resource-ownership.service.spec.ts` (GR-040, FR-010)
- [x] T016 [P] [US3] Unit test `RolesGuard` — allows `user`, denies missing role in `apps/api/test/unit/common/roles.guard.spec.ts` (GR-040, FR-007)
- [x] T017 [P] Rebuild shared types: `npm run build -w @ux-validator/shared-types` after T011 (plan Dependencies)

**Checkpoint**: Ownership service and roles guard unit-tested

---

## Phase 3: User Story 1 — Cross-User Resource Access Denied (Priority: P1) 🎯

**Goal**: User A receives 403 when requesting User B's job or report

**Independent Test**: Login as User A → GET User B's jobId/reportId → 403 `FORBIDDEN`

**Requirements**: FR-001, FR-002, FR-008, FR-009, SC-001, SC-004

**Plan reference**: Phase 3 — User Story 1

### Tests for User Story 1

- [x] T018 [P] [US1] Integration test `GET /validations/:jobId` returns 403 for other user's job in `apps/api/test/integration/role-based-access.spec.ts` (GR-041, FR-001)
- [x] T019 [P] [US1] Integration test `GET /reports/:reportId` returns 403 for other user's report in `apps/api/test/integration/role-based-access.spec.ts` (GR-041, FR-002)
- [x] T020 [P] [US1] Integration test `GET /reports/:reportId/export` returns 403 for other user's report in `apps/api/test/integration/role-based-access.spec.ts` (GR-041, FR-002)
- [x] T021 [P] [US1] Integration test cross-user access returns 403 not 401 in `apps/api/test/integration/role-based-access.spec.ts` (GR-041, FR-009)
- [x] T022 [P] [US1] Integration test non-existent jobId returns 404 in `apps/api/test/integration/role-based-access.spec.ts` (OQ-05a)
- [x] T023 [P] [US1] Unit test `ValidationController.getJob` delegates ownership check in `apps/api/test/unit/validation/validation.controller.spec.ts` (GR-040)
- [x] T024 [P] [US1] Unit test `ReportController.getReport` delegates ownership check in `apps/api/test/unit/report/report.controller.spec.ts` (GR-040)

### Implementation for User Story 1

- [x] T025 [US1] Create `ValidationService` with `getJobForUser(userId, jobId)` in `apps/api/src/modules/validation/validation.service.ts` (FR-001, FR-006)
- [x] T026 [US1] Create `ReportService` with `getReportForUser(userId, reportId)` in `apps/api/src/modules/report/report.service.ts` (FR-002)
- [x] T027 [US1] Update `ValidationController.getJob` to call `ValidationService.getJobForUser` before stub/response in `apps/api/src/modules/validation/validation.controller.ts` (FR-001)
- [x] T028 [US1] Add `@CurrentUser()` to `ReportController.getReport` and `exportReport`; call `ReportService.getReportForUser` in `apps/api/src/modules/report/report.controller.ts` (FR-002)
- [x] T029 [US1] Register `ResourceOwnershipService`, repositories, and services in `ValidationModule` and `ReportModule` (FR-006)
- [x] T030 [US1] Apply `@Roles('user')` and `RolesGuard` on validation/report controllers (FR-007)
- [x] T031 [P] [US1] Add `@ApiForbiddenResponse` to affected endpoints in validation/report controllers (GR-023)

**Checkpoint**: US-004 AC1 testable — 403 on cross-user GET job/report/export

---

## Phase 4: User Story 2 — List Endpoints Scoped to Owner (Priority: P1) 🎯

**Goal**: `GET /validations` returns only authenticated user's jobs

**Independent Test**: Seed jobs for A and B → list as A → only A's job IDs present

**Requirements**: FR-003, SC-003

**Plan reference**: Phase 4 — User Story 2

### Tests for User Story 2

- [x] T032 [P] [US2] Integration test `GET /validations` returns only owning user's jobs in `apps/api/test/integration/role-based-access.spec.ts` (GR-041, FR-003, SC-003)
- [x] T033 [P] [US2] Integration test `GET /validations` returns empty list when user owns no jobs in `apps/api/test/integration/role-based-access.spec.ts` (GR-041, GR-013)
- [x] T034 [P] [US2] Unit test `ValidationService.listForUser` calls repository with correct userId in `apps/api/test/unit/validation/validation.service.spec.ts` (GR-040)

### Implementation for User Story 2

- [x] T035 [US2] Implement `ValidationService.listForUser(userId, query)` returning paginated stub/minimal DTO in `apps/api/src/modules/validation/validation.service.ts` (FR-003, PA-003)
- [x] T036 [US2] Update `ValidationController.list` to call `listForUser(@CurrentUser().sub)` instead of immediate 501 in `apps/api/src/modules/validation/validation.controller.ts` (FR-003)
- [x] T037 [P] [US2] Add shared list response type in `packages/shared-types/src/validation.ts` if needed (GR-021)

**Checkpoint**: US-004 AC2 testable — owner-scoped list

---

## Phase 5: User Story 3 & 4 — Roles Foundation & Frontend 403 (Priority: P2)

**Goal**: Roles guard wired; frontend shows access-denied without logout

**Requirements**: FR-007, FR-011, US-004 AC3 foundation

**Plan reference**: Phase 5

### Tests for User Story 4

- [x] T038 [P] [US4] Unit test Axios interceptor does not clear session on 403 in `apps/web/tests/unit/api.forbidden.test.ts` (GR-040, FR-011)
- [x] T039 [P] [US4] E2E test access-denied message on forbidden resource navigation in `apps/web/tests/e2e/role-based-access.spec.ts` (GR-042, FR-011)

### Implementation for User Story 4

- [x] T040 [US4] Add `ACCESS_DENIED` message to `apps/web/lib/auth-messages.ts` (GR-012, FR-011)
- [x] T041 [US4] Extend `apps/web/services/api.ts` to handle 403 distinctly from 401 — preserve session (FR-011)
- [x] T042 [P] [US4] Add optional access-denied UI state on `apps/web/app/(protected)/validations/[jobId]/page.tsx` when API returns 403 (FR-011, GR-014)
- [x] T043 [P] [US4] Add optional access-denied UI state on `apps/web/app/(protected)/reports/[reportId]/page.tsx` (FR-011)

### User Story 3 polish

- [x] T044 [US3] Document `@Roles()` usage in `apps/api/src/common/decorators/roles.decorator.ts` JSDoc — deferred admin matrix (OQ-05)
- [x] T045 [US3] Verify login assigns `user` role in JWT for both seed users — no regression in `apps/api/src/modules/auth/auth.service.ts` (FR-007)

**Checkpoint**: Frontend 403 UX; roles guard documented

---

## Phase 6: Polish & Acceptance Verification

**Purpose**: Documentation, acceptance matrix, POST ownership hook

**Plan reference**: Phase 6 — Polish

- [x] T046 [US1] Add ownership assertion hook comment/TODO on `ValidationController.create` for `user_id = sub` when US-035 implements POST (FR-004)
- [x] T047 [P] Create `specs/role-based-access/acceptance-matrix.md` mapping US-004 AC1–AC3 and SC-001–SC-005 to test tasks (GR-043)
- [x] T048 [P] Run full backend test suite: `npm run test -w @ux-validator/api` (GR-043)
- [x] T049 [P] Run E2E suite: `npm run test:e2e -w @ux-validator/web` (GR-042, GR-043)
- [x] T050 Verify OpenAPI `/docs` shows 403 responses on validation/report endpoints (GR-023)

**Checkpoint**: All acceptance criteria mapped and tests green

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1** → blocks Phase 2–4 (needs DB)
- **Phase 2** → blocks Phase 3–4 (needs ownership service)
- **Phase 3** → can start after Phase 2; independent of Phase 4 list work
- **Phase 4** → depends on Phase 1 repositories + Phase 2 service
- **Phase 5** → can parallelize with Phase 3–4 after T041 dependency on API 403 behavior
- **Phase 6** → after Phase 3–5 complete

### Parallel Opportunities

- T002–T005 (entities/repos) after T001
- T015–T016 (unit tests) after T012–T014
- T018–T024 (integration/unit tests) — write tests first per TDD where team prefers
- T038–T039 (frontend tests) parallel to backend Phase 3–4

---

## Requirement → Task Traceability

| Requirement | Task IDs |
|-------------|----------|
| FR-001 | T012, T018, T025, T027 |
| FR-002 | T012, T019, T020, T026, T028 |
| FR-003 | T004, T032–T036 |
| FR-004 | T046 |
| FR-005 | T001–T006 |
| FR-006 | T012, T025, T026, T029 |
| FR-007 | T013, T014, T016, T030, T044, T045 |
| FR-008 | T011, T012 |
| FR-009 | T021 |
| FR-010 | T015–T024, T032–T034, T038–T039, T048–T049 |
| FR-011 | T038, T040–T043 |
| SC-001 | T047–T049 |
| SC-003 | T032 |
| SC-004 | T018–T021 |
| SC-005 | T044, T047 |

---

## Notes

- **Total tasks**: 50 (T001–T050)
- **MVP critical path**: T001 → T012 → T025–T028 → T018–T021 → T035–T036 → T032
- **Do not re-scaffold auth** — extend US-003 modules only
- **OQ-05**: Extended admin/operator roles out of scope — `@Roles()` is foundation only
