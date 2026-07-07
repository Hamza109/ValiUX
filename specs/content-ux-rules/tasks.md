# Tasks: Validate Content UX Rules

**Input**: `/specs/content-ux-rules/` | **Branch**: `028-validate-content-ux-rules` | **Date**: July 6, 2026

**Prerequisites**: US-011, US-016–US-018, US-035, US-019, US-024 **COMPLETE**

---

## Phase 1: Types & Category Union (P1)

- [ ] T001 Extend `rule-finding.types.ts` — add `'Content'` to category union
- [ ] T002 Create `types/content-rule.types.ts`
- [ ] T003 Add `RULE_CONTENT_*` error codes

---

## Phase 2: Config & Utilities (P1)

- [ ] T004 Create `rule-sets/content/v1.json` — lengths, placeholder patterns, allowlist
- [ ] T005 Create `config/load-content-config.ts`
- [ ] T006 Create `utils/label-associate.ts` — match text to interactive components via hierarchy
- [ ] T007 Create `utils/placeholder-match.ts` — regex/pattern helper
- [ ] T008 Update `finding-factory.ts` — `createContentFinding()`

---

## Phase 3: Label Clarity Rules (P1) — US1–US2

- [ ] T009 Create fixture `missing-interactive-label.json`
- [ ] T010 Create fixture `terse-button-label.json`
- [ ] T011 Create `validators/content/label-clarity.rule.ts` — `content.clarity.label_missing`, `label_too_short`
- [ ] T012 Create `label-clarity.rule.spec.ts` — assert US-024 boundary (distinct from `forms.label.*`)

---

## Phase 4: Heading Clarity Rules (P1) — US3

- [ ] T013 Create fixture `empty-heading.json`
- [ ] T014 Create fixture `overlong-heading.json`
- [ ] T015 Create `validators/content/heading-clarity.rule.ts` — `content.clarity.heading_empty`, `heading_too_long`
- [ ] T016 Create `heading-clarity.rule.spec.ts`

---

## Phase 5: Placeholder & Abbreviation Rules (P1/P2) — US4–US5

- [ ] T017 Create fixture `placeholder-lorem-text.json`
- [ ] T018 Create fixture `unexpanded-abbreviation-label.json`
- [ ] T019 Create `validators/content/placeholder-clarity.rule.ts` — `placeholder_like_text`, `abbreviation_unexpanded`
- [ ] T020 Create `placeholder-clarity.rule.spec.ts`

---

## Phase 6: Orchestrator (P1) — US6–US8

- [ ] T021 Create `validators/content/content.validator.ts` — `runContentRules()`
- [ ] T022 Create `content.validator.spec.ts`
- [ ] T023 Update `run-rule-validation.ts` — register Content validator
- [ ] T024 Create `run-rule-validation.content.spec.ts`
- [ ] T025 Update `index.ts` exports

---

## Phase 7: Worker & Docs (P1)

- [ ] T026 Worker integration test — content findings in `ctx.ruleFindings`
- [ ] T027 Update `rule-engine-integration.md` — US-028 contract; US-019 and US-024 boundaries
- [ ] T028 Create labeled manifests for all six rule IDs
- [ ] T029 Run full test suite

---

## Acceptance Checklist

- [ ] US-028 AC1 — label, heading, placeholder, abbreviation violations
- [ ] US-028 AC2 — 100% `category: Content`
- [ ] US-019 boundary — distinct ruleIds from typography
- [ ] US-024 boundary — distinct from `forms.label.missing`
- [ ] ≥80% coverage (GR-040)
