# Tasks: Validate Navigation UX Rules

**Input**: `/specs/navigation-ux-rules/` | **Branch**: `026-validate-navigation-ux-rules` | **Date**: July 6, 2026

**Prerequisites**: US-017, US-013, US-010, US-035, US-023 **COMPLETE**

---

## Phase 1: Types & Category Union (P1)

- [ ] T001 Extend `rule-finding.types.ts` — add `'Navigation'` to category union
- [ ] T002 Create `types/navigation-rule.types.ts` — `NavigationRuleConfig`, `NavigationRuleInput`
- [ ] T003 Add `RULE_NAVIGATION_*` error codes to error catalog

---

## Phase 2: Config & Utilities (P1)

- [ ] T004 Create `rule-sets/navigation/v1.json` — touch target, depth, spacing, active variant names
- [ ] T005 Create `config/load-navigation-config.ts`
- [ ] T006 Create `utils/nav-item-collect.ts` — collect nav item children from classified containers
- [ ] T007 Create `utils/active-state-detect.ts` — variant + visual heuristics
- [ ] T008 Update `finding-factory.ts` — `createNavigationFinding()`

---

## Phase 3: Consistency Rule (P1) — US1

- [ ] T009 Create fixture `inconsistent-nav-styles.json`
- [ ] T010 Create fixture `inconsistent-nav-spacing.json`
- [ ] T011 Create `validators/navigation/consistency.rule.ts` — `navigation.consistency.*`
- [ ] T012 Create `consistency.rule.spec.ts`

---

## Phase 4: Active State Rule (P1) — US2

- [ ] T013 Create fixture `missing-nav-active-state.json`
- [ ] T014 Create fixture `ambiguous-nav-active-state.json`
- [ ] T015 Create `validators/navigation/active-state.rule.ts` — `navigation.active_state.*`
- [ ] T016 Create `active-state.rule.spec.ts`

---

## Phase 5: Touch Target Rule (P1) — US3

- [ ] T017 Create fixture `undersized-nav-item.json`
- [ ] T018 Create `validators/navigation/touch-target.rule.ts` — `navigation.touch_target.below_minimum`
- [ ] T019 Create `touch-target.rule.spec.ts` — assert distinct from `accessibility.touch_target.*`

---

## Phase 6: Hierarchy Rule (P1) — US4

- [ ] T020 Create fixture `deep-menu-hierarchy.json`
- [ ] T021 Create fixture `orphan-nav-item.json`
- [ ] T022 Create `validators/navigation/hierarchy.rule.ts` — `navigation.hierarchy.*`
- [ ] T023 Create `hierarchy.rule.spec.ts`

---

## Phase 7: Orchestrator (P1) — US5–US7

- [ ] T024 Create `validators/navigation/navigation.validator.ts` — `runNavigationRules()`
- [ ] T025 Create `navigation.validator.spec.ts`
- [ ] T026 Update `run-rule-validation.ts` — register Navigation validator
- [ ] T027 Create `run-rule-validation.navigation.spec.ts`
- [ ] T028 Update `index.ts` exports — `runNavigationRules`, `loadNavigationConfig`

---

## Phase 8: Worker & Docs (P1)

- [ ] T029 Worker integration test — navigation findings in `ctx.ruleFindings`
- [ ] T030 Update `rule-engine-integration.md` — US-026 contract and US-023 boundary
- [ ] T031 Create labeled manifests for all seven rule IDs
- [ ] T032 Run full test suite — rule-engine + worker

---

## Acceptance Checklist

- [ ] US-026 AC1 — consistency, active state, touch target, hierarchy violations
- [ ] US-026 AC2 — 100% `category: Navigation`
- [ ] US-023 boundary — distinct ruleIds from accessibility touch target
- [ ] ≥80% coverage on navigation modules (GR-040)
