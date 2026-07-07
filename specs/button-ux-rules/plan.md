# Implementation Plan: Validate Button UX Rules

**Branch**: `025-validate-button-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/button-ux-rules/spec.md`

**Prerequisites**: US-016 **COMPLETE**; US-013 **COMPLETE**; US-012 **COMPLETE**; US-035 **COMPLETE**; US-023 **RECOMMENDED FIRST**

## Summary

Extend `@ux-validator/rule-engine` with **button UX validators** covering BRD §7.5 Buttons: minimum size, CTA visibility, radius consistency, disabled state, hover state. Deliver `runButtonRules(input)`, extend category union with `'Buttons'`, register in orchestrator (ADR-005), config at `rule-sets/buttons/v1.json`, consume classification + layout via worker.

**US-023 vs US-025 boundary:**

| Concern | Category | Rule prefix |
|---------|----------|-------------|
| Touch target (accessibility) | Accessibility | `accessibility.touch_target.*` |
| Button min size (design pattern) | Buttons | `buttons.size.*` |

---

## Technical Context

**Dependencies**: `@ux-validator/component-classifier`, `@ux-validator/design-extractor` (layout, colors, components)

**Scale/Scope**: ~22–28 new source files

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/button-rule.types.ts
├── rule-sets/buttons/v1.json
├── config/load-button-config.ts
├── utils/
│   ├── radius-extract.ts
│   └── variant-detect.ts
├── validators/buttons/
│   ├── buttons.validator.ts
│   ├── min-size.rule.ts
│   ├── cta-visibility.rule.ts
│   ├── radius-consistency.rule.ts
│   ├── disabled-state.rule.ts
│   └── hover-state.rule.ts
```

---

## Button Validators

| Rule ID | Input |
|---------|-------|
| `buttons.size.below_minimum` | classification + layout join |
| `buttons.cta.low_visibility` | button fills + background contrast |
| `buttons.radius.inconsistent` | layout/corner metadata across buttons |
| `buttons.state.disabled_missing` | component variants |
| `buttons.state.hover_missing` | component variants |

---

## Testing Strategy

Fixtures from `packages/component-classifier/test/fixtures/button-component-instances.json`; labeled manifests per rule.

---

## Risks

| Risk | Mitigation |
|------|------------|
| Radius not in LayoutEntry | PROPOSED: extract from component overrides or skip with best-effort |
| Variant metadata missing | Naming heuristic fallback in v1.json |

**Recommended order**: US-025 after US-023 and US-024.
