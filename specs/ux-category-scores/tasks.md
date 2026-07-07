# Tasks: Generate Six Category UX Scores

**Input**: Design documents from `/specs/ux-category-scores/`

**Prerequisites**: `plan.md`, `spec.md`, **US-019–US-031 COMPLETE**, **US-035 COMPLETE**

**Tests**: Unit tests per score type (GR-040); pipeline + DB integration (GR-041). Coordinate `ReportRepository` with US-034.

**Organization**: Tasks grouped by user story. Branch `033-ux-category-scores`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Scoring Engine Core (Priority: P1) 🎯

**Goal**: Replace stub with severity-weighted algorithm

**Independent Test**: `computeScores()` with fixture findings returns non-100 scores; integers 0–100

**Requirements**: FR-001–FR-008, FR-014

- [ ] T001 Create `packages/scoring/src/config/scoring-weights.v1.json` — severity deductions, category map, dimension map (FR-014)
- [ ] T002 Create `packages/scoring/src/mapping/category-to-score.ts` — map `RuleCategory` → `ScoreType` per spec table (FR-005)
- [ ] T003 [P] Create `packages/scoring/src/mapping/dimension-to-score.ts` — map `AiReviewDimension` → `ScoreType` (FR-005)
- [ ] T004 Create `packages/scoring/src/compute/severity-deduction.ts` — lookup deduction by severity; handle `info` (FR-006)
- [ ] T005 Create `packages/scoring/src/compute/category-score.ts` — aggregate deductions per ScoreType; clamp 0–100 integer (FR-003, FR-006)
- [ ] T006 Create `packages/scoring/src/compute/overall-score.ts` — average of five category scores (A-033-01) (FR-007)
- [ ] T007 Create `packages/scoring/src/compute/dedup-findings.ts` — dedup key `source:nodeId:ruleId|dimension`; prefer rule_engine (FR-008)
- [ ] T008 Modify `packages/scoring/src/types/scoring.types.ts` — extend `ScoringInput` with `ruleFindings`, `aiFindings` arrays (FR-004)
- [ ] T009 Refactor `packages/scoring/src/index.ts` → `compute-scores.ts` orchestrator; export `computeScores` (FR-001–FR-002)
- [ ] T010 [P] Unit test `packages/scoring/test/category-score.spec.ts` — accessibility isolation, zero findings = 100 (GR-040)
- [ ] T011 [P] Unit test `packages/scoring/test/overall-score.spec.ts` — composite calculation (GR-040)
- [ ] T012 [P] Unit test `packages/scoring/test/dedup.spec.ts` — no double-count rule+AI same node (GR-040)
- [ ] T013 Unit test `packages/scoring/test/integration-fixtures.spec.ts` — mixed fixture from rule-engine + ai-review test data (GR-040)

**Checkpoint**: Scoring package computes real scores from findings

---

## Phase 2: User Story 1 & 2 — Six Scores 0–100 (Priority: P1) 🎯

**Goal**: All six types; integer bounds enforced

**Independent Test**: Property tests on 10+ fixtures

**Requirements**: FR-002–FR-003

- [ ] T014 [US1] Assert `SCORE_TYPES` length === 6 and keys match DB enum in test (FR-002)
- [ ] T015 [US2] Add bounds test — 20 critical findings floors category at 0; never negative (FR-003)
- [ ] T016 [US2] Document rounding behavior in `scoring-weights.v1.json` comment or README (FR-003)

**Checkpoint**: AC1–AC2 covered by tests

---

## Phase 3: User Story 3 — Rule + AI Weighting (Priority: P1) 🎯

**Goal**: Both sources affect category scores

**Requirements**: FR-006–FR-008

- [ ] T017 [US3] Test: AI `content_clarity` high finding lowers `content` score only (FR-006)
- [ ] T018 [US3] Test: rule `accessibility.*` findings lower `accessibility` only (FR-006)
- [ ] T019 [US3] Test: dedup prevents double deduction when rule+AI same issue (FR-008)

**Checkpoint**: A-07 weighted aggregation verified

---

## Phase 4: User Story 4 — Persist report_scores (Priority: P1) 🎯

**Goal**: Six DB rows per report

**Independent Test**: Pipeline test queries `report_scores` count = 6

**Requirements**: FR-009–FR-011

- [ ] T020 Create `apps/api/src/infrastructure/database/entities/report-score.entity.ts` — maps `report_scores` table (FR-009)
- [ ] T021 Create TypeORM migration for `report_scores` if table not migrated (FR-009)
- [ ] T022 Register `ReportScore` in TypeORM module entities array (FR-009)
- [ ] T023 Modify `apps/api/src/infrastructure/database/repositories/report.repository.ts` — after report insert, insert 6 score rows; enforce unique constraint (FR-010–FR-011)
- [ ] T024 [US4] Unit test `apps/api/test/report-score.repository.spec.ts` — six rows, correct types, 0–100 values (GR-041)
- [ ] T025 [US4] Retain `validation_summary.scores` dual-write for backward compat (PROPOSED)

**Checkpoint**: Scores persisted to normalized table

---

## Phase 5: User Story 5 — Worker Wiring (Priority: P1) 🎯

**Goal**: Scoring stage passes full findings

**Requirements**: FR-012–FR-013

- [ ] T026 [US5] Modify `apps/worker/src/pipeline/stages/scoring.stage.ts` — pass `ctx.ruleFindings`, `ctx.aiFindings` to `computeScores()` (FR-012)
- [ ] T027 [US5] Modify `apps/worker/src/pipeline/stages/report-generation.stage.ts` — ensure scores available for persister (FR-013)
- [ ] T028 [US5] Update `apps/worker/test/pipeline.orchestrator.spec.ts` — mock persister receives non-100 scores when findings present (GR-041)
- [ ] T029 [US5] Create `apps/worker/test/scoring.stage.spec.ts` — stage passes findings; ctx.scores populated (GR-041)

**Checkpoint**: Pipeline computes and passes real scores

---

## Phase 6: Documentation & Quality (Priority: P1) 🎯

**Requirements**: FR-015–FR-017, GR-073

- [ ] T030 Create `docs/architecture/scoring-integration.md` — API, formula, mapping, persistence (FR-015, GR-073)
- [ ] T031 Update `docs/architecture/validation-pipeline-integration.md` — scoring no longer stub (GR-073)
- [ ] T032 Run `npm run test -w @ux-validator/scoring` (GR-072)
- [ ] T033 Run `npm run test -w @ux-validator/worker -- --testPathPattern=scoring` (GR-072)
- [ ] T034 Run `npm run build` (GR-070)
- [ ] T035 Verify ≥80% coverage on scoring package (GR-040)

---

## Coordination Notes (US-034)

- T023 `ReportRepository` changes should merge with US-034 T024–T026 in same PR or sequential PRs to avoid conflicts
- Findings persistence (US-034) is independent of scoring algorithm but shares report creation transaction

## Dependencies & Execution Order

```text
Phase 1 (T001–T013) → Phase 2–3 (T014–T019) → Phase 4 (T020–T025) → Phase 5 (T026–T029) → Phase 6 (T030–T035)
```

**Recommended implementation order**: US-032 → US-033 algorithm (Phase 1–3) → US-034 + US-033 persistence (Phase 4–5 combined PR)

## Requirement Traceability

| Task Range | Requirements |
|------------|--------------|
| T001–T013 | FR-001–FR-008, FR-014 |
| T014–T016 | FR-002–FR-003 |
| T017–T019 | FR-006–FR-008 |
| T020–T025 | FR-009–FR-011 |
| T026–T029 | FR-012–FR-013 |
| T030–T035 | FR-015–FR-017 |
