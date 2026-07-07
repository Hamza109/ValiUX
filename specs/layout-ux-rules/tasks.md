# Tasks: Validate Layout UX Rules

**Input**: Design documents from `/specs/layout-ux-rules/`

**Prerequisites**: `plan.md`, `spec.md`, **US-013 COMPLETE**, **US-019 COMPLETE**, category union from US-020 recommended

**Tests**: Unit tests with labeled fixtures (GR-040). ≥80% coverage on layout validators (SC-008).

**Organization**: Extend `packages/rule-engine`. Branch `021-validate-layout-ux-rules`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Layout Types & Config (Priority: P1) 🎯

**Goal**: Layout rule types and versioned config

**Requirements**: FR-008, FR-019

- [ ] T001 Create `packages/rule-engine/src/types/layout-rule.types.ts` — `LayoutRuleConfig`, `LayoutRuleInput`, `LayoutRuleResult` (FR-001)
- [ ] T002 [P] Update `packages/rule-engine/src/types/rule-error.codes.ts` — `RULE_LAYOUT_INVALID`, `RULE_LAYOUT_CONFIG_LOAD_FAILED`
- [ ] T003 [US9] Create `packages/rule-engine/src/rule-sets/layout/v1.json` — alignment tolerance, grid step, whitespace thresholds, responsive policies
- [ ] T004 [US9] Create `packages/rule-engine/src/config/load-layout-config.ts` — `loadLayoutConfig(version?)` (FR-008)
- [ ] T005 [P] Create `packages/rule-engine/test/config/load-layout-config.spec.ts`

**Checkpoint**: Config loader tests green

---

## Phase 2: Geometry Utilities (Priority: P1) 🎯

**Goal**: Shared geometry helpers for alignment, grid, whitespace

**Requirements**: FR-002, FR-003, FR-004

- [ ] T006 [P] [US1] Create `packages/rule-engine/src/utils/geometry.ts` — overlap detection, gap between siblings (FR-004)
- [ ] T007 [P] [US1] Create `packages/rule-engine/src/utils/grid-inference.ts` — snap-to-grid, off-grid detection (FR-003)
- [ ] T008 [US3] Update `packages/rule-engine/src/utils/finding-factory.ts` — `createLayoutFinding()` with `category: 'Layout'` (FR-006)
- [ ] T009 [P] Create `packages/rule-engine/test/utils/geometry.spec.ts`, `grid-inference.spec.ts`

**Checkpoint**: Utility tests green

---

## Phase 3: User Story 1 — Alignment & Grid Validators (Priority: P1) 🎯

**Independent Test**: Misalignment and off-grid fixtures → layout findings

**Requirements**: FR-002, FR-003, SC-001, SC-002

- [ ] T010 [P] [US1] Create `packages/rule-engine/test/fixtures/sibling-misalignment.json` — LayoutDataset
- [ ] T011 [P] [US1] Create `packages/rule-engine/test/fixtures/off-grid-positions.json`
- [ ] T012 [US1] Create `packages/rule-engine/src/validators/layout/alignment.rule.ts` — `layout.alignment.sibling_misalignment` (FR-002)
- [ ] T013 [US1] Create `packages/rule-engine/src/validators/layout/grid-consistency.rule.ts` — `layout.grid.off_grid_position` (FR-003)
- [ ] T014 [US1] Create `packages/rule-engine/test/alignment.rule.spec.ts`, `grid-consistency.rule.spec.ts`
- [ ] T015 [P] [US1] Create `packages/rule-engine/test/fixtures/labeled/layout-alignment.manifest.json` (SC-001)

**Checkpoint**: Alignment + grid tests green

---

## Phase 4: User Story 2 — Whitespace Validator (Priority: P1) 🎯

**Independent Test**: Overlap fixture → whitespace finding with `category: Layout`

**Requirements**: FR-004, SC-003

- [ ] T016 [P] [US2] Create `packages/rule-engine/test/fixtures/overlapping-elements.json`
- [ ] T017 [US2] Create `packages/rule-engine/src/validators/layout/whitespace.rule.ts` — overlap + excessive gap (FR-004)
- [ ] T018 [US2] Create `packages/rule-engine/test/whitespace.rule.spec.ts` — NOT spacing category (US-021 boundary)
- [ ] T019 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/layout-whitespace.manifest.json` (SC-003)

**Checkpoint**: Whitespace tests green; no `category: Spacing`

---

## Phase 5: User Story 3 — Responsive Indicators Validator (Priority: P1) 🎯

**Requirements**: FR-005, SC-004

- [ ] T020 [P] [US3] Create `packages/rule-engine/test/fixtures/conflicting-constraints.json` — bad constraint combos
- [ ] T021 [US3] Create `packages/rule-engine/src/validators/layout/responsive-indicators.rule.ts` (FR-005)
- [ ] T022 [US3] Create `packages/rule-engine/test/responsive-indicators.rule.spec.ts`
- [ ] T023 [P] [US3] Create `packages/rule-engine/test/fixtures/labeled/layout-responsive.manifest.json` (SC-004)

**Checkpoint**: Responsive rule tests green

---

## Phase 6: User Story 4–7 — Layout Validator & Integration (Priority: P1) 🎯

**Requirements**: FR-001, FR-012, FR-016, SC-005, SC-006, SC-007

- [ ] T024 [US4] Create `packages/rule-engine/src/validators/layout/layout.validator.ts` — `runLayoutRules()` (FR-001)
- [ ] T025 [US4] Create `packages/rule-engine/test/layout.validator.spec.ts` — empty dataset; combined rules
- [ ] T026 [US6] Update `packages/rule-engine/src/orchestrator/run-rule-validation.ts` — register Layout validator (FR-012)
- [ ] T027 [US6] Update `packages/rule-engine/src/types/rule-validation.types.ts` — ensure `layout?: LayoutDataset` (FR-010)
- [ ] T028 [US7] Update `apps/worker/src/pipeline/stages/rule-validation.stage.ts` — pass `ctx.extraction.layout` (FR-016)
- [ ] T029 [US7] Update `apps/worker/test/rule-validation.stage.spec.ts` — layout findings present (SC-006)
- [ ] T030 [US4] Update `packages/rule-engine/src/index.ts` — export `runLayoutRules`, `loadLayoutConfig` (FR-019)
- [ ] T031 [US4] Create `packages/rule-engine/test/run-rule-validation.layout.spec.ts` (SC-005)

**Checkpoint**: Layout findings merge in orchestrator and worker

---

## Phase 7: Polish — Docs, Coverage, Scope Guard (Priority: P2)

**Requirements**: FR-021–FR-025, FR-026

- [ ] T032 [P] Update `docs/architecture/rule-engine-integration.md` — layout validators, US-021 vs US-022 boundary (FR-024)
- [ ] T033 [P] Update `docs/architecture/design-extraction-integration.md` — US-021 consumer (FR-025)
- [ ] T034 Run `npm run test -w @ux-validator/rule-engine` — ≥80% on `validators/layout/` (SC-008)
- [ ] T035 [P] Add scope guard test — layout validator produces zero `category: Spacing` findings (FR-026)
- [ ] T036 [P] Create `packages/rule-engine/test/fixtures/labeled/layout-clean.manifest.json`

---

## Dependencies & Execution Order

```text
US-020 category union (recommended) → Phase 1–2 → Phase 3 ∥ Phase 4 ∥ Phase 5 → Phase 6 → Phase 7
```

Implement after US-020 or coordinate T001 category union in shared PR.

---

## Definition of Done

- [ ] US-021 AC1–AC3 satisfied
- [ ] 100% layout findings `category: 'Layout'`
- [ ] Zero spacing-value rules (itemSpacing/padding) — US-022 scope
- [ ] Tests pass; docs updated

---

## Task Traceability Matrix

| Phase | Source | Evidence |
|-------|--------|----------|
| 1–2 | FR-008, utilities | plan.md |
| 3–5 | US-021 AC1–AC2 | spec user stories 1–3 |
| 6 | US-021 AC3, US-035 | orchestrator + worker |
| 7 | GR-073, FR-026 | docs + scope guard |
