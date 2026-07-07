# Tasks: Validate Color UX Rules

**Input**: Design documents from `/specs/color-ux-rules/`

**Prerequisites**: `plan.md`, `spec.md`, **US-012 COMPLETE**, **US-019 COMPLETE**, **US-035 COMPLETE**

**Tests**: Unit tests with labeled fixtures (GR-040). ≥80% coverage on color validators (SC-007).

**Organization**: Extend `packages/rule-engine`; touch worker stage. Branch `020-validate-color-ux-rules`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Shared Types & Category Union (Priority: P1) 🎯

**Goal**: `RuleFinding.category` includes `'Colors'`; `RuleValidationInput` accepts optional `colors`

**Independent Test**: Package builds; types exportable

**Requirements**: FR-010, FR-011, FR-019

- [ ] T001 Update `packages/rule-engine/src/types/rule-finding.types.ts` — extend `category` to `'Typography' | 'Colors' | 'Layout' | 'Spacing'` (FR-011; cross-story)
- [ ] T002 [P] Update `packages/rule-engine/src/types/rule-validation.types.ts` — add optional `colors?: ColorDataset` import from design-extractor (FR-010)
- [ ] T003 [P] Update `packages/rule-engine/src/types/rule-error.codes.ts` — add `RULE_COLORS_MISSING`, `RULE_COLORS_INVALID`, `RULE_COLOR_CONFIG_LOAD_FAILED` (FR-013)
- [ ] T004 [P] Create `packages/rule-engine/src/types/color-rule.types.ts` — `ColorRuleConfig`, `ColorRuleInput`, `ColorRuleResult` (FR-001)
- [ ] T005 [US3] Update typography tests referencing `category: 'Typography'` — ensure union type compatibility (FR-011)

**Checkpoint**: Types compile; existing typography tests pass

---

## Phase 2: Color Rule Config & Utilities (Priority: P1) 🎯

**Goal**: Versioned thresholds and contrast ratio utility

**Requirements**: FR-008, FR-005

- [ ] T006 [US8] Create `packages/rule-engine/src/rule-sets/color/v1.json` — wcag ratios, primary/secondary palettes, consistency tolerance (plan defaults)
- [ ] T007 [US8] Create `packages/rule-engine/src/config/load-color-config.ts` — `loadColorConfig(version?)` (FR-008)
- [ ] T008 [P] Create `packages/rule-engine/src/utils/contrast-ratio.ts` — relative luminance + ratio calc per WCAG (FR-005)
- [ ] T009 [P] Create `packages/rule-engine/src/utils/color-normalization.ts` — canonical hex compare helpers (FR-002)
- [ ] T010 [US3] Update `packages/rule-engine/src/utils/finding-factory.ts` — add `createColorFinding()` with `category: 'Colors'` (FR-006, FR-007)
- [ ] T011 [P] Create `packages/rule-engine/test/utils/contrast-ratio.spec.ts` — known WCAG test vectors
- [ ] T012 [US8] Create `packages/rule-engine/test/config/load-color-config.spec.ts` (FR-008)

**Checkpoint**: Config loader and contrast utility tests green

---

## Phase 3: User Story 1 — Consistency & Brand Usage Validators (Priority: P1) 🎯

**Goal**: Consistency, primary, secondary usage rules

**Independent Test**: Violation fixtures → findings with `color.consistency.*`, `color.primary.*`, `color.secondary.*`

**Requirements**: FR-002, FR-003, FR-004, SC-001, SC-002

- [ ] T013 [P] [US1] Create `packages/rule-engine/test/fixtures/mixed-primary-blues.json` — ColorDataset consistency violation
- [ ] T014 [P] [US1] Create `packages/rule-engine/test/fixtures/off-palette-accent.json` — secondary misapplication
- [ ] T015 [US1] Create `packages/rule-engine/src/validators/color/consistency.rule.ts` — `color.consistency.mixed_values` (FR-002)
- [ ] T016 [US1] Create `packages/rule-engine/src/validators/color/primary-usage.rule.ts` — overuse/underuse (FR-003)
- [ ] T017 [US1] Create `packages/rule-engine/src/validators/color/secondary-usage.rule.ts` — misapplied accent (FR-004)
- [ ] T018 [US1] Create `packages/rule-engine/test/consistency.rule.spec.ts`, `primary-usage.rule.spec.ts`, `secondary-usage.rule.spec.ts`
- [ ] T019 [P] [US1] Create `packages/rule-engine/test/fixtures/labeled/color-consistency.manifest.json` (SC-001)

**Checkpoint**: Brand/consistency rule tests green

---

## Phase 4: User Story 2 — Contrast Ratio Validator (Priority: P1) 🎯

**Goal**: Contrast rule on `contrastPairs`

**Independent Test**: Low-contrast pair fixture → `color.contrast.below_wcag_aa` finding with `category: Colors`

**Requirements**: FR-005, SC-003

- [ ] T020 [P] [US2] Create `packages/rule-engine/test/fixtures/low-contrast-pair.json` — ContrastPair below 4.5:1
- [ ] T021 [US2] Create `packages/rule-engine/src/validators/color/contrast.rule.ts` — evaluate `ColorDataset.contrastPairs` (FR-005)
- [ ] T022 [US2] Create `packages/rule-engine/test/contrast.rule.spec.ts` — violation + pass cases; `componentRef.nodeId` = `textNodeId`
- [ ] T023 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/color-contrast.manifest.json` (SC-003)

**Checkpoint**: Contrast rule tests green; findings use `Colors` not `Accessibility`

---

## Phase 5: User Story 3–5 — Color Validator Orchestrator (Priority: P1) 🎯

**Goal**: `runColorRules()` aggregates all color rules

**Requirements**: FR-001, FR-006, FR-009, FR-014, FR-015

- [ ] T024 [US5] Create `packages/rule-engine/src/validators/color/color.validator.ts` — `runColorRules()` orchestrates 4 rules (FR-001)
- [ ] T025 [US5] Create `packages/rule-engine/test/color.validator.spec.ts` — empty dataset success; combined violations
- [ ] T026 [P] [US7] Create `packages/rule-engine/test/fixtures/empty-colors.json` — zero entries and pairs (FR-015)
- [ ] T027 [US3] Create `packages/rule-engine/test/utils/finding-factory.color.spec.ts` — 100% `category: Colors` (SC-004)

**Checkpoint**: `runColorRules()` complete

---

## Phase 6: User Story 5–6 — Orchestrator & Worker (Priority: P1) 🎯

**Goal**: `runRuleValidation()` merges color findings; worker passes colors

**Requirements**: FR-012, FR-016, FR-017, SC-005, SC-006

- [ ] T028 [US5] Update `packages/rule-engine/src/orchestrator/run-rule-validation.ts` — register Colors validator; merge findings; skip when `colors` absent (FR-012)
- [ ] T029 [US5] Update `packages/rule-engine/src/orchestrator/run-rule-validation.ts` — relax typography-only requirement: require at least one dataset (cross-story; plan PA-002)
- [ ] T030 [US5] Create `packages/rule-engine/test/run-rule-validation.color.spec.ts` — typography + colors merged (SC-005)
- [ ] T031 [US6] Update `apps/worker/src/pipeline/stages/rule-validation.stage.ts` — pass `ctx.extraction.colors` (FR-016)
- [ ] T032 [US6] Update `apps/worker/test/rule-validation.stage.spec.ts` — color findings in `ctx.ruleFindings` (SC-006)
- [ ] T033 [US5] Update `packages/rule-engine/src/index.ts` — export `runColorRules`, `loadColorConfig` (FR-019)

**Checkpoint**: End-to-end color findings through worker

---

## Phase 7: Polish — Docs, Coverage, Regression (Priority: P2)

**Requirements**: FR-021–FR-025, SC-007

- [ ] T034 [P] Update `docs/architecture/rule-engine-integration.md` — color validators, rule IDs, worker wire (FR-024)
- [ ] T035 [P] Update `docs/architecture/design-extraction-integration.md` — US-020 consumer cross-link (FR-025)
- [ ] T036 Run `npm run test -w @ux-validator/rule-engine` — verify ≥80% coverage on `validators/color/` (SC-007)
- [ ] T037 Run `npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation` — regression (FR-023)
- [ ] T038 [P] Create `packages/rule-engine/test/fixtures/labeled/color-clean.manifest.json` — positive control

---

## Dependencies & Execution Order

```text
Phase 1 → Phase 2 → Phase 3 ∥ Phase 4 → Phase 5 → Phase 6 → Phase 7
```

US-020 can start after US-019 complete. Category union (T001) coordinates with US-021/US-022.

---

## Definition of Done

- [ ] US-020 AC1–AC3 satisfied (SC-001–SC-004)
- [ ] All color findings `category: 'Colors'`
- [ ] No Accessibility category findings (FR-026)
- [ ] Unit + integration tests pass
- [ ] Architecture docs updated
- [ ] No layout/spacing validators added (scope)

---

## Task Traceability Matrix

| Phase | Source | Plan Reference |
|-------|--------|----------------|
| 1 | FR-010–FR-011 | Types extension |
| 2 | FR-008, FR-005 | Config + contrast util |
| 3 | US-020 AC1 | Consistency/brand rules |
| 4 | US-020 AC2 | Contrast rule |
| 5–6 | US-020 AC3, ADR-005 | Orchestrator + worker |
| 7 | GR-073, GR-040 | Docs + coverage |
