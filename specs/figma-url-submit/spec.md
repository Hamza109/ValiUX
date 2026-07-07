# Feature Specification: Submit Figma URL for Validation

**Feature Branch**: `008-figma-url-submit`

**Created**: July 5, 2026

**Status**: Approved

**Stakeholder Decisions** (July 5, 2026):
- **Authentication**: JWT Bearer tokens; protected routes via `AuthGuard` / `RolesGuard` (CONFIRMED — US-001/US-003)
- **OQ-04 / A-02**: Resolved for MVP — user-provided Figma PAT; platform OAuth deferred (CONFIRMED — US-005)
- **US-007 guard reuse**: `FIGMA_NOT_CONNECTED` client and API guards are **COMPLETE** — US-008 extends `POST /validations` with request body and job creation; do not duplicate connection guard logic
- **File-only URL decision (US-008 vs US-009)**: URLs that parse to a valid `fileId` but **lack `node-id`** MUST be **rejected at submit** with HTTP 400 error code `FIGMA_FRAME_REQUIRED` and user-facing guidance to paste a frame URL or await frame selection (US-009). Parsing capability for file-only URLs is implemented in the connector for testability and US-009 reuse, but **job creation requires `nodeId`**
- **US-008 vs US-009 vs US-035 boundary**: US-008 delivers URL parse, validate, optional Figma file accessibility check, and **queued job row + 202 response** only. US-009 delivers frame picker for file-only URLs. US-035 delivers full async extraction → rules → AI pipeline
- **Async worker**: Job is persisted with `status: queued`; no background worker or stage progression in US-008 scope (US-035)

**Input**: User description: "As a Product Manager, I want to paste a Figma file or frame URL to start validation, so that I can evaluate a specific design without manual review."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Submit Frame URL and Queue Validation Job (Priority: P1)

An authenticated Product Manager with an active Figma connection pastes a valid Figma **frame URL** (design/file URL including `node-id`) on the dashboard and submits. The system validates the URL, extracts file and node identifiers, optionally verifies Figma API access, creates a validation job in `queued` status, and returns acceptance feedback with job identifiers.

**Why this priority**: Core MVP entry point for the validation workflow (BRD §6 step 2–3, §7.2). Replaces US-007 "coming soon" placeholder on dashboard.

**Independent Test**: Connect Figma (or mock), paste `https://www.figma.com/design/{fileKey}/Example?node-id=1-2`, submit, receive 202 with `jobId`, `figmaFileId`, `figmaNodeId`, and success UI feedback; job appears in `GET /validations` list.

**Acceptance Scenarios**:

1. **Given** I am authenticated with an active Figma connection, **When** I paste a valid Figma design URL containing a file ID and `node-id`, **Then** the system accepts the URL, extracts file ID and node ID, and creates a queued validation job (US-008 AC1+AC2; BRD §7.2).
2. **Given** I submit a valid frame URL, **When** the job is created successfully, **Then** I receive HTTP 202 Accepted with `jobId`, `status: queued`, `figmaFileId`, `figmaNodeId`, and `pollUrl` per `api-contract.md` (PROPOSED async).
3. **Given** I submit a valid frame URL, **When** the job is created, **Then** the dashboard shows user-visible success feedback (job queued) and clears or retains URL per UX convention — not a silent success (GR-012).
4. **Given** job creation succeeds, **When** I view my validation list, **Then** the new job appears with `queued` status and stored `figmaUrl` (CONFIRMED — `validation_jobs` table exists).

---

### User Story 2 — Reject Invalid or Non-Figma URLs (Priority: P1)

An authenticated user submits a malformed, non-HTTPS, or non-Figma URL. The system rejects the submission with a meaningful validation error without creating a job.

**Why this priority**: US-008 AC3; prevents garbage input and protects downstream pipeline (GR-012, GR-020).

**Independent Test**: Submit `https://example.com`, empty string, or malformed URL; verify HTTP 400 `INVALID_FIGMA_URL` and inline dashboard error — no job row created.

**Acceptance Scenarios**:

1. **Given** I paste an invalid or non-Figma URL, **When** I submit, **Then** I receive a meaningful validation error message (US-008 AC3; GR-012, GR-020).
2. **Given** I submit a URL that is not HTTPS, **When** validation runs, **Then** the system returns `INVALID_FIGMA_URL` (GR-020; `api-contract.md`).
3. **Given** I submit an empty URL on the dashboard, **When** I click Validate, **Then** client-side validation shows an error before API call (CONFIRMED — existing empty-URL check in `DashboardHome.tsx`).
4. **Given** I submit a URL that does not match supported Figma design/file URL patterns, **When** the API processes the request, **Then** the system returns `INVALID_FIGMA_URL` with actionable copy (BRD §7.2).

---

### User Story 3 — Reject File-Only URLs Without Frame (Priority: P1)

An authenticated user submits a valid Figma **file URL** without a `node-id` query parameter. The system parses the file ID but rejects job creation with guidance that frame selection is required (US-009 scope).

**Why this priority**: Clean boundary between US-008 (frame URL → job) and US-009 (file URL → frame picker); prevents ambiguous queued jobs without target frame.

**Independent Test**: Submit file-only URL `https://www.figma.com/design/{fileKey}/MyFile` (no `node-id`); verify HTTP 400 `FIGMA_FRAME_REQUIRED`, no job created, dashboard shows guidance message.

**Acceptance Scenarios**:

1. **Given** I paste a valid Figma file URL without `node-id`, **When** I submit, **Then** the system extracts the file ID but rejects submission with `FIGMA_FRAME_REQUIRED` and guidance to paste a frame URL or use frame selection when available (US-009 boundary; A-08).
2. **Given** a file-only URL is rejected, **When** the error is returned, **Then** no validation job row is created (US-008 scope enforcement).

---

### User Story 4 — Handle Figma API Authentication Failure (Priority: P1)

During URL processing, the system verifies file accessibility using the user's stored PAT. If Figma returns an authentication failure, the user receives a meaningful auth error — not a generic failure.

**Why this priority**: US-008 AC4; BRD §7.2 requires graceful auth failure handling.

**Independent Test**: Connect with invalid/expired PAT (or mock 403 from Figma), submit valid frame URL, verify HTTP 401 `FIGMA_AUTH_FAILED` and user-facing reconnect guidance.

**Acceptance Scenarios**:

1. **Given** Figma API authentication fails during URL processing, **When** the failure is detected, **Then** I receive a meaningful error message about authentication failure (US-008 AC4; BRD §7.2).
2. **Given** Figma returns file not found for the parsed file ID, **When** accessibility check runs, **Then** the system returns HTTP 404 `FIGMA_FILE_NOT_FOUND` per `api-contract.md` (BRD §7.2).
3. **Given** Figma API is unavailable, **When** accessibility check fails with upstream error, **Then** the system returns HTTP 502 `FIGMA_API_ERROR` (BRD §8 Reliability).

---

### User Story 5 — Block Submit When Figma Not Connected (Priority: P1)

An authenticated user without an active Figma connection attempts to submit a URL. Existing US-007 guards apply unchanged.

**Why this priority**: Dependency on US-007; must not regress AC2 guardrails.

**Independent Test**: Disconnect Figma, submit URL, verify client `FIGMA_NOT_CONNECTED` message and API 400 — no job created.

**Acceptance Scenarios**:

1. **Given** I have no active Figma connection, **When** I attempt to submit a validation URL, **Then** I receive `FIGMA_NOT_CONNECTED` via existing client guard and/or API guard (US-007 COMPLETE — verify only).
2. **Given** I have an active connection, **When** I submit, **Then** US-007 `501 Not Implemented` stub is **replaced** by US-008 job creation flow (US-008 replaces coming-soon path).

---

### Edge Cases

- **Supported URL variants**: `figma.com/design/{fileKey}/...`, `figma.com/file/{fileKey}/...`, branch URLs `figma.com/design/{branchKey}/...` where branch key is used as file key per Figma conventions — parser MUST handle; FigJam/board URLs are unsupported → `INVALID_FIGMA_URL`.
- **Node ID encoding**: URL query `node-id=1-2` MUST normalize to API format `1:2` for storage and response (CONFIRMED — Figma convention).
- **Duplicate submit**: Same user submits identical URL twice → two distinct queued jobs (idempotency header is PROPOSED future — not US-008 unless trivial).
- **Whitespace-trimmed URL**: Leading/trailing whitespace trimmed before parse (GR-020).
- **Connection guard order**: Connection check runs before URL parse and before Figma API call (reuse US-007 ordering).
- **Mock connector in CI/E2E**: `FIGMA_CONNECTOR_MOCK=true` bypasses live Figma API for parse and file-check paths (CONFIRMED — US-005 pattern).
- **Job remains queued**: No worker picks up job in US-008 — `GET /validations/:id` may remain 501 stub until US-035/US-036 (documented out of scope).
- **Very long URL**: Reject if exceeds reasonable length (e.g. >2048 chars) with `INVALID_FIGMA_URL`.

## Requirements *(mandatory)*

### Functional Requirements

**URL parsing (connector abstraction — ADR-002)**

- **FR-001**: System MUST parse supported Figma design/file HTTPS URLs and extract `fileId` via `packages/figma-connector` (or shared util exported from connector package) per ADR-002 and BRD §12 (US-008 AC1).
- **FR-002**: System MUST extract `nodeId` from URLs containing `node-id` query parameter and normalize hyphen form to colon form for API/storage (US-008 AC2; BRD §7.2).
- **FR-003**: System MUST expose parse results as `{ fileId, nodeId: string | null, rawUrl }` without performing network I/O in the parse function itself (ADR-002 separation).
- **FR-004**: System MUST reject URLs that do not match supported Figma patterns with parse failure distinguishable from network errors (GR-020).

**Submit validation and job creation**

- **FR-005**: System MUST accept `POST /validations` request body `{ figmaUrl: string }` with server-side DTO validation (GR-020; `api-contract.md`).
- **FR-006**: System MUST reuse existing `FIGMA_NOT_CONNECTED` guard from US-007 before URL processing — no duplicate guard implementation (US-007 COMPLETE).
- **FR-007**: System MUST reject file-only URLs (valid `fileId`, `nodeId` null) with HTTP 400 error code `FIGMA_FRAME_REQUIRED` and user-facing guidance; MUST NOT create a validation job (US-009 boundary; stakeholder decision).
- **FR-008**: System MUST reject invalid/non-Figma URLs with HTTP 400 error code `INVALID_FIGMA_URL` and meaningful message (US-008 AC3; GR-012, GR-020).
- **FR-009**: System MUST create a `validation_jobs` row with `status: queued`, `figma_file_id`, `figma_node_id`, `figma_url`, and `user_id` when a valid frame URL passes all checks (BRD §6 step 3; `database-schema.md`).
- **FR-010**: System MUST return HTTP 202 Accepted with `{ jobId, status: 'queued', figmaFileId, figmaNodeId, pollUrl }` on successful job creation (`api-contract.md` PROPOSED).

**Figma API verification (AC4)**

- **FR-011**: System MUST verify the parsed file is accessible via Figma API using the user's stored PAT before job creation (BRD §7.2; optional minimal GET file metadata — not full extraction).
- **FR-012**: System MUST return HTTP 401 with error code `FIGMA_AUTH_FAILED` when Figma API indicates authentication failure during file verification (US-008 AC4; BRD §7.2).
- **FR-013**: System MUST return HTTP 404 with error code `FIGMA_FILE_NOT_FOUND` when Figma reports the file does not exist or is inaccessible to the token (BRD §7.2).
- **FR-014**: System MUST return HTTP 502 with error code `FIGMA_API_ERROR` for upstream Figma failures not classified as auth or not-found (BRD §8).

**Shared types and API contract**

- **FR-015**: System MUST add `INVALID_FIGMA_URL` and `FIGMA_FRAME_REQUIRED` to `packages/shared-types` API error codes if not present (GR-021; `api-contract.md`).
- **FR-016**: System MUST add request/response TypeScript types for create-validation payload and 202 response in `packages/shared-types` (GR-021).

**Frontend dashboard integration**

- **FR-017**: System MUST wire dashboard URL submit to `POST /validations` via Axios service and TanStack Query mutation — not inline fetch in component (GR-001; project conventions).
- **FR-018**: System MUST replace US-007 "coming soon" success path with real submit flow showing loading state during mutation (GR-011).
- **FR-019**: System MUST map API error codes (`INVALID_FIGMA_URL`, `FIGMA_FRAME_REQUIRED`, `FIGMA_AUTH_FAILED`, `FIGMA_FILE_NOT_FOUND`, `FIGMA_API_ERROR`, `FIGMA_NOT_CONNECTED`) to user-facing messages on dashboard submit area (GR-012, GR-021).
- **FR-020**: System MUST invalidate or refetch validation job list query on successful job creation so dashboard/list reflects new job (GR-001).

**Mock and testing**

- **FR-021**: System MUST support `MockFigmaConnector` (or mock parse/verify helpers) for CI/E2E when `FIGMA_CONNECTOR_MOCK=true` (CONFIRMED — US-005 pattern).
- **FR-022**: System MUST include unit tests for URL parser covering design, file, branch, node-id, and invalid URLs (GR-040).
- **FR-023**: System MUST include integration tests for `POST /validations` happy path (202 queued), invalid URL, file-only URL, not connected, and auth failure paths (GR-041).
- **FR-024**: System MUST include E2E test for connected user submitting frame URL and seeing success feedback (GR-042).

**Boundary enforcement**

- **FR-025**: System MUST NOT implement frame picker UI or frame-list API (US-009 out of scope).
- **FR-026**: System MUST NOT implement async pipeline stages, workers, progress polling UI, or job stage transitions beyond `queued` persistence (US-035/US-036 out of scope).
- **FR-027**: System MUST NOT log or return Figma PAT values in validation submit flow (GR-033).

### Key Entities

- **Validation Job**: Persisted record linking authenticated user to a Figma target — attributes include `id`, `userId`, `figmaFileId`, `figmaNodeId` (nullable in schema but required for US-008 job creation path), `figmaUrl`, `status` (`queued` on create), timestamps (CONFIRMED — `validation_jobs` entity).
- **Parsed Figma URL**: Transient value object `{ fileId, nodeId, rawUrl }` produced by connector parse function — not persisted independently.
- **Figma Connection**: Existing per-user PAT and connection status — consumed for guard and file verification (CONFIRMED — US-005).

## Non-Functional Requirements

### Performance

- URL parse MUST complete synchronously in-process without network I/O (GR-050).
- File accessibility check SHOULD complete within single Figma API round-trip; dashboard shows loading state during submit (GR-011).

### Security

- Validation jobs MUST be owned by submitting user (`user_id` scoping — GR-031).
- PAT MUST be retrieved from token vault only server-side; never sent to client (GR-033).

### Reliability

- Failed submit MUST NOT create partial job rows — transactional create or fail-before-insert (GR-012).

### Accessibility

- Submit errors and success feedback MUST use `role="alert"` / `aria-live` patterns consistent with dashboard form (GR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Authenticated user with active connection can submit a frame URL and receive 202 with job identifiers — verifiable via integration + E2E.
- **SC-002**: Invalid URLs return `INVALID_FIGMA_URL` with actionable copy — verifiable via unit + integration tests.
- **SC-003**: File-only URLs return `FIGMA_FRAME_REQUIRED` without job creation — verifiable via integration test.
- **SC-004**: Figma auth failure returns `FIGMA_AUTH_FAILED` — verifiable via integration test with mock 403.
- **SC-005**: US-007 `FIGMA_NOT_CONNECTED` guard remains functional — regression test passes.
- **SC-006**: Zero PAT exposure in submit request/response/logs — spot-check per GR-033.
- **SC-007**: US-008/US-009/US-035 boundaries documented; no frame picker or pipeline worker in deliverable.

## Confirmed Facts

- **CF-001**: US-005 COMPLETE — Figma PAT storage, `FigmaConnectorImpl.verifyConnection`, mock connector, token vault.
- **CF-002**: US-006 COMPLETE — connection status surfaces on dashboard/settings/validations.
- **CF-003**: US-007 COMPLETE — `FIGMA_NOT_CONNECTED` in shared-types, client guard, API guard on `POST /validations`; connected path returns 501 stub.
- **CF-004**: `validation_jobs` table and TypeORM entity exist with `figma_file_id`, `figma_node_id`, `figma_url`, `status`, `user_id` (migration 003).
- **CF-005**: `ValidationJobRepository` supports `findByUserId`; **no `create` method yet** — must be added.
- **CF-006**: `DashboardHome.tsx` has URL form with client empty-URL and not-connected guards; shows "coming soon" when connected — **must be replaced**.
- **CF-007**: `packages/figma-connector` has `verifyConnection` only — **no `parseUrl` yet** (`implementation-guidelines.md` PROPOSED interface).
- **CF-008**: `apps/web/services/validation.service.ts` has stub `getValidationJob` only — extend for create.
- **CF-009**: `POST /validations` documented in `api-contract.md` with request body, 202 response, and error codes.
- **CF-010**: CI/E2E uses `FIGMA_CONNECTOR_MOCK=true` (US-005 pattern).

## Assumptions

- **NA-001**: Minimal file verification uses Figma REST `GET /v1/files/{file_key}` (or nodes endpoint) — sufficient to detect auth failure and file existence without extraction [ASSUMPTION: non-blocking].
- **NA-002**: `GET /validations/:id` remains 501 stub until US-035/US-036; `pollUrl` in 202 response is contract placeholder [ASSUMPTION: non-blocking].
- **NA-003**: Dashboard success UX shows inline confirmation with job ID snippet or "Validation queued" — full redirect to job detail is US-036 [ASSUMPTION: non-blocking].
- **NA-004**: Branch URLs use branch key as file key for API calls per Figma URL structure [ASSUMPTION: non-blocking — verify in parser unit tests].
- **NA-005**: Idempotency-Key header from `api-contract.md` is deferred — not required for US-008 MVP slice [ASSUMPTION: non-blocking].

## Dependencies

- **US-005** (Connect Figma API Credentials) — **COMPLETE**: connector, vault, connection API.
- **US-006** (View Figma Connection Status) — **COMPLETE**: status surfaces.
- **US-007** (Disconnect + Submit Guards) — **COMPLETE**: `FIGMA_NOT_CONNECTED` guards.
- **US-003** (Session Protection) — **IMPLEMENTED**: auth on endpoints.
- **US-004** (Role-Based Access) — **IMPLEMENTED**: job ownership patterns.
- **US-009** (Select Target Frame) — **FUTURE**: consumes `FIGMA_FRAME_REQUIRED` path and parser for file-only URLs.
- **US-035** (Async Validation Pipeline) — **FUTURE**: consumes queued jobs.

## Out of Scope

- **US-009**: Frame picker UI, frame list API, proceeding with file-only URLs to validation.
- **US-035**: Background worker, pipeline stages, extraction, rules, AI, scoring.
- **US-036**: Job progress polling UI and `GET /validations/:id` full implementation.
- **US-037**: Job history enhancements beyond existing list endpoint.
- Idempotency-Key duplicate prevention (PROPOSED future in api-contract).
- FigJam/board URL validation targets.
- OpenAPI full regeneration beyond decorator updates for changed endpoint (GR-023 partial).

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-04 | Figma token model | **Resolved (MVP)** | Inherited US-005 PAT — do not reopen |
| OQ-07 | Frame picker UX for file-only URLs | **Resolved for US-008** | Reject with `FIGMA_FRAME_REQUIRED`; US-009 implements picker |
| OQ-08 | Exact Figma endpoint for file accessibility check | **Open (non-blocking)** | Plan assumes `GET /v1/files/{fileKey}`; mock in tests |

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001 | US-008 AC1, ADR-002 | Backlog; `implementation-guidelines.md` |
| FR-002 | US-008 AC2, BRD §7.2 | Backlog AC2 |
| FR-003 | ADR-002 | Architecture decisions |
| FR-004 | GR-020 | Constitution |
| FR-005 | api-contract.md | POST /validations body |
| FR-006 | US-007 COMPLETE | `validation.service.ts` guard |
| FR-007 | US-009 boundary, A-08 | Stakeholder decision; backlog US-009 |
| FR-008 | US-008 AC3, GR-012, GR-020 | Backlog AC3 |
| FR-009 | BRD §6 step 3 | `validation-job.entity.ts` |
| FR-010 | api-contract.md | 202 response shape |
| FR-011 | BRD §7.2 | File accessibility |
| FR-012 | US-008 AC4, BRD §7.2 | Backlog AC4 |
| FR-013 | api-contract.md | FIGMA_FILE_NOT_FOUND |
| FR-014 | BRD §8, api-contract.md | FIGMA_API_ERROR |
| FR-015 | GR-021 | `api-errors.ts` gap |
| FR-016 | GR-021 | shared-types validation types |
| FR-017 | GR-001 | Web service/hook pattern |
| FR-018 | US-007 placeholder | `DashboardHome.tsx` |
| FR-019 | GR-012, GR-021 | Error message mapping |
| FR-020 | GR-001 | TanStack Query cache |
| FR-021 | US-005 mock pattern | `FIGMA_CONNECTOR_MOCK` |
| FR-022 | GR-040 | Constitution |
| FR-023 | GR-041 | Constitution |
| FR-024 | GR-042 | Constitution |
| FR-025 | US-009 boundary | Stakeholder direction |
| FR-026 | US-035 boundary | Stakeholder direction |
| FR-027 | GR-033 | Constitution |

### Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-008 — Submit Figma URL for Validation (`docs/backlog/user-stories.md`) |
| BRD | §4, §6 steps 2–3, §7.2 Figma Integration |
| Governance | GR-001, GR-011, GR-012, GR-014, GR-020, GR-021, GR-031, GR-033, GR-040–GR-042 |
| Architecture | `api-contract.md` § POST /validations; ADR-001 async; ADR-002 connector; `database-schema.md` § validation_jobs |
| Prior features | `specs/figma-connection/`, `specs/figma-connection-status/`, `specs/figma-disconnect/` |
| Codebase baseline | `validation.service.ts`, `validation.controller.ts`, `DashboardHome.tsx`, `figma-connector.interface.ts`, `validation-job.entity.ts` |

**Downstream note:** US-009 should handle `FIGMA_FRAME_REQUIRED` client path by launching frame picker. US-035 should consume `queued` jobs created by US-008.
