# Tasks: Validate UX Heuristics Rules

**Input**: `/specs/ux-heuristics-rules/` | **Branch**: `030-validate-ux-heuristics-rules` | **Date**: July 6, 2026

**Prerequisites**: US-016–US-018, US-035, US-019–US-029 **COMPLETE**

---

## Phase 1: Types & Category Union (P1)

- [ ] T001 Extend `rule-finding.types.ts` — add `'UX Heuristics'` to category union
- [ ] T002 Create `types/heuristic-rule.types.ts`
- [ ] T003 Add `RULE_HEURISTICS_*` error codes

---

## Phase 2: Config & Utilities (P1)

- [ ] T004 Create `rule-sets/heuristics/v1.json` — patterns, thresholds
- [ ] T005 Create `config/load-heuristic-config.ts`
- [ ] T006 Create `utils/section-group.ts` — hierarchy-based section grouping
- [ ] T007 Create `utils/destructive-detect.ts` — label pattern helper
- [ ] T008 Create `utils/emphasis-detect.ts` — primary CTA / weight heuristics
- [ ] T009 Create `utils/empty-state-detect.ts`
- [ ] T010 Update `finding-factory.ts` — `createHeuristicFinding()`

---

## Phase 3: Error Prevention & User Control (P1) — US1–US2, US5

- [ ] T011 Create fixture `destructive-unmarked-button.json`
- [ ] T012 Create fixture `modal-no-exit-affordance.json`
- [ ] T013 Create fixture `destructive-no-cancel.json`
- [ ] T014 Create `validators/heuristics/error-prevention.rule.ts` — `destructive_unmarked`, `no_cancel_path`
- [ ] T015 Create `validators/heuristics/user-control.rule.ts` — `exit_affordance_missing`
- [ ] T016 Create error-prevention and user-control spec files — assert US-025 boundary

---

## Phase 4: Cognitive Load & Recognition (P1) — US3–US4

- [ ] T017 Create fixture `multiple-primary-ctas.json`
- [ ] T018 Create fixture `icon-only-cluster.json`
- [ ] T019 Create `validators/heuristics/cognitive-load.rule.ts` — `multiple_primary_ctas`
- [ ] T020 Create `validators/heuristics/recognition.rule.ts` — `icon_only_cluster`
- [ ] T021 Create cognitive-load and recognition spec files — assert US-028 boundary

---

## Phase 5: System Status & Affordance (P2) — US6–US8

- [ ] T022 Create fixture `empty-table-no-state.json`
- [ ] T023 Create fixture `affordance-mismatch-buttons.json`
- [ ] T024 Create fixture `visual-noise-container.json`
- [ ] T025 Create `validators/heuristics/system-status.rule.ts` — `empty_state_missing`
- [ ] T026 Create `validators/heuristics/affordance-consistency.rule.ts` — `affordance_mismatch`
- [ ] T027 Create `validators/heuristics/aesthetic-minimalism.rule.ts` — `visual_noise`
- [ ] T028 Create system-status, affordance, aesthetic spec files — assert US-029 boundary

---

## Phase 6: Orchestrator (P1) — US9–US11

- [ ] T029 Create `validators/heuristics/heuristics.validator.ts` — `runHeuristicRules()`
- [ ] T030 Create `heuristics.validator.spec.ts`
- [ ] T031 Update `run-rule-validation.ts` — register UX Heuristics validator
- [ ] T032 Create `run-rule-validation.heuristics.spec.ts`
- [ ] T033 Update `index.ts` exports

---

## Phase 7: Worker & Docs (P1)

- [ ] T034 Worker integration test — heuristic findings in `ctx.ruleFindings`
- [ ] T035 Update `rule-engine-integration.md` — US-030 contract; category boundaries
- [ ] T036 Create labeled manifests for all eight rule IDs
- [ ] T037 Run full test suite

---

## Acceptance Checklist

- [ ] US-030 AC1 — heuristic violations on fixtures
- [ ] US-030 AC2 — 100% `category: UX Heuristics`
- [ ] US-024/025/027/028/029 boundaries — distinct ruleIds
- [ ] ≥80% coverage (GR-040)
