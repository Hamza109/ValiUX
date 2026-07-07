# Implementation Plan: Role-Based Resource Access

**Branch**: `004-role-based-access` | **Date**: July 4, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/role-based-access/spec.md`

## Summary

Implement ownership-based authorization for validation jobs and reports (US-004, GR-031). Authenticated users may only read and list resources they own (`user_id` matches JWT `sub`); cross-user access returns HTTP 403 with the standard error envelope. List endpoints filter by owner before returning results.

**OQ-05 MVP resolution:** Single `user` role for all authenticated users; `@Roles()` guard scaffolded for future admin/operator matrix — extended permissions deferred.

**Technical approach:**

- **Database:** Add migration `003_create_validation_jobs_reports.sql` per `database-schema.md`; TypeORM entities and repositories.
- **Backend (NestJS):** `ResourceOwnershipService` + optional `OwnershipGuard`; `@Roles()` decorator and `RolesGuard`; wire into `ValidationController` and `ReportController` before stub/ future handlers; seed second dev user + fixture jobs/reports for tests.
- **Frontend (Next.js):** Map 403 in API layer to user-safe access-denied messaging without session clear; optional error state on validation/report placeholder pages.
- **Shared types:** `FORBIDDEN` error code constant if not present; pagination list DTOs (minimal).
- **Tests:** Unit tests for ownership service and roles guard; integration tests for 403/owner-scoped lists with two users; E2E smoke for access-denied UX.

---

## Technical Context

**Language/Version**: TypeScript strict mode — Node.js 22 LTS (backend), React 19 / Next.js 15+ (frontend) — **CONFIRMED** per US-001/US-003

**Primary Dependencies**: NestJS 11, TypeORM, `@nestjs/jwt`, Next.js App Router, TanStack Query v5, Axios — **CONFIRMED**

**Storage**: PostgreSQL 16+ — **CONFIRMED**; new tables `validation_jobs`, `reports` (PROPOSED schema → implemented in US-004)

**Testing**: Jest (backend unit), Supertest + Testcontainers (integration — **CONFIRMED** US-003 harness), Playwright (E2E) — **CONFIRMED**

**Target Platform**: Web application — **CONFIRMED** (GR-010)

**Project Type**: Monorepo (`apps/web` + `apps/api` + `packages/shared-types`) — **CONFIRMED**

**Performance Goals**: Ownership lookup < 5ms via indexed `user_id` (spec NFR); list queries use `WHERE user_id = :sub` (PROPOSED)

**Constraints**: No tokens in logs (GR-033); 401 vs 403 distinction (GR-030/GR-031); build on US-003 stubs — do not re-scaffold auth

**Scale/Scope**: Authorization layer — 1 migration, 2 entities, 2 repositories, ownership + roles guards, controller updates, dev seed extension, ~25–35 tasks

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Ownership in `ResourceOwnershipService`; guards in `common/guards/` | Frontend only displays 403 message |
| Single responsibility | GR-002 | **Pass** (planned) | Ownership service separate from controllers | One service, thin controllers |
| Reuse before creation | GR-003 | **Pass** (planned) | Extend `@CurrentUser()`, existing `AuthGuard`, `HttpExceptionFilter` | No parallel auth system |
| No circular dependencies | GR-004 | **Pass** (planned) | `common/` → modules; modules use repositories | Ownership service in `common/` or shared module |
| Feature-based organization | GR-005 | **Pass** (planned) | Entities in `infrastructure/database/`; guards in `common/` | Match US-003 layout |
| Meaningful errors | GR-012 | **Pass** (planned) | `FORBIDDEN` + human-readable message | FR-008 |
| Consistent API responses | GR-021 | **Pass** (planned) | `ForbiddenException({ code: 'FORBIDDEN', message })` | Existing filter |
| Auth on protected resources | GR-030 | **Pass** (CONFIRMED) | Global `AuthGuard` unchanged | Runs before ownership |
| Authorization enforcement | GR-031 | **Pass** (planned) | Ownership checks on all read/list paths | FR-001–FR-005 |
| Unit tests | GR-040 | **Pass** (planned) | Ownership service + roles guard specs | FR-010 |
| Integration tests | GR-041 | **Pass** (planned) | Two-user 403 matrix | FR-010 |
| E2E critical journey | GR-042 | **Pass** (planned) | Access-denied UX smoke | FR-011 |
| Acceptance verified | GR-043 | **Pass** (planned) | SC-001–SC-005 mapped | Acceptance matrix task |
| Anti-hallucination | GR-093 | **Pass** | CONFIRMED vs PROPOSED labeled | — |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix | — |

**Post-design re-check:** No constitution violations. OQ-05 partial resolution documented; extended RBAC explicitly deferred.

---

## Project Structure

### Documentation (this feature)

```text
specs/role-based-access/
├── spec.md              # Feature specification (input)
├── plan.md              # This file
├── tasks.md             # Task generator output
├── validation-report.md # Test validation output
└── acceptance-matrix.md # Optional — GR-043 mapping (polish)
```

### Source Code (repository root)

**Status:** US-001/US-002/US-003 auth foundation **IMPLEMENTED**; US-004 gaps identified via codebase inspection (July 4, 2026).

```text
ux-validator/
├── infra/
│   ├── migrations/
│   │   ├── 001_create_users_roles.sql          # CONFIRMED
│   │   ├── 002_create_token_revocations.sql  # CONFIRMED
│   │   └── 003_create_validation_jobs_reports.sql  # PROPOSED — US-004
│   └── seeds/
│       ├── dev-test-user.sql                   # CONFIRMED — designer@test.com
│       └── dev-test-resources.sql              # PROPOSED — User B + fixture jobs/reports
├── apps/
│   ├── api/
│   │   ├── src/
│   │   │   ├── common/
│   │   │   │   ├── decorators/
│   │   │   │   │   ├── current-user.decorator.ts   # CONFIRMED
│   │   │   │   │   └── roles.decorator.ts          # PROPOSED — @Roles('user')
│   │   │   │   ├── guards/
│   │   │   │   │   ├── auth.guard.ts               # CONFIRMED
│   │   │   │   │   └── roles.guard.ts              # PROPOSED — FR-007
│   │   │   │   └── services/
│   │   │   │       └── resource-ownership.service.ts  # PROPOSED — FR-006
│   │   │   ├── infrastructure/database/
│   │   │   │   ├── entities/
│   │   │   │   │   ├── validation-job.entity.ts    # PROPOSED
│   │   │   │   │   └── report.entity.ts            # PROPOSED
│   │   │   │   └── repositories/
│   │   │   │       ├── validation-job.repository.ts # PROPOSED
│   │   │   │       └── report.repository.ts         # PROPOSED
│   │   │   └── modules/
│   │   │       ├── validation/
│   │   │       │   ├── validation.controller.ts    # EXTEND — ownership + list filter
│   │   │       │   ├── validation.module.ts        # EXTEND — register repos
│   │   │       │   └── validation.service.ts       # PROPOSED — list/get with ownership
│   │   │       └── report/
│   │   │           ├── report.controller.ts        # EXTEND — @CurrentUser + ownership
│   │   │           ├── report.module.ts            # EXTEND
│   │   │           └── report.service.ts           # PROPOSED
│   │   └── test/
│   │       ├── unit/common/resource-ownership.service.spec.ts  # PROPOSED
│   │       ├── unit/common/roles.guard.spec.ts                 # PROPOSED
│   │       └── integration/role-based-access.spec.ts           # PROPOSED
│   └── web/
│       ├── services/api.ts                         # EXTEND — 403 handler (no session clear)
│       ├── lib/auth-messages.ts                    # EXTEND — access denied copy
│       └── tests/e2e/role-based-access.spec.ts     # PROPOSED
└── packages/shared-types/src/
    └── api-errors.ts                               # PROPOSED — FORBIDDEN constant
```

**Structure Decision:** Extend US-003 modules; add migration, entities, ownership service, and guards in established paths per `implementation-guidelines.md`. No new packages.

---

## Complexity Tracking

No constitution violations. Migration adds persistence required by GR-031 — cannot enforce ownership without `validation_jobs`/`reports` tables (NA-001). Alternative (in-memory stub ownership map) rejected because it would not match production schema or support list filtering with pagination.

---

## Technical Approach

### Confirmed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Authentication | Global `AuthGuard`; JWT `sub` = user id | `auth.guard.ts`, US-003 |
| User injection | `@CurrentUser()` → `JwtPayload` | `current-user.decorator.ts` |
| Error envelope | `HttpExceptionFilter` wraps `{ code, message }` | `http-exception.filter.ts` |
| 401 session clear | Axios interceptor clears on 401 only | `apps/web/services/api.ts` |
| Roles in JWT | `roles: string[]` from login | `jwt-payload.ts`, `local-credentials.adapter.ts` |
| DB roles seed | `user`, `admin` roles exist | `001_create_users_roles.sql` |

### Proposed architecture

| Area | Decision | Evidence |
|------|----------|----------|
| Ownership enforcement | `ResourceOwnershipService.assertJobOwner(userId, jobId)` throws `ForbiddenException` | FR-006, GR-031 |
| List scoping | Repository `findByUserId(userId, pagination)` | FR-003, AC2 |
| 404 vs 403 | `findById` → null = 404; wrong owner = 403 | Spec edge cases, OQ-05a |
| Roles guard MVP | `@Roles('user')` on controllers; guard checks `payload.roles` includes required | FR-007, OQ-05 |
| Stub coexistence | After ownership pass, stub may still return 501 for owned resources until US-035 | NA-002 |
| Job creation | `POST /validations` sets `user_id = sub` when implemented; US-004 may only add guard hook | FR-004 |

### Authorization flow (PROPOSED)

```text
1. Request → AuthGuard (401 if no valid JWT)
2. RolesGuard (403 if required role missing — MVP: all users have 'user')
3. Controller extracts @CurrentUser().sub
4. ResourceOwnershipService:
   a. GET by id → load resource → 404 if missing → 403 if user_id ≠ sub → proceed
   b. GET list → query WHERE user_id = sub only
5. Handler returns data or stub 501 for owned resource
6. Frontend: 403 → show access-denied; session preserved
```

### Gap analysis (CONFIRMED — codebase inspection July 4, 2026)

| Capability | Status | US-004 action |
|------------|--------|---------------|
| Global `AuthGuard` | **IMPLEMENTED** | No change |
| `@CurrentUser()` decorator | **IMPLEMENTED** | Use in report controller (currently missing) |
| `validation_jobs` / `reports` tables | **NOT IMPLEMENTED** | Migration 003 |
| TypeORM entities for jobs/reports | **NOT IMPLEMENTED** | Add entities + repos |
| Ownership service / guard | **NOT IMPLEMENTED** | Add service |
| `@Roles()` / `RolesGuard` | **NOT IMPLEMENTED** | Scaffold for OQ-05 |
| Validation list ownership filter | **NOT IMPLEMENTED** | Replace stub list |
| Report GET ownership check | **NOT IMPLEMENTED** | ReportController lacks `@CurrentUser()` |
| Cross-user integration tests | **NOT IMPLEMENTED** | New spec file |
| Second dev seed user | **NOT IMPLEMENTED** | Extend seeds |
| Frontend 403 handling | **NOT IMPLEMENTED** | Extend api.ts / messages |

---

## Architecture Impact

### Frontend

| Impact | Detail |
|--------|--------|
| `services/api.ts` | Optional response interceptor branch for 403 → emit event or return typed error (FR-011) |
| `lib/auth-messages.ts` | Add `ACCESS_DENIED` copy (GR-012) |
| `(protected)/validations/[jobId]/` | Optional error state component for 403 (P2) |
| `(protected)/reports/[reportId]/` | Optional error state for 403 (P2) |

### Backend

| Impact | Detail |
|--------|--------|
| Migration 003 | `validation_jobs`, `reports` tables per schema doc |
| Entities + repositories | CRUD helpers with `user_id` filters |
| `ResourceOwnershipService` | Central ownership assertions |
| `RolesGuard` + `@Roles()` | MVP role check |
| `ValidationController` | Ownership on GET `:jobId`, filtered GET list |
| `ReportController` | Add `@CurrentUser()`; ownership on GET `:reportId`, export |
| `ValidationModule` / `ReportModule` | Register TypeORM entities, ownership service |

### Database

| Impact | Detail |
|--------|--------|
| New tables | `validation_jobs`, `reports` (minimal columns for MVP ownership tests) |
| Indexes | `idx_validation_jobs_user_id_created_at`, `idx_reports_user_id_created_at` |
| Seeds | Second user + 1 job/report each for User A and User B |

### Infrastructure

| Impact | Detail |
|--------|--------|
| Migrations | Run `003` via existing `migrate.ts` script |
| Environment | **None** new vars |

---

## Components

### Backend — Create / Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `003_create_validation_jobs_reports.sql` | Persist jobs/reports with `user_id` | FR-005 |
| `ValidationJobEntity` / `ReportEntity` | TypeORM mapping | FR-005 |
| `ValidationJobRepository` | `findById`, `findByUserId` | FR-003, FR-006 |
| `ReportRepository` | `findById`, ownership queries | FR-002, FR-006 |
| `ResourceOwnershipService` | assert owner; throw 403/404 | FR-001, FR-002, FR-008, FR-009 |
| `RolesGuard` + `@Roles()` | JWT role check | FR-007 |
| `ValidationService` | List/get with ownership | FR-001, FR-003 |
| `ReportService` | Get/export with ownership | FR-002 |
| `ValidationController` | Wire service before stub | FR-001, FR-003 |
| `ReportController` | Add `@CurrentUser()` | FR-002 |

### Frontend — Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `auth-messages.ts` | Access denied strings | FR-011, GR-012 |
| `api.ts` | Distinguish 403 from 401 | FR-011 |

### Shared — Update

| Component | Responsibility | Requirements |
|-----------|----------------|--------------|
| `api-errors.ts` | `FORBIDDEN` code constant | FR-008, GR-021 |

---

## Data Model Changes

### `validation_jobs` (PROPOSED → US-004 implements)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `user_id` | UUID FK → users | GR-031 |
| `figma_file_id` | VARCHAR(64) | Required per schema |
| `figma_node_id` | VARCHAR(64) NULL | |
| `figma_url` | TEXT | |
| `status` | VARCHAR(32) | queued/running/completed/failed |
| `created_at` | TIMESTAMPTZ | |

Additional schema columns (`current_stage`, `error_*`, timestamps) MAY be included now or added in US-035 — minimum viable for ownership tests required.

### `reports` (PROPOSED → US-004 implements)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK | |
| `validation_job_id` | UUID FK UNIQUE | |
| `user_id` | UUID FK | GR-031 denormalized |
| `executive_summary` | TEXT | Minimal seed placeholder |
| `validation_summary` | JSONB | Default `{}` |
| `strengths` | JSONB | Default `[]` |
| `improvement_areas` | JSONB | Default `[]` |
| `recommendations` | JSONB | Default `[]` |
| `component_analysis` | JSONB | Default `[]` |
| `created_at` | TIMESTAMPTZ | |

---

## API Design

### Endpoints — Authorization behavior

| Method | Path | Auth | Authorization (US-004) |
|--------|------|------|------------------------|
| GET | `/validations` | JWT | List WHERE `user_id = sub` |
| GET | `/validations/:jobId` | JWT | 403 if job.user_id ≠ sub; 404 if missing |
| POST | `/validations` | JWT | Set `user_id = sub` on create (when implemented) |
| GET | `/reports/:reportId` | JWT | 403 if report.user_id ≠ sub; 404 if missing |
| GET | `/reports/:reportId/export` | JWT | Same ownership as GET report |

### Error handling

| Scenario | HTTP | Code | Message (example) |
|----------|------|------|-------------------|
| No/invalid JWT | 401 | `UNAUTHORIZED` | Authentication required |
| Valid JWT, wrong owner | 403 | `FORBIDDEN` | You do not have access to this resource |
| Valid JWT, missing resource | 404 | `NOT_FOUND` | Validation job not found |
| Valid JWT, missing role (future) | 403 | `FORBIDDEN` | Insufficient permissions |

---

## Requirement Coverage Matrix

| Requirement | Plan coverage |
|-------------|---------------|
| FR-001 | Ownership service + ValidationController GET `:jobId` |
| FR-002 | ReportService + ReportController GET/export |
| FR-003 | ValidationRepository `findByUserId` + list endpoint |
| FR-004 | Documented in POST handler hook; enforced when US-035 implements create |
| FR-005 | Migration 003 |
| FR-006 | `ResourceOwnershipService` |
| FR-007 | `RolesGuard` + `@Roles('user')` |
| FR-008 | `ForbiddenException` payload |
| FR-009 | AuthGuard unchanged; ownership throws 403 not 401 |
| FR-010 | Unit + integration test phases |
| FR-011 | Frontend api.ts + messages |
| SC-001–SC-005 | Test phases + acceptance matrix |

---

## Implementation Phases

### Phase 1 — Database & Entities (Foundation)

- Migration 003 for `validation_jobs` and `reports`
- TypeORM entities and repositories
- Dev seed: User B + fixture resources

### Phase 2 — Ownership & Roles (Core)

- `ResourceOwnershipService`
- `@Roles()` decorator and `RolesGuard`
- Unit tests

### Phase 3 — User Story 1: Cross-User 403 (P1)

- Wire validation/report GET endpoints
- Integration tests: User A → User B resource = 403

### Phase 4 — User Story 2: Owner-Scoped Lists (P1)

- `GET /validations` filtered list (paginated stub response or minimal DTO)
- Integration tests: list contains only owned IDs

### Phase 5 — User Story 3 & 4: Roles Foundation + Frontend 403 (P2)

- Roles guard on modules
- Frontend access-denied messaging
- E2E smoke

### Phase 6 — Polish & Documentation

- OpenAPI `@ApiForbiddenResponse` on affected endpoints
- `acceptance-matrix.md` for GR-043
- Update `api-contract.md` cross-reference note if needed (docs only)

---

## Testing Strategy

| Layer | Scope | Files |
|-------|-------|-------|
| Unit | `ResourceOwnershipService`, `RolesGuard` | `apps/api/test/unit/common/` |
| Unit | Updated controller delegation | `validation.controller.spec.ts`, `report.controller.spec.ts` |
| Integration | Two-user 403 + list scoping | `apps/api/test/integration/role-based-access.spec.ts` |
| E2E | 403 UX (optional mock or API seed) | `apps/web/tests/e2e/role-based-access.spec.ts` |

**Test data:** Login as `designer@test.com` (User A) and `designer-b@test.com` (User B); seeds assign disjoint job/report UUIDs.

---

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Stub 501 masks ownership tests | Medium | High | Run ownership check before stub return; integration tests assert 403 before 501 |
| Report controller missing `@CurrentUser()` | High | Medium | T004 in tasks — explicit fix |
| Over-scoping full validation pipeline | Medium | Medium | NA-002 — ownership only; defer business logic |
| OQ-05 stakeholder expects admin roles | Low | Medium | Document deferred scope in spec Out of Scope |
| 404 vs 403 information leakage debate | Low | Low | OQ-05a resolved in spec |

---

## Planning Assumptions

| ID | Assumption | Classification |
|----|------------|----------------|
| PA-001 | Minimal column set in migration 003 sufficient until US-035 | Non-blocking |
| PA-002 | Integration tests reuse US-003 Supertest bootstrap | Non-blocking |
| PA-003 | List endpoint returns `{ items: [], page, pageSize, total }` stub shape | Non-blocking |
| PA-004 | `admin` role remains unassigned in dev seeds for MVP | Non-blocking |

---

## Dependencies

- US-001, US-002, US-003 — **IMPLEMENTED**
- PostgreSQL running for integration tests
- `npm run migrate` (or project script) applies 003 before tests

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| US-004 spec | `specs/role-based-access/spec.md` |
| Backlog US-004 | `docs/backlog/user-stories.md` |
| API contract | `docs/architecture/api-contract.md` |
| Database schema | `docs/architecture/database-schema.md` |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` |
| Constitution | `.specify/memory/constitution.md` |
| US-003 implementation | `apps/api/src/modules/validation/`, `report/` |
| Migrations | `infra/migrations/` (001, 002 only) |
