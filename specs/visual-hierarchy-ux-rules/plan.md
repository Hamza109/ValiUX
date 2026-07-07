# Implementation Plan: Validate Visual Hierarchy UX Rules

**Branch**: `027-validate-visual-hierarchy-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/visual-hierarchy-ux-rules/spec.md`

**Prerequisites**: US-011 **COMPLETE**; US-013 **COMPLETE**; US-010 **COMPLETE**; US-016–US-018 **COMPLETE**; US-035 **COMPLETE**; US-019 **COMPLETE**

## Summary

Extend `@ux-validator/rule-engine` with **visual hierarchy validators** providing deterministic baseline for BRD §9 category 9. BRD §7.5 has no explicit sub-rules — v1 defines `visual_hierarchy.emphasis.*` and `visual_hierarchy.grouping.*` families. Deliver `runVisualHierarchyRules(input)`, extend category union with `'Visual Hierarchy'`, register in orchestrator (ADR-005), config at `rule-sets/visual-hierarchy/v1.json`.

**US-019 vs US-027 boundary:**

| Concern | Category | Rule prefix |
|---------|----------|-------------|
| Font system (scale, consistency, line height) | Typography | `typography.*` |
| Relative emphasis and grouping | Visual Hierarchy | `visual_hierarchy.*` |

---

## Technical Context

**Dependencies**: `@ux-validator/design-extractor` (typography, layout, hierarchy, colors), `@ux-validator/component-classifier` (button slice for CTA prominence)

**Scale/Scope**: ~20–26 new source files

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/visual-hierarchy-rule.types.ts
├── rule-sets/visual-hierarchy/v1.json
├── config/load-visual-hierarchy-config.ts
├── utils/
│   ├── section-detect.ts        # identify content groups from hierarchy
│   └── emphasis-compare.ts      # size/weight/contrast delta helpers
├── validators/visual-hierarchy/
│   ├── visual-hierarchy.validator.ts
│   ├── emphasis.rule.ts
│   └── grouping.rule.ts
```

---

## Visual Hierarchy Validators

| Rule ID | Input |
|---------|-------|
| `visual_hierarchy.emphasis.heading_too_weak` | typography roles + size ratio |
| `visual_hierarchy.emphasis.cta_not_prominent` | classified buttons + layout/colors |
| `visual_hierarchy.emphasis.equal_weight_conflict` | sibling typography/layout in section |
| `visual_hierarchy.grouping.missing_section_header` | hierarchy groups + typography |
| `visual_hierarchy.grouping.inconsistent_indent` | layout x-offset among siblings |

---

## Config (PROPOSED v1)

```json
{
  "version": "1",
  "minHeadingBodySizeRatio": 1.25,
  "minCtaSizeDeltaPx": 8,
  "groupMinChildCount": 3,
  "indentTolerancePx": 8,
  "excludedTypographyRoles": ["caption", "display"]
}
```

---

## Testing Strategy

New labeled fixtures under `packages/rule-engine/test/fixtures/labeled/visual-hierarchy-*.manifest.json`; reuse typography and layout fixtures where applicable.

```bash
npm run test -w @ux-validator/rule-engine -- --testPathPattern=visual-hierarchy
npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation
```

---

## Risks

| Risk | Mitigation |
|------|------------|
| Overlap with US-019 heading hierarchy | Distinct ruleIds; document boundary in integration doc |
| Wireframe false positives on equal-weight | Configurable thresholds; severity `low` for equal-weight conflicts |
| Section detection heuristic | Use hierarchy frame/group boundaries; min child count gate |

**Recommended implementation order**: US-027 after US-026 (shared orchestrator extension pattern).
