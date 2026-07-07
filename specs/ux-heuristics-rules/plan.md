# Implementation Plan: Validate UX Heuristics Rules

**Branch**: `030-validate-ux-heuristics-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/ux-heuristics-rules/spec.md`

**Prerequisites**: US-016–US-018 **COMPLETE**; US-035 **COMPLETE**; US-019–US-029 **COMPLETE** (boundary reference)

## Summary

Extend `@ux-validator/rule-engine` with **UX heuristic validators** for BRD §9 category 12. BRD §7.5 does not enumerate heuristic sub-rules — v1 defines `heuristics.*` family inspired by Nielsen usability heuristics. Deliver `runHeuristicRules(input)`, extend category union with `'UX Heuristics'`, register in orchestrator (ADR-005), config at `rule-sets/heuristics/v1.json`.

**US-030 vs category-specific boundary:**

| Concern | Category | Rule prefix |
|---------|----------|-------------|
| Form label/error patterns | Forms | `forms.*` |
| Button state/hover/disabled | Buttons | `buttons.*` |
| Per-control label clarity | Content | `content.clarity.*` |
| CTA prominence delta | Visual Hierarchy | `visual_hierarchy.emphasis.*` |
| Design-token drift | Consistency | `consistency.*` |
| **Meta usability anti-patterns** | **UX Heuristics** | `heuristics.*` |

---

## Technical Context

**Dependencies**: `@ux-validator/design-extractor`, `@ux-validator/component-classifier`

**Scale/Scope**: ~22–30 new source files

**Section scoping**: Rules group by parent frame from `DesignHierarchy` — typically immediate section/card parent

---

## Project Structure (PROPOSED)

```text
packages/rule-engine/src/
├── types/heuristic-rule.types.ts
├── rule-sets/heuristics/v1.json
├── config/load-heuristic-config.ts
├── utils/
│   ├── section-group.ts           # group classified components by section parent
│   ├── destructive-detect.ts      # label pattern matching
│   ├── emphasis-detect.ts         # primary CTA / visual weight heuristics
│   └── empty-state-detect.ts
├── validators/heuristics/
│   ├── heuristics.validator.ts
│   ├── error-prevention.rule.ts
│   ├── user-control.rule.ts
│   ├── cognitive-load.rule.ts
│   ├── recognition.rule.ts
│   ├── system-status.rule.ts
│   ├── affordance-consistency.rule.ts
│   └── aesthetic-minimalism.rule.ts
```

---

## Heuristic Validators

| Rule ID | Input |
|---------|-------|
| `heuristics.error_prevention.destructive_unmarked` | `classification.interactive` + `colors` + `typography` |
| `heuristics.error_prevention.no_cancel_path` | `classification` + `hierarchy` section grouping |
| `heuristics.user_control.exit_affordance_missing` | `classification` modal/dialog + children |
| `heuristics.cognitive_load.multiple_primary_ctas` | `classification` + `layout` + `colors` per section |
| `heuristics.recognition.icon_only_cluster` | `classification` + `typography` per parent |
| `heuristics.system_status.empty_state_missing` | `classification.content` list/table + `hierarchy` |
| `heuristics.consistency.affordance_mismatch` | `classification` + `colors` + `layout` same-type |
| `heuristics.aesthetic.visual_noise` | `typography` + `classification` per container |

---

## Config (PROPOSED v1)

```json
{
  "version": "1",
  "destructiveLabelPatterns": ["delete", "remove", "discard", "destroy"],
  "warningColorRoles": ["error", "warning", "destructive"],
  "maxPrimaryCtasPerSection": 2,
  "minIconOnlyClusterSize": 3,
  "maxEmphasisElementsPerContainer": 5,
  "emptyStatePatterns": ["no items", "no results", "nothing here", "empty"],
  "cancelLabelPatterns": ["cancel", "back", "close", "dismiss"]
}
```

---

## Testing Strategy

Labeled manifests under `packages/rule-engine/test/fixtures/labeled/heuristics-*.manifest.json`.

```bash
npm run test -w @ux-validator/rule-engine -- --testPathPattern=heuristics
npm run test -w @ux-validator/worker -- --testPathPattern=rule-validation
```

---

## Risks

| Risk | Mitigation |
|------|------------|
| Overlap with Forms/Buttons/Content rules | Distinct ruleIds; boundary tests in specs |
| Modal detection false positives | Best-effort via classification + overlay heuristic; document limitations |
| English-only destructive patterns | Configurable patterns; i18n deferred |
| Dashboard multi-CTA designs | Configurable `maxPrimaryCtasPerSection`; severity medium not critical |

**Recommended implementation order**: US-030 second (after US-029, before US-031).
