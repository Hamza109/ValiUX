# Tasks: Select Target Frame and Preview Figma Screenshot

**Input**: Design documents from `/specs/figma-frame-selection/`

**Prerequisites**: `plan.md`, `spec.md`, US-005 **COMPLETE**, US-008 **COMPLETE**

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) per constitution.

**Organization**: Tasks grouped by implementation phase. US-008 frame-URL path is **reuse + regression** only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US5]` per spec.md)

---

## Phase 1: Connector Frame Discovery & Previews (Priority: P1) 🎯

**Goal**: Frame discovery and preview URL fetch available in figma-connector with unit tests and mock support

**Independent Test**: Unit tests pass for multi-page document traversal, FRAME filtering, preview merge, and mock fixtures

**Requirements**: FR-001, FR-002, FR-005, FR-006, FR-008, FR-026, FR-027, FR-028

**Plan reference**: Phase 1 — Connector Frame Discovery & Previews

- [x] T001 [P] [US1] Add `FigmaFrameSummary` interface (`id`, `name`, `pageName`, `previewUrl?`) to `packages/figma-connector/src/figma-connector.interface.ts` (FR-002, FR-026)
- [x] T002 [P] [US1] Create `packages/figma-connector/src/figma-frame.discovery.ts` with exported `discoverTopLevelFrames(document: FigmaDocumentNode): FigmaFrameSummary[]` — iterate pages, collect direct `FRAME` children, normalize IDs to colon form (FR-001, FR-002)
- [x] T003 [P] [US1] Create `packages/figma-connector/src/figma-frame.discovery.spec.ts` — cover multi-page, empty pages, non-FRAME children, nested frames excluded, ID normalization (FR-028)
- [x] T004 [US1] Extend `packages/figma-connector/src/figma-api.client.ts` — add `fetchFigmaFileDocument(token, fileId, options)` returning parsed document JSON; add `fetchFigmaFrameImages(token, fileId, nodeIds, options)` calling Images API with batch support (FR-005)
- [x] T005 [US1] Extend `FigmaConnector` interface in `packages/figma-connector/src/figma-connector.interface.ts` with `listTopLevelFrames(token, fileId)` and `getFramePreviewUrls(token, fileId, nodeIds: string[])` (FR-001, FR-005)
- [x] T006 [US1] Implement new methods in `packages/figma-connector/src/figma-connector.impl.ts` — list frames via document fetch + discovery; merge preview URLs with graceful omission on Images API failure (FR-005, FR-006, FR-008)
- [x] T007 [P] [US1] Update `packages/figma-connector/src/figma-connector.mock.ts` — return fixture frames (2+ pages) with mock preview URLs; support empty-frames and preview-failure modes for tests (FR-027)
- [x] T008 [P] [US1] Export new types and functions from `packages/figma-connector/src/index.ts` (FR-001)
- [x] T009 [P] [US1] Add `FIGMA_NO_FRAMES` to `packages/shared-types/src/api-errors.ts` (FR-012)
- [x] T010 [P] [US1] Create `packages/shared-types/src/figma-frames.ts` with `FigmaFrameSummary`, `ListFigmaFramesResponse`; export from package index (FR-026)
- [x] T011 [P] [US1] Rebuild `packages/shared-types` and `packages/figma-connector` after type changes (FR-026)

**Checkpoint**: Discovery unit tests green; mock connector returns fixture frames

---

## Phase 2: API Frames Endpoint (Priority: P1) 🎯

**Goal**: Authenticated `GET /figma/files/{fileId}/frames` returns frame list with optional previews

**Independent Test**: Integration test — connected user + valid fileId → 200 with frames; empty file → 404 `FIGMA_NO_FRAMES`; disconnected → 400

**Requirements**: FR-003, FR-004, FR-009, FR-010, FR-011, FR-012, FR-033

**Plan reference**: Phase 2 — API Frames Endpoint

- [x] T012 [US1] Create `apps/api/src/modules/figma/figma-frames.service.ts` — connection guard via `FigmaConnectionService`; resolve PAT from vault; call `connector.listTopLevelFrames`; attach preview URLs via `getFramePreviewUrls`; throw 404 `FIGMA_NO_FRAMES` when empty (FR-001, FR-004, FR-005, FR-006, FR-008)
- [x] T013 [US1] Create `apps/api/src/modules/figma/figma-frames.controller.ts` — `GET /figma/files/:fileId/frames` with auth guards; validate fileId param; return `{ frames }` envelope (FR-009, FR-010)
- [x] T014 [US1] Map connector errors to Nest exceptions in frames service — reuse US-008 patterns: `FIGMA_AUTH_FAILED`, `FIGMA_FILE_NOT_FOUND`, `FIGMA_API_ERROR`, `FIGMA_NOT_CONNECTED` (FR-011)
- [x] T015 [US1] Register controller and service in `apps/api/src/modules/figma/figma.module.ts` (or equivalent existing module path) (FR-009)
- [x] T016 [P] [US1] Create `apps/api/test/integration/figma-frames.spec.ts` — test matrix: 200 with frames+previews, 404 `FIGMA_NO_FRAMES`, 400 `FIGMA_NOT_CONNECTED`, 401 `FIGMA_AUTH_FAILED`, 404 `FIGMA_FILE_NOT_FOUND` (FR-029, GR-041)
- [x] T017 [P] [US5] Unit test `FigmaFramesService` error paths with mocked connector and vault in `apps/api/src/modules/figma/figma-frames.service.spec.ts` (GR-040)

**Checkpoint**: Integration tests pass for all GET frames paths

---

## Phase 3: Dashboard Frame Picker (Priority: P1) 🎯

**Goal**: File-only URL opens inline picker; user selects frame, confirms, and queues validation with preview shown

**Independent Test**: Paste file-only URL → picker appears → select frame → confirm → queued success with preview thumbnail

**Requirements**: FR-013, FR-014, FR-015, FR-016, FR-017, FR-018, FR-019, FR-020, FR-021, FR-022, FR-023, FR-024, FR-025

**Plan reference**: Phase 3 — Dashboard Frame Picker

- [x] T018 [P] [US1] Create `apps/web/services/figma-frames.service.ts` with `listFrames(fileId: string)` calling `GET /figma/files/{fileId}/frames` (FR-018)
- [x] T019 [P] [US1] Create `apps/web/hooks/useFigmaFrames.ts` — TanStack `useQuery` keyed by `['figma-frames', fileId]`; enabled when fileId present (FR-018, FR-019)
- [x] T020 [P] [US1] Create `apps/web/lib/figma-url-utils.ts` with `buildFrameUrl(fileUrl: string, nodeId: string)` — append/normalize `node-id` query param from colon node ID (FR-014)
- [x] T021 [P] [US2] Create `apps/web/components/dashboard/FramePicker.tsx` — scrollable selectable list/grid; show thumbnail or "Preview unavailable" placeholder; display `name` + `pageName`; loading skeleton; keyboard accessible selection; Confirm + Cancel actions (FR-019, FR-020, FR-021, FR-024, GR-014)
- [x] T022 [US1] Update `apps/web/components/dashboard/DashboardHome.tsx` — on submit, parse URL via `parseFigmaUrl`; if `nodeId === null` enter picker step with `fileId`; if `nodeId` present use existing `useCreateValidation` path (FR-016, FR-017)
- [x] T023 [US1] Wire picker confirm in `DashboardHome.tsx` — build frame URL with `buildFrameUrl`, call `createValidation.mutateAsync`, show success with selected preview image (FR-014, FR-015, FR-022, FR-025)
- [x] T024 [P] [US3] Add `FIGMA_NO_FRAMES` user-facing message to `apps/web/lib/figma-messages.ts` (or validation messages module) (FR-023)
- [x] T025 [P] [US3] Handle picker errors in `DashboardHome.tsx` — map `FIGMA_NO_FRAMES`, connection, auth errors to inline alerts (FR-023, GR-012)
- [x] T026 [US1] Update dashboard hint copy — file URLs now open frame picker; frame URLs with node-id submit directly (FR-017)
- [x] T027 [P] [US1] Create `apps/web/tests/e2e/figma-frame-selection.spec.ts` — file-only URL → picker → select → queued success; preview unavailable path; cancel returns to URL input (FR-030, GR-042)
- [x] T028 [P] [US4] E2E test preview-unavailable: mock frames without previewUrl; verify text selection and unavailable indicator (FR-021, FR-030)

**Checkpoint**: E2E file-only → picker → job flow passes with mock Figma

---

## Phase 4: Polish, Regression & Documentation (Priority: P1) 🎯

**Goal**: US-008 regression intact, governance docs updated, secure logging verified

**Independent Test**: US-008 E2E frame URL submit still passes; no PAT in logs

**Requirements**: FR-016, FR-031, FR-032, FR-033, GR-023, GR-033, GR-042

**Plan reference**: Phase 4 — Polish & Regression

- [x] T029 [P] [US1] Run US-008 regression — verify `apps/web/tests/e2e/figma-url-submit.spec.ts` frame URL path unchanged (no picker); file-only E2E updated to expect picker not `FIGMA_FRAME_REQUIRED` API error (FR-016)
- [x] T030 [P] [US2] Accessibility review of `FramePicker.tsx` — keyboard nav, focus management, alt text on thumbnails, aria-live errors (GR-014)
- [x] T031 [P] [US1] Update `docs/architecture/api-contract.md` — document `GET /figma/files/{fileId}/frames` request/response/errors; mark OQ-07 resolved (GR-023)
- [x] T032 [US1] Create `specs/figma-frame-selection/secure-logging-audit.md` — confirm no PAT or token values in frames/preview logs (GR-033, FR-033)
- [x] T033 [P] [US1] Create `specs/figma-frame-selection/acceptance-matrix.md` — map US-009 AC1–AC5 to test cases (GR-043)

**Checkpoint**: Regression green; api-contract updated; acceptance matrix complete

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T011) → Phase 2 (T012–T017) → Phase 3 (T018–T028) → Phase 4 (T029–T033)
```

**Within Phase 1**: T001–T003 parallel; T004–T006 sequential; T007–T011 parallel after T006.

**Within Phase 3**: T018–T021 parallel; T022–T023 depend on T018–T021; E2E (T027–T028) after T022–T025.

**Parallel opportunities**: T001/T002/T003, T009/T010, T018/T019/T020/T021, T029/T030/T031.

---

## Implementation Strategy

**MVP-first**: Phases 1–3 deliver full US-009 acceptance criteria. Phase 4 is release readiness.

**Incremental delivery**:

1. Connector + types (testable without UI)
2. API endpoint (testable via integration)
3. Dashboard picker (E2E demonstrable)

**US-008 coexistence**: Frame URLs bypass picker entirely; only file-only URLs trigger new flow.

---

## Definition of Done

- [ ] All US-009 acceptance criteria satisfied (AC1–AC5)
- [ ] All functional requirements FR-001–FR-033 implemented
- [ ] Unit, integration, and E2E tests passing
- [ ] US-008 frame URL regression passing
- [ ] OQ-07 documented as resolved in spec + api-contract
- [ ] `FIGMA_NO_FRAMES` error code and messages implemented
- [ ] Preview images display-only — no analysis pipeline integration
- [ ] Secure logging audit complete — no PAT exposure
- [ ] api-contract.md updated with frames endpoint
- [ ] Code review approved

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| spec.md | `specs/figma-frame-selection/spec.md` |
| plan.md | `specs/figma-frame-selection/plan.md` |
| Constitution | `.specify/memory/constitution.md` |
| US-008 artifacts | `specs/figma-url-submit/` |
| Codebase | `validation.service.ts`, `DashboardHome.tsx`, `figma-connector/`, `figma-api.client.ts` |

---

## Open Questions / Discovery Tasks

| ID | Task | Trigger |
|----|------|---------|
| OQ-10 | Verify Figma file GET returns page FRAME children in T004 spike | If discovery returns empty incorrectly |
| OQ-09 | Add pagination to FramePicker if mock returns >100 frames | If UX untestable on mobile |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 | FR-001–FR-008, FR-026–FR-028 | Connector phase | spec.md |
| Phase 2 | FR-003, FR-004, FR-009–FR-012, FR-029 | API phase | plan.md API Design |
| Phase 3 | FR-013–FR-025, FR-030 | Dashboard phase | plan.md UI/UX |
| Phase 4 | FR-016, FR-031–FR-033, GR-023, GR-033 | Polish phase | constitution |

**Total tasks**: 33 (T001–T033)
