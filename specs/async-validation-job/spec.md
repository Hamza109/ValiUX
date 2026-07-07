# Feature Specification: Initiate Async Validation Job

**Feature Branch**: `035-initiate-async-validation-job`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (Validation entry workflow — `docs/product/validation-entry-workflow.md`):

- **Primary input**: Frame URL with `node-id` from Figma “Copy link to selection”; every `validation_jobs` row has `figmaFileId` + `figmaNodeId` before pipeline runs (CONFIRMED — US-008 COMPLETE).
- **Figma fetch scope**: Node-scoped `GET /v1/files/{fileId}/nodes?ids={nodeId}` only — not whole-file download or frame enumeration (CONFIRMED — workflow doc).
- **US-009 file picker**: Out of scope unless explicitly marked LEGACY; US-035 assumes frame URL submit path only.
- **Pipeline approach (Option A)**: Full eight-stage pipeline skeleton with **stub/no-op** stages for `rule_validation`, `ai_review`, `scoring`, and `report_generation` emitting empty findings and a minimal persisted report so AC2 is satisfied end-to-end (PROPOSED — PM mandate July 6, 2026).
- **Job creation**: `POST /validations` already returns HTTP 202 with `queued` status (CONFIRMED — `validation.service.ts`); US-035 adds **queue enqueue** so jobs are picked up by worker.
- **Polling API**: Implement `GET /validations/{jobId}` for status polling per `api-contract.md`; progress UI deferred to US-036.

**Input**: User description: "As a Product Designer, I want to start a validation that runs in the background so that I can wait for results without the application freezing."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Queue Validation Job on Submit (Priority: P1)

An authenticated Product Designer with an active Figma connection submits a valid frame URL. The system creates a validation job in `queued` status, enqueues it for background processing, and returns a job identifier for polling.

**Why this priority**: Core async entry point (US-035 AC1; BRD §14; ADR-001). Unblocks non-blocking UX while pipeline executes.

**Independent Test**: Submit valid frame URL via `POST /validations`; verify HTTP 202 with `jobId`, `status: queued`, `pollUrl`; verify BullMQ queue receives job payload; verify job row exists with `status: queued`.

**Acceptance Scenarios**:

1. **Given** I submit a valid Figma frame URL with active connection, **When** I initiate validation, **Then** a validation job is created with `queued` status and a job identifier is returned (US-035 AC1; BRD §14).
2. **Given** job creation succeeds, **When** the API responds, **Then** HTTP 202 Accepted includes `jobId`, `status: queued`, `figmaFileId`, `figmaNodeId`, and `pollUrl` per `api-contract.md` (CONFIRMED — US-008).
3. **Given** a job is created, **When** the API transaction commits, **Then** a background queue message is enqueued with the job identifier so a worker can process it (ADR-001; A-03).
4. **Given** I am not authenticated, **When** I call `POST /validations`, **Then** the request is rejected with HTTP 401 (GR-030).
5. **Given** I attempt to poll another user's job, **When** I call `GET /validations/{jobId}`, **Then** access is denied per ownership rules (GR-031).

---

### User Story 2 — Execute Full Validation Pipeline in Background (Priority: P1)

A background worker picks up a queued validation job and executes the eight-stage pipeline: url validation → Figma fetch → design extraction → component classification → rule validation → AI review → scoring → report generation.

**Why this priority**: US-035 AC2; BRD §14 multi-stage workflow. Delivers end-to-end async processing with real extraction/classification and stub downstream stages.

**Independent Test**: Enqueue job with valid frame URL and mock Figma token; worker transitions job through all eight `current_stage` values; job ends `completed` with linked report row; stub stages produce empty findings and baseline scores.

**Acceptance Scenarios**:

1. **Given** a validation job is `queued`, **When** the worker picks up the job, **Then** job status transitions to `running` and `started_at` is set (ADR-001; `database-schema.md`).
2. **Given** the worker is processing a job, **When** each pipeline stage executes, **Then** `current_stage` updates sequentially: `url_validation` → `figma_fetch` → `design_extraction` → `component_classification` → `rule_validation` → `ai_review` → `scoring` → `report_generation` (`implementation-guidelines.md` § Validation Pipeline Stages).
3. **Given** Figma fetch succeeds, **When** design extraction runs, **Then** `extractDesign()` from `@ux-validator/design-extractor` is invoked per `design-extraction-integration.md` (US-010–US-015 COMPLETE).
4. **Given** design extraction succeeds, **When** component classification runs, **Then** `classifyComponents()` from `@ux-validator/component-classifier` is invoked per `component-classification-integration.md` (US-016–US-018 COMPLETE).
5. **Given** classification succeeds, **When** rule validation, AI review, scoring, and report generation stages run, **Then** stub implementations execute without error, emit empty or minimal findings, and produce a persisted report record (Option A — PROPOSED).
6. **Given** the pipeline completes successfully, **When** the final stage finishes, **Then** job status is `completed`, `completed_at` is set, and `GET /validations/{jobId}` returns `reportId` (BRD §14; `api-contract.md`).
7. **Given** a pipeline stage fails with a recoverable domain error, **When** the worker handles the failure, **Then** job status is `failed` with `error_code` and meaningful `error_message` (GR-012; BRD §7.2).
8. **Given** Figma API returns auth failure during fetch, **When** the worker processes the job, **Then** job fails with `FIGMA_AUTH_FAILED` and user-safe message (BRD §7.2).

---

### User Story 3 — Poll Job Status Until Completion (Priority: P1)

An authenticated user polls `GET /validations/{jobId}` to determine whether validation is in progress, completed, or failed without blocking the client application.

**Why this priority**: A-03 async job model with polling; prerequisite for US-036 progress UI; satisfies non-freezing UX goal.

**Independent Test**: Create job, poll `GET /validations/{jobId}` while `running` (verify `progress.stage`); poll after completion (verify `reportId`); poll failed job (verify `error` object).

**Acceptance Scenarios**:

1. **Given** a job is `queued` or `running`, **When** I poll `GET /validations/{jobId}`, **Then** I receive HTTP 200 with `status`, `progress.stage`, and `startedAt` when available (`api-contract.md`).
2. **Given** a job is `completed`, **When** I poll, **Then** I receive `status: completed`, `reportId`, and `completedAt` (`api-contract.md`).
3. **Given** a job is `failed`, **When** I poll, **Then** I receive `status: failed` with `error.code` and `error.message` (GR-012).
4. **Given** `GET /validations/{jobId}` is called today, **When** US-035 ships, **Then** the endpoint returns real job data instead of HTTP 501 Not Implemented (CONFIRMED gap — `validation.service.ts`).

---

### User Story 4 — Meet Performance Target for Typical Frame (Priority: P1)

For a typical single-frame design, the full pipeline completes within the BRD performance budget so designers are not left waiting excessively.

**Why this priority**: US-035 AC3; BRD §8 Performance (< 30 seconds).

**Independent Test**: Run pipeline against representative frame fixture with mock Figma connector; measure wall-clock from worker pickup to `completed`; assert < 30s p95 on CI benchmark or documented fixture.

**Acceptance Scenarios**:

1. **Given** a typical design frame (single linked node subtree), **When** validation completes, **Then** total processing time from worker pickup to `completed` is under 30 seconds (US-035 AC3; BRD §8 Performance).
2. **Given** stub stages (rules, AI, scoring, report), **When** they execute, **Then** they add negligible overhead compared to Figma fetch and extraction (PROPOSED — stub no-op design).

---

### Edge Cases

- **Worker unavailable**: Job remains `queued` until worker starts; no silent loss of queue messages (BullMQ at-least-once delivery — PROPOSED).
- **Duplicate enqueue**: Job created once; queue idempotency keyed by `jobId` to prevent double processing (PROPOSED).
- **Worker crash mid-pipeline**: Job may remain `running` — US-035 documents stale-job recovery as follow-up; initial scope sets `failed` on unhandled worker exit where detectable (PROPOSED).
- **Empty frame subtree**: Extraction returns empty datasets successfully per integration contracts; pipeline continues to classification and stub stages (CONFIRMED — design-extraction-integration.md empty success paths).
- **Extraction failure**: Job fails at `design_extraction` with structured error; no partial report persisted (CONFIRMED — integration contract failure handling).
- **Classification failure**: Job fails at `component_classification`; prior ephemeral data not exposed via API (CONFIRMED — component-classification-integration.md).
- **Token revoked mid-job**: Figma fetch fails with auth error; job `failed` with `FIGMA_AUTH_FAILED` (BRD §7.2).
- **Redis unavailable at enqueue**: `POST /validations` returns HTTP 503 with meaningful error; job row may be created in `queued` with retry policy documented (PROPOSED).
- **Very large frame**: Performance may exceed 30s — logged as warning; not blocking for US-035 unless benchmark fails on typical fixture (ASSUMPTION).
- **Concurrent jobs per user**: Multiple queued jobs process independently; no global user lock (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Job creation and enqueue**

- **FR-001**: System MUST persist validation jobs with `status: queued` on successful `POST /validations` (CONFIRMED — US-008; BRD §14).
- **FR-002**: System MUST enqueue a background processing message containing `jobId` immediately after job persistence succeeds (ADR-001; A-03).
- **FR-003**: System MUST return HTTP 202 Accepted with `jobId`, `status: queued`, and `pollUrl` on successful job creation (`api-contract.md`).

**Worker and queue infrastructure**

- **FR-004**: System MUST provide a dedicated worker process (`ux-validator-worker`) that consumes validation jobs from a Redis-backed BullMQ queue (ADR-001; `implementation-guidelines.md` — PROPOSED stack).
- **FR-005**: System MUST transition job `status` from `queued` to `running` when the worker begins processing and set `started_at` (`database-schema.md`).
- **FR-006**: System MUST update `current_stage` on the job record as each pipeline stage begins (`implementation-guidelines.md` § Validation Pipeline Stages).

**Pipeline — url_validation and figma_fetch**

- **FR-007**: Worker MUST validate job has non-null `figmaFileId` and `figmaNodeId` at `url_validation` stage; fail job if missing (CONFIRMED — validation entry workflow).
- **FR-008**: Worker MUST resolve user's Figma PAT from token vault at runtime; MUST NOT log token values (GR-032, GR-033).
- **FR-009**: Worker MUST fetch design data via node-scoped Figma API call (`fetchFigmaFileNodes`) using job `figmaFileId` and `figmaNodeId` at `figma_fetch` stage (`design-extraction-integration.md`; CONFIRMED — `figma-connector`).

**Pipeline — design_extraction**

- **FR-010**: Worker MUST invoke `extractDesign()` (or `extractDesignFromFigmaResponse`) from `@ux-validator/design-extractor` at `design_extraction` stage per `design-extraction-integration.md`.
- **FR-011**: Worker MUST fail the job with structured `error_code` and `error_message` when extraction returns `success: false` (CONFIRMED — integration contract).

**Pipeline — component_classification**

- **FR-012**: Worker MUST invoke `classifyComponents()` from `@ux-validator/component-classifier` at `component_classification` stage per `component-classification-integration.md`.
- **FR-013**: Worker MUST fail the job when classification returns `success: false` (CONFIRMED — integration contract).

**Pipeline — stub stages (Option A)**

- **FR-014**: Worker MUST execute `rule_validation` stage via stub rule-engine package returning empty findings array (PROPOSED — US-019–US-030 deferred).
- **FR-015**: Worker MUST execute `ai_review` stage via stub ai-review package returning empty findings array (PROPOSED — US-031+ deferred).
- **FR-016**: Worker MUST execute `scoring` stage via stub scoring package returning six baseline scores (0–100) per BRD §7.7 (PROPOSED — exact formula NOT EVIDENCED in BRD).
- **FR-017**: Worker MUST execute `report_generation` stage via stub report-builder producing minimal `reports` row with required fields populated (`database-schema.md`; PROPOSED).

**Job completion and failure**

- **FR-018**: Worker MUST set job `status: completed`, `completed_at`, and link `reportId` when pipeline succeeds (BRD §14).
- **FR-019**: Worker MUST set job `status: failed` with `error_code` and `error_message` when any non-recoverable stage fails (GR-012).
- **FR-020**: Worker MUST map Figma upstream failures to `FIGMA_API_ERROR`, auth failures to `FIGMA_AUTH_FAILED`, and extraction/classification domain codes to stable worker error codes (GR-021).

**Polling API**

- **FR-021**: System MUST implement `GET /validations/{jobId}` returning job status per `api-contract.md` for owning user (A-03).
- **FR-022**: `GET /validations/{jobId}` MUST return `progress.stage` mapped from `current_stage` while `status` is `running` (`api-contract.md` PROPOSED).
- **FR-023**: `GET /validations/{jobId}` MUST return `reportId` when `status` is `completed` and report exists (GR-031).
- **FR-024**: System MUST enforce job ownership on poll endpoint (GR-031).

**Shared types and documentation**

- **FR-025**: System MUST add TypeScript types for validation job detail/poll response in `packages/shared-types` (GR-021).
- **FR-026**: System MUST document worker pipeline orchestration in `docs/architecture/` integration or implementation guidelines (GR-073).

**Testing**

- **FR-027**: Pipeline orchestrator and stage transitions MUST have unit tests (GR-040).
- **FR-028**: Worker integration tests MUST verify end-to-end job lifecycle with mocked Figma connector (GR-041).
- **FR-029**: Performance benchmark test or documented manual gate MUST verify < 30s completion on typical frame fixture (GR-043; BRD §8).

### Key Entities

- **Validation Job**: Async unit of work with `id`, `userId`, `figmaFileId`, `figmaNodeId`, `figmaUrl`, `status` (`queued` | `running` | `completed` | `failed`), `currentStage`, `errorCode`, `errorMessage`, `startedAt`, `completedAt`, `createdAt` (`database-schema.md` — CONFIRMED entity exists).
- **Queue Message**: Background job payload referencing `jobId` and enqueue metadata (PROPOSED — BullMQ).
- **Report**: One-to-one with completed validation job; stores executive summary, validation summary JSON, scores, and findings placeholders (`database-schema.md` — CONFIRMED entity exists, not yet populated).
- **Pipeline Context**: In-memory structure passed between stages holding extraction output, classification output, stub findings, and scores (PROPOSED).

## Non-Functional Requirements

### Performance

- **NFR-001**: Typical single-frame validation MUST complete within 30 seconds from worker pickup to `completed` (US-035 AC3; BRD §8 Performance).
- **NFR-002**: `GET /validations/{jobId}` SHOULD respond within 500ms average (GR-051).

### Security

- **NFR-003**: Figma tokens MUST be resolved server-side only; never exposed in poll responses or logs (GR-032, GR-033).
- **NFR-004**: Users MUST only poll jobs they own (GR-031).

### Reliability

- **NFR-005**: Queue enqueue failures MUST surface meaningful API errors; MUST NOT leave orphaned jobs without documented recovery (GR-012).
- **NFR-006**: Worker MUST handle Figma transient errors with retry/backoff per connector guidelines where applicable (BRD §8 Reliability — PROPOSED).

### Accessibility

- **NFR-007**: No user-facing UI in US-035 scope; accessibility deferred to US-036 (GR-014 — Not applicable).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of valid frame URL submissions create `queued` jobs and enqueue worker messages (FR-001–FR-003).
- **SC-002**: Worker executes all eight pipeline stages in order for successful jobs; `current_stage` audit trail matches stage sequence (FR-006; US-035 AC2).
- **SC-003**: Completed jobs have persisted report rows queryable via `reportId` on poll response (FR-017, FR-018).
- **SC-004**: Typical frame fixture completes in < 30 seconds wall-clock in CI benchmark or documented acceptance run (SC-001 performance; US-035 AC3).
- **SC-005**: `GET /validations/{jobId}` returns correct status shapes for `queued`, `running`, `completed`, and `failed` without HTTP 501 (FR-021).
- **SC-006**: Failed jobs expose `error.code` and `error.message` suitable for US-036 UI mapping (FR-019; GR-012).

## Confirmed Facts

| ID | Fact | Evidence |
|----|------|----------|
| CF-001 | `POST /validations` creates jobs with `status: queued` and returns 202 with `jobId`, `pollUrl` | `apps/api/src/modules/validation/validation.service.ts` |
| CF-002 | `validation_jobs` entity has `status`, `current_stage`, `error_code`, `error_message`, `started_at`, `completed_at` | `validation-job.entity.ts` |
| CF-003 | `GET /validations/{jobId}` throws not-implemented | `validation.service.ts` `getJobForUser` |
| CF-004 | `@ux-validator/design-extractor` complete with `extractDesign()` API | `packages/design-extractor/src/index.ts` |
| CF-005 | `@ux-validator/component-classifier` complete with `classifyComponents()` API | `packages/component-classifier/src/index.ts` |
| CF-006 | Integration contracts exist for extraction and classification stages | `docs/architecture/design-extraction-integration.md`, `component-classification-integration.md` |
| CF-007 | No `apps/worker` process exists | Repository inspection |
| CF-008 | `docker-compose.yml` has PostgreSQL only — no Redis service yet | `infra/docker-compose.yml` |
| CF-009 | Eight pipeline stages defined in implementation guidelines | `docs/architecture/implementation-guidelines.md` § Validation Pipeline Stages |
| CF-010 | ADR-001 specifies async job model with polling | `docs/architecture/architecture-decisions.md` |

## Assumptions

| ID | Assumption | Blocking |
|----|------------|----------|
| A-03 | Async job model uses client polling via `GET /validations/{jobId}` | No — CONFIRMED in backlog |
| A-035-01 | BullMQ + Redis 7+ is acceptable queue stack per architecture handoff | No — PROPOSED in architecture docs |
| A-035-02 | Stub stages return empty findings and neutral baseline scores (e.g., 100 or 0 per category — implementer chooses consistent stub) | No — Option A mandate |
| A-035-03 | Ephemeral in-memory pipeline context is sufficient; object storage for design snapshots deferred to US-042 | No — ADR-004 deferred |
| A-035-04 | Single worker instance sufficient for MVP throughput | No — PROPOSED |
| A-035-05 | `url_validation` stage re-validates job fields already checked at submit — lightweight guard | No — PROPOSED |

## Dependencies

| Dependency | Status | US-035 Usage |
|------------|--------|--------------|
| US-003 Session protection | COMPLETE | Auth on API and worker job ownership |
| US-005 Figma connection | COMPLETE | PAT vault for Figma fetch |
| US-008 Frame URL submit | COMPLETE | Job creation baseline |
| US-010–US-015 Design extraction | COMPLETE | `extractDesign()` in pipeline |
| US-016–US-018 Component classification | COMPLETE | `classifyComponents()` in pipeline |
| US-009 Frame picker | OPTIONAL/LEGACY | Not required for primary workflow |

## Out Of Scope

| Item | Owner |
|------|-------|
| Progress UI, stage percent, loading animations | US-036 |
| Validation history UI enhancements | US-037 |
| Interactive report viewing UI | US-038 |
| Full rule engine implementations (typography, color, layout, etc.) | US-019–US-030 |
| Full AI review with LLM provider | US-031+ |
| PDF/JSON export | US-039–US-041 |
| Ephemeral object storage TTL and consent workflows | US-042 |
| File-only URL frame picker flow | US-009 (LEGACY secondary) |
| WebSocket or SSE push notifications | Future enhancement per ADR-001 |
| Horizontal worker autoscaling / Kubernetes deployment | ADR-012 deferred |

## Open Questions

| ID | Question | Impact | Blocking |
|----|----------|--------|----------|
| OQ-035-01 | Exact stub baseline score values for six categories when no rules run | Report preview semantics | No — stub may use neutral placeholder |
| OQ-035-02 | Stale `running` job recovery policy (timeout, re-queue) | Operational reliability | No — document follow-up |
| OQ-035-03 | Whether to add Redis to `docker-compose.yml` or document external Redis for local dev | Developer setup | No — plan proposes docker-compose addition |

## Requirement Traceability

| Requirement ID | Source | Evidence |
|----------------|--------|----------|
| FR-001 | US-035 AC1 | US-008; `validation.service.ts` |
| FR-002 | ADR-001; A-03 | Architecture decisions |
| FR-003 | US-035 AC1 | `api-contract.md` POST /validations |
| FR-004 | ADR-001 | Implementation guidelines; PM mandate |
| FR-005 | BRD §14 | `database-schema.md` |
| FR-006 | BRD §14 | `implementation-guidelines.md` stages |
| FR-007 | Validation entry workflow | `validation-entry-workflow.md` |
| FR-008 | BRD §7.2; GR-032 | Token vault pattern US-005 |
| FR-009 | BRD §14 | `design-extraction-integration.md` |
| FR-010 | US-035 AC2 | `design-extraction-integration.md` |
| FR-011 | Integration contract | `design-extraction-integration.md` failure table |
| FR-012 | US-035 AC2 | `component-classification-integration.md` |
| FR-013 | Integration contract | `component-classification-integration.md` |
| FR-014 | Option A; US-035 scope | PM mandate; US-019 deferred |
| FR-015 | Option A | US-031 deferred |
| FR-016 | BRD §7.7 | ADR-007 PROPOSED |
| FR-017 | BRD §7.9 | `database-schema.md` reports |
| FR-018 | US-035 AC2 | BRD §14 |
| FR-019 | GR-012 | BRD §7.2 |
| FR-020 | GR-021 | `api-contract.md` error codes |
| FR-021 | A-03 | `api-contract.md` GET /validations/{jobId} |
| FR-022 | US-036 prerequisite | `api-contract.md` progress object |
| FR-023 | BRD §14 | Report linkage |
| FR-024 | GR-031 | Ownership service |
| FR-025 | GR-021 | shared-types pattern |
| FR-026 | GR-073 | Architecture docs |
| FR-027 | GR-040 | Constitution |
| FR-028 | GR-041 | Constitution |
| FR-029 | US-035 AC3; GR-043 | BRD §8 Performance |
| NFR-001 | US-035 AC3 | BRD §8 |
| NFR-003 | GR-032, GR-033 | Constitution |
| NFR-004 | GR-031 | Constitution |
