# Implementation Plan: Validate Form UX Rules

**Branch**: `024-validate-form-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/form-ux-rules/spec.md`

**Prerequisites**: US-016 **COMPLETE**; US-035 **COMPLETE**; US-023 **RECOMMENDED FIRST** (classification wire)

## Summary

Extend `@ux-validator/rule-engine` with **form UX validators** covering BRD §7.5 Forms: missing labels, improper placeholder usage, missing required indicators, missing error states, missing validation messaging. Deliver `runFormRules(input)` as the Forms category validator, extend `RuleFinding.category` with `'Forms'`, register in orchestrator (ADR-005), load heuristics from `rule-sets/forms/v1.json` (A-07), consume `ctx.classification.dataset` via worker, produce ADR-013 findings with `category: 'Forms'`.

**Technical approach:**

- **Extend `packages/rule-engine`:** Form module with 5 sub-rules + label/placeholder heuristic utilities.
- **Primary APIs:** `runFormRules(input)` → `FormRuleResult`; `loadFormConfig(version?)`.
- **Input:** `ComponentClassificationDataset` (required), optional `DesignHierarchy`, optional component instances for variant detection.
- **Orchestrator:** Register Forms validator; run when `classification` present.
- **Worker:** Consumes US-023 classification wire — no additional worker changes if US-023 complete.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/component-classifier` — **CONFIRMED**; `@ux-validator/design-extractor` (hierarchy, component instances) — **CONFIRMED**

**Testing**: Jest + labeled fixtures — **CONFIRMED** (GR-040)

**Scale/Scope**: ~20–25 new source files; builds on US-023 orchestrator extension

---

## Constitution Check

| Gate | Rule ID | Status |
|------|---------|--------|
| GR-001 | Domain package | **Pass** (planned) |
| GR-003 | Reuse classifier types | **Pass** (planned) |
| GR-004 | No circular deps | **Pass** (planned) |
| GR-040/041 | Tests | **Pass** (planned) |
| GR-073 | Docs | **Pass** (planned) |

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/form-rule.types.ts
├── rule-sets/forms/v1.json
├── config/load-form-config.ts
├── utils/
│   ├── label-heuristic.ts
│   └── placeholder-heuristic.ts
├── validators/forms/
│   ├── forms.validator.ts
│   ├── missing-label.rule.ts
│   ├── improper-placeholder.rule.ts
│   ├── missing-required-indicator.rule.ts
│   ├── missing-error-state.rule.ts
│   └── missing-validation-message.rule.ts
└── orchestrator/run-rule-validation.ts  # UPDATE

packages/rule-engine/test/
├── fixtures/labeled/forms-*.manifest.json
└── *.spec.ts per rule
```

---

## Data Model

### Form validators (NEW)

| Rule ID | Area |
|---------|------|
| `forms.label.missing` | Missing labels |
| `forms.placeholder.as_label` | Improper placeholder |
| `forms.required_indicator.missing` | Required indicators |
| `forms.error_state.missing` | Error states |
| `forms.validation_message.missing` | Validation messaging |

### RuleValidationInput

Uses `classification` field from US-023; optional `hierarchy` for label sibling search.

---

## Testing Strategy

| Layer | Fixtures |
|-------|----------|
| Unit | Per-rule violation JSON + labeled manifests |
| Integration | `runFormRules()` with US-016 classification fixtures |
| Worker | End-to-end with form grouping fixture |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Label heuristic false positives | Configurable depth; labeled fixture precision targets |
| US-015 variant metadata absent | Graceful skip for error-state rule when no component data |
| Depends on US-023 wire | Document prerequisite; implement after US-023 |

---

## Cross-Story Coordination

| Story | Action |
|-------|--------|
| US-023 | Prerequisite — classification orchestrator wire |
| US-025 | Parallel — extend same category union |

**Recommended order**: US-024 after US-023.
