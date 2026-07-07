# Acceptance Criteria Matrix — Session Protection (US-003)

**Feature**: `003-session-protection`  
**Date**: July 3, 2026  
**Purpose**: Maps spec scenarios and FRs to automated test evidence (T050, SC-001, GR-043)

## US-003 Backlog Acceptance Criteria

| Criterion | Spec mapping | Test evidence | Status |
|-----------|--------------|---------------|--------|
| Unauthenticated access → 401 or redirect to login | US1, US2, FR-001, FR-003 | API integration `session-protection.spec.ts`; E2E `session-protection.spec.ts`, `login.spec.ts` | Pass |
| Authenticated identity available for ownership | US3, FR-004, FR-005, FR-006 | Integration `GET /auth/me`; unit `auth.service.me.spec.ts`, `current-user.decorator.spec.ts`; E2E dashboard email | Pass |

## User Story 1 — API protection

| Scenario | Test file | Test name |
|----------|-----------|-----------|
| `GET /auth/me` without auth → 401 | `apps/api/test/integration/session-protection.spec.ts` | `GET /auth/me returns 401 without token` |
| Stub endpoints without auth → 401 | `apps/api/test/integration/session-protection.spec.ts` | figma / validation / report 401 cases |
| Expired JWT → 401 | `apps/api/test/integration/session-protection.spec.ts` | `expired token returns 401 on protected endpoint` |
| Revoked JWT → 401 | `apps/api/test/integration/session-protection.spec.ts` | `revoked token returns 401 on protected endpoint` |
| `POST /auth/login`, `GET /health` public | `apps/api/test/integration/session-protection.spec.ts` | login + health without auth |
| Malformed Bearer → 401 | `apps/api/test/unit/auth/auth.guard.spec.ts` | `rejects malformed Bearer token` |
| Stub endpoints with auth → 501 | `apps/api/test/integration/session-protection.spec.ts` | figma / validation / report 501 cases |
| Stub controller unit 501 | `apps/api/test/unit/{figma,validation,report}/*.spec.ts` | controller 501 tests |

## User Story 2 — Frontend route protection

| Scenario | Test file | Test name |
|----------|-----------|-----------|
| `/dashboard` unauthenticated → login | `apps/web/tests/e2e/login.spec.ts` | `redirects unauthenticated user from dashboard to login` |
| `/validations` → `auth_required` | `apps/web/tests/e2e/session-protection.spec.ts` | `unauthenticated /validations redirects...` |
| `/reports/{id}` → login | `apps/web/tests/e2e/session-protection.spec.ts` | `unauthenticated /reports/{id} redirects...` |
| `/settings` → login | `apps/web/tests/e2e/session-protection.spec.ts` | `unauthenticated /settings redirects...` |
| `/login` no redirect loop | `apps/web/tests/e2e/session-protection.spec.ts` | `/login is accessible without redirect loop` |
| Authenticated placeholder routes | `apps/web/tests/e2e/session-protection.spec.ts` | `authenticated user visits protected routes...` |

## User Story 3 — Authenticated identity

| Scenario | Test file | Test name |
|----------|-----------|-----------|
| `GET /auth/me` 200 with profile | `apps/api/test/integration/session-protection.spec.ts` | `GET /auth/me returns 200 with valid token` |
| Login user matches `/auth/me` | `apps/api/test/integration/session-protection.spec.ts` | `login user matches GET /auth/me profile` |
| `AuthService.getMe` mapping | `apps/api/test/unit/auth/auth.service.me.spec.ts` | unit mapping test |
| `auth.service.getMe()` client | `apps/web/tests/unit/auth.service.me.test.ts` | unwraps profile |
| Dashboard shows user email | `apps/web/tests/e2e/session-protection.spec.ts` | `authenticated dashboard shows user email` |
| Login JWT includes `displayName` | `apps/api/test/unit/auth/authenticate-user.spec.ts` | JWT payload test |

## User Story 4 — Module scaffold

| Scenario | Test evidence | Status |
|----------|---------------|--------|
| Stub modules 401 without auth | Integration tests | Pass |
| `@CurrentUser()` in stub handler | `apps/api/test/unit/validation/validation.controller.spec.ts` | Pass |
| Global `AuthGuard` default | `apps/api/test/unit/auth/auth.guard.spec.ts` | Pass |

## Functional requirements

| FR | Evidence |
|----|----------|
| FR-001 | Integration 401 matrix; `auth.guard.spec.ts` |
| FR-002 | Integration public login/health |
| FR-003 | E2E redirect tests |
| FR-004 | `GET /auth/me` integration + unit |
| FR-005 | `useAuth().user`; `auth.service.me` unit |
| FR-006 | `@CurrentUser()` decorator unit + validation controller |
| FR-007 | Protected `(protected)/` routes + E2E |
| FR-008 | Stub modules integration + unit |
| FR-009 | `secure-logging-audit.md` |
| FR-010 | Full integration 401/501 suite |

## Success criteria

| SC | Status | Evidence |
|----|--------|----------|
| SC-001 | Pass | This matrix |
| SC-002 | Pass | Integration stub 401 tests |
| SC-003 | Pass | Login vs `/auth/me` integration; E2E email |
| SC-004 | Pass | E2E redirect + authenticated route tests |
| SC-005 | Pass | `@CurrentUser()` JSDoc + unit/integration |

## Regression (US-001 / US-002)

| Suite | File | Status |
|-------|------|--------|
| Login E2E | `apps/web/tests/e2e/login.spec.ts` | Pass |
| Logout E2E | `apps/web/tests/e2e/logout.spec.ts` | Pass |
