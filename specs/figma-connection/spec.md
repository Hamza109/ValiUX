# Feature Specification: Connect Figma API Credentials

**Feature Branch**: `005-figma-connection`

**Created**: July 4, 2026

**Status**: Approved

**Stakeholder Decisions** (inherits US-001/US-003/US-004, July 3–4, 2026):
- **Authentication**: Local email/password with JWT Bearer tokens; global `AuthGuard` (CONFIRMED — US-001/US-003)
- **Authorization MVP**: Ownership-based access; Figma connection scoped to authenticated user via `user_id` (CONFIRMED — US-004 pattern; `figma_connections.user_id` per `database-schema.md`)
- **OQ-04 / A-02**: Resolved for MVP — user-provided Figma Personal Access Token (PAT); platform-managed OAuth deferred to future story
- **US-005 vs US-006 boundary**: US-005 owns connect/update/delete credential flows and minimal GET for connect-flow feedback; US-006 owns persistent status display and empty-state guidance (GR-013)
- **Token storage MVP**: Encrypted secret at rest with application-managed encryption key from environment/secret manager; `token_vault_ref` column stores encrypted payload or vault pointer per GR-032 pragmatic MVP (PROPOSED — full KMS/vault integration deferred)

**Input**: User description: "As a Product Designer, I want to connect my Figma API credentials to the platform, so that the system can retrieve design data from my Figma files."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Connect Valid Figma Credentials (Priority: P1)

An authenticated Product Designer pastes a valid Figma Personal Access Token in Settings and submits it. The system verifies the token against the Figma API, stores it securely, and confirms the connection is active.

**Why this priority**: US-005 AC1 is the core MVP capability — without a verified, active Figma connection, no downstream validation workflow can retrieve design data (BRD §7.2).

**Independent Test**: Can be fully tested by authenticating, calling `PUT /figma/connection` with a valid PAT (or mocked Figma verification), and verifying HTTP 200 with `status: active` and no token value in the response.

**Acceptance Scenarios**:

1. **Given** I am authenticated and submit a valid Figma PAT in Settings, **When** the system verifies the token via the Figma API (`GET /v1/me` or equivalent), **Then** the connection is stored for my user, marked `active`, and I receive HTTP 200 with `connected: true`, `status: active`, and `lastVerifiedAt` (US-005 AC1; `api-contract.md` PROPOSED).
2. **Given** I am authenticated with no existing Figma connection, **When** I successfully connect, **Then** a `figma_connections` record is created with my `user_id` and `connection_status: active` (PROPOSED — `database-schema.md`).
3. **Given** I submit credentials via the Settings connect form, **When** verification is in progress, **Then** I see a loading state (GR-011).
4. **Given** connection succeeds, **When** the API responds, **Then** the PAT value is never included in the response body (GR-033; `api-contract.md` PROPOSED).

---

### User Story 2 - Invalid or Expired Credentials Rejected (Priority: P1)

An authenticated user submits a Figma PAT that fails Figma API authentication. The system does not store the invalid token and returns a meaningful, user-safe error indicating authentication failure.

**Why this priority**: US-005 AC2 and BRD §7.2 require graceful handling of authentication failures with meaningful error messages — users must understand why connection failed.

**Independent Test**: Can be fully tested by submitting an invalid or expired PAT and verifying HTTP 401 with code `FIGMA_AUTH_FAILED` and a human-readable message; no `figma_connections` record is created or updated to `active`.

**Acceptance Scenarios**:

1. **Given** I am authenticated, **When** I submit an invalid or expired Figma PAT, **Then** I receive HTTP 401 with the standard error envelope, code `FIGMA_AUTH_FAILED`, and a meaningful message indicating authentication failure (US-005 AC2, BRD §7.2; `api-contract.md` PROPOSED).
2. **Given** Figma API verification fails, **When** the error is returned, **Then** no valid token is persisted as an active connection (US-005 AC2).
3. **Given** I submit a malformed token (e.g., empty or exceeds max length), **When** validation runs before external verification, **Then** I receive HTTP 422 with code `FIGMA_TOKEN_INVALID` (GR-020; `api-contract.md` PROPOSED).
4. **Given** authentication fails, **When** the error is logged server-side, **Then** the submitted PAT is not logged (GR-033).

---

### User Story 3 - Secure Token Lifecycle (Priority: P1)

Stored Figma credentials are accessible only to authorized server-side components for Figma API calls. Tokens never appear in API responses, client state, or logs.

**Why this priority**: US-005 AC3, BRD §8 Security, GR-032, and GR-033 require secure token management as a non-negotiable security boundary.

**Independent Test**: Can be fully tested by connecting credentials, then inspecting API responses, client network payloads, and server log output to confirm the PAT is absent; only a server-side retrieval path can resolve the token for Figma API calls.

**Acceptance Scenarios**:

1. **Given** my Figma credentials are stored, **When** I call `GET /figma/connection`, **Then** the response includes connection metadata only (`connected`, `status`, `lastVerifiedAt`) — never the token value (US-005 AC3, GR-033; `api-contract.md` PROPOSED).
2. **Given** my credentials are stored, **When** any server component needs the token for Figma API access, **Then** it retrieves the secret via the secure storage abstraction — not from request bodies or client-supplied fields (GR-032; ADR-002 `FigmaConnector`).
3. **Given** a connection request is processed, **When** server logs are written, **Then** PAT values and Authorization headers are redacted or omitted (GR-033).
4. **Given** secrets are stored, **When** persisted to the database, **Then** only an encrypted reference or encrypted column value is stored — never plaintext (GR-032; PROPOSED MVP encrypted-at-rest approach).

---

### User Story 4 - Update Existing Connection (Priority: P2)

An authenticated user with an existing active Figma connection submits a new PAT to replace the previous one. The system re-verifies and updates the stored credentials.

**Why this priority**: Users rotate PATs; `PUT /figma/connection` is idempotent update semantics per `api-contract.md`. Supports ongoing credential management without a separate story.

**Independent Test**: Can be fully tested by connecting once, submitting a new valid PAT, and verifying the connection remains active with an updated `lastVerifiedAt` and only one connection record per user.

**Acceptance Scenarios**:

1. **Given** I have an active Figma connection, **When** I submit a new valid PAT via `PUT /figma/connection`, **Then** the previous token is replaced, re-verified, and the connection remains `active` with updated `lastVerifiedAt` (PROPOSED — `database-schema.md` one connection per user).
2. **Given** I submit a new invalid PAT while connected, **When** verification fails, **Then** I receive `FIGMA_AUTH_FAILED` and my prior active connection remains unchanged [ASSUMPTION: non-blocking — preserves last-known-good credentials on failed rotation].

---

### User Story 5 - Disconnect Figma Credentials (Priority: P2)

An authenticated user removes their stored Figma connection from the platform. Stored credentials are revoked and the connection is no longer active.

**Why this priority**: Secure token lifecycle management is implied by BRD §8; `DELETE /figma/connection` is defined in `api-contract.md`. Included in US-005 scope per connect/update/delete credential flow boundary (US-007 P2 may extend disconnect UX polish).

**Independent Test**: Can be fully tested by connecting, calling `DELETE /figma/connection`, verifying HTTP 204, then confirming `GET /figma/connection` returns disconnected state and stored secret is removed or marked revoked.

**Acceptance Scenarios**:

1. **Given** I have an active Figma connection, **When** I disconnect via Settings or `DELETE /figma/connection`, **Then** my stored credentials are revoked/removed and I receive HTTP 204 (`api-contract.md` PROPOSED).
2. **Given** I have disconnected, **When** I call `GET /figma/connection`, **Then** the response indicates `connected: false` with no token value (minimal GET for flow feedback — US-005 scope).
3. **Given** I have no connection, **When** I call `DELETE /figma/connection`, **Then** the request is idempotent (HTTP 204 or 404 per PROPOSED convention) without error leakage of secrets.

---

### User Story 6 - Minimal Connection Status for Connect Flow (Priority: P2)

During and immediately after connect/disconnect actions, the client receives enough connection status from the API to confirm the outcome without implementing the full persistent status UX owned by US-006.

**Why this priority**: Connect flow requires feedback (success/failure) without duplicating US-006's dedicated status display and empty-state guidance.

**Independent Test**: Can be fully tested by verifying `PUT`/`DELETE` responses and a minimal `GET /figma/connection` return the status fields needed for the Settings connect form — not the full dashboard/status page experience.

**Acceptance Scenarios**:

1. **Given** I successfully connect, **When** the `PUT` response returns, **Then** it includes `connected`, `status`, and `lastVerifiedAt` sufficient for immediate UI feedback (US-005 minimal GET scope).
2. **Given** I call `GET /figma/connection` after connect, **When** a connection exists, **Then** I receive the same metadata shape as `api-contract.md` PROPOSED (delegated rich status/empty-state UX to US-006).
3. **Given** I have no connection, **When** I call `GET /figma/connection` for connect-flow purposes, **Then** I receive `connected: false` — without US-006 empty-state guidance copy (GR-013 deferred to US-006).

---

### Edge Cases

- **Unauthenticated access**: All `/figma/connection` endpoints return HTTP 401 (GR-030; CONFIRMED — US-003 stub behavior).
- **Figma API unavailable**: Verification returns upstream failure with meaningful message; connection is not marked active (BRD §8 Reliability; PROPOSED `502` or mapped error — not raw Figma stack traces).
- **Concurrent connect requests**: Last successful verification wins; one connection per user enforced by unique `user_id` constraint (PROPOSED — `database-schema.md`).
- **Token format boundary**: Empty string → `FIGMA_TOKEN_INVALID` (422); exceeds 512 chars → `FIGMA_TOKEN_INVALID` (GR-020; `api-contract.md`).
- **Failed rotation**: Invalid new PAT does not deactivate existing active connection [ASSUMPTION: non-blocking].
- **Disconnect then reconnect**: User can establish a new active connection after DELETE (credential lifecycle).
- **Cross-user access**: User A cannot read or modify User B's connection — enforced via JWT `sub` ownership (GR-031; US-004 pattern).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST require authentication for `GET`, `PUT`, and `DELETE /figma/connection` (GR-030, US-003).
- **FR-002**: System MUST accept `PUT /figma/connection` with `personalAccessToken` in the request body per `api-contract.md` (PROPOSED; OQ-04 MVP PAT model).
- **FR-003**: System MUST validate `personalAccessToken` as required, non-empty, max 512 characters before external verification (GR-020).
- **FR-004**: System MUST verify submitted PAT by calling the Figma API (`GET /v1/me` or equivalent) through the `FigmaConnector` abstraction (ADR-002, BRD §7.2).
- **FR-005**: System MUST mark the connection `active` and set `lastVerifiedAt` when Figma verification succeeds (US-005 AC1).
- **FR-006**: System MUST return HTTP 401 with code `FIGMA_AUTH_FAILED` and a meaningful message when Figma verification fails due to invalid or expired credentials (US-005 AC2, BRD §7.2, GR-012).
- **FR-007**: System MUST return HTTP 422 with code `FIGMA_TOKEN_INVALID` when the PAT fails input validation (GR-020; `api-contract.md`).
- **FR-008**: System MUST persist at most one Figma connection per authenticated user, keyed by `user_id` from JWT `sub` (GR-031; `database-schema.md` PROPOSED).
- **FR-009**: System MUST store the PAT securely at rest using encryption or a vault reference — never plaintext in the database (GR-032; PROPOSED MVP encrypted column with env-managed key).
- **FR-010**: System MUST NOT return the PAT or any secret token value in any API response (US-005 AC3, GR-033).
- **FR-011**: System MUST NOT log PAT values, decrypted tokens, or full Authorization headers (GR-033).
- **FR-012**: System MUST provide server-side-only token retrieval for components that call the Figma API (US-005 AC3; ADR-002).
- **FR-013**: System MUST implement `DELETE /figma/connection` to revoke/remove stored credentials and return HTTP 204 (PROPOSED — `api-contract.md`; US-005 disconnect scope).
- **FR-014**: System MUST implement minimal `GET /figma/connection` returning `connected`, `status`, and `lastVerifiedAt` without token value — sufficient for connect-flow feedback only (US-005 vs US-006 boundary).
- **FR-015**: System MUST replace existing credentials when an authenticated user submits a new valid PAT via `PUT` (update semantics).
- **FR-016**: System MUST expose a Settings UI for entering and submitting a Figma PAT, with loading and error states (GR-001, GR-011, GR-012; CONFIRMED placeholder at `apps/web/app/(protected)/settings/page.tsx`).
- **FR-017**: System MUST keep Figma connection business logic in services/use cases — not in UI components (GR-001).
- **FR-018**: System MUST document `GET`, `PUT`, and `DELETE /figma/connection` in OpenAPI/Swagger at `/docs` (GR-023).
- **FR-019**: System MUST include automated unit tests for PAT validation and connection verification logic (GR-040).
- **FR-020**: System MUST include integration tests for connect success, auth failure, secure non-exposure of tokens, and disconnect (GR-041, GR-043).
- **FR-021**: System MUST include E2E coverage for the Settings connect journey (authenticated user submits PAT → sees active confirmation) (GR-042).
- **FR-022**: System MUST create the `figma_connections` table via migration per `database-schema.md` (PROPOSED schema).

### Key Entities

- **Figma Connection**: Per-user record linking an authenticated user to stored Figma API credentials; attributes include `user_id`, secure token reference, `connection_status` (`active`, `revoked`, `expired`), and `last_verified_at` (PROPOSED — `database-schema.md`).
- **Personal Access Token (PAT)**: User-provided secret submitted once at connect time; verified externally; never persisted or transmitted back to clients (OQ-04 MVP resolution; A-02).
- **Authenticated User**: JWT payload with `sub` (user id); owns exactly zero or one Figma connection (CONFIRMED — US-003 `@CurrentUser()`; US-004 ownership pattern).

## Non-Functional Requirements

### Performance

- `PUT /figma/connection` SHOULD complete within [NEEDS CLARIFICATION: numeric target not specified] including Figma API verification round-trip; UI MUST show loading state during verification (GR-011).
- `GET /figma/connection` SHOULD respond in < 500ms when no external Figma call is required (GR-051).

### Security

- PAT MUST NOT be committed to source control (GR-032).
- Encryption key for at-rest token storage MUST be supplied via environment or secret manager — not hardcoded (GR-032; PROPOSED MVP).
- Connection endpoints MUST scope all reads/writes to the authenticated user's `user_id` (GR-031).
- Failed verification responses MUST NOT leak Figma API internal error details (GR-012, GR-022).

### Reliability

- Figma API verification SHOULD implement retry with backoff for transient failures when calling external API (PROPOSED — `implementation-guidelines.md` Figma Connector Guidelines; BRD §8).
- Upstream Figma failures during verification MUST be mapped to user-safe errors without marking connection active (BRD §7.2, §8).

### Accessibility

- Settings connect form MUST satisfy WCAG AA — labeled input, error announcements, loading state communicated to assistive technology (GR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: US-005 acceptance criteria verifiable by automated integration and E2E tests (GR-043).
- **SC-002**: Valid PAT submission results in `active` connection with verifiable `lastVerifiedAt` and no token in API response.
- **SC-003**: Invalid/expired PAT submission returns `FIGMA_AUTH_FAILED` with meaningful message and no active connection persisted.
- **SC-004**: Zero PAT exposure in API responses, client-visible payloads, or server logs across connect/disconnect test suite (GR-033).
- **SC-005**: `DELETE /figma/connection` removes or revokes credentials; subsequent `GET` returns disconnected state.
- **SC-006**: OQ-04 documented as resolved for MVP with OAuth deferred.
- **SC-007**: US-005 vs US-006 scope boundary documented and reflected in requirements (minimal GET vs persistent status UX).

## Confirmed Facts

- **CF-001**: JWT authentication, global `AuthGuard`, `@CurrentUser()`, and `RouteGuard` are IMPLEMENTED (US-001, US-003).
- **CF-002**: Protected `/settings` route exists as a placeholder at `apps/web/app/(protected)/settings/page.tsx` (US-003).
- **CF-003**: Figma module stub exists at `apps/api/src/modules/figma/figma.controller.ts` — `GET`/`PUT`/`DELETE /figma/connection` return 501 NOT_IMPLEMENTED for authenticated callers (US-003).
- **CF-004**: No `figma_connections` table migration exists yet in `infra/migrations/` (codebase inspection).
- **CF-005**: `api-contract.md` defines PROPOSED request/response shapes and error codes `FIGMA_AUTH_FAILED`, `FIGMA_TOKEN_INVALID` for Figma connection endpoints.
- **CF-006**: `database-schema.md` defines PROPOSED `figma_connections` table with one connection per user (`user_id` UNIQUE).
- **CF-007**: ADR-002 mandates all Figma API access through `packages/figma-connector` adapter (PROPOSED).
- **CF-008**: Ownership/RBAC foundation on validation jobs and reports is IMPLEMENTED (US-004).
- **CF-009**: Swagger documentation is available at `/docs` (CONFIRMED — project baseline).

## Assumptions

- **NA-001**: MVP token storage uses application-level encryption with key from environment/secret manager; `token_vault_ref` column holds encrypted payload until dedicated vault/KMS is available [ASSUMPTION: non-blocking — aligns with GR-032 pragmatic MVP per stakeholder direction].
- **NA-002**: Figma verification uses `GET /v1/me` or functionally equivalent Figma REST endpoint exposed via `FigmaConnector.verifyConnection()` [ASSUMPTION: non-blocking — standard Figma PAT validation pattern].
- **NA-003**: Failed PAT rotation does not revoke the prior active connection [ASSUMPTION: non-blocking — preserves last-known-good credentials].
- **NA-004**: `DELETE /figma/connection` on a non-existent connection returns HTTP 204 (idempotent) rather than 404 [ASSUMPTION: non-blocking — consistent with secure disconnect UX].
- **NA-005**: US-006 owns persistent connection status display, dashboard visibility, and empty-state guidance (GR-013); US-005 does not implement rich status UX beyond connect-flow feedback [ASSUMPTION: blocking — explicit scope boundary per stakeholder direction].
- **NA-006**: Platform-managed Figma OAuth app flow is deferred to a future story; not required for MVP [ASSUMPTION: blocking — OQ-04 resolution].
- **NA-007**: A-02 user-provided credentials model is confirmed for MVP (OQ-04 resolution supersedes backlog `[NEEDS CLARIFICATION]`).

## Dependencies

- **US-001** (User Login) — IMPLEMENTED: JWT auth, login flow.
- **US-003** (Session Protection) — IMPLEMENTED: `AuthGuard`, `@CurrentUser()`, protected `/settings` route, Figma module stub.
- **US-004** (Role-Based Resource Access) — IMPLEMENTED: ownership enforcement pattern applicable to `figma_connections.user_id`.

## Out of Scope

- **US-006**: Persistent Figma connection status display, empty-state guidance copy, and dedicated status UX (GR-013) — separate story.
- **US-007** (P2 Non-MVP): Extended disconnect UX polish beyond `DELETE` API and Settings disconnect action included in US-005.
- Platform-managed Figma OAuth application flow (OQ-04 deferred).
- Figma URL submission and validation (US-008).
- Figma frame selection (US-009).
- Design data retrieval from Figma files (downstream validation pipeline).
- Full KMS/HashiCorp Vault integration — deferred; MVP uses encrypted-at-rest approach (NA-001).
- Cross-user or admin visibility of Figma connections.
- `FIGMA_NOT_CONNECTED` enforcement on validation submit (US-007/US-008 scope).

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-04 | Figma token model: user-provided PAT vs platform-managed OAuth? | **Resolved (MVP)** | MVP: user pastes Figma PAT in Settings; `PUT /figma/connection` verifies via Figma API (`GET /v1/me` or equivalent); token stored encrypted at rest (pragmatic MVP — encrypted column with env key; vault ref path per GR-032). **Deferred**: platform-managed OAuth app flow → future story |
| OQ-04a | Numeric performance target for connect verification including Figma round-trip? | **Open** | No BRD/governance numeric target specified; loading state required (GR-011) |

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001 | GR-030, US-003 | `figma.controller.ts` stub; US-003 AC1 |
| FR-002 | OQ-04 MVP, A-02 | `api-contract.md` PUT body; stakeholder OQ-04 resolution |
| FR-003 | GR-020 | `api-contract.md` validation rules |
| FR-004 | ADR-002, BRD §7.2 | `architecture-decisions.md`; `implementation-guidelines.md` Figma Connector |
| FR-005 | US-005 AC1 | Backlog; `api-contract.md` response shape |
| FR-006 | US-005 AC2, BRD §7.2, GR-012 | Backlog AC2; `api-contract.md` `FIGMA_AUTH_FAILED` |
| FR-007 | GR-020 | `api-contract.md` `FIGMA_TOKEN_INVALID` |
| FR-008 | GR-031 | `database-schema.md` `figma_connections.user_id` UNIQUE |
| FR-009 | GR-032, BRD §8 | `implementation-guidelines.md` token management; stakeholder MVP storage decision |
| FR-010 | US-005 AC3, GR-033 | Backlog AC3; `api-contract.md` token never returned |
| FR-011 | GR-033 | Constitution; BRD §8 |
| FR-012 | US-005 AC3, ADR-002 | Backlog AC3; `packages/figma-connector` |
| FR-013 | BRD §8, US-005 scope | `api-contract.md` DELETE; stakeholder connect/update/delete boundary |
| FR-014 | US-005 vs US-006 boundary | Stakeholder scope decision; `api-contract.md` GET shape |
| FR-015 | `api-contract.md` | PUT update semantics |
| FR-016 | GR-001, GR-011, GR-012 | `settings/page.tsx` placeholder; BRD §7.2 |
| FR-017 | GR-001 | Constitution |
| FR-018 | GR-023 | Project Swagger at `/docs` |
| FR-019 | GR-040 | Constitution |
| FR-020 | GR-041, GR-043 | Constitution; US-005 AC1–AC3 |
| FR-021 | GR-042 | Constitution; critical journey foundation |
| FR-022 | `database-schema.md` | PROPOSED `figma_connections` schema |

### Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-005 — Connect Figma API Credentials (`docs/backlog/user-stories.md`) |
| BRD | §7.2 Figma Integration; §8 Security (token management) |
| Governance | GR-001, GR-011, GR-012, GR-013 (deferred to US-006), GR-020, GR-021, GR-030, GR-031, GR-032, GR-033, GR-040–GR-043 |
| Architecture | `api-contract.md` § Figma Connection; `database-schema.md` § figma_connections; ADR-002; `implementation-guidelines.md` § Figma Connector, token vault; `tech-stack.md` A-01 |
| Prior features | US-003 auth scaffolding, Figma stub; US-004 ownership pattern |

**Downstream note:** US-006 (connection status display), US-008 (Figma URL submit), and validation pipeline stories depend on US-005 secure, verified Figma credentials. `FIGMA_NOT_CONNECTED` errors on validation require an active connection established by US-005.
