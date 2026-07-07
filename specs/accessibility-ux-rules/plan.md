# Implementation Plan: Validate Accessibility UX Rules

**Branch**: `023-validate-accessibility-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/accessibility-ux-rules/spec.md`

**Prerequisites**: US-011, US-012, US-013 **COMPLETE**; US-016 **COMPLETE**; US-019–US-022 **COMPLETE**; US-020 **COMPLETE**; US-035 **COMPLETE**

## Summary

Extend `@ux-validator/rule-engine` with **accessibility UX validators** covering BRD §9 category 5: contrast (parallel to US-020 under Accessibility category), touch target minimum size, and minimum body text size. Deliver `runAccessibilityRules(input)` as the Accessibility category validator, extend `RuleFinding.category` union to include `'Accessibility'`, extend `RuleValidationInput` with optional `classification`, register in `runRuleValidation()` orchestrator (ADR-005), load thresholds from `rule-sets/accessibility/v1.json` (A-07), wire worker to pass `ctx.classification?.dataset` plus extraction datasets, and produce ADR-013 findings with `category: 'Accessibility'`.

**US-020 vs US-023 boundary (Option A+C):**

| Story | Scope | US-023 action |
|-------|-------|---------------|
| US-020 | Colors contrast | **Parallel** — US-020 keeps `color.contrast.below_wcag_aa` / `category: Colors` |
| US-023 | Accessibility | **Net-new** — `accessibility.contrast.*` + touch target + text size under `category: Accessibility` |
| US-033 | Scoring | **Downstream** — Accessibility score filters Accessibility category only |

**US-019 vs US-023 boundary:**

| Concern | Category | Owner |
|---------|----------|-------|
| Font hierarchy, scale consistency, style usage | Typography | US-019 |
| Minimum readable body text size threshold | Accessibility | US-023 |

**Technical approach:**

- **Extend `packages/rule-engine`:** Accessibility module with contrast, touch-target, text-size validators + shared utilities (reuse `contrast-ratio.ts` from US-020).
- **Primary APIs:** `runAccessibilityRules(input)` → `AccessibilityRuleResult`; `loadAccessibilityConfig(version?)`.
- **Orchestrator:** Register `{ category: 'Accessibility', run: runAccessibilityRules }`; merge findings with existing categories.
- **Worker:** Pass `ctx.extraction.{colors,typography,layout}` and `ctx.classification?.dataset` in `RuleValidationStage`.
- **Cross-story:** Extend `RuleFinding.category` to include `'Accessibility'`; extend `RuleValidationInput` with optional `classification`.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (`ColorDataset`, `TypographyDataset`, `LayoutDataset`) — **CONFIRMED**; `@ux-validator/component-classifier` (`ComponentClassificationDataset`, `ClassifiedComponent`) — **CONFIRMED**; `@ux-validator/rule-engine` (US-019–US-022 complete) — **CONFIRMED**

**Storage**: None — in-memory findings; JSON config — **CONFIRMED** (A-07)

**Testing**: Jest unit tests with labeled fixtures — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package + worker stage touch — **CONFIRMED**

**Performance Goals**: Accessibility rules < 2s per frame subtree — **ASSUMPTION** (NFR-001)

**Constraints**: Deterministic rules only; frame subtree scope; dual contrast emission documented; no ARIA/screen reader

**Scale/Scope**: ~18–22 new source files in rule-engine; orchestrator + worker updates; integration doc update

---

## Constitution Check

| Gate | Rule ID | Status | Evidence |
|------|---------|--------|----------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Rules in rule-engine |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse contrast-ratio util; import upstream types |
| No circular deps | GR-004 | **Pass** (planned) | rule-engine → design-extractor, component-classifier |
| Unit tests | GR-040 | **Pass** (planned) | Fixture tests ≥80% |
| Integration tests | GR-041 | **Pass** (planned) | Worker/orchestrator tests |
| Documentation | GR-073 | **Pass** (planned) | rule-engine-integration.md update |
| Anti-hallucination | GR-093 | **Pass** | Verified upstream complete |

---

## Project Structure

### Documentation

```text
specs/accessibility-ux-rules/
├── spec.md
├── plan.md
├── tasks.md
└── validation-report.md
```

### Source Code (PROPOSED)

```text
packages/rule-engine/src/
├── types/
│   ├── rule-finding.types.ts              # UPDATE — category union + 'Accessibility'
│   ├── rule-validation.types.ts           # UPDATE — optional classification field
│   ├── accessibility-rule.types.ts        # NEW
│   └── rule-error.codes.ts                # UPDATE — RULE_ACCESSIBILITY_*
├── rule-sets/accessibility/v1.json        # NEW
├── config/load-accessibility-config.ts    # NEW
├── utils/
│   └── finding-factory.ts                 # UPDATE — createAccessibilityFinding()
├── validators/accessibility/
│   ├── accessibility.validator.ts         # NEW — runAccessibilityRules orchestrator
│   ├── contrast.rule.ts                   # NEW — accessibility.contrast.below_wcag_aa
│   ├── touch-target.rule.ts               # NEW — accessibility.touch_target.below_minimum
│   └── text-size.rule.ts                  # NEW — accessibility.text_size.below_minimum
├── orchestrator/run-rule-validation.ts    # UPDATE — register Accessibility validator
└── index.ts                               # UPDATE — exports

packages/rule-engine/test/
├── fixtures/labeled/accessibility-*.manifest.json
├── contrast.accessibility.rule.spec.ts
├── touch-target.rule.spec.ts
├── text-size.rule.spec.ts
└── accessibility.validator.spec.ts

apps/worker/src/pipeline/stages/rule-validation.stage.ts  # UPDATE — pass classification
```

---

## Data Model

### RuleFinding.category (UPDATE)

```typescript
type RuleCategory = 'Typography' | 'Colors' | 'Layout' | 'Spacing' | 'Accessibility';
```

### RuleValidationInput (UPDATE)

```typescript
interface RuleValidationInput {
  jobId: string;
  typography?: TypographyDataset;
  colors?: ColorDataset;
  layout?: LayoutDataset;
  hierarchy?: DesignHierarchy;
  classification?: ComponentClassificationDataset;  // NEW
  classifiedComponentCount?: number;
}
```

### Accessibility validators (NEW)

| Rule ID | Area | Input |
|---------|------|-------|
| `accessibility.contrast.below_wcag_aa` | Contrast | `ColorDataset.contrastPairs` |
| `accessibility.touch_target.below_minimum` | Touch target | `classification.interactive` + `LayoutDataset` join by nodeId |
| `accessibility.text_size.below_minimum` | Text size | `TypographyDataset.entries` filtered by role |

Config: `rule-sets/accessibility/v1.json`

```json
{
  "version": "1",
  "wcagAaNormalTextRatio": 4.5,
  "minTouchTargetPx": 44,
  "minBodyTextSizePx": 12,
  "excludedTypographyRoles": ["heading", "display", "caption"]
}
```

---

## Phase Breakdown

| Phase | Deliverable | FR Coverage |
|-------|-------------|-------------|
| 1 | Types + category union | FR-010, FR-011, FR-020 |
| 2 | Config + finding factory | FR-007, FR-006 |
| 3 | Contrast rule (Accessibility category) | FR-002, FR-009 |
| 4 | Touch target rule | FR-003 |
| 5 | Text size rule | FR-004 |
| 6 | Validator orchestrator | FR-001, FR-016 |
| 7 | Orchestrator registration | FR-012, FR-013 |
| 8 | Worker wire | FR-017–FR-019 |
| 9 | Tests + docs | FR-022–FR-027 |

---

## Testing Strategy

| Layer | Scope | Fixtures |
|-------|-------|----------|
| Unit | Each sub-rule | `low-contrast-pair.json`, `small-touch-target.json`, `small-body-text.json` |
| Integration | `runAccessibilityRules()` | Combined violation manifest |
| Orchestrator | Dual contrast with US-020 | Verify Colors + Accessibility findings coexist |
| Worker | `RuleValidationStage` | Pass classification + extraction |

**Coverage target**: ≥80% on `validators/accessibility/` (SC-008).

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Dual contrast confusion in reports | Medium | Document in spec + integration doc; distinct ruleIds |
| Classification not passed to worker | High | FR-017 explicit wire; integration test |
| Typography overlap with US-019 | Low | Role allowlist excludes headings; separate ruleIds |
| Touch target without layout join | Medium | Skip nodes missing layout entry — best-effort |

---

## Assumptions

- **PA-001**: US-020 contrast utility (`contrast-ratio.ts`) is reusable for accessibility contrast rule.
- **PA-002**: `ComponentClassificationDataset.interactive` array provides button/input_field nodes for touch targets.
- **PA-003**: US-024/US-025 will extend same category union pattern — coordinate type changes.

---

## Requirement Coverage Matrix

| FR | Plan Element |
|----|--------------|
| FR-001–FR-009 | `validators/accessibility/*` |
| FR-010–FR-016 | Types + orchestrator |
| FR-017–FR-019 | Worker stage |
| FR-020–FR-021 | Package exports + deps |
| FR-022–FR-025 | Test suite |
| FR-026–FR-027 | Integration doc |
| FR-028–FR-032 | Out of scope — no implementation |

---

## Cross-Story Coordination

| Story | Action |
|-------|--------|
| US-020 | No changes — parallel contrast only |
| US-024, US-025 | Extend same `RuleFinding.category` union in separate PRs |
| US-033 | Document Accessibility category consumption |

**Recommended implementation order**: US-023 first — establishes classification input wire and cross-category patterns for US-024/US-025.
