# Tasks: Validate Spacing UX Rules

**Input**: Design documents from `/specs/spacing-ux-rules/`

**Prerequisites**: `plan.md`, `spec.md`, **US-013 COMPLETE**, **US-021 RECOMMENDED FIRST** (shared layout input wire)

**Tests**: Unit tests with labeled fixtures (GR-040). ≥80% coverage (SC-007).

**Organization**: Extend `packages/rule-engine`. Branch `022-validate-spacing-ux-rules`.

**Date**: July 6, 2026

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Spacing Types & Config (Priority: P1) 🎯

**Goal**: Spacing rule types and versioned scale config

**Requirements**: FR-008, FR-018

- [ ] T001 Create `packages/rule-engine/src/types/spacing-rule.types.ts` — `SpacingRuleConfig`, `SpacingRuleInput`, `SpacingRuleResult` (FR-001)
- [ ] T002 [P] Update `packages/rule-engine/src/types/rule-error.codes.ts` — `RULE_SPACING_CONFIG_LOAD_FAILED`
- [ ] T003 [US7] Create `packages/rule-engine/src/rule-sets/spacing/v1.json` — `allowedSpacingScale`, `maxSpacingDeltaPx`, `requireSymmetricPadding` (FR-008)
- [ ] T004 [US7] Create `packages/rule-engine/src/config/load-spacing-config.ts` — `loadSpacingConfig(version?)`
- [ ] T005 [P] Create `packages/rule-engine/test/config/load-spacing-config.spec.ts`

**Checkpoint**: Config loader tests green

---

## Phase 2: Spacing Scale Utility (Priority: P1) 🎯

**Requirements**: FR-002, FR-003, FR-004

- [ ] T006 [P] [US1] Create `packages/rule-engine/src/utils/spacing-scale.ts` — `isOnScale(value, scale)`, `compareSiblingSpacing()` (FR-002)
- [ ] T007 [US2] Update `packages/rule-engine/src/utils/finding-factory.ts` — `createSpacingFinding()` with **`category: 'Spacing'`** only (FR-006)
- [ ] T008 [P] Create `packages/rule-engine/test/utils/spacing-scale.spec.ts`
- [ ] T009 [US2] Create `packages/rule-engine/test/utils/finding-factory.spacing.spec.ts` — assert never `Layout` (SC-004)

**Checkpoint**: Spacing finding factory enforces Spacing category

---

## Phase 3: User Story 1 — Item & Padding Spacing Validators (Priority: P1) 🎯

**Independent Test**: Off-scale itemSpacing and padding fixtures → `category: Spacing` findings

**Requirements**: FR-002, FR-003, FR-004, SC-001, SC-002

- [ ] T010 [P] [US1] Create `packages/rule-engine/test/fixtures/off-scale-item-spacing.json` — autoLayout itemSpacing: 7
- [ ] T011 [P] [US1] Create `packages/rule-engine/test/fixtures/inconsistent-padding.json`
- [ ] T012 [US1] Create `packages/rule-engine/src/validators/spacing/item-spacing.rule.ts` — item + counterAxis (FR-002, FR-003)
- [ ] T013 [US1] Create `packages/rule-engine/src/validators/spacing/padding-consistency.rule.ts` (FR-004)
- [ ] T014 [US1] Create `packages/rule-engine/test/item-spacing.rule.spec.ts`, `padding-consistency.rule.spec.ts`
- [ ] T015 [P] [US1] Create `packages/rule-engine/test/fixtures/labeled/spacing-item.manifest.json` (SC-001)

**Checkpoint**: Item/padding rule tests green

---

## Phase 4: User Story 1 — Cross-Container Consistency (Priority: P1) 🎯

**Requirements**: FR-005, SC-003

- [ ] T016 [P] [US1] Create `packages/rule-engine/test/fixtures/sibling-spacing-mismatch.json` — same parent, different itemSpacing
- [ ] T017 [US1] Create `packages/rule-engine/src/validators/spacing/cross-container-spacing.rule.ts` (FR-005)
- [ ] T018 [US1] Create `packages/rule-engine/test/cross-container-spacing.rule.spec.ts`
- [ ] T019 [P] [US1] Create `packages/rule-engine/test/fixtures/labeled/spacing-consistency.manifest.json` (SC-003)

**Checkpoint**: Cross-sibling consistency tests green

---

## Phase 5: User Story 3–5 — Spacing Validator & Orchestrator (Priority: P1) 🎯

**Requirements**: FR-001, FR-010, FR-012, FR-015, SC-005

- [ ] T020 [US3] Create `packages/rule-engine/src/validators/spacing/spacing.validator.ts` — `runSpacingRules()`; skip non-autoLayout entries (FR-001, FR-015)
- [ ] T021 [US3] Create `packages/rule-engine/test/spacing.validator.spec.ts` — empty + non-autoLayout → zero findings
- [ ] T022 [US4] Update `packages/rule-engine/src/orchestrator/run-rule-validation.ts` — register Spacing validator alongside Layout (FR-010, FR-012)
- [ ] T023 [US4] Create `packages/rule-engine/test/run-rule-validation.spacing.spec.ts` — layout input produces Spacing findings (SC-005)
- [ ] T024 [US5] Verify worker already passes `layout` from US-021 — spacing validator receives same input (FR-016)
- [ ] T025 [US5] Update worker test — spacing findings in `ctx.ruleFindings` with `category: Spacing` (SC-006)
- [ ] T026 [US3] Update `packages/rule-engine/src/index.ts` — export `runSpacingRules`, `loadSpacingConfig` (FR-018)

**Checkpoint**: Orchestrator runs layout + spacing from same dataset

---

## Phase 6: Polish — Docs, Coverage, Category Audit (Priority: P2)

**Requirements**: FR-020–FR-022, SC-007

- [ ] T027 [P] Update `docs/architecture/rule-engine-integration.md` — spacing validators; **Spacing vs Layout category table** (FR-022)
- [ ] T028 Run `npm run test -w @ux-validator/rule-engine` — ≥80% on `validators/spacing/` (SC-007)
- [ ] T029 [P] Create category audit test — all spacing rule findings `category === 'Spacing'`; zero `Layout` (SC-004, FR-024)
- [ ] T030 [P] Create `packages/rule-engine/test/fixtures/labeled/spacing-clean.manifest.json`
- [ ] T031 Regression: `npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation`

---

## Dependencies & Execution Order

```text
US-021 worker layout wire (recommended) → Phase 1–2 → Phase 3–4 → Phase 5 → Phase 6
```

Spacing can implement validator logic before US-021; orchestrator registration best after both layout and spacing modules exist.

---

## Definition of Done

- [ ] US-022 AC1–AC2 satisfied
- [ ] 100% spacing findings `category: 'Spacing'` — never `Layout`
- [ ] No alignment/grid/whitespace rules in spacing module (FR-023)
- [ ] Tests pass; integration doc updated

---

## Task Traceability Matrix

| Phase | Source | Evidence |
|-------|--------|----------|
| 1–2 | FR-008, FR-006 | config + category factory |
| 3–4 | US-022 AC1 | spacing rules |
| 5 | US-022 AC2, ADR-005 | orchestrator |
| 6 | GR-073, SC-004 | docs + category audit |
