# Tasks: Validate Accessibility UX Rules

**Input**: Design documents from `/specs/accessibility-ux-rules/`

**Prerequisites**: `plan.md`, `spec.md`, **US-011–US-013 COMPLETE**, **US-016 COMPLETE**, **US-019–US-022 COMPLETE**, **US-020 COMPLETE**, **US-035 COMPLETE**

**Tests**: Unit tests with labeled fixtures (GR-040). ≥80% coverage on accessibility validators (SC-008).

**Organization**: Extend `packages/rule-engine`; touch worker stage. Branch `023-validate-accessibility-ux-rules`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Shared Types & Category Union (Priority: P1) 🎯

**Goal**: `RuleFinding.category` includes `'Accessibility'`; `RuleValidationInput` accepts optional `classification`

**Independent Test**: Package builds; types exportable

**Requirements**: FR-010, FR-011, FR-020

- [ ] T001 Update `packages/rule-engine/src/types/rule-finding.types.ts` — extend `category` to include `'Accessibility'` (FR-011)
- [ ] T002 [P] Update `packages/rule-engine/src/types/rule-validation.types.ts` — add optional `classification?: ComponentClassificationDataset` import from component-classifier (FR-010)
- [ ] T003 [P] Update `packages/rule-engine/src/types/rule-error.codes.ts` — add `RULE_ACCESSIBILITY_MISSING`, `RULE_ACCESSIBILITY_INVALID`, `RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED` (FR-014)
- [ ] T004 [P] Create `packages/rule-engine/src/types/accessibility-rule.types.ts` — `AccessibilityRuleConfig`, `AccessibilityRuleInput`, `AccessibilityRuleResult` (FR-001)
- [ ] T005 [US6] Update existing category tests — ensure union type compatibility for Typography/Colors/Layout/Spacing (FR-011)

**Checkpoint**: Types compile; existing rule-engine tests pass

---

## Phase 2: Accessibility Rule Config & Finding Factory (Priority: P1) 🎯

**Goal**: Versioned thresholds and accessibility finding factory

**Requirements**: FR-007, FR-006, FR-008

- [ ] T006 [US9] Create `packages/rule-engine/src/rule-sets/accessibility/v1.json` — wcag ratio, minTouchTargetPx 44, minBodyTextSizePx 12, excludedTypographyRoles (plan defaults)
- [ ] T007 [US9] Create `packages/rule-engine/src/config/load-accessibility-config.ts` — `loadAccessibilityConfig(version?)` (FR-007)
- [ ] T008 [US4] Update `packages/rule-engine/src/utils/finding-factory.ts` — add `createAccessibilityFinding()` with `category: 'Accessibility'` (FR-005, FR-006)
- [ ] T009 [P] Create `packages/rule-engine/test/config/load-accessibility-config.spec.ts` (FR-007)

**Checkpoint**: Config loader tests green

---

## Phase 3: User Story 1 — Accessibility Contrast Rule (Priority: P1) 🎯

**Goal**: Contrast rule on `contrastPairs` with Accessibility category

**Independent Test**: Low-contrast fixture → `accessibility.contrast.below_wcag_aa` with `category: Accessibility`

**Requirements**: FR-002, FR-009, SC-001, SC-005

- [ ] T010 [P] [US1] Create `packages/rule-engine/test/fixtures/low-contrast-accessibility.json` — ContrastPair below 4.5:1
- [ ] T011 [US1] Create `packages/rule-engine/src/validators/accessibility/contrast.rule.ts` — re-evaluate `contrastPairs`; reuse `contrast-ratio.ts` (FR-002)
- [ ] T012 [US1] Create `packages/rule-engine/test/contrast.accessibility.rule.spec.ts` — violation + pass; `componentRef.nodeId` = `textNodeId`
- [ ] T013 [US1] Create dual-validator test — US-020 `color.contrast.*` + US-023 `accessibility.contrast.*` both present (FR-009, SC-005)

**Checkpoint**: Accessibility contrast tests green; distinct from Colors category

---

## Phase 4: User Story 2 — Touch Target Rule (Priority: P1) 🎯

**Goal**: Touch target rule on classified interactive + layout join

**Independent Test**: Small button fixture → `accessibility.touch_target.below_minimum`

**Requirements**: FR-003, SC-002

- [ ] T014 [P] [US2] Create `packages/rule-engine/test/fixtures/small-touch-target.json` — classified button 32×32 with layout entry
- [ ] T015 [US2] Create `packages/rule-engine/src/validators/accessibility/touch-target.rule.ts` — join interactive classification with layout by nodeId (FR-003)
- [ ] T016 [US2] Create `packages/rule-engine/test/touch-target.rule.spec.ts` — button + input_field violations; skip missing layout
- [ ] T017 [P] [US2] Create `packages/rule-engine/test/fixtures/labeled/accessibility-touch-target.manifest.json` (SC-002)

**Checkpoint**: Touch target rule tests green

---

## Phase 5: User Story 3 — Text Size Rule (Priority: P1) 🎯

**Goal**: Minimum body text size rule

**Independent Test**: 10px body text fixture → `accessibility.text_size.below_minimum`

**Requirements**: FR-004, SC-003

- [ ] T018 [P] [US3] Create `packages/rule-engine/test/fixtures/small-body-text.json` — typography entry below 12px
- [ ] T019 [US3] Create `packages/rule-engine/src/validators/accessibility/text-size.rule.ts` — filter by role allowlist (FR-004)
- [ ] T020 [US3] Create `packages/rule-engine/test/text-size.rule.spec.ts` — body violation; heading excluded
- [ ] T021 [P] [US3] Create `packages/rule-engine/test/fixtures/labeled/accessibility-text-size.manifest.json` (SC-003)

**Checkpoint**: Text size rule tests green

---

## Phase 6: User Story 4–6 — Accessibility Validator Orchestrator (Priority: P1) 🎯

**Goal**: `runAccessibilityRules()` aggregates all accessibility rules

**Requirements**: FR-001, FR-005, FR-015, FR-016

- [ ] T022 [US6] Create `packages/rule-engine/src/validators/accessibility/accessibility.validator.ts` — `runAccessibilityRules()` orchestrates 3 rules (FR-001)
- [ ] T023 [US6] Create `packages/rule-engine/test/accessibility.validator.spec.ts` — empty/partial datasets success; combined violations
- [ ] T024 [P] [US8] Create `packages/rule-engine/test/fixtures/empty-accessibility.json` — zero pairs, zero interactive (FR-016)
- [ ] T025 [US4] Create `packages/rule-engine/test/utils/finding-factory.accessibility.spec.ts` — 100% `category: Accessibility` (SC-004)

**Checkpoint**: Validator orchestrator tests green

---

## Phase 7: Orchestrator Registration (Priority: P1) 🎯

**Goal**: `runRuleValidation()` invokes accessibility validator

**Requirements**: FR-012, FR-013, SC-006

- [ ] T026 [US6] Update `packages/rule-engine/src/orchestrator/run-rule-validation.ts` — register and invoke `runAccessibilityRules`; update `hasAnyDataset()` (FR-012, FR-013)
- [ ] T027 [US6] Create `packages/rule-engine/test/run-rule-validation.accessibility.spec.ts` — merged findings with colors + typography + layout + classification (SC-006)
- [ ] T028 [P] Update `packages/rule-engine/src/index.ts` — export `runAccessibilityRules`, `loadAccessibilityConfig` (FR-020)

**Checkpoint**: Orchestrator integration tests green

---

## Phase 8: Worker Integration (Priority: P1) 🎯

**Goal**: Worker passes classification to rule engine

**Requirements**: FR-017–FR-019, SC-007

- [ ] T029 [US7] Update `apps/worker/src/pipeline/stages/rule-validation.stage.ts` — pass `ctx.classification?.dataset` to `runRuleValidation()` (FR-017)
- [ ] T030 [US7] Create/update worker test — accessibility findings in `ctx.ruleFindings` (FR-018, SC-007)
- [ ] T031 [US7] Verify stage error handling for accessibility validation failure (FR-019)

**Checkpoint**: Worker integration test green

---

## Phase 9: Documentation & Polish (Priority: P2)

**Requirements**: FR-026, FR-027

- [ ] T032 [P] Update `docs/architecture/rule-engine-integration.md` — US-023 accessibility contract, rule IDs, dual-contrast boundary (FR-026, FR-027)
- [ ] T033 [P] Add `package.json` dependency on `@ux-validator/component-classifier` if not present (FR-021)
- [ ] T034 Run `npm run test -w @ux-validator/rule-engine` — full suite green
- [ ] T035 [P] Create `packages/rule-engine/test/fixtures/labeled/accessibility-contrast.manifest.json` (SC-001)

**Checkpoint**: All tests pass; docs updated

---

## Dependencies & Execution Order

```text
Phase 1 → Phase 2 → Phase 3–5 (parallelizable) → Phase 6 → Phase 7 → Phase 8 → Phase 9
```

US-023 can start immediately. Category union (T001) coordinates with US-024/US-025 — merge conflicts expected if parallel.

---

## Acceptance Checklist

- [ ] US-023 AC1 satisfied — contrast, touch target, text size findings (SC-001–SC-003)
- [ ] US-023 AC2 satisfied — 100% `category: Accessibility` (SC-004)
- [ ] US-020 boundary preserved — dual contrast emission (SC-005)
- [ ] Worker passes classification (SC-007)
- [ ] ≥80% coverage on accessibility modules (SC-008)

---

## Traceability

| Phase | User Story | FRs |
|-------|------------|-----|
| 3 | US1 | FR-002, FR-009 |
| 4 | US2 | FR-003 |
| 5 | US3 | FR-004 |
| 6–7 | US4–US6 | FR-001, FR-005, FR-012 |
| 8 | US7 | FR-017–FR-019 |
| 2, 9 | US8–US9 | FR-007, FR-016 |
