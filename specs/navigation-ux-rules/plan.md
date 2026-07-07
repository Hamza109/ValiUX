# Implementation Plan: Validate Navigation UX Rules

**Branch**: `026-validate-navigation-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/navigation-ux-rules/spec.md`

**Prerequisites**: US-017 **COMPLETE**; US-013 **COMPLETE**; US-010 **COMPLETE**; US-035 **COMPLETE**; US-023 **COMPLETE**

## Summary

Extend `@ux-validator/rule-engine` with **navigation UX validators** covering BRD §7.5 Navigation: consistency, active states, touch target size, menu hierarchy. Deliver `runNavigationRules(input)`, extend category union with `'Navigation'`, register in orchestrator (ADR-005), config at `rule-sets/navigation/v1.json`, consume classification navigation slice + layout + hierarchy via worker.

**US-023 vs US-026 boundary:**

| Concern | Category | Rule prefix |
|---------|----------|-------------|
| Touch target (accessibility) | Accessibility | `accessibility.touch_target.*` |
| Nav item touch target (navigation UX) | Navigation | `navigation.touch_target.*` |

Same 44×44px threshold MAY be used in v1 config; categories and ruleIds remain distinct for US-033 scoring.

---

## Technical Context

**Dependencies**: `@ux-validator/component-classifier` (navigation slice), `@ux-validator/design-extractor` (layout, hierarchy, typography)

**Scale/Scope**: ~24–30 new source files

**Classification targets**: `nav_bar`, `menu`, `tab` from `classification.navigation` slice (US-017)

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/navigation-rule.types.ts
├── rule-sets/navigation/v1.json
├── config/load-navigation-config.ts
├── utils/
│   ├── nav-item-collect.ts      # collect child nav items from classified containers
│   └── active-state-detect.ts   # variant + visual heuristics
├── validators/navigation/
│   ├── navigation.validator.ts
│   ├── consistency.rule.ts
│   ├── active-state.rule.ts
│   ├── touch-target.rule.ts
│   └── hierarchy.rule.ts
```

---

## Navigation Validators

| Rule ID | Input |
|---------|-------|
| `navigation.consistency.style_mismatch` | sibling nav items typography join |
| `navigation.consistency.spacing_mismatch` | layout spacing among siblings |
| `navigation.active_state.missing` | variant/visual comparison |
| `navigation.active_state.ambiguous` | multiple active signals |
| `navigation.touch_target.below_minimum` | classification + layout join |
| `navigation.hierarchy.too_deep` | hierarchy depth from menu roots |
| `navigation.hierarchy.missing_parent` | hierarchy parent lookup |

---

## Config (PROPOSED v1)

```json
{
  "version": "1",
  "minTouchTargetPx": 44,
  "maxMenuDepth": 3,
  "spacingTolerancePx": 4,
  "styleTolerancePx": 1,
  "activeStateVariantNames": ["active", "selected", "current"]
}
```

---

## Testing Strategy

Fixtures from `packages/component-classifier/test/fixtures/labeled/navigation-recall.manifest.json`; labeled manifests per rule under `packages/rule-engine/test/fixtures/labeled/navigation-*.manifest.json`.

```bash
npm run test -w @ux-validator/rule-engine -- --testPathPattern=navigation
npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation
```

---

## Risks

| Risk | Mitigation |
|------|------------|
| Nav item child detection ambiguous | Collect direct text/icon children of classified containers; document heuristic in plan |
| Active state without variants | Compare fill, stroke, font weight among siblings |
| Duplicate touch target findings with US-023 | Document boundary in integration doc; distinct ruleIds |

**Recommended implementation order**: US-026 after US-023/US-025 (classification wire established).
