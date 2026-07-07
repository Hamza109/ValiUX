# Acceptance Matrix: US-004 Role-Based Resource Access

**Feature**: US-004  
**Date**: July 4, 2026  
**Status**: Verified

---

## Acceptance Criteria → Tests

| AC | Description | Test Evidence | Status |
|----|-------------|---------------|--------|
| AC1 | User A receives 403 when accessing User B's job or report | `apps/api/test/integration/role-based-access.spec.ts` (T018–T021); `apps/web/tests/e2e/role-based-access.spec.ts` (T039) | Pass |
| AC2 | `GET /validations` returns only owning user's jobs | `role-based-access.spec.ts` list tests (T032–T033); `validation.service.spec.ts` (T034) | Pass |
| AC3 | `@Roles('user')` guard foundation wired for future RBAC | `roles.guard.spec.ts` (T016); JSDoc on `roles.decorator.ts` (T044) | Pass |

---

## Success Criteria → Tests

| SC | Description | Test Evidence | Status |
|----|-------------|---------------|--------|
| SC-001 | Cross-user GET job → 403 `FORBIDDEN` | Integration T018 | Pass |
| SC-002 | Cross-user GET report → 403 `FORBIDDEN` | Integration T019 | Pass |
| SC-003 | Owner-scoped list excludes other users' jobs | Integration T032 | Pass |
| SC-004 | 403 (not 401) for authenticated non-owner | Integration T021 | Pass |
| SC-005 | Frontend shows access-denied without logout | `api.forbidden.test.ts` (T038); E2E role-based-access (T039) | Pass |

---

## Functional Requirements → Implementation

| FR | Summary | Key Files | Verified |
|----|---------|-----------|----------|
| FR-001 | Job ownership on GET | `resource-ownership.service.ts`, `validation.service.ts` | Yes |
| FR-002 | Report ownership on GET/export | `report.service.ts`, `report.controller.ts` | Yes |
| FR-003 | Owner-scoped list | `validation-job.repository.ts`, `validation.service.ts` | Yes |
| FR-004 | POST ownership hook (deferred) | `validation.controller.ts` TODO | Documented |
| FR-005 | DB tables + entities | `003_create_validation_jobs_reports.sql`, entities | Yes |
| FR-006 | Central ownership service | `resource-ownership.service.ts` | Yes |
| FR-007 | Roles guard MVP | `roles.decorator.ts`, `roles.guard.ts` | Yes |
| FR-008 | `FORBIDDEN` error code | `packages/shared-types/src/api-errors.ts` | Yes |
| FR-009 | 403 vs 401 distinction | Integration T021; `api.ts` interceptor | Yes |
| FR-010 | Test coverage | 52 API + 10 web unit + 13 E2E | Yes |
| FR-011 | Frontend 403 UX | `auth-messages.ts`, pages, `api.ts` | Yes |

---

## Fixture UUIDs (dev seeds)

| Resource | UUID |
|----------|------|
| User A job | `aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa1` |
| User A report | `aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaa2` |
| User B job | `bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb1` |
| User B report | `bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbb2` |

Seed users: `designer@test.com`, `designer-b@test.com` (password: `password123`)
