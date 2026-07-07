# Tasks: Produce Prioritized Findings with Severity

**Input**: Design documents from `/specs/prioritized-findings-severity/`

**Prerequisites**: `plan.md`, `spec.md`, **US-019–US-031 COMPLETE**, **US-035 COMPLETE**, **US-032 recommended**

**Tests**: Normalizer unit tests (GR-040); pipeline DB integration (GR-041). Coordinate `ReportRepository` with US-033.

**Organization**: Tasks grouped by user story. Branch `034-prioritized-findings-severity`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Normalization Layer (Priority: P1) 🎯

**Goal**: `ReportFinding` type and normalizers in report-builder

**Independent Test**: Unit tests map rule + AI fixtures to normalized shape

**Requirements**: FR-001–FR-006

- [ ] T001 Create `packages/report-builder/src/types/report-finding.types.ts` — `ReportFinding`, `ReportSeverity` types (FR-001)
- [ ] T002 Create `packages/report-builder/src/normalize/severity.ts` — `mapSeverity()`, `sortFindingsBySeverity()`, `SEVERITY_RANK` (FR-005–FR-006)
- [ ] T003 Create `packages/report-builder/src/normalize/normalize-rule-finding.ts` — `normalizeRuleFinding(RuleFinding): ReportFinding` (FR-002)
- [ ] T004 Create `packages/report-builder/src/normalize/normalize-ai-finding.ts` — `normalizeAiFinding(AiFinding): ReportFinding`; require reason/recommendation/impact (FR-003)
- [ ] T005 Create `packages/report-builder/src/normalize/merge-findings.ts` — `mergeFindings(rule, ai): ReportFinding[]` (FR-004)
- [ ] T006 [P] Unit test `packages/report-builder/test/normalize-rule-finding.spec.ts` — all fields; componentRef mapping (GR-040)
- [ ] T007 [P] Unit test `packages/report-builder/test/normalize-ai-finding.spec.ts` — nodeId mapping; info→informational (GR-040)
- [ ] T008 [P] Unit test `packages/report-builder/test/merge-findings.spec.ts` — both sources; count matches input minus dedup (GR-040)
- [ ] T009 [P] Unit test `packages/report-builder/test/severity-sort.spec.ts` — critical first; filter helper (GR-040)

**Checkpoint**: Normalization pure functions tested

---

## Phase 2: User Story 1 & 2 — Complete Records & Severity (Priority: P1) 🎯

**Goal**: All BRD §7.8 fields; valid severity enum

**Independent Test**: Normalized fixtures assert seven text/ref fields; severity in allowed set

**Requirements**: FR-001–FR-005

- [ ] T010 [US1] Add validation in normalizers — throw or skip if required text field empty (FR-001)
- [ ] T011 [US2] Test `mapSeverity('info')` === `'informational'` (FR-005)
- [ ] T012 [US2] Test invalid severity rejected with clear error (FR-005, GR-022)

**Checkpoint**: AC1–AC2 normalization covered

---

## Phase 3: Report Builder Extension (Priority: P1) 🎯

**Goal**: `buildReport()` accepts and returns findings

**Requirements**: FR-011–FR-013

- [ ] T013 Create `packages/report-builder/src/derive-summaries.ts` — `improvementAreas` from critical/high findings; top recommendations (FR-013)
- [ ] T014 Modify `packages/report-builder/src/index.ts` — extend `BuildReportInput` with `findings: ReportFinding[]` (FR-011)
- [ ] T015 Modify `buildReport()` — include sorted `findings`, `findingCount`, `findingsBySeverity` summary (FR-012)
- [ ] T016 Replace stub executive summary with finding-count-aware summary (PROPOSED)
- [ ] T017 Unit test `packages/report-builder/test/build-report.spec.ts` — payload includes findings array sorted by severity (GR-040)
- [ ] T018 Update `packages/report-builder/test/stub.spec.ts` — backward compat when findings empty array

**Checkpoint**: Report payload includes findings

---

## Phase 4: User Story 4 & 5 — Persistence (Priority: P1) 🎯 BLOCKING

**Goal**: `findings` table populated; component refs stored

**Independent Test**: Pipeline integration — query findings by report_id

**Requirements**: FR-007–FR-010

- [ ] T019 Create `apps/api/src/infrastructure/database/entities/finding.entity.ts` — maps `findings` table per schema (FR-007)
- [ ] T020 Create TypeORM migration for `findings` table if not migrated (FR-007)
- [ ] T021 Register `Finding` entity in TypeORM module (FR-007)
- [ ] T022 Create `apps/api/src/infrastructure/database/repositories/finding.repository.ts` — `createMany(reportId, findings)`, `findByReportId(reportId, { severities? })` with severity ORDER BY (FR-008, FR-010)
- [ ] T023 Modify `apps/api/src/infrastructure/database/repositories/report.repository.ts` — accept findings; transactional insert report + findings (+ scores from US-033) (FR-009)
- [ ] T024 [US4] Unit test `apps/api/test/finding.repository.spec.ts` — batch insert; severity order query (GR-041)
- [ ] T025 [US5] Test `affected_component_ref` populated from rule `componentRef.nodeId` and AI `nodeId` (FR-001, US-034 AC1)

**Checkpoint**: Findings persisted with indexes

---

## Phase 5: Worker Integration (Priority: P1) 🎯

**Goal**: Report generation stage passes findings through pipeline

**Requirements**: FR-009, FR-011

- [ ] T026 Modify `apps/worker/src/pipeline/stages/report-generation.stage.ts` — merge + sort findings; pass to `buildReport()` and persister (FR-009, FR-011)
- [ ] T027 Modify `apps/worker/src/services/report-persister.ts` — delegate findings to `FindingRepository.createMany` (FR-009)
- [ ] T028 Create `apps/worker/test/report-generation.stage.spec.ts` — persister called with sorted findings (GR-041)
- [ ] T029 Extend `apps/worker/test/pipeline.orchestrator.spec.ts` — end-to-end with mock persister asserting finding count (GR-041)

**Checkpoint**: Full pipeline persists findings

---

## Phase 6: User Story 3 — Order & Filter (Priority: P1) 🎯

**Goal**: Severity-ordered default; filter foundation for API

**Requirements**: FR-006, FR-014

- [ ] T030 [US3] Implement `findByReportId` severity CASE ordering in repository (FR-006)
- [ ] T031 [US3] Add optional `severities` filter parameter to repository (FR-014)
- [ ] T032 [US3] Extend `packages/shared-types/src/report.ts` — `ReportDetail.findings[]`, `FindingSeverity` type (FR-014)
- [ ] T033 [US3] Integration test — critical findings returned before low (GR-041, US-034 AC3)

**Checkpoint**: Query layer supports prioritization

---

## Phase 7: API Foundation (Priority: P2) 🎯

**Goal**: Types ready for US-038; ownership enforced

**Requirements**: FR-014–FR-015

- [ ] T034 Extend report detail DTO to include findings array (PROPOSED — minimal for US-038 prep) (FR-014)
- [ ] T035 Ensure findings loaded only via report ownership chain userId check (GR-031) (FR-015)

**Checkpoint**: API types ready; full UI deferred to US-038

---

## Phase 8: Documentation & Quality (Priority: P1) 🎯

**Requirements**: FR-016–FR-018, GR-073

- [ ] T036 Create `docs/architecture/findings-integration.md` — normalization, persistence, sort/filter (GR-073)
- [ ] T037 Update `docs/architecture/validation-pipeline-integration.md` — findings persisted (GR-073)
- [ ] T038 Export normalizers from `packages/report-builder/src/index.ts`
- [ ] T039 Run `npm run test -w @ux-validator/report-builder` (GR-072)
- [ ] T040 Run `npm run test -w @ux-validator/worker -- --testPathPattern=report-generation` (GR-072)
- [ ] T041 Run `npm run build` (GR-070)
- [ ] T042 Verify ≥80% coverage on normalize module (GR-040)

---

## Coordination Notes

| US-033 overlap | Resolution |
|----------------|------------|
| `ReportRepository` transaction | Single PR or sequential: scores + findings in one transaction |
| Migration files | Combine `report_scores` + `findings` migrations |
| `buildReport` input | Both scores and findings required at report stage |

## Dependencies & Execution Order

```text
Phase 1 (T001–T009) → Phase 2 (T010–T012) → Phase 3 (T013–T018) → Phase 4 (T019–T025) → Phase 5 (T026–T029) → Phase 6 (T030–T033) → Phase 7 (T034–T035) → Phase 8 (T036–T042)
```

**Recommended order**: US-032 → US-034 Phases 1–3 → US-033 Phases 1–3 (parallel) → US-033/US-034 Phases 4–5 (combined persistence PR)

## Requirement Traceability

| Task Range | Requirements |
|------------|--------------|
| T001–T009 | FR-001–FR-006 |
| T010–T012 | FR-001–FR-005 |
| T013–T018 | FR-011–FR-013 |
| T019–T025 | FR-007–FR-010 |
| T026–T029 | FR-009, FR-011 |
| T030–T033 | FR-006, FR-014 |
| T034–T035 | FR-014–FR-015 |
| T036–T042 | FR-016–FR-018 |
