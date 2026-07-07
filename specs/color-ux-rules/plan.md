# Implementation Plan: Validate Color UX Rules

**Branch**: `020-validate-color-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/color-ux-rules/spec.md`

**Prerequisites**: US-012 **COMPLETE** — `ColorDataset` in `@ux-validator/design-extractor`; US-019 **COMPLETE** — typography orchestrator pattern; US-035 **COMPLETE** — worker pipeline

## Summary

Extend `@ux-validator/rule-engine` with **color UX validators** covering BRD §7.5 Color areas: color consistency, primary/secondary usage, and contrast ratio. Deliver `runColorRules(input)` as the Colors category validator, extend `RuleFinding.category` union to include `'Colors'`, register in `runRuleValidation()` orchestrator (ADR-005), load thresholds from `rule-sets/color/v1.json` (A-07), wire worker to pass `ctx.extraction.colors`, and produce ADR-013 findings with `category: 'Colors'` — including contrast findings (US-020 owns Colors category; US-023 deferred).

**US-020 vs sibling boundary:**

| Story | Scope | US-020 action |
|-------|-------|---------------|
| US-012 | Color extraction | **Depends on** — `ColorDataset`, `ContrastPair` |
| US-019 | Typography rules | **Pattern** — replicate validator module structure |
| US-020 | Color UX rules | **Net-new** — color validators + orchestrator registration |
| US-021/US-022 | Layout/spacing | **Sibling** — shared orchestrator type extensions |
| US-023 | Accessibility | **Out of scope** — no Accessibility category findings |

**Technical approach:**

- **Extend `packages/rule-engine`:** Color module with consistency, primary/secondary usage, contrast validators + shared color utilities.
- **Primary APIs:** `runColorRules(input)` → `ColorRuleResult`; `loadColorConfig(version?)`.
- **Orchestrator:** Register `{ category: 'Colors', run: runColorRules }`; merge findings with typography.
- **Worker:** Pass `ctx.extraction.colors` in `RuleValidationStage`.
- **Cross-story:** Extend `RuleFinding.category` to `'Typography' | 'Colors' | 'Layout' | 'Spacing'`; extend `RuleValidationInput` with optional `colors`.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (`ColorDataset`, `ContrastPair`, `ColorValue`) — **CONFIRMED**; `@ux-validator/rule-engine` (US-019 complete) — **CONFIRMED**

**Storage**: None — in-memory findings; JSON config — **CONFIRMED** (A-07)

**Testing**: Jest unit tests with labeled fixtures — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package + worker stage touch — **CONFIRMED**

**Performance Goals**: Color rules &lt; 2s per frame subtree — **ASSUMPTION** (NFR-001)

**Constraints**: Deterministic rules only; frame subtree scope; contrast pairs from extraction only

**Scale/Scope**: ~15–20 new source files in rule-engine; orchestrator + worker updates; integration doc update

---

## Constitution Check

| Gate | Rule ID | Status | Evidence |
|------|---------|--------|----------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Rules in rule-engine |
| Reuse before creation | GR-003 | **Pass** (planned) | Import ColorDataset types |
| No circular deps | GR-004 | **Pass** (planned) | rule-engine → design-extractor |
| Unit tests | GR-040 | **Pass** (planned) | Fixture tests ≥80% |
| Integration tests | GR-041 | **Pass** (planned) | Worker/orchestrator tests |
| Documentation | GR-073 | **Pass** (planned) | rule-engine-integration.md update |
| Anti-hallucination | GR-093 | **Pass** | Verified upstream complete |

---

## Project Structure

### Documentation

```text
specs/color-ux-rules/
├── spec.md
├── plan.md
├── tasks.md
└── validation-report.md
```

### Source Code (PROPOSED)

```text
packages/rule-engine/src/
├── types/
│   ├── rule-finding.types.ts              # UPDATE — category union + 'Colors'
│   ├── rule-validation.types.ts           # UPDATE — optional colors field
│   ├── color-rule.types.ts                # NEW
│   └── rule-error.codes.ts                # UPDATE — RULE_COLORS_MISSING, RULE_COLORS_INVALID
├── rule-sets/color/v1.json                # NEW
├── config/load-color-config.ts            # NEW
├── utils/
│   ├── contrast-ratio.ts                  # NEW — WCAG relative luminance
│   ├── color-normalization.ts             # NEW — hex compare helpers
│   └── finding-factory.ts                 # UPDATE — createColorFinding()
├── validators/color/
│   ├── color.validator.ts                 # NEW — runColorRules orchestrator
│   ├── consistency.rule.ts                # NEW
│   ├── primary-usage.rule.ts              # NEW
│   ├── secondary-usage.rule.ts            # NEW
│   └── contrast.rule.ts                   # NEW
├── orchestrator/run-rule-validation.ts    # UPDATE — register Colors validator
└── index.ts                               # UPDATE — exports

packages/rule-engine/test/
├── fixtures/labeled/color-*.manifest.json
├── contrast.rule.spec.ts
├── consistency.rule.spec.ts
└── color.validator.spec.ts

apps/worker/src/pipeline/stages/rule-validation.stage.ts  # UPDATE — pass colors
```

---

## Data Model

### RuleFinding.category (UPDATE)

```typescript
type RuleCategory = 'Typography' | 'Colors' | 'Layout' | 'Spacing';
```

### ColorRuleConfig v1 (PROPOSED defaults — resolves OQ-01/OQ-02)

| Field | Default |
|-------|---------|
| `wcagAaNormalTextRatio` | 4.5 |
| `wcagAaLargeTextRatio` | 3.0 |
| `primaryPalette` | `["#0066CC", "#0052A3"]` (example — project-tunable) |
| `secondaryPalette` | `["#6B7280", "#9CA3AF"]` |
| `consistencyHexTolerance` | 0 (exact match after normalization) |
| `maxPrimaryUsagePercent` | 60 |
| `minPrimaryUsagePercent` | 5 |

### Rule IDs (PROPOSED)

| Rule ID | Area |
|---------|------|
| `color.consistency.mixed_values` | Color consistency |
| `color.primary.overuse` | Primary usage |
| `color.primary.underuse` | Primary usage |
| `color.secondary.misapplied` | Secondary usage |
| `color.contrast.below_wcag_aa` | Contrast ratio |

---

## API Design

No HTTP API changes. Package API extensions:

- `runColorRules({ colors, config? })` → `ColorRuleResult`
- `loadColorConfig(version?)` → `ColorRuleConfig | Error`
- `runRuleValidation({ ..., colors? })` — merges color findings

---

## UI / UX Changes

Not applicable — no UI surface.

---

## Security Considerations

- NFR-002: Log node IDs and rule IDs only — not raw color hex at info level (GR-033).

---

## Performance Considerations

- O(n) over color entries + O(p) over contrast pairs; contrast ratio is constant-time per pair.
- Target &lt;2s for &lt;100 entries (NFR-001).

---

## Testing Strategy

### Unit Tests
- Per-rule violation fixtures (consistency, primary, secondary, contrast)
- Contrast ratio utility (known WCAG test vectors)
- Config loader
- Empty dataset success

### Integration Tests
- `runRuleValidation()` with typography + colors
- Worker stage with color violation fixture

### Acceptance Tests
- Labeled manifest gates SC-001–SC-004

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Primary/secondary palette config too rigid | Medium | Document tunable v1.json; dominant-color heuristic optional |
| Category union breaks existing typography tests | Medium | Update type literals in tests incrementally |
| Contrast without font size | Low | MVP uses normal text 4.5:1 for all pairs (OQ-02) |
| Orchestrator requires typography today | Medium | Make typography optional when any dataset present (cross-story) |

---

## Dependencies

| Dependency | Status |
|------------|--------|
| US-012 ColorDataset | **COMPLETE** |
| US-019 Orchestrator pattern | **COMPLETE** |
| US-035 Worker pipeline | **COMPLETE** |

---

## Implementation Phases

1. **Foundation** — Extend types, category union, error codes, color config loader
2. **Utilities** — Contrast ratio, color normalization, color finding factory
3. **Validators** — Consistency, primary, secondary, contrast rules
4. **Orchestrator** — Register Colors validator; merge findings
5. **Worker** — Pass colors dataset
6. **Tests & Docs** — Fixtures, integration tests, integration doc update

---

## Evidence Reviewed

- `specs/color-ux-rules/spec.md`
- `specs/typography-ux-rules/plan.md` (pattern)
- `packages/design-extractor/src/types/color.types.ts`
- `packages/rule-engine/src/orchestrator/run-rule-validation.ts`
- `docs/architecture/rule-engine-integration.md`

---

## Planning Assumptions

- **PA-001**: US-019 typography implementation complete before US-020 starts.
- **PA-002**: `RuleValidationInput.typography` becomes optional when at least one dataset present (recommended cross-story change).
- **PA-003**: Static palette in v1.json for primary/secondary rules.

---

## Open Questions — Resolutions

| ID | Resolution |
|----|------------|
| OQ-01 | Static palette in v1.json for MVP |
| OQ-02 | 4.5:1 for all contrast pairs in MVP |
| OQ-03 | Group consistency by `usage` type |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Status |
| -------------- | ---------------------- | ------ |
| FR-001–FR-009 | color.validator.ts + 4 rules + config | Planned |
| FR-010–FR-015 | types + orchestrator update | Planned |
| FR-016–FR-018 | rule-validation.stage.ts | Planned |
| FR-019–FR-020 | index.ts exports | Planned |
| FR-021–FR-023 | test/fixtures + specs | Planned |
| FR-024–FR-025 | architecture docs | Planned |
| FR-026–FR-031 | scope exclusions | N/A |
