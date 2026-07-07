# Feature Specification: Role-Based Resource Access

**Feature Branch**: `004-role-based-access`

**Created**: July 4, 2026

**Status**: Approved

**Stakeholder Decisions** (inherits US-001/US-003, July 3–4, 2026):
- **Authentication**: Local email/password with JWT Bearer tokens; global `AuthGuard` (CONFIRMED — US-001/US-003)
- **Authorization MVP**: Ownership-based access on validation jobs and reports via `user_id` match (GR-031)
- **OQ-05 / A-05**: Resolved for MVP — single `user` role for all authenticated users; extended admin/operator permission matrix deferred to a future story
- **Database**: PostgreSQL 16+; `validation_jobs.user_id` and `reports.user_id` enforce ownership (CONFIRMED — `database-schema.md`)

**Input**: User description: "As an authenticated user, I want to access only my own validation jobs and reports, so that other users cannot view my design validation results."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cross-User Resource Access Denied (Priority: P1)

An authenticated user (User A) attempts to read a validation job or report owned by another user (User B). The API rejects the request with HTTP 403 Forbidden and a meaningful error message per GR-031 and GR-012.

**Why this priority**: US-004 AC1 and GR-031 are the core security requirement — preventing unauthorized access to another user's confidential design validation results.

**Independent Test**: Can be fully tested by seeding resources for two users, authenticating as User A, and requesting User B's job/report IDs — verifying 403 with the standard error envelope (`code: FORBIDDEN`).

**Acceptance Scenarios**:

1. **Given** I am authenticated as User A, **When** I request `GET /validations/{jobId}` for a job owned by User B, **Then** I receive HTTP 403 with the standard error envelope and a human-readable message (US-004 AC1, GR-031).
2. **Given** I am authenticated as User A, **When** I request `GET /reports/{reportId}` for a report owned by User B, **Then** I receive HTTP 403 with the standard error envelope (US-004 AC1, GR-031).
3. **Given** I am authenticated as User A, **When** I request `GET /reports/{reportId}/export` for a report owned by User B, **Then** I receive HTTP 403 (PROPOSED — export inherits report ownership per `api-contract.md`).
4. **Given** I am authenticated as User A, **When** I request my own validation job or report, **Then** I do not receive 403 (existing stub or future success response applies).

---

### User Story 2 - List Endpoints Scoped to Owner (Priority: P1)

An authenticated user lists validation jobs or reports. The API returns only resources where `user_id` matches the authenticated user's id (JWT `sub`).

**Why this priority**: US-004 AC2 requires list endpoints to never leak another user's resources, even when the caller does not know foreign resource IDs.

**Independent Test**: Can be fully tested by seeding jobs/reports for two users, listing as User A, and verifying only User A's resources appear (count and IDs).

**Acceptance Scenarios**:

1. **Given** I am authenticated as User A and jobs exist for User A and User B, **When** I call `GET /validations`, **Then** the response includes only jobs owned by User A (US-004 AC2).
2. **Given** I am authenticated as User A and reports exist for User A and User B, **When** I call a list or history endpoint for reports (PROPOSED — `GET /validations` history or dedicated list), **Then** I see only reports I own (US-004 AC2; report list may be via job history until US-037).
3. **Given** I am authenticated and I own no validation jobs, **When** I call `GET /validations`, **Then** I receive an empty list with HTTP 200 (GR-013 guidance for empty datasets).

---

### User Story 3 - Role Permission Foundation (Priority: P2)

The platform defines a minimal RBAC model for MVP: all authenticated users hold the `user` role. A permission-check mechanism exists so future roles (e.g., `admin`) can deny restricted actions without refactoring ownership logic.

**Why this priority**: US-004 AC3 references RBAC; OQ-05 is resolved pragmatically for MVP with a single role and a guard hook for future extension.

**Independent Test**: Can be fully tested by verifying JWT includes `roles: ['user']` for standard users and that a `@Roles('user')` (or equivalent) guard allows authenticated access while documenting deferred multi-role matrix.

**Acceptance Scenarios**:

1. **Given** I am authenticated with the `user` role, **When** I access an endpoint requiring the `user` role, **Then** access proceeds to ownership checks (OQ-05 MVP resolution).
2. **Given** extended roles are not yet defined (OQ-05 deferred), **When** a future admin-only endpoint is introduced, **Then** the roles guard pattern can deny access with HTTP 403 and meaningful error without changing ownership service (PROPOSED — foundation only in US-004).
3. **Given** I am authenticated without a required role (future scenario), **When** I attempt a restricted action, **Then** I receive HTTP 403 with code `FORBIDDEN` and a meaningful message (US-004 AC3 — validated via guard unit tests with mock missing role).

---

### User Story 4 - Client-Safe Authorization Errors (Priority: P2)

When the frontend receives HTTP 403 from a protected API call, the user sees a meaningful, non-technical error message without session invalidation (distinct from 401).

**Why this priority**: GR-012 requires meaningful errors; users must understand they lack access without being logged out.

**Independent Test**: Can be fully tested by mocking a 403 API response on a protected page and verifying the UI shows an access-denied message while the session remains active.

**Acceptance Scenarios**:

1. **Given** I am authenticated, **When** the API returns 403 for a resource I do not own, **Then** the client displays a user-safe access-denied message (GR-012).
2. **Given** I receive HTTP 403, **When** the Axios interceptor processes the response, **Then** my session is not cleared (CONFIRMED — 401-only session clear in `apps/web/services/api.ts`).
3. **Given** I receive HTTP 403, **When** the error is logged server-side, **Then** no secrets or tokens are logged (GR-033).

---

### Edge Cases

- **401 vs 403**: Missing or invalid JWT → 401 `UNAUTHORIZED` (GR-030); valid JWT but wrong owner → 403 `FORBIDDEN` (GR-031). Never return 401 for an ownership violation.
- **Non-existent resource ID**: Return HTTP 404 `NOT_FOUND` when the job/report id does not exist; return HTTP 403 only when the resource exists but is owned by another user [ASSUMPTION: non-blocking — prevents conflating missing and forbidden per security best practice; backlog AC1 specifies 403 for "owned by User B" which implies resource exists].
- **List pagination**: Ownership filter applies before pagination; total counts reflect only owned resources (PROPOSED — `api-contract.md` query params).
- **Create operations**: `POST /validations` MUST assign `user_id` from JWT `sub` — never from request body (GR-031).
- **Report export**: Export endpoints inherit the same ownership check as `GET /reports/{reportId}` (PROPOSED — `api-contract.md`).
- **Stub endpoints (US-003)**: Ownership enforcement runs before stub 501 responses for owned resources; cross-user access returns 403 even if business logic is not implemented.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST return HTTP 403 with the standard error envelope when an authenticated user requests a validation job not owned by them (GR-031, US-004 AC1).
- **FR-002**: System MUST return HTTP 403 with the standard error envelope when an authenticated user requests a report (or report export) not owned by them (GR-031, US-004 AC1).
- **FR-003**: System MUST scope `GET /validations` results to jobs where `user_id` equals the authenticated user's id (US-004 AC2).
- **FR-004**: System MUST assign `user_id` from the authenticated JWT `sub` on validation job creation — never from client-supplied body fields (GR-031).
- **FR-005**: System MUST persist validation jobs and reports with a non-null `user_id` foreign key per `database-schema.md` (GR-031).
- **FR-006**: System MUST provide a reusable ownership authorization mechanism (service or guard) usable by validation and report modules (PROPOSED — `implementation-guidelines.md` RBAC pattern).
- **FR-007**: System MUST scaffold a roles guard decorator that checks JWT `roles` against required roles; MVP requires only the `user` role (OQ-05 MVP resolution, US-004 AC3 foundation).
- **FR-008**: System MUST return error code `FORBIDDEN` with a human-readable message for authorization failures (GR-021, GR-012).
- **FR-009**: System MUST NOT return 401 for valid-authenticated-but-unauthorized requests (GR-030 vs GR-031 distinction).
- **FR-010**: System MUST include automated tests proving 403 on cross-user access and owner-scoped list results (GR-040, GR-041, GR-043).
- **FR-011**: Frontend MUST display meaningful access-denied messaging on HTTP 403 without clearing the user session (GR-012; CONFIRMED 401-only logout in `api.ts`).

### Key Entities

- **Validation Job**: Async validation pipeline record; owned by exactly one user via `user_id` (CONFIRMED — `database-schema.md`).
- **Report**: Validation output linked 1:1 to a job; owned via `user_id` denormalized for GR-031 list/query efficiency (CONFIRMED — `database-schema.md`).
- **Authenticated User**: JWT payload with `sub` (user id) and `roles[]` (CONFIRMED — US-003 `@CurrentUser()`).
- **Role**: Named permission group; MVP uses `user` only; `admin` seeded in DB but not assigned in dev seed (CONFIRMED — migration `001_create_users_roles.sql`).

## Non-Functional Requirements

### Performance

- Ownership checks SHOULD add negligible overhead (< 5ms) per request via indexed `user_id` lookups (PROPOSED — `idx_validation_jobs_user_id_created_at`, `idx_reports_user_id_created_at` per `database-schema.md`).

### Security

- Authorization MUST NOT rely on client-supplied user ids (GR-031).
- Cross-user resource IDs MUST NOT appear in list responses (GR-031).
- Authorization failure responses MUST NOT reveal whether a resource exists when policy chooses 404-over-403 [ASSUMPTION: US-004 AC1 explicitly requires 403 for known cross-owner access — implement 403 when resource exists and owner mismatch].

### Accessibility

- Access-denied UI messages MUST be screen-reader compatible (GR-014).

## Success Criteria

- **SC-001**: US-004 acceptance criteria verifiable by automated integration tests (GR-043).
- **SC-002**: 100% of `api-contract.md` validation/report read endpoints enforce ownership (GET job, GET list, GET report, GET export).
- **SC-003**: Zero cross-user resource leakage in list endpoint tests with two seeded users.
- **SC-004**: 403 responses use standard error envelope with `FORBIDDEN` code.
- **SC-005**: OQ-05 documented as resolved for MVP with deferred extended matrix.

## Assumptions

- **NA-001**: `validation_jobs` and `reports` tables are created in this feature via migration — schema is PROPOSED in architecture but not yet in `infra/migrations/` [ASSUMPTION: confirmed by codebase inspection — only `001`, `002` migrations exist].
- **NA-002**: Stub controllers from US-003 remain for not-yet-implemented business logic; US-004 adds ownership layer before stub responses (scope boundary).
- **NA-003**: A second dev seed user is added for cross-user authorization tests (PROPOSED — `designer@test.com` exists; add `designer-b@test.com` or equivalent).
- **NA-004**: Report list for AC2 is satisfied via `GET /validations` job list (reports linked 1:1 to jobs) until US-037 dedicated history ships [ASSUMPTION: non-blocking].
- **NA-005**: Extended admin/operator roles and permission matrix deferred — tracked as out of scope, not blocking MVP (OQ-05 partial resolution).

## Dependencies

- **US-001** (User Login) — IMPLEMENTED: JWT auth, `AuthGuard`, login flow.
- **US-002** (User Logout) — IMPLEMENTED: token revocation, 401 handling.
- **US-003** (Session Protection) — IMPLEMENTED: `@CurrentUser()`, stub validation/report modules, protected routes.

## Out of Scope

- Full validation pipeline business logic (EPIC-08 / US-035+).
- Full interactive report rendering (US-038).
- Admin dashboard or operator cross-user visibility.
- Extended RBAC permission matrix (admin, operator roles beyond MVP `user` role) — future story.
- Figma connection ownership (US-005+) — separate resource type.
- Audit log writes for authorization denials (PROPOSED `audit_logs` table — optional polish).

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-05 | RBAC role definitions beyond authenticated user? | **Resolved (MVP)** | Single `user` role + ownership checks; `@Roles()` guard scaffolded; admin/operator matrix deferred to future story |
| OQ-05a | 404 vs 403 for non-existent foreign resource IDs? | **Resolved** | 404 when resource does not exist; 403 when exists but owned by another user (NA edge case) |

## Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-004 — Role-Based Resource Access (`docs/backlog/user-stories.md`) |
| BRD | §8 Security (role-based access) |
| Governance | GR-031 (authorization), GR-030 (auth), GR-021 (error envelope), GR-012 (meaningful errors), GR-040–GR-043 (testing) |
| Architecture | `api-contract.md` ownership on GET validations/reports; `database-schema.md` `user_id` columns; `implementation-guidelines.md` role guard |
| Prior features | US-003 `@CurrentUser()`, stub modules; US-001 JWT `sub` and `roles` |

### Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001 | US-004 AC1 | Backlog; GR-031; `api-contract.md` GET /validations/{jobId} |
| FR-002 | US-004 AC1 | Backlog; GR-031; `api-contract.md` GET /reports/{reportId} |
| FR-003 | US-004 AC2 | Backlog; `api-contract.md` GET /validations |
| FR-004 | GR-031 | `database-schema.md` validation_jobs.user_id |
| FR-005 | GR-031 | `database-schema.md` |
| FR-006 | Architecture | `implementation-guidelines.md` RBAC |
| FR-007 | US-004 AC3, OQ-05 | Backlog A-05; migration roles seed |
| FR-008 | GR-021, GR-012 | `api-contract.md` error envelope |
| FR-009 | GR-030, GR-031 | US-003 auth vs US-004 authorization |
| FR-010 | GR-040–GR-043 | Constitution testing governance |
| FR-011 | GR-012 | `apps/web/services/api.ts` 401 interceptor |

**Downstream note:** EPIC-02+ features that create or read validation jobs and reports MUST use the ownership service established in US-004.
