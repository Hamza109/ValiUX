# Tasks: Validate Consistency UX Rules

**Input**: `/specs/consistency-ux-rules/` | **Branch**: `029-validate-consistency-ux-rules` | **Date**: July 6, 2026

**Prerequisites**: US-015, US-016–US-018, US-035, US-019–US-028 **COMPLETE**

---

## Phase 1: Types & Category Union (P1)

- [ ] T001 Extend `rule-finding.types.ts` — add `'Consistency'` to category union
- [ ] T002 Create `types/consistency-rule.types.ts`
- [ ] T003 Add `RULE_CONSISTENCY_*` error codes

---

## Phase 2: Config & Utilities (P1)

- [ ] T004 Create `rule-sets/consistency/v1.json` — tolerances, minInstances, variant types
- [ ] T005 Create `config/load-consistency-config.ts`
- [ ] T006 Create `utils/group-by-component-type.ts` — join classification instances
- [ ] T007 Create `utils/join-bindings-to-instances.ts`
- [ ] T008 Create `utils/compare-application.ts` — tolerance comparison helpers
- [ ] T009 Update `finding-factory.ts` — `createConsistencyFinding()`

---

## Phase 3: Variable & Override Rules (P1) — US1–US2

- [ ] T010 Create fixture `token-mismatch-same-type.json`
- [ ] T011 Create fixture `override-drift-same-master.json`
- [ ] T012 Create `validators/consistency/variable-token.rule.ts` — `consistency.variable.token_mismatch`
- [ ] T013 Create `validators/consistency/component-override.rule.ts` — `consistency.component.override_drift`
- [ ] T014 Create `variable-token.rule.spec.ts` and `component-override.rule.spec.ts`

---

## Phase 4: Application Rules (P1) — US3–US5

- [ ] T015 Create fixture `typography-application-mismatch.json`
- [ ] T016 Create fixture `color-application-mismatch.json`
- [ ] T017 Create fixture `spacing-application-mismatch.json`
- [ ] T018 Create `validators/consistency/typography-application.rule.ts` — `consistency.typography.application_mismatch`
- [ ] T019 Create `validators/consistency/color-application.rule.ts` — `consistency.color.application_mismatch`
- [ ] T020 Create `validators/consistency/spacing-application.rule.ts` — `consistency.spacing.application_mismatch`
- [ ] T021 Create application rule spec files — assert US-019/020/022 boundaries

---

## Phase 5: Component Usage Rule (P2) — US6

- [ ] T022 Create fixture `component-usage-inconsistent.json`
- [ ] T023 Create `validators/consistency/component-usage.rule.ts` — `consistency.component.usage_inconsistent`
- [ ] T024 Create `component-usage.rule.spec.ts` — assert US-025 boundary

---

## Phase 6: Orchestrator (P1) — US7–US9

- [ ] T025 Create `validators/consistency/consistency.validator.ts` — `runConsistencyRules()`
- [ ] T026 Create `consistency.validator.spec.ts`
- [ ] T027 Update `run-rule-validation.ts` — register Consistency validator
- [ ] T028 Create `run-rule-validation.consistency.spec.ts`
- [ ] T029 Update `index.ts` exports

---

## Phase 7: Worker & Docs (P1)

- [ ] T030 Worker integration test — consistency findings in `ctx.ruleFindings`
- [ ] T031 Update `rule-engine-integration.md` — US-029 contract; per-category boundaries
- [ ] T032 Create labeled manifests for all six rule IDs
- [ ] T033 Run full test suite

---

## Acceptance Checklist

- [ ] US-029 AC1 — typography, color, spacing, component usage violations
- [ ] US-029 AC2 — 100% `category: Consistency`
- [ ] US-019/020/022 boundaries — distinct ruleIds from per-category consistency
- [ ] ≥80% coverage (GR-040)
