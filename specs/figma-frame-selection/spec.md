# Feature Specification: Select Target Frame and Preview Figma Screenshot

**Feature Branch**: `009-figma-frame-selection`

**Created**: July 5, 2026

**Status**: Draft (amended July 6, 2026)

**Workflow priority amendment** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary product path**: Frame URL with `node-id` (Copy link to selection) → direct submit → preview. This is the default for all new features and acceptance criteria.
- **US-009 scope (this spec)**: File-only URL → frame picker is **secondary/legacy** — kept for edge cases, not required for downstream stories (US-010+).
- **Downstream**: Extraction and validation pipeline assume resolved `figmaNodeId` on the job; no file-level frame enumeration in new work.

**Stakeholder Decisions** (July 5, 2026 — **OQ-07 Resolved**):

- **Frame discovery rule**: Top-level frames only — iterate each page in the Figma file document and collect direct children where `type === 'FRAME'`. Nested frames, groups, components, and sections are excluded from the picker list (PROPOSED — aligns with BRD §12 single-frame focus and large-file mitigation).
- **Frame picker UX**: When a file-only URL is submitted (valid `fileId`, no `node-id`), the dashboard transitions to an inline **frame picker step** within the existing submit flow — not a separate route. User selects one frame, confirms, and validation proceeds (PROPOSED — replaces US-008 `FIGMA_FRAME_REQUIRED` dead-end for connected users).
- **New API endpoint**: `GET /figma/files/{fileId}/frames` returns frame metadata (`id`, `name`, `pageName`, optional `previewUrl`) for the authenticated user's connected Figma account (PROPOSED — per `api-contract.md` OQ-07 note).
- **Preview images**: Fetched server-side via Figma Images API (`GET /v1/images/{file_key}?ids=…&format=png&scale=1`) and returned as optional `previewUrl` per frame. Previews are **display-only confirmation aids** — MUST NOT be used for screenshot-based UX analysis (BRD §4 out of scope).
- **Preview failure handling**: If image generation fails or returns empty/expired URLs, frame selection remains available using text metadata (`name`, `pageName`); show non-blocking "Preview unavailable" per frame or globally (PROPOSED).
- **No frames error**: When discovery finds zero top-level frames, return HTTP 404 with error code `FIGMA_NO_FRAMES` and actionable guidance (GR-012).
- **US-008 boundary change**: US-008 currently rejects file-only URLs at `POST /validations` with `FIGMA_FRAME_REQUIRED`. US-009 **extends** the dashboard flow to intercept file-only URLs client-side (or via dedicated frames endpoint) before job creation; `POST /validations` still requires a resolved `nodeId` — frame picker constructs a frame URL or passes resolved `figmaNodeId` (PROPOSED).
- **US-035 boundary**: Async pipeline, job stage progression, and extraction remain OUT OF SCOPE. Job is created in `queued` status only; preview during setup/queued state is in-dashboard confirmation, not job polling UI (US-036).

**Input**: User description: "As a UX Designer, I want to select which frame to validate when my URL points to a file without a specific frame and see a rendered preview of the selected design, so that I can confirm the correct screen before validation starts."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Discover and Select Frame from File-Only URL (Priority: P1)

An authenticated UX Designer with an active Figma connection pastes a valid Figma **file URL** (no `node-id`) on the dashboard. The system retrieves top-level frames from the file, presents a selectable list with identifying information (frame name, page name), and allows the user to choose the target frame before validation starts.

**Why this priority**: Core MVP capability for file-level URLs (US-009 AC1; BRD §4 frame selection; A-08). Replaces US-008 dead-end `FIGMA_FRAME_REQUIRED` message for connected users.

**Independent Test**: Connect Figma (mock), paste file-only URL `https://www.figma.com/design/{fileKey}/MyFile`, verify frame picker appears with frame list from `GET /figma/files/{fileId}/frames`; select a frame and confirm — job created with selected node ID.

**Acceptance Scenarios**:

1. **Given** I submit a Figma file URL without a node ID and I have an active Figma connection, **When** the system retrieves available top-level frames, **Then** I am presented with a selectable list of frames with enough identifying information (frame name, page name) to choose the correct frame (US-009 AC1; OQ-07 resolved).
2. **Given** I am viewing the frame picker, **When** I select a frame and confirm, **Then** validation proceeds against the selected frame's node ID via `POST /validations` (US-009 AC3).
3. **Given** I paste a file-only URL, **When** the client parses the URL, **Then** the system does not call `POST /validations` until a frame is selected and confirmed (US-008 boundary extension).
4. **Given** frame URLs with `node-id` are submitted, **When** I submit directly, **Then** the existing US-008 flow applies unchanged — no frame picker step (US-008 regression).

---

### User Story 2 — Display Figma-Rendered Preview Thumbnails (Priority: P1)

When frames are available, the system fetches Figma-rendered image previews and displays thumbnails alongside frame metadata so the user can visually identify the target screen.

**Why this priority**: US-009 AC2; user request July 5, 2026; reduces selection errors in large files (BRD §12).

**Independent Test**: Mock frames endpoint returning frames with `previewUrl`; verify thumbnails render in picker. Mock preview failure — verify text-only selection still works.

**Acceptance Scenarios**:

1. **Given** selectable frames are available, **When** the system can fetch Figma-rendered image previews, **Then** I see a preview image or thumbnail for each available frame (US-009 AC2).
2. **Given** I select a frame with a preview, **When** I confirm selection and validation is queued, **Then** the selected frame preview is displayed in the application during validation setup or queued state (US-009 AC3).
3. **Given** preview images are displayed, **When** I view them, **Then** they serve only as visual confirmation — the system does not perform screenshot-based UX analysis on preview images (BRD §4 out of scope).

---

### User Story 3 — Handle No Valid Frames (Priority: P1)

When a Figma file contains no top-level frames discoverable by the frame discovery rules, the user receives a meaningful error with guidance.

**Why this priority**: US-009 AC4; GR-012 error states.

**Independent Test**: Mock file with empty pages or no FRAME children; verify HTTP 404 `FIGMA_NO_FRAMES` and dashboard guidance message.

**Acceptance Scenarios**:

1. **Given** the Figma file contains no valid top-level frames, **When** frame discovery completes, **Then** I receive a meaningful error message with guidance (US-009 AC4; GR-012).
2. **Given** no frames are found, **When** the error is returned, **Then** no validation job is created.

---

### User Story 4 — Graceful Preview Failure (Priority: P1)

When Figma image preview generation fails or returns expired/empty URLs, frame selection remains possible using text metadata.

**Why this priority**: US-009 AC5; non-blocking degradation preserves core frame selection value.

**Independent Test**: Mock Images API failure; verify frames list returns without `previewUrl`, dashboard shows "Preview unavailable" and selection still works.

**Acceptance Scenarios**:

1. **Given** Figma image preview generation fails or returns an expired/empty image URL, **When** frame selection remains otherwise possible, **Then** I can still select a frame using text metadata and receive a non-blocking preview unavailable message (US-009 AC5).
2. **Given** some frames have previews and others do not, **When** I view the picker, **Then** frames without previews show placeholder or unavailable indicator; frames with previews show thumbnails.

---

### User Story 5 — Reuse Connection and Auth Guards (Priority: P1)

Frame discovery and preview fetching require an active Figma connection and valid PAT. Existing US-005/US-007/US-008 guards apply.

**Why this priority**: Dependencies US-005 (COMPLETE), US-008 (COMPLETE); security and consistency.

**Independent Test**: Disconnect Figma, attempt file-only URL flow; verify `FIGMA_NOT_CONNECTED`. Invalid PAT during frames fetch → `FIGMA_AUTH_FAILED`.

**Acceptance Scenarios**:

1. **Given** I have no active Figma connection, **When** I attempt to load frames for a file-only URL, **Then** I receive `FIGMA_NOT_CONNECTED` via existing client guard and/or API guard (US-007 reuse).
2. **Given** Figma API authentication fails during frame discovery, **When** the failure is detected, **Then** I receive `FIGMA_AUTH_FAILED` with reconnect guidance (GR-012).
3. **Given** the file is inaccessible to my token, **When** frame discovery runs, **Then** I receive `FIGMA_FILE_NOT_FOUND` (US-008 error path reuse).

---

### Edge Cases

- **Large files with many frames**: Frame list may be long — picker MUST remain usable on mobile/tablet/desktop (GR-010); pagination or scrollable list acceptable; no arbitrary frame count limit in spec unless Figma API imposes one [ASSUMPTION: non-blocking — plan may add soft limit].
- **Duplicate frame names across pages**: List MUST disambiguate via `pageName` + `name` (OQ-07 decision).
- **Page with zero frames but nested frames exist**: Top-level discovery excludes nested frames — user sees `FIGMA_NO_FRAMES` or empty page sections; guidance suggests using a frame URL with node-id (PROPOSED copy).
- **Branch URLs**: `fileId` from branch URL used for API calls per US-008 parser convention (CONFIRMED).
- **Concurrent preview fetch**: Server batches node IDs for Images API where possible (plan detail).
- **Preview URL expiry**: Figma image URLs expire (~14 days per Figma docs) — previews are ephemeral; re-fetch on picker reload acceptable; stored preview URLs MUST NOT be persisted as analysis input (BRD §4).
- **User cancels picker**: Return to URL input state without creating job (PROPOSED).
- **Mock connector in CI/E2E**: `FIGMA_CONNECTOR_MOCK=true` returns fixture frames and preview URLs (CONFIRMED — US-005 pattern).
- **Frame URL submit unchanged**: URLs with `node-id` bypass picker — US-008 regression required.

## Requirements *(mandatory)*

### Functional Requirements

**Frame discovery (connector / API abstraction — ADR-002)**

- **FR-001**: System MUST discover top-level frames from a Figma file by iterating document pages and collecting direct children where node type is `FRAME` (OQ-07 decision; US-009 AC1).
- **FR-002**: System MUST expose each discovered frame with at minimum: `id` (node ID in colon form), `name`, and `pageName` (US-009 AC1).
- **FR-003**: System MUST retrieve frame data using the authenticated user's stored Figma PAT server-side — never expose PAT to client (GR-033; US-005).
- **FR-004**: System MUST return HTTP 404 with error code `FIGMA_NO_FRAMES` when discovery completes with zero top-level frames (US-009 AC4; GR-012).

**Preview images (display-only — BRD §4 boundary)**

- **FR-005**: System MUST attempt to fetch Figma-rendered preview image URLs for discovered frames via Figma Images API (US-009 AC2).
- **FR-006**: System MUST include optional `previewUrl` per frame in the frames list response when image generation succeeds (US-009 AC2).
- **FR-007**: System MUST NOT use preview images as input to UX analysis, screenshot classification, or validation rules — previews are confirmation aids only (BRD §4; story notes).
- **FR-008**: System MUST continue frame listing when preview generation fails partially or entirely; frames without previews MUST still be selectable (US-009 AC5).

**Frames API endpoint**

- **FR-009**: System MUST provide authenticated endpoint `GET /figma/files/{fileId}/frames` returning a list of frame objects with `id`, `name`, `pageName`, and optional `previewUrl` (OQ-07; `api-contract.md` PROPOSED).
- **FR-010**: System MUST validate `fileId` path parameter and enforce Figma connection guard before frame discovery (GR-020, GR-030).
- **FR-011**: System MUST map Figma connector errors to standard API error codes: `FIGMA_NOT_CONNECTED`, `FIGMA_AUTH_FAILED`, `FIGMA_FILE_NOT_FOUND`, `FIGMA_API_ERROR` (GR-021; US-008 reuse).
- **FR-012**: System MUST add `FIGMA_NO_FRAMES` to shared API error codes (GR-021).

**Validation submit integration**

- **FR-013**: System MUST allow validation job creation only after a frame is selected — `POST /validations` continues to require a URL or payload that resolves to a non-null `nodeId` (US-008 boundary; US-009 AC3).
- **FR-014**: System MUST construct a frame URL (or equivalent resolved identifiers) from selected frame `id` and original file `fileId` when submitting after picker confirmation (US-009 AC3).
- **FR-015**: System MUST create validation job in `queued` status with selected `figmaNodeId` — same as US-008 frame URL path (US-008 reuse).
- **FR-016**: System MUST NOT change behavior for frame URLs that already include `node-id` — direct submit without picker (US-008 regression).

**Frontend frame picker**

- **FR-017**: System MUST detect file-only URLs client-side using `parseFigmaUrl` and transition to frame picker step instead of immediate `POST /validations` (OQ-07 UX; extends US-008 flow).
- **FR-018**: System MUST fetch frames via dedicated service/hook — not inline fetch in component (GR-001).
- **FR-019**: System MUST display loading state while frames and previews load (GR-011).
- **FR-020**: System MUST render selectable frame list showing `name`, `pageName`, and thumbnail when `previewUrl` present (US-009 AC1, AC2).
- **FR-021**: System MUST show non-blocking "Preview unavailable" indicator when `previewUrl` is absent (US-009 AC5).
- **FR-022**: System MUST display selected frame preview after confirmation during setup/queued success state before or alongside job queued message (US-009 AC3).
- **FR-023**: System MUST map API error codes including `FIGMA_NO_FRAMES` to user-facing messages (GR-012).
- **FR-024**: System MUST provide cancel/back action to return to URL input without creating a job (edge case).
- **FR-025**: System MUST invalidate or refetch validation job list on successful job creation after frame selection (GR-001; US-008 reuse).

**Shared types**

- **FR-026**: System MUST add TypeScript types for `FigmaFrame`, `ListFigmaFramesResponse`, and related API types in `packages/shared-types` (GR-021).

**Mock and testing**

- **FR-027**: System MUST support mock frame discovery and preview responses when `FIGMA_CONNECTOR_MOCK=true` (US-005 pattern).
- **FR-028**: System MUST include unit tests for frame discovery logic (page traversal, FRAME filtering, node ID normalization) (GR-040).
- **FR-029**: System MUST include integration tests for `GET /figma/files/{fileId}/frames` — happy path, no frames, not connected, auth failure (GR-041).
- **FR-030**: System MUST include E2E test for file-only URL → frame picker → select → queued job with preview visible (GR-042).

**Boundary enforcement**

- **FR-031**: System MUST NOT implement async pipeline stages, workers, or job stage transitions beyond `queued` persistence (US-035 out of scope).
- **FR-032**: System MUST NOT perform screenshot-based UX analysis on preview images (BRD §4 out of scope).
- **FR-033**: System MUST NOT log or return Figma PAT values in frame discovery or preview flow (GR-033).

### Key Entities

- **Figma Frame (discovered)**: Transient representation of a selectable target — attributes: `id` (node ID, colon form), `name`, `pageName`, optional `previewUrl` (ephemeral Figma CDN URL). Not persisted independently.
- **Frame Picker Session (UI state)**: Client-side flow state linking original file URL, loaded frames list, selected frame, and confirmation step — not a server entity.
- **Validation Job**: Existing persisted record — created after frame selection with resolved `figmaNodeId` (CONFIRMED — US-008 `validation_jobs` entity).

## Non-Functional Requirements

### Performance

- Frame discovery SHOULD complete within reasonable Figma API round-trips (file document fetch + optional batched images call); dashboard MUST show loading state (GR-011).
- Preview thumbnails SHOULD use modest scale (e.g. scale=1) to limit payload; full-resolution analysis is out of scope.

### Security

- Frames endpoint MUST require authentication and active Figma connection (GR-030, GR-031).
- User MUST only access frames for files their PAT can read (GR-031).
- PAT MUST remain server-side only (GR-033).

### Reliability

- Partial preview failure MUST NOT block frame listing or selection (US-009 AC5).
- Failed frame discovery MUST NOT create validation job (GR-012).

### Accessibility

- Frame picker MUST be keyboard navigable; selected frame and errors MUST use appropriate ARIA patterns (GR-014).
- Thumbnails MUST have alt text derived from frame name (GR-014).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Authenticated connected user can paste file-only URL, see frame list, select frame, and receive 202 queued job with correct `figmaNodeId` — verifiable via integration + E2E.
- **SC-002**: Frames with successful preview fetch display thumbnails in picker — verifiable via E2E with mock previews.
- **SC-003**: File with no top-level frames returns `FIGMA_NO_FRAMES` with guidance — verifiable via integration test.
- **SC-004**: Preview failure allows text-only frame selection with unavailable message — verifiable via integration + E2E.
- **SC-005**: Frame URLs with node-id continue direct submit without picker — US-008 regression test passes.
- **SC-006**: Zero PAT exposure in frames/preview flow — spot-check per GR-033.
- **SC-007**: OQ-07 documented as resolved with explicit stakeholder decisions; no screenshot analysis on previews.

## Confirmed Facts

- **CF-001**: US-005 COMPLETE — Figma PAT storage, `FigmaConnector`, token vault, mock connector.
- **CF-002**: US-008 COMPLETE — `parseFigmaUrl`, `POST /validations` with frame URL → 202 queued job; file-only URLs rejected with `FIGMA_FRAME_REQUIRED` at API.
- **CF-003**: `packages/figma-connector` has `verifyConnection`, `verifyFileAccess`, `parseFigmaUrl`; **no frame listing or image preview methods yet**.
- **CF-004**: `fetchFigmaFile` in `figma-api.client.ts` validates file access but does not return document tree — **must extend for frame discovery**.
- **CF-005**: `DashboardHome.tsx` submits via `useCreateValidation`; shows `FIGMA_FRAME_REQUIRED` message for file-only URLs from API error path — **must intercept file-only URLs before API call**.
- **CF-006**: `api-contract.md` notes OQ-07 may require additional frame picker endpoint — **not yet documented as concrete endpoint**.
- **CF-007**: BRD §4 includes Figma frame selection in Phase 1 scope; BRD §4 excludes screenshot-based analysis.
- **CF-008**: CI/E2E uses `FIGMA_CONNECTOR_MOCK=true` (US-005/US-008 pattern).

## Assumptions

- **NA-001**: Top-level frames only (direct FRAME children of CANVAS/page nodes) satisfies MVP frame selection needs; nested frame discovery deferred [ASSUMPTION: non-blocking — OQ-07 resolved with this rule].
- **NA-002**: Figma REST `GET /v1/files/{file_key}` with default depth returns sufficient document tree for top-level frame discovery [ASSUMPTION: non-blocking — verify in connector implementation].
- **NA-003**: Figma Images API batch request accepts comma-separated node IDs; batch size limits handled in plan [ASSUMPTION: non-blocking].
- **NA-004**: Client constructs frame URL by appending `?node-id={normalized-id}` to original file URL for `POST /validations` submit after selection [ASSUMPTION: non-blocking].
- **NA-005**: Selected preview displayed from in-memory picker state after job creation — no new job preview persistence until US-036 [ASSUMPTION: non-blocking].

## Dependencies

- **US-008** (Submit Figma URL) — **COMPLETE**: URL parse, job creation, dashboard submit; US-009 extends file-only path.
- **US-005** (Connect Figma API Credentials) — **COMPLETE**: PAT, connector, vault.
- **US-006** (View Figma Connection Status) — **COMPLETE**: connection surfaces.
- **US-007** (Disconnect + Submit Guards) — **COMPLETE**: `FIGMA_NOT_CONNECTED` guards reused.
- **US-003** (Session Protection) — **IMPLEMENTED**: auth on endpoints.
- **US-035** (Async Validation Pipeline) — **FUTURE**: consumes queued jobs; out of scope for US-009.
- **US-036** (Job Progress UI) — **FUTURE**: full job detail/polling; US-009 shows inline preview on queued success only.

## Out of Scope

- **US-035**: Background worker, pipeline stages, extraction, rules, AI, scoring.
- **US-036**: Full job progress polling UI and `GET /validations/:id` implementation.
- Nested frame discovery (frames inside groups/sections beyond top-level rule).
- FigJam/board URL frame selection.
- Screenshot-based UX analysis using preview images (BRD §4).
- Persisting preview images to storage or CDN beyond ephemeral Figma URLs.
- Frame search/filter beyond scrollable list (P2 enhancement unless trivial).

## Open Questions

| ID | Question | Status | Resolution |
|----|----------|--------|------------|
| OQ-07 | Frame selection UX when URL has no node ID | **Resolved (US-009)** | Inline frame picker; `GET /figma/files/{fileId}/frames`; top-level FRAME discovery; preview via Images API; see Stakeholder Decisions |
| OQ-09 | Soft limit on frame count for very large files | **Open (non-blocking)** | Plan may propose pagination if Figma returns excessive frames |
| OQ-10 | Exact Figma file API depth parameter for discovery | **Open (non-blocking)** | Plan assumes default or depth=1 sufficient for page → FRAME children |

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001 | US-009 AC1, OQ-07, BRD §12 | Backlog; stakeholder decision |
| FR-002 | US-009 AC1, OQ-07 | Backlog AC1 |
| FR-003 | US-005, GR-033 | Constitution; US-005 COMPLETE |
| FR-004 | US-009 AC4, GR-012 | Backlog AC4 |
| FR-005 | US-009 AC2 | Backlog AC2 |
| FR-006 | US-009 AC2 | Backlog AC2 |
| FR-007 | BRD §4, story notes | Backlog notes |
| FR-008 | US-009 AC5 | Backlog AC5 |
| FR-009 | OQ-07, api-contract.md | Architecture OQ-07 note |
| FR-010 | GR-020, GR-030 | Constitution |
| FR-011 | US-008, GR-021 | US-008 error mapping |
| FR-012 | GR-021 | New error code |
| FR-013 | US-009 AC3, US-008 boundary | Backlog AC3; US-008 spec |
| FR-014 | US-009 AC3, OQ-07 | Stakeholder decision |
| FR-015 | US-008 FR-009 | US-008 job creation |
| FR-016 | US-008 regression | US-008 spec |
| FR-017 | OQ-07 UX | Stakeholder decision |
| FR-018 | GR-001 | Constitution |
| FR-019 | GR-011 | Constitution |
| FR-020 | US-009 AC1, AC2 | Backlog |
| FR-021 | US-009 AC5, GR-012 | Backlog AC5 |
| FR-022 | US-009 AC3 | Backlog AC3 |
| FR-023 | GR-012 | Constitution |
| FR-024 | Edge case | Spec edge cases |
| FR-025 | GR-001, US-008 | US-008 FR-020 |
| FR-026 | GR-021 | Constitution |
| FR-027 | US-005 mock pattern | US-005 COMPLETE |
| FR-028 | GR-040 | Constitution |
| FR-029 | GR-041 | Constitution |
| FR-030 | GR-042 | Constitution |
| FR-031 | US-035 boundary | Stakeholder direction |
| FR-032 | BRD §4 | Backlog notes |
| FR-033 | GR-033 | Constitution |

### Evidence & Traceability

| Source | Reference |
|--------|-----------|
| Backlog | US-009 — Select Target Frame and Preview Figma Screenshot (`docs/backlog/user-stories.md`) |
| BRD | §4 (frame selection in scope; screenshot analysis out), §12 (large file / selected frames) |
| Governance | GR-001, GR-011, GR-012, GR-014, GR-020, GR-021, GR-030, GR-031, GR-033, GR-040–GR-042 |
| Architecture | `api-contract.md` OQ-07; ADR-002 connector abstraction |
| Prior features | `specs/figma-url-submit/` (US-008 COMPLETE) |
| Codebase baseline | `validation.service.ts`, `DashboardHome.tsx`, `figma-connector.interface.ts`, `figma-api.client.ts` |

**Downstream note:** US-009 replaces US-008 file-only rejection UX with frame picker while preserving API requirement for resolved node ID at job creation. US-035 consumes queued jobs unchanged.
