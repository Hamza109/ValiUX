# Tasks: Initiate Async Validation Job

**Input**: Design documents from `/specs/async-validation-job/`

**Prerequisites**: `plan.md`, `spec.md`, **US-008 COMPLETE** (`POST /validations` 202 queued), **US-005 COMPLETE** (Figma PAT vault), **US-010–US-015 COMPLETE** (`extractDesign()`), **US-016–US-018 COMPLETE** (`classifyComponents()`)

**Tests**: Unit tests for orchestrator and stages (GR-040); worker integration tests with mock Figma (GR-041); performance benchmark for < 30s typical frame (GR-043, FR-029). No web UI tasks — US-036 deferred.

**Organization**: Tasks grouped by user story from `spec.md`. Branch `035-initiate-async-validation-job`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no blocking dependency)
- **[Story]**: `[US1]`–`[US4]` per spec.md user stories

---

## Phase 1: Setup — Infrastructure & Stub Packages (Priority: P1) 🎯

**Goal**: Redis in docker-compose; worker app scaffold; four stub domain packages; BullMQ dependencies

**Independent Test**: `docker compose -f infra/docker-compose.yml up -d` starts postgres + redis; `npm run build` includes new packages

**Requirements**: FR-004, FR-014–FR-017

**Plan reference**: Phase 1 — Setup & Infrastructure

- [ ] T001 Add Redis 7+ service to `infra/docker-compose.yml` with port mapping and volume; document `REDIS_URL` default `redis://localhost:6379` (plan OQ-035-03; FR-004)
- [ ] T002 [P] Create `apps/worker/package.json` workspace `@ux-validator/worker` with scripts `start`, `start:dev`, `build`, `test`; Node 20+ engines (FR-004)
- [ ] T003 [P] Create `apps/worker/tsconfig.json` extending monorepo base; path aliases to `packages/*` (FR-004)
- [ ] T004 [P] Add `bullmq` and `ioredis` dependencies to `apps/api/package.json` and `apps/worker/package.json` (FR-004)
- [ ] T005 [P] Create `packages/rule-engine/package.json` workspace `@ux-validator/rule-engine` with `src/index.ts` exporting `runRuleValidation()` returning `{ success: true, findings: [] }` (FR-014)
- [ ] T006 [P] Create `packages/ai-review/package.json` workspace `@ux-validator/ai-review` with `runAiReview()` stub returning empty findings (FR-015)
- [ ] T007 [P] Create `packages/scoring/package.json` workspace `@ux-validator/scoring` with `computeScores()` returning six BRD score types at stub baseline 100 (FR-016; PA-004)
- [ ] T008 [P] Create `packages/report-builder/package.json` workspace `@ux-validator/report-builder` with `buildReport()` returning minimal `ReportPayload` (executive summary placeholder, empty JSON arrays) (FR-017)
- [ ] T009 Add unit tests `packages/rule-engine/test/stub.spec.ts`, `packages/ai-review/test/stub.spec.ts`, `packages/scoring/test/stub.spec.ts`, `packages/report-builder/test/stub.spec.ts` asserting return shapes (FR-027)
- [ ] T010 Update root `package.json` `build` script to include new packages and `apps/worker` (plan Phase 7)

**Checkpoint**: Redis runs locally; stub packages build and export contracts

---

## Phase 2: Foundational — Queue, Repository & Shared Types (Priority: P1) 🎯 BLOCKING

**Goal**: BullMQ producer in API; repository status updates; report persistence; shared poll types

**Independent Test**: Mock queue receives payload on job create; `updateStatus` persists stage; types compile in API

**Requirements**: FR-002, FR-005, FR-006, FR-017, FR-025

**Plan reference**: Phase 2 — Foundational

**⚠️ CRITICAL**: Blocks all pipeline and poll work

- [ ] T011 Create `apps/api/src/modules/queue/validation-job.queue.ts` — define queue name `validation-jobs`, payload type `{ jobId: string }` (FR-002; PA-002)
- [ ] T012 Create `apps/api/src/modules/queue/queue.module.ts` — BullMQ connection from `REDIS_URL` env; export queue provider (FR-004)
- [ ] T013 Create `apps/api/src/modules/validation/validation-queue.service.ts` — `enqueue(jobId)` method with error mapping to `QUEUE_UNAVAILABLE` on failure (FR-002; NFR-005)
- [ ] T014 Modify `apps/api/src/modules/validation/validation.module.ts` — import `QueueModule`, register `ValidationQueueService` (FR-002)
- [ ] T015 Modify `apps/api/src/infrastructure/database/repositories/validation-job.repository.ts` — add `updateStatus(id, { status, currentStage, errorCode, errorMessage, startedAt, completedAt })` and `findByIdWithReport(id)` (FR-005, FR-006)
- [ ] T016 Create `apps/api/src/infrastructure/database/repositories/report.repository.ts` — `createFromPayload(jobId, userId, payload)` inserting `reports` + six `report_scores` rows (FR-017)
- [ ] T017 [P] Extend `packages/shared-types/src/validation.ts` — add `ValidationJobProgress`, `ValidationJobDetail`, `ValidationJobStatus` types per `api-contract.md` (FR-025)
- [ ] T018 [P] Export new types from `packages/shared-types/src/index.ts` and rebuild package (FR-025)
- [ ] T019 Create `apps/api/src/modules/validation/utils/stage-progress.util.ts` — map `current_stage` to `percentComplete` using stage index / 8 (FR-022; PA-006)
- [ ] T020 Unit test `apps/api/test/validation-job.repository.spec.ts` — `updateStatus` transitions and timestamps (GR-041)
- [ ] T021 Unit test `apps/api/test/stage-progress.util.spec.ts` — percent mapping for all eight stages (FR-022)

**Checkpoint**: Queue module wired; repository methods tested; shared types available

---

## Phase 3: User Story 1 — Queue Job on Submit (Priority: P1) 🎯

**Goal**: `POST /validations` enqueues worker message after job persistence

**Independent Test**: POST valid frame URL → job row `queued` + queue job added (mock BullMQ in test)

**Requirements**: FR-001, FR-002, FR-003

**Plan reference**: Phase 3 — User Story 1

- [ ] T022 [US1] Modify `apps/api/src/modules/validation/validation.service.ts` `createForUser` — call `validationQueueService.enqueue(job.id)` after `validationJobRepository.create` succeeds (FR-002)
- [ ] T023 [US1] Handle enqueue failure in `validation.service.ts` — throw `ServiceUnavailableException` with `QUEUE_UNAVAILABLE` when Redis down; job row remains `queued` (NFR-005)
- [ ] T024 [US1] Integration test `apps/api/test/validation-create.integration.spec.ts` — mock queue; assert enqueue called with `jobId` on 202 response (FR-002, FR-003)
- [ ] T025 [US1] Regression test — existing US-008 validation rejects (invalid URL, no connection) still do not enqueue (FR-001)

**Checkpoint**: Job creation enqueues; failures surface 503

---

## Phase 4: User Story 2 — Pipeline Execution (Priority: P1) 🎯

**Goal**: Worker consumes queue, runs eight stages, persists report on success

**Independent Test**: Enqueue job with mock Figma → job `completed`, report exists, all stages recorded

**Requirements**: FR-004–FR-020, FR-027, FR-028

**Plan reference**: Phase 4 — User Story 2

### Worker scaffold

- [ ] T026 [US2] Create `apps/worker/src/main.ts` — bootstrap worker module, graceful shutdown on SIGTERM (FR-004)
- [ ] T027 [US2] Create `apps/worker/src/worker.module.ts` — TypeORM, vault, repositories, pipeline providers (PA-003)
- [ ] T028 [US2] Create `apps/worker/src/pipeline/pipeline.types.ts` — `PipelineStageName` union (8 values), `PipelineContext`, `StageResult` (FR-006)
- [ ] T029 [US2] Create `apps/worker/src/pipeline/pipeline.context.ts` — mutable context holding job, token, figma response, extraction, classification, findings, scores (plan Technical Approach)

### Stage handlers

- [ ] T030 [P] [US2] Create `apps/worker/src/pipeline/stages/url-validation.stage.ts` — assert `figmaFileId` and `figmaNodeId` non-null; fail with `INVALID_JOB_TARGET` if missing (FR-007)
- [ ] T031 [P] [US2] Create `apps/worker/src/pipeline/stages/figma-fetch.stage.ts` — resolve PAT via vault; call `fetchFigmaFileNodes` from `@ux-validator/figma-connector`; map auth/404/502 errors (FR-008, FR-009, FR-020)
- [ ] T032 [P] [US2] Create `apps/worker/src/pipeline/stages/design-extraction.stage.ts` — `extractDesignFromFigmaResponse`; fail job on `success: false` (FR-010, FR-011)
- [ ] T033 [P] [US2] Create `apps/worker/src/pipeline/stages/component-classification.stage.ts` — `toComponentClassificationInput` + `classifyComponents`; fail on `success: false` (FR-012, FR-013)
- [ ] T034 [P] [US2] Create `apps/worker/src/pipeline/stages/rule-validation.stage.ts` — delegate to `@ux-validator/rule-engine` `runRuleValidation` (FR-014)
- [ ] T035 [P] [US2] Create `apps/worker/src/pipeline/stages/ai-review.stage.ts` — delegate to `@ux-validator/ai-review` (FR-015)
- [ ] T036 [P] [US2] Create `apps/worker/src/pipeline/stages/scoring.stage.ts` — delegate to `@ux-validator/scoring` (FR-016)
- [ ] T037 [P] [US2] Create `apps/worker/src/pipeline/stages/report-generation.stage.ts` — `buildReport` + `ReportRepository.createFromPayload`; return `reportId` (FR-017)

### Orchestrator & processor

- [ ] T038 [US2] Create `apps/worker/src/pipeline/pipeline.orchestrator.ts` — run stages in order; update `current_stage` before each; short-circuit on failure; return reportId or error (FR-006, FR-018, FR-019)
- [ ] T039 [US2] Create `apps/worker/src/validation-job.processor.ts` — BullMQ `Worker` on `validation-jobs`; load job; set `running`/`started_at`; invoke orchestrator; set `completed` or `failed` (FR-005, FR-018, FR-019)
- [ ] T040 [US2] Create `apps/worker/src/pipeline/utils/error-mapper.ts` — map Figma/extraction/classification codes to stable worker `error_code` strings (FR-020)

### Tests

- [ ] T041 [US2] Unit test `apps/worker/test/pipeline.orchestrator.spec.ts` — stage order, failure stops pipeline, context passed between stages (FR-027)
- [ ] T042 [P] [US2] Unit tests for each stage in `apps/worker/test/stages/` with mocked dependencies (FR-027)
- [ ] T043 [US2] Integration test `apps/worker/test/validation-job.processor.integration.spec.ts` — full pipeline with `FIGMA_CONNECTOR_MOCK=true`; assert job `completed`, report row, stage sequence (FR-028)
- [ ] T044 [US2] Integration test failure path — extraction failure leaves job `failed` with `error_code` set; no report row (FR-011, FR-019)

**Checkpoint**: Worker processes queued jobs end-to-end with stubs

---

## Phase 5: User Story 3 — Poll Job Status (Priority: P1) 🎯

**Goal**: `GET /validations/{jobId}` returns real status for owning user

**Independent Test**: Poll queued/running/completed/failed jobs; 403 for non-owner; no 501

**Requirements**: FR-021–FR-024

**Plan reference**: Phase 5 — User Story 3

- [ ] T045 [US3] Implement `apps/api/src/modules/validation/validation.service.ts` `getJobForUser` — load job with report; map to `ValidationJobDetail`; remove `throwNotImplemented` (FR-021)
- [ ] T046 [US3] Map `queued` — return `{ jobId, status: 'queued' }` without progress (FR-021)
- [ ] T047 [US3] Map `running` — include `progress.stage` from `currentStage` and `percentComplete` via `stage-progress.util` (FR-022)
- [ ] T048 [US3] Map `completed` — include `reportId`, `completedAt` (FR-023)
- [ ] T049 [US3] Map `failed` — include `error.code` and `error.message` from job columns (FR-019, GR-012)
- [ ] T050 [US3] Modify `apps/api/src/modules/validation/validation.controller.ts` — update Swagger: replace 501 response with 200 `ValidationJobDetail` schema (FR-021)
- [ ] T051 [US3] Integration test `apps/api/test/validation-get.integration.spec.ts` — poll each status shape; 404 unknown job; 403 foreign user (FR-024, GR-031)

**Checkpoint**: Poll API functional; replaces 501 stub

---

## Phase 6: User Story 4 — Performance Benchmark (Priority: P1) 🎯

**Goal**: Verify < 30s typical frame processing with mock Figma

**Independent Test**: Benchmark script completes under 30s on documented fixture

**Requirements**: FR-029, NFR-001, SC-004

**Plan reference**: Phase 6 — User Story 4

- [ ] T052 [US4] Add fixture `apps/worker/test/fixtures/typical-frame-nodes.json` — representative single-frame Figma nodes response (US-035 AC3)
- [ ] T053 [US4] Create `apps/worker/test/pipeline.benchmark.spec.ts` — run orchestrator with mock connector + fixture; assert wall-clock < 30s (FR-029; skip in CI if flaky — document threshold)
- [ ] T054 [US4] Add `npm run benchmark:pipeline -w @ux-validator/worker` script for local performance gate (FR-029)
- [ ] T055 [US4] Document typical fixture characteristics and benchmark command in `docs/architecture/validation-pipeline-integration.md` § Performance (FR-026)

**Checkpoint**: Performance gate documented and testable

---

## Phase 7: Polish & Cross-Cutting (Priority: P1)

**Goal**: Architecture doc, env samples, deployment readiness, regression

**Requirements**: FR-026, GR-073, GR-080

**Plan reference**: Phase 7 — Polish

- [ ] T056 Create `docs/architecture/validation-pipeline-integration.md` — end-to-end flow, stage table, error codes, links to extraction/classification contracts (FR-026)
- [ ] T057 [P] Add `REDIS_URL` to `apps/api/.env.example` and `apps/worker/.env.example` (FR-004)
- [ ] T058 [P] Document worker startup in `README.md` or `apps/worker/README.md` — requires postgres + redis; `npm run start:dev -w @ux-validator/worker` (GR-080)
- [ ] T059 Regression — `npm run test -w @ux-validator/api` and `npm run test -w @ux-validator/worker` pass (GR-072)
- [ ] T060 Security audit — verify worker logs do not emit PAT or raw Authorization headers (GR-033; NFR-003)
- [ ] T061 Verify `GET /validations` list unchanged for US-037 compatibility — no breaking response changes (regression)

**Checkpoint**: Documentation complete; ready for lead-developer handoff

---

## Dependencies & Execution Order

```text
Phase 1 (Setup)
    ↓
Phase 2 (Foundational) — BLOCKS Phases 3–6
    ↓
Phase 3 (US1 Enqueue) ──┐
Phase 4 (US2 Pipeline) ─┼── Phase 4 requires Phase 2; can start after T015–T018
Phase 5 (US3 Poll)     ─┘── Phase 5 requires T015 + completed jobs from Phase 4 for full test
    ↓
Phase 6 (US4 Benchmark) — requires Phase 4 orchestrator
    ↓
Phase 7 (Polish)
```

**Parallel opportunities**: T005–T008 stub packages; T030–T037 stage handlers after T028; T042 stage unit tests

---

## Implementation Strategy

### MVP-first path

1. Phases 1–2: infrastructure blocking
2. Phase 4 worker pipeline (can develop with manual job insert before Phase 3 enqueue)
3. Phase 3 wire enqueue
4. Phase 5 poll API
5. Phase 6 benchmark
6. Phase 7 docs

### Incremental delivery

- **Milestone A**: Worker runs pipeline from manually inserted `queued` job (no enqueue)
- **Milestone B**: POST enqueues + poll API
- **Milestone C**: Benchmark + docs

---

## Definition of Done

- [ ] All US-035 acceptance criteria satisfied (queued job + enqueue, eight-stage pipeline, < 30s typical frame)
- [ ] FR-001–FR-029 implemented per plan coverage matrix
- [ ] `GET /validations/{jobId}` no longer returns 501
- [ ] Unit and integration tests pass (`api` + `worker`)
- [ ] `validation-pipeline-integration.md` published
- [ ] No PAT or secrets in logs (GR-033)
- [ ] Code review approved

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| spec.md | `specs/async-validation-job/spec.md` |
| plan.md | `specs/async-validation-job/plan.md` |
| Constitution | `.specify/memory/constitution.md` |
| Validation service | `apps/api/src/modules/validation/validation.service.ts` |
| Validation job entity | `apps/api/src/infrastructure/database/entities/validation-job.entity.ts` |
| Design extraction integration | `docs/architecture/design-extraction-integration.md` |
| Classification integration | `docs/architecture/component-classification-integration.md` |

---

## Open Questions / Discovery Tasks

| ID | Task | Notes |
|----|------|-------|
| OQ-035-02 | Stale `running` job sweep | Out of US-035 scope — document in integration doc |
| OQ-035-01 | Stub score values | PA-004: use 100; adjust in T007 if product changes |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 | FR-004, FR-014–FR-017 | Phase 1 | plan § Stub packages |
| Phase 2 | FR-002, FR-005–FR-006, FR-017, FR-025 | Phase 2 | plan § Foundational |
| Phase 3 | FR-001–FR-003 | Phase 3 | spec US1 |
| Phase 4 | FR-004–FR-020, FR-027–FR-028 | Phase 4 | spec US2; integration docs |
| Phase 5 | FR-021–FR-024 | Phase 5 | spec US3; api-contract.md |
| Phase 6 | FR-029, NFR-001 | Phase 6 | spec US4; BRD §8 |
| Phase 7 | FR-026, GR-073, GR-080 | Phase 7 | plan § Polish |

**Total tasks**: 61 (T001–T061)
