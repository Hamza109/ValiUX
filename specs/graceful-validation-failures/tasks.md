# Tasks: Graceful Handling of Figma and Validation Failures

**Input**: Design documents from `/specs/graceful-validation-failures/`

**Prerequisites**: `plan.md`, `spec.md`, **US-035 COMPLETE**

**Tests**: Unit + integration per GR-040, GR-041, GR-033

**Organization**: By user story. Branch `044-graceful-validation-failures`.

**Date**: July 6, 2026

---

## Phase 1: Setup — Shared Error Registry (Priority: P1)

**Goal**: Canonical codes and messages

**Requirements**: FR-001, FR-002, FR-004

- [ ] T001 Create `packages/shared-types/src/job-error-codes.ts` — export all pipeline + Figma job codes from `validation-pipeline-integration.md` (FR-001, FR-002)
- [ ] T002 Create `packages/shared-types/src/job-error-messages.ts` — map each code to `{ message, recoveryHint? }` (FR-004)
- [ ] T003 Export from `packages/shared-types/src/index.ts` and rebuild (FR-002)
- [ ] T004 Unit test `packages/shared-types/test/job-error-messages.spec.ts` — every code in FR-001 table has entry (SC-001, GR-043)

**Checkpoint**: Shared catalog complete

---

## Phase 2: Foundational — Safe Logging (Priority: P1) BLOCKING

**Goal**: GR-033 sanitization utility

**Requirements**: FR-014, FR-015, FR-016

- [ ] T005 Create `packages/shared-utils/package.json` workspace `@ux-validator/shared-utils` if not exists (FR-014)
- [ ] T006 Create `packages/shared-utils/src/safe-log.ts` — `sanitizeForLog(value: unknown): unknown` redacting sensitive keys and Bearer patterns (FR-014)
- [ ] T007 Unit test `packages/shared-utils/test/safe-log.spec.ts` — token/password/Authorization redacted; jobId preserved (GR-040, SC-003)
- [ ] T008 Modify `apps/worker/src/validation-job.processor.ts` — wrap `logger.error` args with `sanitizeForLog` (FR-015)
- [ ] T009 Audit `apps/worker/src/pipeline/pipeline.orchestrator.ts` — ensure no `ctx` or token logging; add comment guard (FR-016)

**Checkpoint**: Worker logs sanitized

---

## Phase 3: User Story 1 — Figma Auth Failure Messages (Priority: P1) 🎯

**Requirements**: FR-003, FR-005, FR-006, FR-011

- [ ] T010 [US1] Align `apps/worker/src/pipeline/utils/error-mapper.ts` `FIGMA_AUTH_FAILED` message with `job-error-messages.ts` (FR-011)
- [ ] T011 [US1] Modify `apps/web/lib/validation-job-messages.ts` — re-export `getJobErrorMessage` from shared-types (FR-005)
- [ ] T012 [US1] Audit `apps/web/lib/figma-messages.ts` — dedupe strings referencing shared catalog for overlapping Figma codes (GR-003)
- [ ] T013 [US1] Integration test `apps/api/test/integration/validation-get.integration.spec.ts` — failed auth job returns expected message shape (GR-041)

**Checkpoint**: Auth failures consistent API → UI

---

## Phase 4: User Story 2 — Figma Retry (Priority: P1) 🎯

**Requirements**: FR-007, FR-008, FR-009, FR-010

- [ ] T014 [US2] Document retry policy in `packages/figma-connector/src/figma-api.client.ts` header comment — 5xx/408 retry, no auth retry, 429 immediate (FR-007)
- [ ] T015 [US2] Modify `apps/worker/src/pipeline/stages/figma-fetch.stage.ts` — pass `{ maxRetries: 3, retryDelayMs: 500 }` explicitly to `fetchFigmaFileNodes` (FR-008)
- [ ] T016 [US2] Unit test `packages/figma-connector/test/figma-api.client.retry.spec.ts` — 503 twice then 200 succeeds; 401 no retry (SC-002, FR-009)
- [ ] T017 [US2] Verify 429 behavior in `figma-api.client.images.spec.ts` — no retry loop (FR-010)

**Checkpoint**: Retry behavior verified and documented

---

## Phase 5: User Story 3 — Failed Job Error Shape (Priority: P1) 🎯

**Requirements**: FR-003, FR-012, FR-013

- [ ] T018 [US3] Modify `apps/worker/src/pipeline/utils/error-mapper.ts` — `PIPELINE_FAILED` uses generic message unless `isAllowlistedSafeMessage(error.message)` (FR-012)
- [ ] T019 [US3] Unit test `apps/worker/test/error-mapper.spec.ts` — raw exception message not persisted for unknown errors (GR-040)
- [ ] T020 [US3] Audit all stages in `apps/worker/src/pipeline/stages/` — ensure every failure path sets known `errorCode` (FR-003)
- [ ] T021 [US3] Integration test — fail job at `design_extraction`; poll returns `error.code` + `error.message` (SC-004, GR-041)

**Checkpoint**: All failures expose safe structured errors

---

## Phase 6: User Story 4 — Secure Logging Audit (Priority: P1) 🎯

**Requirements**: FR-017, FR-014–FR-016

- [ ] T022 [US4] Integration test `apps/worker/test/processor-logging.spec.ts` — mock failing job; capture log output; assert no PAT-like patterns (SC-003, GR-033)
- [ ] T023 [US4] Audit `apps/api` exception filters — confirm 500 responses exclude stack/token (FR-017)
- [ ] T024 [US4] Remove `ctx.token` from any debug logging if found; clear `ctx.token` after figma_fetch stage completes (PROPOSED hardening)

**Checkpoint**: GR-033 audit pass

---

## Phase 7: Documentation & US-036 Handoff

**Requirements**: FR-018, US-036 coordination

- [ ] T025 Update `docs/architecture/validation-pipeline-integration.md` — add User Message and Retry columns to error table (FR-018)
- [ ] T026 [P] Update `specs/validation-job-progress/spec.md` cross-reference to `job-error-messages.ts` (GR-073)
- [ ] T027 Run tests lint across `shared-types`, `shared-utils`, `figma-connector`, `worker`, `web` (GR-070–GR-072)

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T004) ──┬──► Phase 3 US1 (T010–T013)
Phase 2 (T005–T009) ──┤
                      ├──► Phase 4 US2 (T014–T017)
                      ├──► Phase 5 US3 (T018–T021)
                      └──► Phase 6 US4 (T022–T024)
                              ▼
                         Phase 7 (T025–T027)
```

**Total**: 27 tasks (T001–T027)

---

## Parallel Opportunities

- Phase 1 and Phase 2 can run in parallel
- US2 (connector) and US4 (logging) independent after Phase 2

---

## Implementation Strategy

1. Land shared catalog + safe-log (Phases 1–2) — unblocks web and worker
2. Sanitize mapper + audit stages (Phase 5) — highest user impact
3. Retry audit (Phase 4) — mostly verification
4. US-036 can consume catalog as soon as T001–T002 complete
