# Implementation Plan: Initiate Async Validation Job

**Branch**: `035-initiate-async-validation-job` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/async-validation-job/spec.md`

## Summary

Deliver the **async validation pipeline** for US-035: enqueue jobs on `POST /validations`, run a new **`apps/worker`** process (`ux-validator-worker`) backed by **Redis + BullMQ**, orchestrate all **eight pipeline stages** with real **Figma fetch**, **`extractDesign()`**, and **`classifyComponents()`**, plus **stub packages** for rules/AI/scoring/report that emit empty findings and a minimal persisted report. Implement **`GET /validations/{jobId}`** for polling. Jobs currently remain `queued` indefinitely — US-035 closes that gap.

**US-035 vs upstream/downstream boundary:**

| Story | Scope | US-035 action |
|-------|-------|---------------|
| US-008 | Job creation 202 queued | **Reuse** — add queue enqueue after `create()` |
| US-010–US-015 | Design extraction library | **Consume** — `extractDesign()` in worker |
| US-016–US-018 | Component classification library | **Consume** — `classifyComponents()` in worker |
| US-019–US-030 | Rule validators | **Stub** — empty findings via `rule-engine` skeleton |
| US-031+ | AI review | **Stub** — empty findings via `ai-review` skeleton |
| US-036 | Progress UI | **Out of scope** — poll API only |
| US-037 | History UI | **Out of scope** |
| US-038 | Report viewing UI | **Out of scope** — report row persisted only |

**Technical approach (Option A — CONFIRMED by spec stakeholder decisions):**

1. Add **Redis 7+** to `infra/docker-compose.yml`; configure `REDIS_URL` for API and worker.
2. Create **`apps/worker`** NestJS/Node standalone process subscribing to BullMQ queue `validation-jobs`.
3. On `POST /validations` success, **enqueue** `{ jobId }` after DB commit.
4. Worker loads job, resolves PAT, runs **pipeline orchestrator** updating `current_stage` and `status`.
5. Create minimal packages: `rule-engine`, `ai-review`, `scoring`, `report-builder` with stub exports.
6. Implement **`ValidationJobRepository.updateStatus()`** and **`ReportRepository.create()`**.
7. Replace `getJobForUser` 501 stub with real poll response per `api-contract.md`.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED** (`package.json` engines)

**Primary Dependencies**: NestJS API (**CONFIRMED**), BullMQ + ioredis (**PROPOSED** — ADR-001 architecture handoff), `@ux-validator/figma-connector`, `@ux-validator/design-extractor`, `@ux-validator/component-classifier` (**CONFIRMED**)

**Storage**: PostgreSQL 16 (**CONFIRMED** — `docker-compose.yml`); Redis 7+ queue (**PROPOSED** — not in compose yet)

**Testing**: Jest unit + integration (**CONFIRMED** — GR-040, GR-041); pipeline E2E with mock Figma (**PROPOSED**)

**Target Platform**: Monorepo — `apps/api`, new `apps/worker`, new `packages/*` stubs — **PROPOSED**

**Project Type**: Turborepo/npm workspaces — **CONFIRMED**

**Performance Goals**: < 30s typical frame end-to-end (BRD §8; US-035 AC3)

**Constraints**: Node-scoped Figma fetch only; no UI changes; frame URL with `node-id` assumed on every job

**Scale/Scope**: ~15–25 new/modified packages and app files; 1 docker-compose service addition; 4 stub packages

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic not in UI | GR-001 | **Pass** (planned) | Worker + services only; no web changes | — |
| Single responsibility | GR-002 | **Pass** (planned) | Separate orchestrator, stage handlers, stub packages | ADR-005/007 pattern |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse extractor, classifier, connector, job entity | CF-004–CF-006 |
| No circular deps | GR-004 | **Pass** (planned) | Worker depends on packages; packages do not depend on worker | — |
| Input validation | GR-020 | **Pass** (planned) | url_validation stage + existing POST validation | FR-007 |
| Consistent API responses | GR-021 | **Pass** (planned) | Poll response types in shared-types | FR-025 |
| Error handling | GR-022 | **Pass** (planned) | Stage failure → job failed; no unhandled throws | FR-019 |
| Auth protection | GR-030 | **Pass** (CONFIRMED) | Existing guards on poll endpoint | — |
| Authorization | GR-031 | **Pass** (planned) | `ResourceOwnershipService` on GET :id | FR-024 |
| Secret management | GR-032 | **Pass** (planned) | Token vault in worker only | FR-008 |
| Secure logging | GR-033 | **Pass** (planned) | Redact tokens in worker logs | NFR-003 |
| Unit tests | GR-040 | **Pass** (planned) | Orchestrator + stub package tests | FR-027 |
| Integration tests | GR-041 | **Pass** (planned) | Worker lifecycle with mocks | FR-028 |
| Acceptance verification | GR-043 | **Pass** (planned) | Performance benchmark task | FR-029 |
| Anti-hallucination | GR-093 | **Pass** | Confirmed vs proposed labeled | CF table in spec |
| Evidence traceability | GR-094 | **Pass** | Coverage matrix below | — |

**Post-design re-check:** No constitution violations requiring Complexity Tracking.

---

## Project Structure

### Documentation (this feature)

```text
specs/async-validation-job/
├── spec.md
├── plan.md              # This file
├── tasks.md
└── validation-report.md
```

### Source Code (PROPOSED)

```text
infra/docker-compose.yml                          # MODIFY — add redis service

apps/api/src/
├── modules/validation/
│   ├── validation.service.ts                     # MODIFY — enqueue on create; implement getJobForUser
│   ├── validation.module.ts                      # MODIFY — import queue module
│   └── validation-queue.service.ts               # NEW — BullMQ producer
├── modules/queue/
│   ├── queue.module.ts                           # NEW — shared BullMQ config
│   └── validation-job.queue.ts                   # NEW — queue name + payload type
└── infrastructure/database/repositories/
    ├── validation-job.repository.ts              # MODIFY — updateStatus, findByIdWithReport
    └── report.repository.ts                      # NEW — create minimal report + scores

apps/worker/                                      # NEW — ux-validator-worker
├── package.json
├── src/
│   ├── main.ts
│   ├── worker.module.ts
│   ├── validation-job.processor.ts               # BullMQ consumer
│   ├── pipeline/
│   │   ├── pipeline.orchestrator.ts              # Stage sequencing
│   │   ├── pipeline.context.ts                   # In-memory context type
│   │   ├── stages/
│   │   │   ├── url-validation.stage.ts
│   │   │   ├── figma-fetch.stage.ts
│   │   │   ├── design-extraction.stage.ts
│   │   │   ├── component-classification.stage.ts
│   │   │   ├── rule-validation.stage.ts          # Delegates to rule-engine stub
│   │   │   ├── ai-review.stage.ts
│   │   │   ├── scoring.stage.ts
│   │   │   └── report-generation.stage.ts
│   │   └── pipeline.types.ts
│   └── infrastructure/                           # DB + vault access (shared pattern with API)
└── test/
    ├── pipeline.orchestrator.spec.ts
    └── validation-job.processor.integration.spec.ts

packages/rule-engine/                             # NEW — stub
packages/ai-review/                               # NEW — stub
packages/scoring/                                 # NEW — stub
packages/report-builder/                          # NEW — stub

packages/shared-types/src/
└── validation.ts                                 # MODIFY — ValidationJobDetail, progress types

docs/architecture/
└── validation-pipeline-integration.md            # NEW — end-to-end worker contract
```

---

## Complexity Tracking

No constitution violations. Stub packages intentionally minimal to avoid scope creep; full implementations deferred to US-019+.

---

## Technical Approach

### Confirmed architecture

- **Async job model** (ADR-001): POST returns 202; client polls GET.
- **Eight stages** (`implementation-guidelines.md`): `url_validation` → `figma_fetch` → `design_extraction` → `component_classification` → `rule_validation` → `ai_review` → `scoring` → `report_generation`.
- **Extraction input**: Job `figmaFileId` + `figmaNodeId`; `fetchFigmaFileNodes` → `extractDesignFromFigmaResponse` (`design-extraction-integration.md`).
- **Classification input**: `toComponentClassificationInput(extraction)` → `classifyComponents()` (`component-classification-integration.md`).
- **Job entity fields** already exist for status tracking (`validation-job.entity.ts`).

### Proposed architecture

**Queue producer (API)**

```text
POST /validations
  → validationJobRepository.create({ status: 'queued', ... })
  → validationQueueService.enqueue({ jobId })
  → return 202
```

On enqueue failure after DB create: log error; return 503 `QUEUE_UNAVAILABLE` (PROPOSED); job remains `queued` for manual retry or future reconciliation (OQ-035-02).

**Queue consumer (worker)**

```text
BullMQ job { jobId }
  → load ValidationJob + userId
  → updateStatus('running', stage='url_validation', startedAt=now)
  → PipelineOrchestrator.run(job):
       url_validation → figma_fetch → design_extraction → component_classification
       → rule_validation (stub) → ai_review (stub) → scoring (stub) → report_generation (stub)
  → on success: updateStatus('completed', completedAt, link reportId)
  → on failure: updateStatus('failed', errorCode, errorMessage)
```

**Stage handler pattern**

Each stage implements:

```typescript
interface PipelineStage {
  readonly name: PipelineStageName;
  execute(ctx: PipelineContext): Promise<StageResult>;
}
```

`StageResult` is either `{ ok: true }` or `{ ok: false; errorCode: string; errorMessage: string }`.

**Stub package contracts (PROPOSED)**

| Package | Export | Stub behavior |
|---------|--------|---------------|
| `@ux-validator/rule-engine` | `runRuleValidation(input)` | `{ success: true, findings: [] }` |
| `@ux-validator/ai-review` | `runAiReview(input)` | `{ success: true, findings: [] }` |
| `@ux-validator/scoring` | `computeScores(input)` | Six scores at stub baseline (e.g. 100 each — OQ-035-01) |
| `@ux-validator/report-builder` | `buildReport(input)` | Minimal `ReportPayload` with empty arrays + executive summary placeholder |

**Poll API mapping**

| DB state | API response |
|----------|--------------|
| `queued` | `{ status: 'queued', jobId }` |
| `running` | `{ status: 'running', progress: { stage: currentStage, percentComplete: derived } }` |
| `completed` | `{ status: 'completed', reportId, completedAt }` |
| `failed` | `{ status: 'failed', error: { code, message } }` |

`percentComplete`: PROPOSED linear map from stage index (0–100) — exact UX in US-036.

---

## Architecture Impact

| Area | Impact | Evidence |
|------|--------|----------|
| **Frontend** | None | Spec Out of Scope; US-036 |
| **Backend API** | Modify validation service; add queue producer; implement GET :id | CF-001, CF-003 |
| **Worker** | New `apps/worker` process | CF-007 — not present |
| **Database** | Use existing tables; add repository methods; optional `report_scores` inserts | `report.entity.ts`, `database-schema.md` |
| **Infrastructure** | Add Redis to docker-compose; env vars | CF-008 |
| **Domain packages** | 4 new stub packages; consume 3 existing | `packages/` listing |
| **AI Components** | Stub only — no LLM calls | US-031 deferred |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `ValidationQueueService` | CREATE (API) | Enqueue job after create |
| `QueueModule` | CREATE (API) | BullMQ connection config |
| `ValidationJobProcessor` | CREATE (worker) | BullMQ worker consumer |
| `PipelineOrchestrator` | CREATE (worker) | Sequential stage execution |
| Stage handlers (×8) | CREATE (worker) | Single-stage logic |
| `ValidationJobRepository` | MODIFY | `updateStatus`, `findByIdWithReport` |
| `ReportRepository` | CREATE | Persist minimal report + scores |
| `ValidationService` | MODIFY | Enqueue + `getJobForUser` implementation |
| `@ux-validator/rule-engine` | CREATE (stub) | Empty findings |
| `@ux-validator/ai-review` | CREATE (stub) | Empty findings |
| `@ux-validator/scoring` | CREATE (stub) | Baseline scores |
| `@ux-validator/report-builder` | CREATE (stub) | Report payload builder |
| `shared-types/validation.ts` | MODIFY | Poll response types |
| `validation-pipeline-integration.md` | CREATE | Architecture contract |

---

## Data Model Changes

**No new tables or migrations required** — **CONFIRMED** existing schema supports US-035.

**Modified usage:**

| Entity | Change |
|--------|--------|
| `validation_jobs` | Populate `current_stage`, `started_at`, `completed_at`, `error_*` during pipeline |
| `reports` | INSERT on successful `report_generation` stage |
| `report_scores` | INSERT six rows per report (stub scores) — **PROPOSED** per `database-schema.md` |
| `findings` | Optional: skip in stub (zero rows) — US-019+ populates |

**Validation rules:**

- `status` transitions: `queued` → `running` → (`completed` | `failed`) — no backward transitions in MVP.
- `figma_node_id` MUST be non-null before worker starts (enforced at `url_validation`).

---

## API Design

### Modified: `POST /validations`

No contract change. **Internal change**: enqueue after `create()`.

### Implemented: `GET /validations/{jobId}`

**PROPOSED** — replaces 501 stub.

**Response models** (add to `shared-types`):

```typescript
interface ValidationJobProgress {
  stage: string;
  percentComplete: number;
}

interface ValidationJobDetail {
  jobId: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress?: ValidationJobProgress;
  reportId?: string;
  startedAt?: string;
  completedAt?: string;
  error?: { code: string; message: string };
}
```

**Errors:** 401 unauthenticated; 403 not owner; 404 job not found.

### New internal: Queue payload

```typescript
interface ValidationJobQueuePayload {
  jobId: string;
}
```

---

## UI / UX Changes

**Not applicable** — US-035 is backend/worker only. US-036 will consume poll API.

---

## Security Considerations

| Topic | Approach |
|-------|----------|
| Authentication | Existing JWT guards on poll endpoint (GR-030) |
| Authorization | `ResourceOwnershipService.assertJobOwner` before returning job detail (GR-031) |
| Input validation | url_validation stage; existing POST DTO (GR-020) |
| Sensitive data | PAT resolved in worker via `TokenVaultService`; never in API response (GR-032) |
| Logging | Structured logs with `jobId`, `stage`; redact tokens and URLs with secrets (GR-033) |
| Redis | Local dev password optional; production TLS — PROPOSED follow-up |

---

## Performance Considerations

| Topic | Approach |
|-------|----------|
| 30s target | Profile Figma fetch + extraction on typical fixture; stub stages O(1) |
| Caching | None in US-035 |
| DB | Single job row updates per stage (8 updates max); report insert once |
| Scalability | Single worker MVP; BullMQ supports horizontal workers later |
| Benchmark | CI job or `npm run benchmark:pipeline` script with mock connector |

---

## Testing Strategy

### Unit Tests

- `PipelineOrchestrator`: stage order, failure short-circuit, context passing
- Each stage handler with mocked dependencies
- Stub packages: return shape contracts
- `ValidationService.getJobForUser`: response mapping per status
- Stage percent calculation utility

### Integration Tests

- API: POST creates job + enqueue (mock queue)
- Worker: full pipeline with `FIGMA_CONNECTOR_MOCK=true` and in-memory DB
- Repository: status transitions and report creation

### End-to-End Tests

- Deferred to US-036 UI journey; US-035 provides API-level integration test as critical path proxy (GR-042 partial)

### Acceptance Tests

- Typical frame fixture completes < 30s (FR-029)
- All eight stages recorded in `current_stage` sequence on success

### Regression Tests

- US-008 POST /validations still returns 202
- Ownership denial on foreign job poll

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Redis not in local dev compose | HIGH — worker won't run | Add Redis service; document `REDIS_URL` (OQ-035-03) |
| Enqueue succeeds but worker down | MEDIUM — jobs stuck queued | Health check docs; US-036 shows queued state |
| Worker crash mid-pipeline | MEDIUM — stale `running` | Document OQ-035-02; optional startup sweep |
| Figma API latency | MEDIUM — 30s breach | Mock benchmark; retry in connector |
| Stub report misleads users | LOW — empty findings | Executive summary states "baseline stub"; US-019+ replaces |
| Monorepo build order | LOW — new packages | Update root `build` script |
| Token vault access from worker | MEDIUM — shared secret store | Reuse API vault module pattern or shared package |

---

## Dependencies

### Internal

| Dependency | Status |
|------------|--------|
| `@ux-validator/figma-connector` | COMPLETE |
| `@ux-validator/design-extractor` | COMPLETE |
| `@ux-validator/component-classifier` | COMPLETE |
| `@ux-validator/shared-types` | COMPLETE — extend |
| `TokenVaultService` | COMPLETE (US-005) |
| `ValidationJobRepository.create` | COMPLETE (US-008) |

### External Services

| Service | Purpose |
|---------|---------|
| PostgreSQL | Job + report persistence |
| Redis 7+ | BullMQ backend |
| Figma REST API | Node-scoped fetch |

### Third-party Libraries

| Library | Purpose |
|---------|---------|
| `bullmq` | Job queue |
| `ioredis` | Redis client |

### Infrastructure

| Item | Status |
|------|--------|
| PostgreSQL in docker-compose | CONFIRMED |
| Redis in docker-compose | NOT PRESENT — add in US-035 |

---

## Implementation Phases

### Phase 1 — Setup & Infrastructure

- Add Redis to docker-compose
- Create `apps/worker` scaffold
- Create stub packages (`rule-engine`, `ai-review`, `scoring`, `report-builder`)
- BullMQ queue module in API

### Phase 2 — Foundational (Blocking)

- `ValidationJobRepository.updateStatus`
- `ReportRepository` + score inserts
- `shared-types` poll response types
- Queue producer wired to POST /validations

### Phase 3 — User Story 1: Queue on Submit (P1)

- Enqueue integration test
- Error handling for queue unavailable

### Phase 4 — User Story 2: Pipeline Execution (P1)

- Pipeline orchestrator + 8 stage handlers
- Worker processor consuming queue
- Stub stage integration
- Report persistence

### Phase 5 — User Story 3: Poll API (P1)

- Implement `getJobForUser`
- Controller swagger update (remove 501)
- Ownership + response mapping tests

### Phase 6 — User Story 4: Performance (P1)

- Benchmark script/test with mock Figma
- Document typical fixture characteristics

### Phase 7 — Polish

- `validation-pipeline-integration.md`
- Root build script updates
- Deployment notes for worker process

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/async-validation-job/spec.md` |
| Constitution | `.specify/memory/constitution.md` |
| User story US-035 | `docs/backlog/user-stories.md` |
| ADR-001 | `docs/architecture/architecture-decisions.md` |
| API contract | `docs/architecture/api-contract.md` |
| Database schema | `docs/architecture/database-schema.md` |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` |
| Design extraction integration | `docs/architecture/design-extraction-integration.md` |
| Classification integration | `docs/architecture/component-classification-integration.md` |
| Validation entry workflow | `docs/product/validation-entry-workflow.md` |
| Validation service | `apps/api/src/modules/validation/validation.service.ts` |
| Validation job entity | `apps/api/src/infrastructure/database/entities/validation-job.entity.ts` |
| Report entity | `apps/api/src/infrastructure/database/entities/report.entity.ts` |
| Docker compose | `infra/docker-compose.yml` |
| Package listing | `packages/*/package.json` |

---

## Planning Assumptions

| ID | Assumption | Label |
|----|------------|-------|
| PA-001 | Worker runs as separate npm workspace `apps/worker` with shared TypeORM config | PROPOSED |
| PA-002 | BullMQ queue name: `validation-jobs` | PROPOSED |
| PA-003 | Worker reuses database connection config from API via shared env | PROPOSED |
| PA-004 | Stub scores default to 100 for all six categories until real scoring (OQ-035-01) | PROPOSED |
| PA-005 | `findings` table left empty in stub pipeline | PROPOSED |
| PA-006 | `percentComplete` = `(stageIndex / 8) * 100` rounded | PROPOSED |
| PA-007 | No idempotency header processing in US-035 | PROPOSED |

---

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| OQ-035-01 | Stub baseline score values | No — PA-004 proposes 100 |
| OQ-035-02 | Stale running job recovery | No — follow-up |
| OQ-035-03 | Redis docker-compose vs external | No — plan adds compose service |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
|----------------|------------------------|----------|--------|
| FR-001 | Existing `createForUser` | `validation.service.ts` | Covered |
| FR-002 | `ValidationQueueService.enqueue` | Phase 2–3 | Planned |
| FR-003 | Existing 202 response | US-008 | Covered |
| FR-004 | `apps/worker` + BullMQ | Phase 1 | Planned |
| FR-005 | `updateStatus('running')` in processor | Phase 4 | Planned |
| FR-006 | Orchestrator stage updates | Phase 4 | Planned |
| FR-007 | `url-validation.stage.ts` | Phase 4 | Planned |
| FR-008 | TokenVault in worker | Phase 4 | Planned |
| FR-009 | `figma-fetch.stage.ts` + connector | Phase 4 | Planned |
| FR-010 | `design-extraction.stage.ts` | Phase 4 | Planned |
| FR-011 | Extraction failure → job failed | Phase 4 | Planned |
| FR-012 | `component-classification.stage.ts` | Phase 4 | Planned |
| FR-013 | Classification failure → job failed | Phase 4 | Planned |
| FR-014 | `rule-engine` stub + stage | Phase 1, 4 | Planned |
| FR-015 | `ai-review` stub + stage | Phase 1, 4 | Planned |
| FR-016 | `scoring` stub + stage | Phase 1, 4 | Planned |
| FR-017 | `report-builder` stub + `ReportRepository` | Phase 2, 4 | Planned |
| FR-018 | Processor completion handler | Phase 4 | Planned |
| FR-019 | Processor failure handler | Phase 4 | Planned |
| FR-020 | Error code mapping utility | Phase 4 | Planned |
| FR-021 | `getJobForUser` implementation | Phase 5 | Planned |
| FR-022 | Progress mapping from `current_stage` | Phase 5 | Planned |
| FR-023 | Include `reportId` when completed | Phase 5 | Planned |
| FR-024 | Ownership assert | Phase 5 | Planned |
| FR-025 | `shared-types` extension | Phase 2 | Planned |
| FR-026 | `validation-pipeline-integration.md` | Phase 7 | Planned |
| FR-027 | Orchestrator unit tests | Phase 4 | Planned |
| FR-028 | Worker integration tests | Phase 4 | Planned |
| FR-029 | Benchmark test | Phase 6 | Planned |
| NFR-001 | Benchmark + lean stubs | Phase 6 | Planned |
| NFR-003 | Vault + log redaction | Phase 4 | Planned |
| NFR-004 | Ownership on poll | Phase 5 | Planned |
