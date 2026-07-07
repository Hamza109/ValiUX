# Tasks: AI Issue Explanations and Recommendations

**Input**: Design documents from `/specs/ai-issue-explanations/`

**Prerequisites**: `plan.md`, `spec.md`, **US-031 COMPLETE** (`@ux-validator/ai-review`, worker `AiReviewStage`)

**Tests**: Unit tests for completeness, sort, parser (GR-040); worker regression (GR-041). No live Gemini in CI.

**Organization**: Tasks grouped by user story from `spec.md`. Branch `032-ai-issue-explanations`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Types & Utilities (Priority: P1) 🎯

**Goal**: Required-field contract, completeness validator, significance sort

**Independent Test**: `validateAiFindingCompleteness` and `sortAiFindingsBySignificance` unit tests pass

**Requirements**: FR-001–FR-006, FR-009–FR-010

- [ ] T001 Create `packages/ai-review/src/parse/finding-completeness.ts` — `validateAiFindingCompleteness(finding)` returns `{ valid, missingFields }`; enforce min length 10 on description, recommendation, reason, impact (FR-001–FR-004, FR-009)
- [ ] T002 Create `packages/ai-review/src/sort/significance-sort.ts` — `sortAiFindingsBySignificance(findings)` with severity rank critical→info, confidence tie-break (FR-005–FR-006, FR-010)
- [ ] T003 Modify `packages/ai-review/src/types/ai-finding.types.ts` — document required fields at API boundary; add `AiFindingCompletenessResult` type (FR-001–FR-004)
- [ ] T004 [P] Unit test `packages/ai-review/test/finding-completeness.spec.ts` — valid/invalid fixtures, missing fields, min length (GR-040)
- [ ] T005 [P] Unit test `packages/ai-review/test/significance-sort.spec.ts` — severity order, confidence tie-break, stable sort (GR-040)

**Checkpoint**: Utilities tested in isolation

---

## Phase 2: User Story 1 & 2 — Explain and Recommend (Priority: P1) 🎯

**Goal**: Strict parser rejects incomplete findings; prompts require reasoning fields

**Independent Test**: Parser test rejects JSON missing recommendation; mock provider findings all pass completeness

**Requirements**: FR-007–FR-008, FR-011–FR-012

- [ ] T006 [US1] Modify `packages/ai-review/src/parse/response-parser.ts` — require `recommendation`, `reason`, `impact` in strict mode; skip finding if missing (FR-008)
- [ ] T007 [US1] Add `AI_REVIEW_STRICT_COMPLETENESS` to `packages/ai-review/src/config/load-ai-review-config.ts` default `true` (FR-008)
- [ ] T008 [US2] Modify `packages/ai-review/src/prompt/prompt-builder.ts` — explicit instructions: reason must cite context; impact must describe user consequence (FR-011–FR-012)
- [ ] T009 [US2] Modify `packages/ai-review/src/prompt/anti-hallucination.ts` — add required-field guardrails for reason/impact/recommendation (FR-011)
- [ ] T010 [US1] Extend `packages/ai-review/test/response-parser.spec.ts` — reject incomplete findings; accept complete fixture (GR-040)
- [ ] T011 [US2] Extend `packages/ai-review/test/prompt-builder.spec.ts` — snapshot asserts reasoning instructions present (GR-040)

**Checkpoint**: Parser and prompts enforce completeness contract

---

## Phase 3: User Story 3 & 4 — Prioritize and Contextualize (Priority: P1) 🎯

**Goal**: `runAiReview()` returns sorted, complete findings

**Independent Test**: `run-ai-review.spec.ts` asserts sort order and 100% field completeness

**Requirements**: FR-005, FR-013

- [ ] T012 [US3] Modify `packages/ai-review/src/run-ai-review.ts` — after dedup: filter by completeness, apply `sortAiFindingsBySignificance`, log dropped count (FR-005, FR-013)
- [ ] T013 [US4] Verify `packages/ai-review/src/provider/mock.provider.ts` populates all required fields — adjust if any dimension lacks impact (FR-013)
- [ ] T014 [US3] Extend `packages/ai-review/test/run-ai-review.spec.ts` — assert sorted severity; all findings have reason/recommendation/impact (GR-040)
- [ ] T015 [US4] Add fixture test referencing rule finding in AI `reason` text when rule context present (PROPOSED; GR-040)

**Checkpoint**: End-to-end AI review returns US-032-compliant findings

---

## Phase 4: User Story 5 — Gemini Provider (Priority: P1) 🎯

**Goal**: Gemini path satisfies same contract; OQ-02 documented

**Independent Test**: Recorded Gemini response fixture parses to complete findings

**Requirements**: FR-014

- [ ] T016 [US5] Add `packages/ai-review/test/fixtures/gemini-complete-response.json` — recorded response with all required fields (FR-014)
- [ ] T017 [US5] Extend `packages/ai-review/test/response-parser.spec.ts` — parse Gemini fixture; assert completeness (GR-040)
- [ ] T018 [US5] Update `docs/architecture/ai-review-integration.md` — mark OQ-02 resolved; Gemini primary; US-032 completeness contract; `AI_REVIEW_STRICT_COMPLETENESS` (FR-014, GR-073)

**Checkpoint**: Documentation and Gemini fixture aligned

---

## Phase 5: Integration & Exports (Priority: P1) 🎯

**Goal**: Public exports; worker regression; no stage changes needed

**Requirements**: FR-015–FR-019

- [ ] T019 Modify `packages/ai-review/src/index.ts` — export `validateAiFindingCompleteness`, `sortAiFindingsBySignificance` (FR-010)
- [ ] T020 Regression test `apps/worker/test/ai-review.stage.spec.ts` — assert ctx.aiFindings sorted; all have required fields (GR-041)
- [ ] T021 Verify no changes needed to `apps/worker/src/pipeline/stages/ai-review.stage.ts` — document in PR (FR-015–FR-016)

**Checkpoint**: Worker integration passes without stage modification

---

## Phase 6: Quality Gate (Priority: P1) 🎯

**Requirements**: GR-040, GR-070–GR-072

- [ ] T022 Run `npm run test -w @ux-validator/ai-review` — all pass (GR-072)
- [ ] T023 Run `npm run test -w @ux-validator/worker -- --testPathPattern=ai-review` (GR-072)
- [ ] T024 Run `npm run build` — monorepo compiles (GR-070)
- [ ] T025 Verify ≥80% coverage on new ai-review modules (GR-040)

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T005) → Phase 2 (T006–T011) → Phase 3 (T012–T015) → Phase 4 (T016–T018) → Phase 5 (T019–T021) → Phase 6 (T022–T025)
```

**Parallel**: T004/T005, T010/T011, T016/T017

**Out of scope tasks**: Scoring (US-033), findings persistence (US-034), report UI (US-038)

## Requirement Traceability

| Task Range | Requirements |
|------------|--------------|
| T001–T005 | FR-001–FR-010 |
| T006–T011 | FR-007–FR-012 |
| T012–T015 | FR-005, FR-013 |
| T016–T018 | FR-014 |
| T019–T021 | FR-015–FR-019 |
