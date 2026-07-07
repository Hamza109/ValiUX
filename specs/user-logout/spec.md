# Feature Specification: User Logout

**Feature Branch**: `002-user-logout`

**Created**: July 3, 2026

**Status**: Approved

**Stakeholder Decisions** (July 3, 2026):
- **Authentication**: Inherits US-001 — local email/password with JWT Bearer tokens (`@nestjs/jwt` + Passport)
- **Session expiry**: 1 day (`JWT_EXPIRES_IN=86400` seconds) — unchanged from US-001
- **Server-side revocation**: PostgreSQL `token_revocations` table (PROPOSED) — token `jti` denylist checked on protected API requests
- **Post-logout login message**: Query parameter `?reason=` with user-safe copy (PROPOSED)

**Input**: User description: "As an authenticated user, I want to log out of the application so that I can end my session securely on shared or public devices."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Successful Logout (Priority: P1)

An authenticated user selects logout from the application. The system ends their session, invalidates their access token, and redirects them to the login page.

**Why this priority**: This is the core US-002 acceptance criterion. Secure session termination on shared or public devices depends on a reliable logout action (BRD §7.1, §8 Security).

**Independent Test**: Can be fully tested by logging in, selecting logout, and verifying the user lands on the login page with no active client session and the prior token rejected by protected API endpoints.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** I select logout, **Then** my session is invalidated and I am redirected to the login page (US-002 AC1).
2. **Given** I have selected logout, **When** logout completes, **Then** my locally stored access token is cleared and I am no longer treated as authenticated in the application.
3. **Given** I have logged out, **When** the logout API request is processed, **Then** the server records my token as revoked so it cannot be reused on protected API endpoints [ASSUMPTION: non-blocking — PROPOSED server-side `token_revocations` denylist; client clear alone is insufficient for shared-device security with stateless JWT].

---

### User Story 2 - Post-Logout Protected Route Access (Priority: P1)

A user who has logged out attempts to access a protected platform route. The system prevents access and directs them to the login page with an appropriate message.

**Why this priority**: US-002 AC2 requires explicit behavior after logout when accessing protected content. This validates that logout state is enforced at the route boundary, not only at the logout control.

**Independent Test**: Can be fully tested by logging out, then navigating directly to a protected route (e.g., `/dashboard`) and verifying redirect to login with a meaningful, non-technical message.

**Acceptance Scenarios**:

1. **Given** I have logged out, **When** I attempt to access a protected route, **Then** I am redirected to login with an appropriate message (US-002 AC2).
2. **Given** I am redirected to login after logout, **When** I view the login page, **Then** the message is user-friendly and does not expose sensitive session or token details (GR-012, GR-033).
3. **Given** I have logged out, **When** I attempt to call a protected API endpoint with my prior token, **Then** the server responds with 401 Unauthorized.

---

### User Story 3 - Logout Resilience (Priority: P2)

An authenticated user selects logout while the logout API is slow or temporarily unavailable. The system still clears the local session and redirects to login so the user is not trapped in an authenticated state on a shared device.

**Why this priority**: Logout on shared devices must succeed from the user's perspective even when the network or API is degraded (GR-022). Secondary to core happy-path logout.

**Independent Test**: Can be fully tested by simulating a failed or timed-out `POST /auth/logout` and verifying the client session is cleared and the user reaches the login page.

**Acceptance Scenarios**:

1. **Given** I am logged in, **When** I select logout and the logout API fails or times out, **Then** my local session is still cleared and I am redirected to the login page [ASSUMPTION: non-blocking — client-first logout; server revocation retried or best-effort].
2. **Given** logout API failed but local session was cleared, **When** I attempt to use the prior token on a protected API endpoint, **Then** the server rejects the token if revocation was recorded, or the token expires per `JWT_EXPIRES_IN` [PROPOSED: partial protection when server revocation did not complete].

---

### User Story 4 - Logout Control Accessibility (Priority: P2)

An authenticated user can discover and activate logout using keyboard and assistive technology from authenticated screens.

**Why this priority**: Governance requires WCAG AA accessibility (GR-014). Logout is a security-critical action and must be operable without a pointer device.

**Independent Test**: Can be fully tested by tabbing to the sign-out control and activating it with keyboard, verifying logout completes.

**Acceptance Scenarios**:

1. **Given** I am on an authenticated screen with a logout control, **When** I activate logout via keyboard, **Then** logout completes and I am redirected to the login page (GR-014).
2. **Given** logout is in progress, **When** the request has not completed, **Then** the logout control provides perceivable feedback (disabled state or loading indicator) to prevent duplicate submissions (GR-011).

---

### Edge Cases

- **Double-click logout**: When the user triggers logout multiple times rapidly, only one logout flow runs and the user ends on the login page without errors (GR-011).
- **Logout during in-flight API calls**: When authenticated API requests are in progress during logout, subsequent responses do not restore session state after local session clear.
- **Already unauthenticated user on login page**: When an unauthenticated visitor is on `/login`, no logout action is shown; no error occurs.
- **Expired session then logout attempt**: When the session has already expired client-side, selecting logout (if visible) clears any residual state and navigates to login without error.
- **Direct navigation after logout**: Browser back button after logout does not restore authenticated protected content without re-authentication [ASSUMPTION: non-blocking — `RouteGuard` re-evaluates session on navigation].
- **Concurrent tabs**: When the user is logged in across multiple browser tabs, logout in one tab clears shared `sessionStorage` session; other tabs treat the user as unauthenticated on next navigation or session poll [ASSUMPTION: non-blocking — aligns with US-001 `sessionStorage` model].

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST expose a logout action accessible to authenticated users on authenticated screens (US-002; dashboard header per US-001 implementation).
- **FR-002**: System MUST call `POST /auth/logout` with a valid Bearer token when the user selects logout (`api-contract.md` — PROPOSED).
- **FR-003**: System MUST clear the client-side authenticated session (memory + `sessionStorage`) upon logout (US-002 AC1; `auth-storage.ts` pattern from US-001).
- **FR-004**: System MUST redirect the user to the login page (`/login`) after logout completes (US-002 AC1).
- **FR-005**: System MUST return HTTP 204 No Content from `POST /auth/logout` for authenticated requests (`api-contract.md` — PROPOSED).
- **FR-006**: System MUST record revoked access tokens server-side so revoked tokens are rejected on protected API endpoints [PROPOSED: PostgreSQL `token_revocations` table keyed by JWT `jti`; checked in JWT validation].
- **FR-007**: System MUST include a `jti` (JWT ID) claim in issued access tokens to support revocation [PROPOSED: US-001 login enhancement dependency].
- **FR-008**: System MUST redirect unauthenticated users attempting protected routes to `/login` with a query parameter indicating authentication is required (US-002 AC2; GR-030).
- **FR-009**: System MUST display an appropriate user-facing message on the login page when redirected after logout or from a protected route without authentication (US-002 AC2; GR-012).
- **FR-010**: System MUST clear the local session and redirect to login even when `POST /auth/logout` fails or times out (GR-022).
- **FR-011**: System MUST prevent duplicate concurrent logout submissions while a logout request is in progress (GR-011).
- **FR-012**: System MUST NOT log access tokens, revocation records, or sensitive auth headers (GR-033).
- **FR-013**: Logout control MUST be keyboard-operable and screen-reader compatible on authenticated screens (GR-014).

### Key Entities

- **Authenticated Session**: JWT access token with `expiresIn` of 86400 seconds; stored client-side in memory + `sessionStorage`; cleared on logout (US-001 CONFIRMED pattern).
- **Revoked Token Record**: Server-side record of a revoked JWT `jti` with `expires_at` matching token expiry — enables denylist check without Redis [PROPOSED schema extension].
- **Logout Redirect Reason**: Query parameter on `/login` (e.g., `reason=signed_out`, `reason=auth_required`) driving login page informational message [PROPOSED].

## Non-Functional Requirements

### Performance

- Logout API SHOULD complete with average response time below 500ms under normal conditions (GR-051) [ASSUMPTION: governance default; no BRD target for logout specifically].
- Client logout flow (clear session + redirect) SHOULD complete perceptibly within 1 second excluding network latency.

### Security

- Logout MUST invalidate the user's ability to use the current access token on protected API endpoints after successful server revocation (BRD §8 Security).
- Revoked token records MUST expire automatically when the original JWT would have expired — no unbounded denylist growth [PROPOSED].
- Logout endpoint MUST require authentication (Bearer token) per `api-contract.md`.
- Tokens and passwords MUST NOT appear in logs (GR-033).

### Reliability

- Client logout MUST succeed (session cleared, redirect to login) even when the logout API is unavailable (GR-022).
- Server errors during logout MUST NOT leave the client in an ambiguous authenticated UI state.

### Accessibility

- Logout control MUST satisfy WCAG AA — visible focus, keyboard activation, descriptive label (e.g., "Sign out") (GR-014).
- Login page informational messages after redirect MUST be announced to assistive technology (`role="status"` or `aria-live="polite"`) (GR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of US-002 acceptance scenarios pass in test verification (GR-043).
- **SC-002**: An authenticated user can log out and reach the login page with no active client session in a single logout action.
- **SC-003**: After logout, 100% of attempts to access protected routes redirect to login with an appropriate message (US-002 AC2).
- **SC-004**: After successful logout, the revoked access token receives 401 on protected API endpoints (server-side invalidation).
- **SC-005**: Logout journey has end-to-end test coverage (GR-042).
- **SC-006**: Logout control is keyboard-operable per WCAG AA verification (GR-014).

## Confirmed Facts

| ID | Fact | Evidence |
|----|------|----------|
| CF-001 | Target user role is **authenticated user** (UX Designer persona from US-001) | US-002 user story |
| CF-002 | Logout supports secure session termination | BRD §8 Security; US-002 business value |
| CF-003 | Logout depends on US-001 (login) being implemented | US-002 dependencies; `apps/web`, `apps/api` auth module exists |
| CF-004 | Story is P2 Non-MVP scope | US-002 priority and MVP classification |
| CF-005 | Logout invalidates session and redirects to login | US-002 AC1 |
| CF-006 | Post-logout protected route access redirects to login with message | US-002 AC2 |
| CF-007 | `POST /auth/logout` returns 204 No Content | `api-contract.md` (PROPOSED) |
| CF-008 | Current logout is client-only placeholder | `AuthProvider.tsx` — `clearSession()` + `router.replace('/login')`; no API call |
| CF-009 | JWT session uses `JWT_EXPIRES_IN=86400` | US-001 RD-002; `auth.service.ts` |
| CF-010 | Protected routes use `RouteGuard` redirecting to `/login` without message | `RouteGuard.tsx` — US-001 implementation gap for US-002 AC2 |
| CF-011 | Meaningful user-facing messages are required | GR-012 |
| CF-012 | Protected resources require authentication | GR-030, BRD §7.1 |

## Assumptions

### Resolved (inherited from US-001)

| ID | Decision | Resolution Date | Detail |
|----|----------|-----------------|--------|
| RD-001 | Local email/password + JWT | July 3, 2026 | US-001 stakeholder decision |
| RD-002 | Session expiry 1 day | July 3, 2026 | `JWT_EXPIRES_IN=86400` |

### Non-Blocking

| ID | Assumption | Rationale |
|----|------------|-----------|
| NA-001 | **Server-side revocation** via PostgreSQL `token_revocations` (not Redis) | Redis not in current `docker-compose.yml`; PostgreSQL already provisioned (ADR-010) |
| NA-002 | **JWT `jti` claim** added to login-issued tokens as part of US-002 | Required for efficient revocation lookup; small US-001 extension |
| NA-003 | **Login redirect messages**: `signed_out` → "You have been signed out."; `auth_required` → "Please sign in to continue." | Reasonable UX copy; not specified in backlog |
| NA-004 | **Client-first logout**: clear local session even if API fails | Shared-device safety; GR-022 |
| NA-005 | **Logout control location**: dashboard header "Sign out" button (existing US-001 placeholder) | `dashboard/page.tsx` already wires `logout` |
| NA-006 | **Explicit logout redirect** uses `?reason=signed_out`; protected-route gate uses `?reason=auth_required` | Distinguishes user-initiated logout from unauthenticated access |
| NA-007 | **Revocation TTL**: `token_revocations.expires_at` = JWT `exp`; periodic cleanup job deferred | Prevents unbounded table growth; cleanup not blocking for MVP of US-002 |

## Dependencies

| Dependency | Type | Notes |
|------------|------|-------|
| US-001 (User Login) | **Required** | JWT auth, `AuthProvider`, `RouteGuard`, `POST /auth/login`, `sessionStorage` session — **IMPLEMENTED** |
| US-001 `jti` in JWT payload | **Required (small extension)** | FR-007 — needed for server-side revocation |

**Downstream note (informational, out of scope):** US-003 (session protection hardening), US-004 (RBAC) build on authentication infrastructure but are separate features.

## Out Of Scope

- Global sign-out across all devices / all sessions for a user (single-session logout only)
- OAuth/SSO single logout (SLO) with external IdP
- Refresh tokens and refresh-token revocation (not in US-001)
- Account deletion and password change flows
- Role-based access changes on logout
- Figma token disconnect on logout (US-007 — separate story)
- Session timeout UI distinct from explicit logout (expiry handled by US-001 `AuthProvider` interval)
- `GET /auth/me` session refresh endpoint

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-02a | Server-side token revocation mechanism (PostgreSQL denylist vs client-only) | **Resolved (PROPOSED)** | PostgreSQL `token_revocations` with JWT `jti` (NA-001, stakeholder decision July 3, 2026) |
| OQ-02b | Exact login page message copy for post-logout redirect | **Resolved (PROPOSED)** | NA-003 message strings |

## Evidence / Requirement Traceability

### Architecture References (PROPOSED unless noted)

| Artifact | Relevance to US-002 | Classification |
|----------|---------------------|----------------|
| `docs/architecture/api-contract.md` — `POST /auth/logout` | Logout endpoint shape, 204 response, auth required | PROPOSED |
| `docs/architecture/api-contract.md` — `POST /auth/login` | JWT issuance; extended with `jti` for revocation | PROPOSED |
| `docs/architecture/frontend-architecture.puml` | AuthProvider, RouteGuard, useAuth logout | PROPOSED |
| `docs/architecture/backend-architecture.puml` | Auth module extension | PROPOSED |
| `docs/architecture/database-schema.md` | `users` table (existing); `token_revocations` (PROPOSED extension) | PROPOSED |
| BRD §7.1 | Authenticated access control boundary | CONFIRMED |
| BRD §8 Security | Secure session termination | CONFIRMED |
| `specs/user-login/spec.md` | US-001 session model, out-of-scope logout noted | CONFIRMED |
| `.specify/memory/constitution.md` | GR-011, GR-012, GR-014, GR-022, GR-030, GR-033, GR-042, GR-043 | CONFIRMED governance |

### Requirement Traceability

| Requirement ID | Source | Evidence |
|----------------|--------|----------|
| FR-001 | US-002 | Logout action on authenticated screens |
| FR-002 | US-002 AC1; api-contract | `POST /auth/logout` |
| FR-003 | US-002 AC1 | Client session clear |
| FR-004 | US-002 AC1 | Redirect to login |
| FR-005 | api-contract | 204 No Content |
| FR-006 | US-002 AC1; BRD §8 | Server-side token revocation |
| FR-007 | FR-006 dependency | JWT `jti` claim |
| FR-008 | US-002 AC2; GR-030 | Protected route redirect with reason |
| FR-009 | US-002 AC2; GR-012 | Login page message |
| FR-010 | GR-022; edge case | Client-first logout resilience |
| FR-011 | GR-011 | Duplicate submission guard |
| FR-012 | GR-033 | Secure logging |
| FR-013 | GR-014 | Accessible logout control |
| SC-001 | GR-043 | Acceptance verification |
| SC-002 | US-002 AC1 | Successful logout |
| SC-003 | US-002 AC2 | Post-logout protected access |
| SC-004 | FR-006 | Server revocation verification |
| SC-005 | GR-042 | E2E coverage |
| SC-006 | GR-014 | Accessibility |

### Acceptance Scenario to Requirement Mapping

| Scenario | Requirement IDs |
|----------|-----------------|
| US-002 AC1 — logout → session invalidated + redirect login | FR-001, FR-002, FR-003, FR-004, FR-005, FR-006 |
| US-002 AC2 — post-logout protected route → login with message | FR-008, FR-009 |
| User Story 3 — API failure resilience | FR-010 |
| User Story 4 — keyboard logout | FR-013 |
| Edge case — duplicate logout | FR-011 |
