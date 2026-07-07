# Feature Specification: Session Protection for Platform Features

**Feature Branch**: `003-session-protection`

**Created**: July 3, 2026

**Status**: Approved

**Stakeholder Decisions** (inherits US-001, July 3, 2026):
- **Authentication**: Local email/password with JWT Bearer tokens (`@nestjs/jwt`, global `AuthGuard`)
- **Session expiry**: 1 day (`JWT_EXPIRES_IN=86400` seconds)
- **Database**: PostgreSQL 16+ (ADR-010)
- **OQ-01 / A-01**: Resolved — `LocalCredentialsAuthAdapter`; JWT auth is the platform session model

**Input**: User description: "As a platform operator, I want all validation and reporting features to require authentication, so that only authorized users can submit designs and view results."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Unauthenticated Access Blocked on API (Priority: P1)

A client without a valid session attempts to call protected platform API endpoints (validation, reporting, Figma connection, and current-user identity). The API rejects the request with a consistent 401 Unauthorized response per GR-030.

**Why this priority**: US-003 AC1 and GR-030 require authentication before any customer design data or validation outputs are accessible. API enforcement is the authoritative boundary.

**Independent Test**: Can be fully tested by calling protected API endpoints without an `Authorization` header (or with an invalid/expired/revoked token) and verifying 401 with the standard error envelope.

**Acceptance Scenarios**:

1. **Given** I am not authenticated, **When** I call `GET /auth/me`, **Then** I receive HTTP 401 with the standard error envelope (GR-030, US-003 AC1).
2. **Given** I am not authenticated, **When** I call any PROPOSED protected endpoint in `api-contract.md` (Figma, validations, reports), **Then** I receive HTTP 401 (US-003 AC1; endpoints may be stubbed until their feature stories ship).
3. **Given** I present an expired or revoked JWT, **When** I call a protected API endpoint, **Then** I receive HTTP 401 (inherits US-001/US-002 token validation).
4. **Given** I am not authenticated, **When** I call `POST /auth/login` or `GET /health`, **Then** the request is allowed without authentication (public endpoints per `api-contract.md`).

---

### User Story 2 - Unauthenticated Access Blocked on Frontend Routes (Priority: P1)

An unauthenticated visitor attempts to access protected platform UI routes (dashboard, validations, reports, settings). The application redirects them to the login page with an appropriate message (GR-030; US-002 `?reason=auth_required` pattern).

**Why this priority**: US-003 AC1 requires redirect-to-login for platform features. Frontend route protection complements API enforcement for usable UX.

**Independent Test**: Can be fully tested by navigating directly to protected routes without a client session and verifying redirect to `/login?reason=auth_required` with a user-safe message.

**Acceptance Scenarios**:

1. **Given** I am not authenticated, **When** I navigate to `/dashboard`, **Then** I am redirected to `/login?reason=auth_required` (CONFIRMED — US-001/US-002 `RouteGuard` pattern).
2. **Given** I am not authenticated, **When** I navigate to PROPOSED protected routes (`/validations/*`, `/reports/*`, `/settings`), **Then** I am redirected to login with an appropriate message (US-003 AC1; routes may be placeholder pages until feature stories ship).
3. **Given** I am not authenticated, **When** I navigate to `/login`, **Then** I can access the login page without redirect loop.

---

### User Story 3 - Authenticated Identity Available (Priority: P1)

An authenticated user's identity (user id, email, display name, roles) is available to the frontend and backend for resource ownership enforcement on platform features (US-003 AC2).

**Why this priority**: US-003 AC2 requires identity propagation — downstream validation/report stories depend on knowing *who* submitted a design or owns a report.

**Independent Test**: Can be fully tested by logging in, calling `GET /auth/me`, and verifying the response matches the authenticated user; frontend `useAuth` / session exposes the same identity.

**Acceptance Scenarios**:

1. **Given** I am authenticated with a valid JWT, **When** I call `GET /auth/me`, **Then** I receive HTTP 200 with my user id, email, displayName, and roles in the success envelope (US-003 AC2; `api-contract.md` PROPOSED).
2. **Given** I am authenticated, **When** the frontend loads a protected page, **Then** `useAuth().user` exposes id, email, displayName, and roles from the client session (US-003 AC2).
3. **Given** I am authenticated, **When** a protected API controller handles my request, **Then** the authenticated user id from the JWT payload is available via a typed `@CurrentUser()` decorator (PROPOSED pattern for ownership enforcement).

---

### User Story 4 - Protected Module Scaffold (Priority: P2)

New platform feature modules (Figma, validation, report) are scaffolded with authentication enforced by default, so future stories cannot accidentally expose unauthenticated endpoints.

**Why this priority**: US-003 applies to *all* protected API endpoints per `api-contract.md`. Establishing module stubs and tests now prevents auth regressions as features are added.

**Independent Test**: Can be fully tested by verifying stub controllers return 401 without auth and 501/placeholder responses with valid auth.

**Acceptance Scenarios**:

1. **Given** stub Figma/validation/report modules exist, **When** an unauthenticated client calls their routes, **Then** all return 401 (GR-030).
2. **Given** stub modules exist, **When** an authenticated client calls their routes, **Then** responses indicate the feature is not yet implemented (501 or structured placeholder) rather than exposing data without auth.
3. **Given** a new controller is added under `apps/api/src/modules/`, **When** it is not marked `@Public()`, **Then** the global `AuthGuard` protects it by default (CONFIRMED — US-001 global guard pattern).

---

### Edge Cases

- **Missing Authorization header**: Protected API returns 401 with code `UNAUTHORIZED` — not 403 (GR-030).
- **Malformed Bearer token**: Protected API returns 401; no stack traces or token fragments in response (GR-012, GR-022).
- **Revoked token after logout (US-002)**: Protected API returns 401; frontend clears session on 401 interceptor (CONFIRMED).
- **Expired client session**: `auth-storage.ts` treats expired `expiresAt` as unauthenticated; `RouteGuard` redirects to login.
- **Direct API call from browser without session**: 401 only — no redirect (redirect is frontend concern).
- **Authenticated user visits `/login`**: Redirect to `/dashboard` (CONFIRMED — US-001 login page behavior).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST reject unauthenticated requests to all protected API endpoints with HTTP 401 and the standard error envelope (GR-030, US-003 AC1).
- **FR-002**: System MUST allow unauthenticated access only to explicitly public endpoints: `POST /auth/login`, `GET /health` (`api-contract.md` CONFIRMED/PROPOSED).
- **FR-003**: System MUST redirect unauthenticated users from protected frontend routes to `/login?reason=auth_required` (GR-030, US-003 AC1; US-002 pattern).
- **FR-004**: System MUST implement `GET /auth/me` returning authenticated user profile (id, email, displayName, roles) per `api-contract.md` (US-003 AC2).
- **FR-005**: System MUST expose authenticated user identity to frontend consumers via `useAuth().user` (US-003 AC2).
- **FR-006**: System MUST provide a `@CurrentUser()` parameter decorator that injects the JWT payload user id and claims into protected controllers (PROPOSED — ownership enforcement foundation).
- **FR-007**: System MUST scaffold protected frontend routes for validations, reports, and settings under `(protected)/` with `RouteGuard` (PROPOSED — `implementation-guidelines.md`).
- **FR-008**: System MUST scaffold protected API modules (figma, validation, report) with global auth enforced and stub handlers returning appropriate not-implemented responses for authenticated callers (PROPOSED).
- **FR-009**: System MUST NOT log access tokens or full Authorization headers (GR-033).
- **FR-010**: System MUST include automated tests proving 401 on unauthenticated access to `GET /auth/me` and stub protected endpoints (GR-040, GR-041, GR-043).

### Key Entities

- **Authenticated User (API)**: JWT payload (`sub`, `email`, `roles`, `jti`, `exp`) attached to `request.user` by `AuthGuard` (CONFIRMED — US-001/US-002).
- **Authenticated User (Client)**: `StoredSession.user` in `sessionStorage` via `auth-storage.ts` (CONFIRMED — US-001).
- **Public Endpoint**: Route marked `@Public()` bypassing global `AuthGuard` (CONFIRMED — US-001).
- **Protected Platform Route**: Frontend route under `app/(protected)/` wrapped by `RouteGuard` (CONFIRMED — US-001; extended in US-003).

## Non-Functional Requirements

### Performance

- `GET /auth/me` SHOULD respond in < 200ms under normal conditions (no DB round-trip required if claims suffice) [ASSUMPTION: governance default GR-051].
- Auth guard validation SHOULD add negligible overhead (< 10ms) per request excluding revocation DB lookup (CONFIRMED — US-002 revocation check).

### Security

- All protected resources MUST require valid, non-revoked JWT (GR-030; US-002 revocation).
- User identity in API responses MUST NOT include password hashes or internal secrets (GR-033).

### Accessibility

- Login redirect messages MUST remain screen-reader compatible (GR-014; inherits US-002 login banner).

## Success Criteria

- **SC-001**: US-003 acceptance criteria verifiable by automated tests (GR-043).
- **SC-002**: 100% of `api-contract.md` protected endpoints (existing stubs) return 401 without auth.
- **SC-003**: Authenticated `GET /auth/me` returns correct user profile matching login response user object.
- **SC-004**: All `(protected)/` frontend routes redirect unauthenticated visitors to login with message.
- **SC-005**: `@CurrentUser()` decorator available and documented for downstream feature modules.

## Assumptions

- **NA-001**: JWT claims (`sub`, `email`, `roles`) are sufficient for `GET /auth/me` without a database lookup [ASSUMPTION: non-blocking — displayName can be added to JWT payload at login or fetched from DB; prefer JWT extension to avoid DB hit per GR-051].
- **NA-002**: Validation, report, and Figma features are not fully implemented in US-003 — only auth scaffolding and stubs (scope boundary).
- **NA-003**: RBAC enforcement (403 for wrong role) is US-004 scope — US-003 covers authentication (401) only (GR-031 deferred).
- **NA-004**: `displayName` included in JWT payload at login [PROPOSED US-001 extension] OR returned via lightweight DB lookup in `GET /auth/me` [PROPOSED alternative].

## Dependencies

- **US-001** (User Login) — IMPLEMENTED: JWT auth, `AuthGuard`, `RouteGuard`, login flow.
- **US-002** (User Logout) — IMPLEMENTED: token revocation, post-logout 401, login redirect messages.

## Out of Scope

- Role-based access control / 403 enforcement (US-004).
- Full Figma, validation, or report business logic (EPIC-02+).
- User registration or password reset.
- API rate limiting (PROPOSED in `api-contract.md`).

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-01 | Authentication provider | **Resolved** | Local email/password + JWT (US-001 RD-001) |
| OQ-03a | `GET /auth/me` data source — JWT claims vs DB | **Resolved** | Extend JWT login payload with `displayName`; `GET /auth/me` reads from `request.user` (NA-001, NA-004) |

## Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-003 — Session Protection for Platform Features |
| BRD | §7.1 authenticated users; §8 Security |
| Governance | GR-030 (auth on protected resources), GR-031 (deferred to US-004) |
| Architecture | `api-contract.md` protected endpoints; `implementation-guidelines.md` `(protected)/` routes |
| Prior features | US-001 login, US-002 logout/revocation |

**Downstream note:** US-004 (Role-Based Resource Access), EPIC-02+ validation/report stories depend on US-003 identity and auth scaffolding.
