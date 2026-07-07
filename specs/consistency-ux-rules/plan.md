# Implementation Plan: Validate Consistency UX Rules

**Branch**: `029-validate-consistency-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/consistency-ux-rules/spec.md`

**Prerequisites**: US-015 **COMPLETE**; US-016–US-018 **COMPLETE**; US-035 **COMPLETE**; US-019–US-028 **COMPLETE** (boundary reference)

## Summary

Extend `@ux-validator/rule-engine` with **cross-cutting consistency validators** for BRD §9 category 11. Per-category `*.consistency.*` rules remain in Typography, Colors, Spacing, Navigation, and Buttons. US-029 adds `consistency.*` rules that compare **classified component instances** and **variable bindings** for design-system coherence. Deliver `runConsistencyRules(input)`, extend category union with `'Consistency'`, register in orchestrator (ADR-005), config at `rule-sets/consistency/v1.json`.

**US-029 vs per-category boundary:**

| Concern | Category | Rule prefix | Scope |
|---------|----------|-------------|-------|
| Font families within typography role | Typography | `typography.consistency.*` | Role-grouped text entries |
| Color values within usage type | Colors | `color.consistency.*` | Color entries by usage |
| Sibling container spacing | Spacing | `spacing.consistency.*` | Layout siblings |
| Nav item style/spacing | Navigation | `navigation.consistency.*` | Navigation slice |
| Button corner radius | Buttons | `buttons.radius.*` | Button instances |
| **Cross-instance token/application drift** | **Consistency** | `consistency.*` | Same `componentType` / master instances |

---

## Technical Context

**Dependencies**: `@ux-validator/design-extractor` (variablesComponents, typography, colors, layout), `@ux-validator/component-classifier` (all slices)

**Scale/Scope**: ~20–28 new source files

**Comparison unit**: Classified components grouped by `componentType`; variable bindings grouped by `propertyPath` + `componentId`

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/consistency-rule.types.ts
├── rule-sets/consistency/v1.json
├── config/load-consistency-config.ts
├── utils/
│   ├── group-by-component-type.ts   # join classification + instances
│   ├── join-bindings-to-instances.ts
│   └── compare-application.ts       # tolerance helpers
├── validators/consistency/
│   ├── consistency.validator.ts
│   ├── variable-token.rule.ts
│   ├── component-override.rule.ts
│   ├── typography-application.rule.ts
│   ├── color-application.rule.ts
│   ├── spacing-application.rule.ts
│   └── component-usage.rule.ts
```

---

## Consistency Validators

| Rule ID | Input |
|---------|-------|
| `consistency.variable.token_mismatch` | `variablesComponents.bindings` + `classification` grouped by type |
| `consistency.component.override_drift` | `variablesComponents.instances` by `componentId` |
| `consistency.typography.application_mismatch` | `typography` + `classification` |
| `consistency.color.application_mismatch` | `colors` + `variablesComponents` + `classification` |
| `consistency.spacing.application_mismatch` | `layout` + `classification` |
| `consistency.component.usage_inconsistent` | `layout` + `classification` (dimensions, radius) |

---

## Config (PROPOSED v1)

```json
{
  "version": "1",
  "minInstancesForComparison": 2,
  "typographySizeTolerancePx": 1,
  "typographyWeightTolerance": 100,
  "colorHexTolerance": 0,
  "spacingTolerancePx": 2,
  "dimensionTolerancePx": 4,
  "radiusTolerancePx": 2,
  "variantOverrideTypes": ["VARIANT"]
}
```

---

## Testing Strategy

New labeled manifests under `packages/rule-engine/test/fixtures/labeled/consistency-*.manifest.json`. Reuse component-classifier fixtures for instance grouping.

```bash
npm run test -w @ux-validator/rule-engine -- --testPathPattern=consistency
npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation
```

---

## Risks

| Risk | Mitigation |
|------|------------|
| Overlap with per-category consistency rules | Distinct ruleIds and categories; boundary tests per US-019/020/022 |
| Unresolved variable values | Skip comparison; document; optional OQ-01 enrichment |
| Single-instance designs produce no findings | Expected; minInstancesForComparison = 2 |
| Large instance counts | Group by type; cap comparisons per group in v1 if needed |

**Recommended implementation order**: US-029 first among US-029–US-031 (rule engine before heuristics and AI).
