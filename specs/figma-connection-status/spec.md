# Feature Specification: View Figma Connection Status

**Feature Branch**: `006-figma-connection-status`

**Created**: July 5, 2026

**Status**: Approved

**Stakeholder Decisions** (inherits US-005, July 4–5, 2026):
- **Authentication**: JWT Bearer tokens; protected routes via `AuthGuard` / `RouteGuard` (CONFIRMED — US-001/US-003)
- **OQ-04 / A-02**: Resolved for MVP — user-provided Figma PAT; platform OAuth deferred (CONFIRMED — US-005)
- **US-005 vs US-006 boundary**: US-005 owns connect/update/delete credential flows and minimal GET for connect-form feedback; US-006 owns persistent status display, GR-013 empty-state guidance, and dedicated status UX components across dashboard, settings, and validations entry points
- **US-007 boundary**: Disconnect action remains in US-005 Settings form; US-006 shows read-only disconnected state and guidance only — no new disconnect UX (US-007 P2 polish deferred)
- **US-008 boundary**: URL submission not in scope; US-006 enables user confidence before validation but does not implement submit flows

**Input**: User description: "As a UI Designer, I want to see whether my Figma connection is active, so that I know if I can submit designs for validation."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - View Active Connection Status (Priority: P1)

An authenticated UI Designer with an active Figma connection views connection status on the platform. The UI clearly indicates the connection is active and shows when it was last verified.

**Why this priority**: US-006 AC1 is the primary value — users must know their Figma integration is ready before attempting validation (BRD §7.2).

**Independent Test**: Can be fully tested by seeding or connecting an active Figma connection (or mock), navigating to dashboard/settings/validations entry points, and verifying "active/connected" state with a human-readable `lastVerifiedAt` timestamp and no token value.

**Acceptance Scenarios**:

1. **Given** I have an active Figma connection, **When** I view my connection status on the dashboard, **Then** I see that the connection is active with the last verified timestamp (US-006 AC1).
2. **Given** I have an active Figma connection, **When** I view connection status in Settings, **Then** I see persistent status indicating active connection with `lastVerifiedAt` distinct from the connect-form success banner alone (US-006 AC1; US-005 vs US-006 boundary).
3. **Given** I have an active Figma connection, **When** I view the validations entry point, **Then** I see that Figma is connected and ready (or equivalent affirmative status) with last verified time where status is shown (US-006 AC1; enables US-008 confidence).
4. **Given** connection status is loading, **When** status is fetched via `GET /figma/connection`, **Then** I see a loading state until data resolves (GR-011).

---

### User Story 2 - Disconnected Empty State with Guidance (Priority: P1)

An authenticated UI Designer without a configured Figma connection views connection status. The UI provides clear guidance to connect before validating designs, per GR-013 empty-state requirements.

**Why this priority**: US-006 AC2 and GR-013 require user guidance when no connection exists — reduces failed validation attempts and confusion.

**Independent Test**: Can be fully tested by ensuring no Figma connection exists for the user, visiting status surfaces, and verifying disconnected state with actionable guidance (link or CTA to Settings) and no token field pre-filled or displayed.

**Acceptance Scenarios**:

1. **Given** I have no Figma connection configured, **When** I view connection status on the dashboard, **Then** I see guidance to connect before validating designs with a clear path to Settings (US-006 AC2, GR-013).
2. **Given** I have no Figma connection configured, **When** I view the validations page, **Then** I see empty-state guidance explaining that a Figma connection is required before submitting designs (US-006 AC2, GR-013).
3. **Given** I have no Figma connection configured, **When** I view Settings, **Then** I see persistent disconnected status guidance in addition to the connect form (US-006 AC2; beyond US-005 minimal form feedback).
4. **Given** I previously disconnected my Figma connection (via US-005 Settings form), **When** I view connection status, **Then** I see disconnected state and connect guidance — read-only status reflecting disconnect without implementing US-007 extended disconnect UX (US-005 boundary).

---

### User Story 3 - Token Never Shown in Status Display (Priority: P1)

Whenever connection status is displayed anywhere in the platform, the user's actual Figma token value is never visible in the UI, network-visible client state, or status copy.

**Why this priority**: US-006 AC3 and GR-033 require that secrets never appear in user-facing surfaces — status UX must not regress US-005 security guarantees.

**Independent Test**: Can be fully tested by connecting credentials, inspecting all status components (dashboard card, settings status panel, validations banner), and confirming no PAT substring, masked token preview, or `personalAccessToken` appears in DOM text, aria labels, or client-exposed query cache beyond metadata fields.

**Acceptance Scenarios**:

1. **Given** I view connection status on any entry point, **When** the status is displayed, **Then** my actual token value is never shown (US-006 AC3, GR-033).
2. **Given** the client holds connection data from `GET /figma/connection`, **When** status components render, **Then** only `connected`, `status`, and `lastVerifiedAt` metadata are used — never a token field (`api-contract.md` PROPOSED).
3. **Given** I am on the Settings page, **When** I view the dedicated status component, **Then** the PAT input field remains separate and type=password; status display does not echo submitted token values (GR-033).

---

### User Story 4 - Consistent Status Across Entry Points (Priority: P2)

Connection status is presented consistently across dashboard, settings, and validations using a shared status presentation pattern so users receive the same signal regardless of where they check readiness.

**Why this priority**: Reduces cognitive load and prevents contradictory states between pages; supports GR-003 reuse before creation.

**Independent Test**: Can be fully tested by toggling connected/disconnected states (via connect/disconnect in Settings or test mocks) and verifying all three entry points reflect the same logical state after query cache updates.

**Acceptance Scenarios**:

1. **Given** a shared status component or hook drives all surfaces, **When** connection state changes after connect or disconnect in Settings, **Then** dashboard and validations status update without requiring a full page reload (TanStack Query cache — CONFIRMED `useFigmaConnection` pattern).
2. **Given** I view status on mobile, tablet, and desktop layouts, **When** content renders, **Then** status remains readable and actionable (GR-010).
3. **Given** status fetch fails, **When** an error occurs loading connection metadata, **Then** I see a meaningful error message with retry or navigation guidance (GR-012).

---

### Edge Cases

- **Unauthenticated access**: Protected routes redirect to login; status components are not reachable without session (GR-030; CONFIRMED — US-003).
- **API returns `connected: false` with null `lastVerifiedAt`**: UI shows disconnected empty state with GR-013 guidance — not an error.
- **Stale `lastVerifiedAt` after failed PAT rotation**: Status reflects last known server state from GET; connect form errors handled by US-005 — status component does not infer failure from absence of recent verification unless API indicates non-active status [ASSUMPTION: non-blocking].
- **Concurrent tabs**: Connect/disconnect in one tab updates TanStack Query cache; other tabs reflect state on refocus or stale-time refetch [ASSUMPTION: non-blocking].
- **Loading vs fetching**: Initial page load shows loading skeleton; background refetch may be subtle per GR-011 without layout shift [ASSUMPTION: non-blocking].
- **Expired/revoked connection status value**: If API returns `status` other than `active` (e.g., `expired`, `revoked` per `database-schema.md` PROPOSED), UI shows non-active guidance — exact copy for each status [NEEDS CLARIFICATION: only `active` and disconnected evidenced for MVP UI copy].

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display Figma connection status to authenticated users on the dashboard (US-006 AC1/AC2; BRD §7.2).
- **FR-002**: System MUST display persistent Figma connection status in Settings beyond the connect-form success banner alone (US-006 vs US-005 boundary).
- **FR-003**: System MUST display Figma connection status guidance on the validations entry point page (US-006 AC2; GR-013).
- **FR-004**: System MUST show active connection state with human-readable `lastVerifiedAt` when `connected: true` and `status: active` (US-006 AC1; `api-contract.md` PROPOSED).
- **FR-005**: System MUST show disconnected empty-state guidance with actionable path to connect (e.g., link to Settings) when `connected: false` (US-006 AC2, GR-013).
- **FR-006**: System MUST NOT display the user's Figma PAT or any secret token value in status UI, labels, or status copy (US-006 AC3, GR-033).
- **FR-007**: System MUST consume existing `GET /figma/connection` metadata (`connected`, `status`, `lastVerifiedAt`) — no new connection API endpoints (US-005 boundary; `api-contract.md`).
- **FR-008**: System MUST provide loading states while connection status is being fetched (GR-011).
- **FR-009**: System MUST provide meaningful error messaging when connection status fetch fails (GR-012).
- **FR-010**: System MUST use a reusable status presentation component shared across entry points where practical (GR-003).
- **FR-011**: System MUST keep connection status display logic out of raw page components — use hooks and presentational components (GR-001).
- **FR-012**: System MUST reflect disconnected state read-only after US-005 disconnect — without adding new disconnect actions in status-only surfaces (US-007 deferred).
- **FR-013**: System MUST invalidate or update shared connection query cache when US-005 connect/disconnect mutations succeed so all entry points stay consistent (CONFIRMED — `useFigmaConnection` `onSuccess` handlers).
- **FR-014**: System MUST satisfy WCAG AA for status indicators — semantic status roles, visible focus on links/CTAs, sufficient color contrast (GR-014).
- **FR-015**: System MUST support responsive layouts for all status surfaces (GR-010).
- **FR-016**: System MUST include unit tests for status component rendering for connected, disconnected, loading, and error states (GR-040).
- **FR-017**: System MUST include E2E tests for viewing active status and disconnected guidance journeys (GR-042, GR-043).
- **FR-018**: System MUST document US-005 vs US-006 scope boundary in an acceptance matrix (SC-007).
- **FR-019**: System MUST NOT re-implement connect, update, delete credential APIs, token vault, or `packages/figma-connector` (US-005 out of scope for US-006).
- **FR-020**: System MUST NOT implement Figma URL submission or validation job creation (US-008 out of scope).

### Key Entities

- **Figma Connection Status (read model)**: Client-visible metadata from `GET /figma/connection` — `connected` (boolean), `status` (`active` | null | other), `lastVerifiedAt` (ISO timestamp | null); never includes token (CONFIRMED — US-005 implementation; `api-contract.md` PROPOSED).
- **Status Entry Points**: Dashboard (`FigmaStatusCard` or successor), Settings (persistent status panel alongside `FigmaConnectionForm`), Validations page (status banner or empty-state block) — CONFIRMED baseline paths in codebase.
- **Authenticated User**: JWT-scoped viewer; status always reflects own connection only (GR-031; US-004/US-005).

## Non-Functional Requirements

### Performance

- Status surfaces SHOULD render from cached TanStack Query data when available to avoid redundant perceived loading (GR-050).
- `GET /figma/connection` is server-side metadata only — no Figma API round-trip on status page load (CONFIRMED — US-005 GET behavior).

### Security

- Status components MUST NOT log or render PAT values (GR-033).
- Status fetch MUST require authentication — unauthenticated clients receive 401 from API (GR-030).

### Reliability

- Transient status fetch failures SHOULD allow retry without clearing user session (distinct from 401 auth failure — CONFIRMED `api.ts` pattern).

### Accessibility

- Loading states MUST be announced to assistive technology (`aria-live` polite) (GR-011, GR-014).
- Disconnected guidance MUST include clear link text (not "click here") (GR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: US-006 acceptance criteria verifiable by automated unit and E2E tests (GR-043).
- **SC-002**: Authenticated user with active connection sees active status and `lastVerifiedAt` on dashboard without token exposure.
- **SC-003**: Authenticated user without connection sees GR-013 guidance on dashboard and validations entry points with path to Settings.
- **SC-004**: Zero token exposure in status UI across connected/disconnected test matrix (GR-033).
- **SC-005**: All three entry points (dashboard, settings, validations) show consistent logical connection state after connect/disconnect in Settings.
- **SC-006**: US-005 vs US-006 scope boundary documented and reflected in requirements — no API or vault re-implementation (SC-007).
- **SC-007**: OQ-04 remains resolved; no reopening of PAT vs OAuth decision.

## Confirmed Facts

- **CF-001**: US-005 is IMPLEMENTED — `GET`/`PUT`/`DELETE /v1/figma/connection`, token vault, `packages/figma-connector` (stakeholder direction; `specs/figma-connection/`).
- **CF-002**: `GET /figma/connection` returns `{ connected, status, lastVerifiedAt }` without token (CONFIRMED — `api-contract.md`; US-005 FR-010/FR-014).
- **CF-003**: `useFigmaConnection` TanStack Query hook exists at `apps/web/hooks/useFigmaConnection.ts` with query key `['figma', 'connection']` (codebase inspection).
- **CF-004**: `FigmaStatusCard` exists at `apps/web/components/dashboard/FigmaStatusCard.tsx` — partial dashboard status with connected/disconnected states and Settings link (codebase inspection; may need enhancement for full AC).
- **CF-005**: `FigmaConnectionForm` in Settings provides connect/disconnect and minimal connected banner — US-005 scope (codebase inspection).
- **CF-006**: `ValidationsContent` is a placeholder without connection status — gap for US-006 (codebase inspection).
- **CF-007**: `DashboardHome` embeds `FigmaStatusCard` (codebase inspection).
- **CF-008**: Protected app shell via `AppShell.tsx` / `ProtectedAppLayout.tsx` with sidebar navigation (CONFIRMED — US-003).
- **CF-009**: CI/E2E uses `FIGMA_CONNECTOR_MOCK=true` for Figma API mocking (CONFIRMED — US-005 plan PA-010 pattern).

## Assumptions

- **NA-001**: Existing `FigmaStatusCard` is the dashboard baseline to enhance rather than replace wholesale — shared inner status UI extracted to reusable component [ASSUMPTION: non-blocking — GR-003].
- **NA-002**: MVP status copy covers `active` connected and generic disconnected states; granular copy for `expired`/`revoked` status values is minimal unless API returns them [ASSUMPTION: non-blocking].
- **NA-003**: Validations page shows status banner above placeholder content — does not enable URL submit (US-008) [ASSUMPTION: blocking — explicit scope boundary].
- **NA-004**: Settings persistent status panel sits above or beside `FigmaConnectionForm` without duplicating disconnect button in status-only panel [ASSUMPTION: non-blocking — US-007 deferred].
- **NA-005**: No backend API changes required for US-006 — frontend consumes existing GET [ASSUMPTION: blocking — US-005 complete].
- **NA-006**: Timestamp display uses locale-aware formatting via `toLocaleString()` or shared date helper consistent with `FigmaConnectionForm` [ASSUMPTION: non-blocking].

## Dependencies

- **US-005** (Connect Figma API Credentials) — **COMPLETE**: provides `GET /figma/connection`, `useFigmaConnection`, Settings connect form.
- **US-003** (Session Protection) — **IMPLEMENTED**: protected routes and auth.
- **US-004** (Role-Based Resource Access) — **IMPLEMENTED**: user-scoped connection ownership.

## Out of Scope

- **US-005**: Connect/update/delete credential APIs, token vault, `FigmaConnector` verification, Settings PAT form logic.
- **US-007** (P2): Extended disconnect UX polish beyond read-only disconnected status display.
- **US-008**: Figma URL submission and validation job creation.
- **US-009**: Frame selection UX.
- New or modified backend endpoints for connection status.
- Platform-managed Figma OAuth (OQ-04 deferred).
- Sidebar badge or global app chrome status indicator unless explicitly added in implementation plan [PROPOSED optional polish — not required by backlog AC].

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-04 | Figma token model: PAT vs OAuth? | **Resolved (MVP)** | Inherited from US-005 — user-provided PAT; do not reopen |
| OQ-06a | Distinct UI copy for `status: expired` vs `status: revoked` vs disconnected? | **Open (non-blocking)** | MVP may treat all non-active as disconnected guidance; enhance if API returns distinct statuses |

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001 | US-006 AC1/AC2, BRD §7.2 | Backlog; `DashboardHome.tsx` |
| FR-002 | US-005 vs US-006 boundary | US-005 spec NA-005; stakeholder scope |
| FR-003 | US-006 AC2, GR-013 | Backlog; `ValidationsContent.tsx` gap |
| FR-004 | US-006 AC1 | Backlog AC1; `api-contract.md` GET response |
| FR-005 | US-006 AC2, GR-013 | Backlog AC2; constitution GR-013 |
| FR-006 | US-006 AC3, GR-033 | Backlog AC3; `api-contract.md` |
| FR-007 | US-005 boundary | US-005 FR-014; CF-001 |
| FR-008 | GR-011 | Constitution; `FigmaStatusCard` loading pattern |
| FR-009 | GR-012 | Constitution |
| FR-010 | GR-003 | Constitution |
| FR-011 | GR-001 | Constitution |
| FR-012 | US-007 deferred | Stakeholder scope boundary |
| FR-013 | CF-003 | `useFigmaConnection.ts` cache updates |
| FR-014 | GR-014 | Constitution |
| FR-015 | GR-010 | Constitution |
| FR-016 | GR-040 | Constitution |
| FR-017 | GR-042, GR-043 | Constitution; backlog AC |
| FR-018 | SC-006/SC-007 | US-005 acceptance-matrix pattern |
| FR-019 | US-005 scope | Stakeholder critical boundary |
| FR-020 | US-008 scope | Stakeholder direction |

### Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-006 — View Figma Connection Status (`docs/backlog/user-stories.md`) |
| BRD | §7.2 Figma Integration |
| Governance | GR-001, GR-003, GR-010–GR-014, GR-033, GR-040, GR-042, GR-043 |
| Architecture | `api-contract.md` § GET /figma/connection; `database-schema.md` § figma_connections |
| Prior features | US-005 `specs/figma-connection/`; US-003 session protection; US-004 ownership |
| Codebase baseline | `FigmaStatusCard.tsx`, `useFigmaConnection.ts`, `FigmaConnectionForm.tsx`, `ValidationsContent.tsx` |

**Downstream note:** US-008 (submit Figma URL) depends on users understanding connection readiness established by US-006. US-006 does not block on US-008 implementation.
