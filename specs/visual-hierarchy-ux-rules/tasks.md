# Tasks: Validate Visual Hierarchy UX Rules

**Input**: `/specs/visual-hierarchy-ux-rules/` | **Branch**: `027-validate-visual-hierarchy-ux-rules` | **Date**: July 6, 2026

**Prerequisites**: US-011, US-013, US-010, US-016–US-018, US-035, US-019 **COMPLETE**

---

## Phase 1: Types & Category Union (P1)

- [ ] T001 Extend `rule-finding.types.ts` — add `'Visual Hierarchy'` to category union
- [ ] T002 Create `types/visual-hierarchy-rule.types.ts`
- [ ] T003 Add `RULE_VISUAL_HIERARCHY_*` error codes

---

## Phase 2: Config & Utilities (P1)

- [ ] T004 Create `rule-sets/visual-hierarchy/v1.json`
- [ ] T005 Create `config/load-visual-hierarchy-config.ts`
- [ ] T006 Create `utils/section-detect.ts` — content group boundaries from hierarchy
- [ ] T007 Create `utils/emphasis-compare.ts` — size/weight/contrast delta helpers
- [ ] T008 Update `finding-factory.ts` — `createVisualHierarchyFinding()`

---

## Phase 3: Emphasis Rules (P1) — US1–US3

- [ ] T009 Create fixture `weak-heading-emphasis.json`
- [ ] T010 Create fixture `cta-not-prominent.json`
- [ ] T011 Create fixture `equal-weight-siblings.json`
- [ ] T012 Create `validators/visual-hierarchy/emphasis.rule.ts` — three emphasis ruleIds
- [ ] T013 Create `emphasis.rule.spec.ts` — assert US-019 boundary (distinct ruleIds)

---

## Phase 4: Grouping Rules (P1) — US4–US5

- [ ] T014 Create fixture `missing-section-header.json`
- [ ] T015 Create fixture `inconsistent-group-indent.json`
- [ ] T016 Create `validators/visual-hierarchy/grouping.rule.ts` — two grouping ruleIds
- [ ] T017 Create `grouping.rule.spec.ts`

---

## Phase 5: Orchestrator (P1) — US6–US8

- [ ] T018 Create `validators/visual-hierarchy/visual-hierarchy.validator.ts` — `runVisualHierarchyRules()`
- [ ] T019 Create `visual-hierarchy.validator.spec.ts`
- [ ] T020 Update `run-rule-validation.ts` — register Visual Hierarchy validator
- [ ] T021 Create `run-rule-validation.visual-hierarchy.spec.ts`
- [ ] T022 Update `index.ts` exports

---

## Phase 6: Worker & Docs (P1)

- [ ] T023 Worker integration test — visual hierarchy findings in `ctx.ruleFindings`
- [ ] T024 Update `rule-engine-integration.md` — US-027 contract and US-019 boundary
- [ ] T025 Create labeled manifests for all five rule IDs
- [ ] T026 Run full test suite

---

## Acceptance Checklist

- [ ] US-027 AC1 — emphasis and grouping violations on fixtures
- [ ] US-027 AC2 — 100% `category: Visual Hierarchy`
- [ ] US-019 boundary — distinct ruleIds from typography hierarchy
- [ ] PROPOSED v1 rules documented in integration doc
- [ ] ≥80% coverage (GR-040)
