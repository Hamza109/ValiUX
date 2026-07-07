# Tasks: Validate Button UX Rules

**Input**: `/specs/button-ux-rules/` | **Branch**: `025-validate-button-ux-rules` | **Date**: July 6, 2026

**Prerequisites**: US-016, US-013, US-012, US-035 **COMPLETE**; US-023 **COMPLETE**

---

## Phase 1: Types & Category Union (P1)

- [ ] T001 Extend `rule-finding.types.ts` — add `'Buttons'` to category union
- [ ] T002 Create `types/button-rule.types.ts`
- [ ] T003 Add `RULE_BUTTONS_*` error codes

---

## Phase 2: Config & Utilities (P1)

- [ ] T004 Create `rule-sets/buttons/v1.json` — min dimensions, radius tolerance, variant names
- [ ] T005 Create `config/load-button-config.ts`
- [ ] T006 Create `utils/variant-detect.ts` — disabled/hover from US-015 metadata
- [ ] T007 Create `utils/radius-extract.ts`
- [ ] T008 Update `finding-factory.ts` — `createButtonFinding()`

---

## Phase 3: Min Size Rule (P1) — US1

- [ ] T009 Create fixture `small-button.json`
- [ ] T010 Create `validators/buttons/min-size.rule.ts` — `buttons.size.below_minimum`
- [ ] T011 Create `min-size.rule.spec.ts`

---

## Phase 4: CTA Visibility Rule (P1) — US2

- [ ] T012 Create fixture `low-visibility-cta.json`
- [ ] T013 Create `validators/buttons/cta-visibility.rule.ts`
- [ ] T014 Create `cta-visibility.rule.spec.ts`

---

## Phase 5: Radius Consistency Rule (P1) — US3

- [ ] T015 Create fixture `inconsistent-button-radius.json`
- [ ] T016 Create `validators/buttons/radius-consistency.rule.ts`
- [ ] T017 Create `radius-consistency.rule.spec.ts`

---

## Phase 6: Disabled State Rule (P1) — US4

- [ ] T018 Create fixture `missing-disabled-variant.json`
- [ ] T019 Create `validators/buttons/disabled-state.rule.ts`
- [ ] T020 Create `disabled-state.rule.spec.ts`

---

## Phase 7: Hover State Rule (P1) — US5

- [ ] T021 Create fixture `missing-hover-variant.json`
- [ ] T022 Create `validators/buttons/hover-state.rule.ts`
- [ ] T023 Create `hover-state.rule.spec.ts`

---

## Phase 8: Orchestrator (P1) — US6–US8

- [ ] T024 Create `validators/buttons/buttons.validator.ts` — `runButtonRules()`
- [ ] T025 Create `buttons.validator.spec.ts`
- [ ] T026 Update `run-rule-validation.ts` — register Buttons validator
- [ ] T027 Create `run-rule-validation.buttons.spec.ts`
- [ ] T028 Update `index.ts` exports

---

## Phase 9: Worker & Docs (P1)

- [ ] T029 Worker integration test — button findings in `ctx.ruleFindings`
- [ ] T030 Update `rule-engine-integration.md` — US-025 contract
- [ ] T031 Create labeled manifests for all five rule types
- [ ] T032 Run full test suite

---

## Acceptance Checklist

- [ ] US-025 AC1 — all five button violation types
- [ ] US-025 AC2 — 100% `category: Buttons`
- [ ] ≥80% coverage
