# Tasks: Submit Figma URL for Validation

**Input**: Design documents from `/specs/figma-url-submit/`

**Prerequisites**: `plan.md`, `spec.md`, US-005 **COMPLETE**, US-006 **COMPLETE**, US-007 **COMPLETE**

**Tests**: Unit (GR-040), integration (GR-041), and E2E (GR-042) per constitution.

**Organization**: Tasks grouped by implementation phase. US-007 connection guard is **reuse + regression** only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US5]` per spec.md)

---

## Phase 1: Connector URL Parser & Shared Types (Priority: P1) 🎯

**Goal**: Pure URL parsing and shared API types ready for API and web consumers

**Independent Test**: Unit tests pass for design/file/branch URLs with node-id, file-only parse, and invalid URLs

**Requirements**: FR-001, FR-002, FR-003, FR-004, FR-015, FR-016, FR-021

**Plan reference**: Phase 1 — Connector & Shared Types

- [ ] T001 [P] [US1] Add `ParsedFigmaUrl` interface and `FigmaUrlParseError` to `packages/figma-connector/src/figma-connector.interface.ts` (FR-001, FR-003)
- [ ] T002 [P] [US1] Create `packages/figma-connector/src/figma-url.parser.ts` with exported `parseFigmaUrl(url: string): ParsedFigmaUrl` — trim input, require HTTPS `figma.com`, extract fileId from `/design/` or `/file/` paths (including branch), extract and normalize `node-id` (`1-2` → `1:2`), return `nodeId: null` for file-only URLs (FR-001, FR-002, FR-004)
- [ ] T003 [P] [US1] Export `parseFigmaUrl` and types from `packages/figma-connector/src/index.ts` (FR-001)
- [ ] T004 [P] [US1] Create `packages/figma-connector/src/figma-url.parser.spec.ts` — cover design+node-id, file+node-id, branch URL, file-only (nodeId null), invalid host, non-HTTPS, FigJam/board rejection, whitespace trim, max length edge (FR-022)
- [ ] T005 [P] [US1] Add `INVALID_FIGMA_URL` and `FIGMA_FRAME_REQUIRED` to `packages/shared-types/src/api-errors.ts` (FR-015)
- [ ] T006 [P] [US1] Add `CreateValidationRequest`, `CreateValidationResponse`, and `ValidationJobCreated` types to `packages/shared-types/src/validation.ts`; export from package index (FR-016)
- [ ] T007 [P] [US1] Extend `FigmaConnector` interface with `verifyFileAccess(token: string, fileId: string): Promise<void>` in `packages/figma-connector/src/figma-connector.interface.ts` (FR-011)
- [ ] T008 [US1] Implement `verifyFileAccess` in `packages/figma-connector/src/figma-connector.impl.ts` using `GET /v1/files/{fileId}` via `figma-api.client.ts`; map 401/403 → `FigmaAuthError`, 404 → dedicated not-found error, 5xx → `FigmaApiError` (FR-011, FR-012, FR-013, FR-014)
- [ ] T009 [P] [US1] Update `packages/figma-connector/src/figma-connector.mock.ts` — mock `verifyFileAccess` success/failure modes; export mock parse behavior if needed for E2E (FR-021)
- [ ] T010 [P] [US1] Rebuild `packages/shared-types` and `packages/figma-connector` packages after type changes (FR-015, FR-016)

**Checkpoint**: Parser unit tests green; shared types published to workspace

---

## Phase 2: API Job Creation (Priority: P1) 🎯

**Goal**: `POST /validations` accepts frame URL, verifies file access, creates queued job, returns 202

**Independent Test**: Integration test — connected user + frame URL → 202 + DB row; file-only → 400 `FIGMA_FRAME_REQUIRED`; invalid → 400 `INVALID_FIGMA_URL`

**Requirements**: FR-005, FR-006, FR-007, FR-008, FR-009, FR-010, FR-011, FR-012, FR-013, FR-014, FR-027

**Plan reference**: Phase 2 — API Job Creation

- [ ] T011 [P] [US1] Create `apps/api/src/modules/validation/dto/create-validation.dto.ts` with `figmaUrl` — `@IsString`, `@IsNotEmpty`, `@MaxLength(2048)`, trim transform (FR-005, GR-020)
- [ ] T012 [US1] Add `create(data: Partial<ValidationJob>): Promise<ValidationJob>` to `apps/api/src/infrastructure/database/repositories/validation-job.repository.ts` (FR-009)
- [ ] T013 [US1] Refactor `ValidationService.createForUser(userId, dto: CreateValidationDto)` in `apps/api/src/modules/validation/validation.service.ts` — keep US-007 connection guard; parse URL; throw `BadRequestException` with `INVALID_FIGMA_URL` or `FIGMA_FRAME_REQUIRED`; retrieve PAT from vault; call `connector.verifyFileAccess`; create job with `status: 'queued'`; return `CreateValidationResponse` — remove `throwNotImplemented` (FR-006, FR-007, FR-008, FR-009, FR-010, FR-011)
- [ ] T014 [US1] Map connector errors to Nest exceptions: `FigmaAuthError` → 401 `FIGMA_AUTH_FAILED`, file not found → 404 `FIGMA_FILE_NOT_FOUND`, `FigmaApiError` → 502 `FIGMA_API_ERROR` in validation service or dedicated mapper (FR-012, FR-013, FR-014)
- [ ] T015 [US1] Update `apps/api/src/modules/validation/validation.controller.ts` — accept `@Body() dto`, return 202 with `@HttpCode(202)` and response envelope per API conventions; update Swagger decorators for request body, 202, and error responses (FR-005, FR-010, GR-023)
- [ ] T016 [US1] Ensure `ValidationModule` imports `FigmaModule` (or providers) for connector, vault, and `FigmaConnectionService` DI (FR-011)
- [ ] T017 [P] [US1] Create `apps/api/test/integration/validation-create.spec.ts` — test matrix: 202 happy path (frame URL), 400 invalid URL, 400 file-only `FIGMA_FRAME_REQUIRED`, 400 disconnected `FIGMA_NOT_CONNECTED`, 401 auth failed (mock connector), verify job row persisted (FR-023, GR-041)
- [ ] T018 [P] [US2] Unit test `ValidationService.createForUser` error paths with mocked repository and connector in `apps/api/src/modules/validation/validation.service.spec.ts` (GR-040, FR-022)

**Checkpoint**: Integration tests pass for all POST error paths and 202 success

---

## Phase 3: Dashboard Integration (Priority: P1) 🎯

**Goal**: Dashboard submits frame URL via API; shows loading, success, and mapped errors

**Independent Test**: Connect (mock) → paste frame URL → submit → see queued success; paste file-only URL → see frame-required message

**Requirements**: FR-017, FR-018, FR-019, FR-020

**Plan reference**: Phase 3 — Dashboard Integration

- [ ] T019 [P] [US1] Add `createValidation(figmaUrl: string)` to `apps/web/services/validation.service.ts` calling `POST /validations` with typed request/response (FR-017)
- [ ] T020 [P] [US1] Create `apps/web/hooks/useCreateValidation.ts` — TanStack `useMutation` wrapping `createValidation`; on success invalidate `['validations']` query key (FR-017, FR-020)
- [ ] T021 [P] [US1] Add user-facing messages for `INVALID_FIGMA_URL`, `FIGMA_FRAME_REQUIRED`, `FIGMA_AUTH_FAILED`, `FIGMA_FILE_NOT_FOUND`, `FIGMA_API_ERROR` to `apps/web/lib/figma-messages.ts` (or dedicated validation-messages module) (FR-019)
- [ ] T022 [US1] Update `apps/web/components/dashboard/DashboardHome.tsx` — remove coming-soon path; use `useCreateValidation`; disable submit while pending; show success feedback with job queued copy on 202; map API errors to inline alerts via `getFigmaErrorMessage` or validation message helper (FR-018, FR-019)
- [ ] T023 [P] [US1] Update dashboard hint text — remove "coming soon" copy; clarify frame URL with node-id required until frame picker (US-009) (FR-019)
- [ ] T024 [P] [US2] Unit test dashboard submit — success shows queued message, `INVALID_FIGMA_URL` and `FIGMA_FRAME_REQUIRED` show correct copy in `apps/web/tests/unit/figma-url-submit.test.tsx` (GR-040, FR-019)

**Checkpoint**: Dashboard submit flow functional against local API with mock connector

---

## Phase 4: E2E, Regression & Documentation (Priority: P1)

**Goal**: End-to-end verification, US-007 regression, acceptance matrix, security spot-check

**Independent Test**: Full E2E submit path; disconnected regression from US-007 still passes

**Requirements**: FR-024, FR-025, FR-026, FR-027, FR-006

**Plan reference**: Phase 4 — E2E & Documentation

- [ ] T025 [US1] Create or extend Playwright spec `apps/web/tests/e2e/figma-url-submit.spec.ts` — connect Figma (mock), submit frame URL, assert success feedback (FR-024, GR-042)
- [ ] T026 [US5] Add E2E or integration regression — disconnected user submit still returns `FIGMA_NOT_CONNECTED` (FR-006, US-007 regression)
- [ ] T027 [P] [US2] E2E or unit test — file-only URL shows `FIGMA_FRAME_REQUIRED` guidance on dashboard (FR-007, GR-042)
- [ ] T028 [P] [US1] Create `specs/figma-url-submit/acceptance-matrix.md` mapping US-008 AC1–AC4 to tasks and test evidence; document US-008/US-009/US-035 boundaries (GR-043)
- [ ] T029 [P] [US4] Secure-logging spot-check — confirm PAT not in POST request logs, responses, or client-visible errors for validation create path (FR-027, GR-033)
- [ ] T030 [US1] Verify `GET /validations/:id` remains 501 stub — document in acceptance matrix as US-035/US-036 follow-up (FR-026)

**Checkpoint**: E2E green; acceptance matrix complete; ready for lead-developer handoff

---

## Task Summary

| Phase | Task IDs | Count |
|-------|----------|-------|
| 1 — Connector & Types | T001–T010 | 10 |
| 2 — API | T011–T018 | 8 |
| 3 — Dashboard | T019–T024 | 6 |
| 4 — E2E & Docs | T025–T030 | 6 |
| **Total** | T001–T030 | **30** |

---

## FR → Task Coverage

| FR | Tasks |
|----|-------|
| FR-001–FR-004 | T001–T004 |
| FR-005 | T011, T015 |
| FR-006 | T013, T026 |
| FR-007 | T013, T017, T027 |
| FR-008 | T002, T013, T017 |
| FR-009 | T012, T013 |
| FR-010 | T013, T015 |
| FR-011–FR-014 | T007–T008, T013–T014, T017 |
| FR-015–FR-016 | T005–T006, T010 |
| FR-017–FR-020 | T019–T024 |
| FR-021 | T009 |
| FR-022 | T004, T018, T024 |
| FR-023 | T017 |
| FR-024 | T025 |
| FR-025 | T028, T030 (verify out of scope) |
| FR-026 | T030 |
| FR-027 | T029 |

---

## Parallel Execution Examples

```text
# Phase 1 — run together after T001:
T002, T005, T006, T007 in parallel → then T008, T009, T010

# Phase 2 — after Phase 1:
T011, T012 in parallel → T013–T016 sequential → T017, T018 parallel

# Phase 3 — after Phase 2:
T019, T020, T021 in parallel → T022, T023 → T024

# Phase 4 — after Phase 3:
T025–T030 mostly parallel
```

---

## Out-of-Scope Guardrails (Do Not Implement)

- Frame picker UI or frame list endpoint (US-009) — FR-025
- Background worker, job stage transitions, extraction pipeline (US-035) — FR-026
- Full `GET /validations/:id` poll response (US-036)
- Idempotency-Key header handling
