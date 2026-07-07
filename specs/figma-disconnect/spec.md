# Feature Specification: Disconnect Figma Connection

**Feature Branch**: `007-figma-disconnect`

**Created**: July 5, 2026

**Status**: Approved

**Stakeholder Decisions** (inherits US-005/US-006, July 4–5, 2026):
- **Authentication**: JWT Bearer tokens; protected routes via `AuthGuard` / `RouteGuard` (CONFIRMED — US-001/US-003)
- **OQ-04 / A-02**: Resolved for MVP — user-provided Figma PAT; platform OAuth deferred (CONFIRMED — US-005)
- **US-005 vs US-006 vs US-007 boundary**: US-005 owns connect/update/delete credential APIs and Settings disconnect button; US-006 owns read-only status display across dashboard/settings/validations; **US-007 owns extended disconnect UX polish and validation-submit guardrails (AC2)** — does not re-build DELETE API or status components
- **US-008 boundary**: Full Figma URL submission and job creation remain US-008; US-007 AC2 is satisfied via client guards and a minimal `POST /validations` connection pre-check returning `FIGMA_NOT_CONNECTED` — not full validation pipeline

**Input**: User description: "As a Design Manager, I want to disconnect my Figma API credentials from the platform, so that I can revoke access when no longer needed."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Disconnect Credentials with Confirmation and Feedback (Priority: P1)

An authenticated Design Manager with an active Figma connection chooses to disconnect in Settings. The system requires explicit confirmation, revokes stored credentials, provides clear success feedback, and all status surfaces reflect disconnected state.

**Why this priority**: US-007 AC1 core value — secure token lifecycle and user control (BRD §8 Security). Baseline disconnect exists from US-005; this story adds deliberate-action UX and verifies end-to-end revocation.

**Independent Test**: Connect via Settings (or mock), click Disconnect, confirm in dialog, observe success feedback and disconnected status on dashboard, Settings panel, and validations banner without page reload.

**Acceptance Scenarios**:

1. **Given** I have an active Figma connection, **When** I click Disconnect in Settings, **Then** I see a confirmation step before credentials are revoked (US-007 UX polish; extends US-005 immediate disconnect).
2. **Given** I confirm disconnect, **When** the operation succeeds, **Then** my stored credentials are removed server-side and I see user-visible success feedback (US-007 AC1; US-005 DELETE — CONFIRMED implemented).
3. **Given** I confirm disconnect, **When** the operation succeeds, **Then** connection status shows disconnected on dashboard, Settings status panel, and validations banner via shared query cache (US-007 AC1; US-006 — CONFIRMED implemented).
4. **Given** disconnect fails (network or server error), **When** the error is returned, **Then** I see a meaningful error message and my connection remains active until a successful disconnect (GR-012).

**AC1 Baseline (SATISFIED — verification only, no re-build)**:

| AC1 Element | Status | Evidence |
|-------------|--------|----------|
| DELETE removes stored credentials | **SATISFIED** | `FigmaConnectionService.disconnect()` hard-deletes row (`apps/api/src/modules/figma/figma-connection.service.ts`); integration test `DELETE returns 204 and subsequent GET is disconnected` |
| Settings Disconnect button | **SATISFIED** | `FigmaConnectionForm.tsx` — Disconnect button calls `useFigmaConnection().disconnect` |
| Status shows disconnected after disconnect | **SATISFIED** | `useFigmaConnection` `onSuccess` sets cache `{ connected: false }`; US-006 `FigmaConnectionStatus` surfaces; E2E `connect then disconnect shows disconnected state` |

---

### User Story 2 — Block Validation Submit When Figma Not Connected (Priority: P1)

An authenticated user who has disconnected (or never connected) attempts to submit a validation. The system prevents the action and returns a meaningful error indicating Figma is not connected.

**Why this priority**: US-007 AC2 — prevents silent failures and aligns with `api-contract.md` `FIGMA_NOT_CONNECTED` error contract before US-008 full URL pipeline.

**Independent Test**: Disconnect (or start without connection), enter a Figma URL on dashboard (or trigger validations submit guard), attempt submit, verify `FIGMA_NOT_CONNECTED` user-facing message — no validation job created.

**Acceptance Scenarios**:

1. **Given** I have disconnected from Figma, **When** I attempt to submit a validation from the dashboard URL area, **Then** I receive a meaningful error indicating Figma is not connected (US-007 AC2, GR-012).
2. **Given** I have disconnected from Figma, **When** a client calls `POST /validations` with a valid request body, **Then** the API returns HTTP 400 with error code `FIGMA_NOT_CONNECTED` before any job-creation logic (US-007 AC2; `api-contract.md` PROPOSED).
3. **Given** I have an active Figma connection, **When** I attempt validation submit before US-008 is implemented, **Then** existing not-implemented behavior applies — US-007 does not deliver full URL validation (US-008 boundary).

---

### User Story 3 — Non-Active Connection Status Copy (Priority: P2)

When the API returns a non-active connection status (`expired` or `revoked` per database schema), status surfaces show appropriate guidance consistent with disconnected state.

**Why this priority**: OQ-06a deferred from US-006; US-007 polish closes ambiguity for users whose tokens expired or were revoked externally.

**Independent Test**: Mock or seed `GET /figma/connection` with `connected: false` and `status: expired` or `revoked`; verify status components show non-active guidance (not generic error).

**Acceptance Scenarios**:

1. **Given** my connection status is `expired`, **When** I view status surfaces, **Then** I see guidance that my Figma connection is no longer active with path to reconnect in Settings (OQ-06a).
2. **Given** my connection status is `revoked`, **When** I view status surfaces, **Then** I see guidance distinct from or clearly inclusive of disconnected messaging with reconnect CTA (OQ-06a).

---

### User Story 4 — Secure Disconnect Without Token Exposure (Priority: P1)

Disconnect operations and related logging never expose the user's Figma PAT.

**Why this priority**: BRD §8 Security; GR-033 — disconnect is a security-sensitive lifecycle event.

**Independent Test**: Execute disconnect flow; inspect UI, network responses, and verify no PAT in disconnect API responses or client-visible error messages.

**Acceptance Scenarios**:

1. **Given** I disconnect successfully, **When** I inspect API responses and UI, **Then** no personal access token value appears (GR-033).
2. **Given** disconnect is processed server-side, **When** the connection row is deleted, **Then** encrypted token material is removed from storage (CONFIRMED — `repository.deleteByUserId`).

---

### Edge Cases

- **Disconnect while connect in progress**: Disconnect button disabled during `isConnecting` / `isDisconnecting` — CONFIRMED `FigmaConnectionForm.tsx`; confirmation dialog must respect same disabled state.
- **Cancel confirmation dialog**: No API call; connection remains active.
- **Double-click Disconnect**: Confirmation dialog prevents duplicate DELETE; button shows loading state during mutation (GR-011).
- **DELETE on already-disconnected user**: API returns 204 idempotently — CONFIRMED integration test; UI shows appropriate message if user clicks disconnect when already disconnected (edge: button hidden when not connected).
- **Concurrent tabs**: Disconnect in one tab updates TanStack Query cache; other tabs reflect on refocus — CONFIRMED US-006 pattern (`refetchOnWindowFocus: true`).
- **POST /validations with connection but stub job logic**: Returns existing 501 Not Implemented — US-008/US-035 scope; connection guard runs first only when disconnected.
- **Dashboard URL field empty on submit**: Client validation error before connection check — distinct from `FIGMA_NOT_CONNECTED`.

## Requirements *(mandatory)*

### Functional Requirements

**AC1 baseline (SATISFIED — verify in acceptance matrix, no re-implementation)**

- **FR-001 (SATISFIED)**: System MUST remove stored Figma credentials on successful `DELETE /figma/connection` — **implemented US-005**; US-007 verifies via acceptance matrix only.
- **FR-002 (SATISFIED)**: System MUST show disconnected connection status after successful disconnect — **implemented US-005/US-006**; US-007 verifies cross-surface propagation via E2E only.

**Net-new disconnect UX polish**

- **FR-003**: System MUST present an explicit confirmation step before invoking disconnect when user clicks Disconnect in Settings (US-007 UX polish; GR-012 destructive action).
- **FR-004**: System MUST show user-visible success feedback after successful disconnect (US-007 UX polish).
- **FR-005**: System MUST show meaningful error messaging when disconnect fails, preserving active connection state (GR-012; extends existing `disconnectError` display).
- **FR-006**: System MUST disable disconnect confirmation and submit actions while disconnect mutation is in progress (GR-011).

**AC2 validation submit guardrails (net-new; US-008 boundary)**

- **FR-007**: System MUST prevent validation submit attempts when Figma is not connected and display a meaningful `FIGMA_NOT_CONNECTED` user message on the dashboard URL submit area (US-007 AC2, GR-012).
- **FR-008**: System MUST return HTTP 400 with error code `FIGMA_NOT_CONNECTED` from `POST /validations` when the authenticated user has no active Figma connection, before validation job creation (US-007 AC2; `api-contract.md` PROPOSED).
- **FR-009**: System MUST define `FIGMA_NOT_CONNECTED` in shared API error codes and map it to user-facing copy on the web client (GR-021).
- **FR-010**: System MUST NOT create validation jobs or parse Figma URLs in US-007 scope — connection guard only (US-008 boundary).

**Status copy and security**

- **FR-011**: System MUST display appropriate non-active guidance when `GET /figma/connection` returns `status` of `expired` or `revoked` with `connected: false` (OQ-06a; extends US-006).
- **FR-012**: System MUST NOT log or return Figma PAT values in disconnect flow responses or client error messages (GR-033).
- **FR-013**: Disconnect confirmation UI MUST satisfy WCAG AA — focus trap, keyboard dismiss, accessible dialog labels (GR-014).

**Testing and traceability**

- **FR-014**: System MUST include unit tests for disconnect confirmation, success feedback, and `FIGMA_NOT_CONNECTED` client message mapping (GR-040).
- **FR-015**: System MUST include integration test for `POST /validations` returning `FIGMA_NOT_CONNECTED` when disconnected (GR-041).
- **FR-016**: System MUST include E2E test for disconnect with confirmation and cross-surface disconnected state (GR-042, GR-043).
- **FR-017**: System MUST include E2E or unit test for validation submit guard when disconnected (GR-042, US-007 AC2).
- **FR-018**: System MUST document US-005/US-006/US-007/US-008 scope boundary in acceptance matrix (GR-043).

**Explicit out-of-scope enforcement**

- **FR-019**: System MUST NOT re-implement `DELETE /figma/connection`, token vault, `figma-connector`, or connect/update flows (US-005 COMPLETE).
- **FR-020**: System MUST NOT re-implement `FigmaConnectionStatus` status-only surfaces from scratch — extend copy/behavior only (US-006 COMPLETE).

### Key Entities

- **Figma Connection (write lifecycle)**: Server-side row per user with encrypted PAT, `connectionStatus`, `lastVerifiedAt`; deleted on disconnect (CONFIRMED — US-005).
- **Figma Connection Status (read model)**: Client metadata `{ connected, status, lastVerifiedAt }` — never includes token (CONFIRMED — US-005/US-006).
- **Validation Submit Guard**: Client and API pre-check that blocks submission when `connected !== true` with `FIGMA_NOT_CONNECTED` error (US-007 AC2; US-008 delivers full submit).

## Non-Functional Requirements

### Performance

- Disconnect confirmation and client guard checks MUST use existing TanStack Query cache — no additional status API calls on dashboard render (GR-050).

### Security

- Disconnect MUST hard-delete connection row including encrypted token blob (GR-032, GR-033) — CONFIRMED US-005; US-007 adds verification task.
- `POST /validations` connection guard MUST use same ownership-scoped connection lookup as Figma module (GR-031).

### Reliability

- Failed disconnect MUST NOT clear client cache optimistically — only `onSuccess` updates cache (CONFIRMED `useFigmaConnection` pattern).

### Accessibility

- Confirmation dialog MUST be keyboard-operable and announce success/error via `aria-live` where inline feedback is used (GR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: US-007 AC1 verifiable — disconnect removes credentials and all three status surfaces show disconnected (E2E + acceptance matrix).
- **SC-002**: US-007 AC2 verifiable — disconnected user receives `FIGMA_NOT_CONNECTED` message on submit attempt (unit + integration + E2E).
- **SC-003**: Zero PAT exposure in disconnect and submit-guard flows (GR-033).
- **SC-004**: Disconnect requires explicit confirmation — no accidental one-click revocation.
- **SC-005**: US-005/US-006/US-007/US-008 boundaries documented with no duplicate DELETE or status re-implementation.
- **SC-006**: OQ-04 remains resolved; no OAuth scope introduced.

## Confirmed Facts

- **CF-001**: US-005 IMPLEMENTED — `DELETE /v1/figma/connection` returns 204; `disconnect()` deletes row (`figma-connection.service.ts`).
- **CF-002**: US-006 IMPLEMENTED — `FigmaConnectionStatus` on dashboard, Settings panel, validations banner; GR-013 disconnected guidance.
- **CF-003**: `useFigmaConnection` disconnect mutation clears query cache on success (`useFigmaConnection.ts`).
- **CF-004**: E2E `connect then disconnect shows disconnected state` exists (`figma-connection.spec.ts`).
- **CF-005**: `POST /validations` exists as stub returning 501 Not Implemented (`validation.controller.ts`).
- **CF-006**: Dashboard URL submit area exists but input and button are disabled (`DashboardHome.tsx`) — US-007 enables guarded submit attempt for AC2.
- **CF-007**: `FIGMA_NOT_CONNECTED` documented in `api-contract.md` but **not yet** in `packages/shared-types/src/api-errors.ts`.
- **CF-008**: No toast/dialog library in web app yet — confirmation implemented with accessible native dialog pattern or lightweight modal component (codebase inspection).
- **CF-009**: CI/E2E uses `FIGMA_CONNECTOR_MOCK=true` (CONFIRMED — US-005 pattern).

## Assumptions

- **NA-001**: Disconnect confirmation uses an accessible in-app dialog component — no new npm toast library required unless project already has one [ASSUMPTION: non-blocking].
- **NA-002**: Success feedback may be inline status message or brief non-blocking announcement — not a persistent toast requirement [ASSUMPTION: non-blocking].
- **NA-003**: `expired`/`revoked` statuses may be mocked in tests until API returns them in production paths — GET currently returns `connected: false, status: null` when no row [ASSUMPTION: non-blocking — OQ-06a copy still added for forward compatibility].
- **NA-004**: Dashboard submit guard is client-side for US-007; API guard on POST is minimal backend slice shared with future US-008 [ASSUMPTION: non-blocking].
- **NA-005**: Validations page remains placeholder for URL submit — AC2 primary surface is dashboard URL area [ASSUMPTION: non-blocking].

## Dependencies

- **US-005** (Connect Figma API Credentials) — **COMPLETE**: DELETE API, Settings form, token vault.
- **US-006** (View Figma Connection Status) — **COMPLETE**: read-only status surfaces, cache propagation.
- **US-003** (Session Protection) — **IMPLEMENTED**: auth on all endpoints.
- **US-008** (Submit Figma URL) — **FUTURE**: full URL validation and job creation; US-007 delivers connection guard only.

## Out of Scope

- **US-005**: Connect/update credential APIs, token vault implementation, `figma-connector` verification logic.
- **US-006**: Building status components from scratch — only copy extensions for OQ-06a.
- **US-008**: Full Figma URL parsing, file/node ID extraction, validation job queue (US-035).
- **US-009**: Frame selection UX.
- Platform-managed Figma OAuth (OQ-04 deferred).
- Disconnect action on status-only surfaces (dashboard card, validations banner) — remains Settings-only per US-006 FR-012.
- Audit log UI for disconnect events [PROPOSED future — not in backlog AC].

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-04 | Figma token model: PAT vs OAuth? | **Resolved (MVP)** | Inherited from US-005 — do not reopen |
| OQ-06a | Distinct copy for `expired` vs `revoked` vs disconnected? | **Resolved for US-007** | Add distinct copy constants; treat both as non-active with reconnect CTA |
| OQ-07d | Should validations page also expose submit attempt for AC2? | **Open (non-blocking)** | Dashboard URL guard is primary; validations banner guidance already satisfies informational AC2 partial path |

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001 | US-007 AC1 | US-005 `figma-connection.service.ts`; integration test |
| FR-002 | US-007 AC1 | US-006 `FigmaConnectionStatus`; E2E figma-connection.spec.ts |
| FR-003 | US-007 UX polish | Stakeholder scope; destructive action best practice |
| FR-004 | US-007 UX polish | Stakeholder scope |
| FR-005 | GR-012 | Constitution; existing `disconnectError` |
| FR-006 | GR-011 | Constitution; `FigmaConnectionForm` disabled states |
| FR-007 | US-007 AC2, GR-012 | Backlog AC2; `DashboardHome.tsx` |
| FR-008 | US-007 AC2 | `api-contract.md` § POST /validations errors |
| FR-009 | GR-021 | `api-contract.md`; `api-errors.ts` gap CF-007 |
| FR-010 | US-008 boundary | Stakeholder direction |
| FR-011 | OQ-06a | US-006 deferred; `database-schema.md` PROPOSED |
| FR-012 | GR-033 | BRD §8; US-005 secure logging audit |
| FR-013 | GR-014 | Constitution |
| FR-014 | GR-040 | Constitution |
| FR-015 | GR-041 | Constitution |
| FR-016 | GR-042, GR-043 | Backlog AC1 |
| FR-017 | GR-042, US-007 AC2 | Backlog AC2 |
| FR-018 | GR-043 | US-005 acceptance-matrix pattern |
| FR-019 | US-005 boundary | Stakeholder critical boundary |
| FR-020 | US-006 boundary | Stakeholder critical boundary |

### Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-007 — Disconnect Figma Connection (`docs/backlog/user-stories.md`) |
| BRD | §8 Security — secure API token management |
| Governance | GR-011, GR-012, GR-014, GR-021, GR-033, GR-040–GR-043 |
| Architecture | `api-contract.md` § DELETE /figma/connection, § POST /validations `FIGMA_NOT_CONNECTED` |
| Prior features | `specs/figma-connection/` (US-005); `specs/figma-connection-status/` (US-006) |
| Codebase baseline | `FigmaConnectionForm.tsx`, `useFigmaConnection.ts`, `figma-connection.service.ts`, `DashboardHome.tsx`, `validation.controller.ts` |

**Downstream note:** US-008 should consume `FIGMA_NOT_CONNECTED` API guard and client message mapping established by US-007. US-007 does not block on US-008.
