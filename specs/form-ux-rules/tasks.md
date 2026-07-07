# Tasks: Validate Form UX Rules

**Input**: Design documents from `/specs/form-ux-rules/`

**Prerequisites**: `plan.md`, `spec.md`, **US-016 COMPLETE**, **US-035 COMPLETE**, **US-023 COMPLETE** (classification wire)

**Branch**: `024-validate-form-ux-rules` | **Date**: July 6, 2026

---

## Phase 1: Types & Category Union (P1)

**Requirements**: FR-011, FR-017

- [ ] T001 Extend `rule-finding.types.ts` — add `'Forms'` to category union (coordinate US-023/US-025)
- [ ] T002 Create `types/form-rule.types.ts` — `FormRuleConfig`, `FormRuleInput`, `FormRuleResult`
- [ ] T003 Add `RULE_FORMS_*` error codes

---

## Phase 2: Config & Heuristics (P1)

**Requirements**: FR-009

- [ ] T004 Create `rule-sets/forms/v1.json` — label depth, placeholder flag, required patterns, error variant names
- [ ] T005 Create `config/load-form-config.ts`
- [ ] T006 Create `utils/label-heuristic.ts` — sibling/ancestor text association
- [ ] T007 Create `utils/placeholder-heuristic.ts` — placeholder-without-label detection
- [ ] T008 Update `finding-factory.ts` — `createFormFinding()` with `category: 'Forms'`

---

## Phase 3: Missing Label Rule (P1) — US1

**Requirements**: FR-002, SC-001

- [ ] T009 Create fixture `missing-label-form.json`
- [ ] T010 Create `validators/forms/missing-label.rule.ts` — `forms.label.missing`
- [ ] T011 Create `missing-label.rule.spec.ts`
- [ ] T012 Create `labeled/forms-missing-label.manifest.json`

---

## Phase 4: Placeholder Rule (P1) — US2

**Requirements**: FR-003, SC-002

- [ ] T013 Create fixture `placeholder-as-label.json`
- [ ] T014 Create `validators/forms/improper-placeholder.rule.ts` — `forms.placeholder.as_label`
- [ ] T015 Create `improper-placeholder.rule.spec.ts`

---

## Phase 5: Required Indicator Rule (P1) — US3

**Requirements**: FR-004, SC-003

- [ ] T016 Create fixture `missing-required-indicator.json`
- [ ] T017 Create `validators/forms/missing-required-indicator.rule.ts`
- [ ] T018 Create `missing-required-indicator.rule.spec.ts`

---

## Phase 6: Error State Rule (P1) — US4

**Requirements**: FR-005, SC-003

- [ ] T019 Create fixture `missing-error-state.json`
- [ ] T020 Create `validators/forms/missing-error-state.rule.ts`
- [ ] T021 Create `missing-error-state.rule.spec.ts`

---

## Phase 7: Validation Message Rule (P1) — US5

**Requirements**: FR-006, SC-003

- [ ] T022 Create fixture `missing-validation-message.json`
- [ ] T023 Create `validators/forms/missing-validation-message.rule.ts`
- [ ] T024 Create `missing-validation-message.rule.spec.ts`

---

## Phase 8: Form Validator Orchestrator (P1) — US6–US8

**Requirements**: FR-001, FR-007, FR-012

- [ ] T025 Create `validators/forms/forms.validator.ts` — `runFormRules()`
- [ ] T026 Create `forms.validator.spec.ts` — empty classification success
- [ ] T027 Update `run-rule-validation.ts` — register Forms validator
- [ ] T028 Create `run-rule-validation.forms.spec.ts` (SC-005)
- [ ] T029 Update `index.ts` exports

---

## Phase 9: Worker & Docs (P1)

**Requirements**: FR-015, FR-016, FR-021, SC-006

- [ ] T030 Verify worker passes classification (US-023 wire) — add form integration test
- [ ] T031 Update `rule-engine-integration.md` — US-024 form contract
- [ ] T032 Run full rule-engine test suite

---

## Acceptance Checklist

- [ ] US-024 AC1 — all five form violation types (SC-001–SC-003)
- [ ] US-024 AC2 — 100% `category: Forms` (SC-004)
- [ ] ≥80% coverage (SC-007)
