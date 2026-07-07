# Implementation Plan: Validate Spacing UX Rules

**Branch**: `022-validate-spacing-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/spacing-ux-rules/spec.md`

**Prerequisites**: US-013 **COMPLETE** — `LayoutDataset` with `AutoLayoutProperties`; US-021 **RECOMMENDED FIRST** — layout validator shares dataset input; US-019/US-020 **COMPLETE or in-flight** — orchestrator pattern

## Summary

Extend `@ux-validator/rule-engine` with **spacing UX validators** for BRD §7.5 spacing consistency. Deliver `runSpacingRules(input)` consuming the same `LayoutDataset` as US-021 but producing findings with **`category: 'Spacing'`** (BRD §9 category 4 — distinct from Layout). Evaluates `itemSpacing`, `padding*`, `counterAxisSpacing`, and cross-sibling spacing consistency. Load `rule-sets/spacing/v1.json` (A-07).

**Category distinction (mandatory):**

```text
BRD §7.5 lists spacing under Layout section
BRD §9 category 4 = Spacing (separate MVP category)
→ findings MUST use category: 'Spacing'
```

**Technical approach:**

- Separate validator module from US-021 despite shared `LayoutDataset` input.
- Orchestrator invokes both `runLayoutRules` and `runSpacingRules` when `layout` present.
- No layout alignment/grid/whitespace rules in spacing module.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (`LayoutDataset`, `AutoLayoutProperties`) — **CONFIRMED**

**Storage**: JSON config — **CONFIRMED**

**Testing**: Jest + labeled fixtures — **CONFIRMED**

**Performance Goals**: &lt;1s for &lt;50 auto-layout containers — **ASSUMPTION**

**Scale/Scope**: ~12–15 new source files

---

## Constitution Check

| Gate | Rule ID | Status |
|------|---------|--------|
| GR-001 | **Pass** (planned) |
| GR-003 | **Pass** (planned) |
| GR-004 | **Pass** (planned) |
| GR-040 | **Pass** (planned) |
| GR-041 | **Pass** (planned) |
| GR-073 | **Pass** (planned) |

---

## Project Structure

```text
packages/rule-engine/src/
├── types/spacing-rule.types.ts            # NEW
├── rule-sets/spacing/v1.json              # NEW
├── config/load-spacing-config.ts          # NEW
├── utils/spacing-scale.ts                 # NEW — on-scale check, delta compare
├── validators/spacing/
│   ├── spacing.validator.ts               # NEW — runSpacingRules
│   ├── item-spacing.rule.ts               # NEW
│   ├── padding-consistency.rule.ts        # NEW
│   └── cross-container-spacing.rule.ts    # NEW
├── orchestrator/run-rule-validation.ts    # UPDATE — register Spacing validator
└── index.ts                               # UPDATE

packages/rule-engine/test/
├── fixtures/labeled/spacing-*.manifest.json
└── spacing.validator.spec.ts
```

---

## Data Model

### SpacingRuleConfig v1 (PROPOSED)

| Field | Default |
|-------|---------|
| `allowedSpacingScale` | `[4, 8, 12, 16, 24, 32, 48]` |
| `maxSpacingDeltaPx` | 0 (exact match among siblings) |
| `requireSymmetricPadding` | false |
| `paddingAllowedValues` | same as scale |

### Rule IDs (PROPOSED)

| Rule ID | Area |
|---------|------|
| `spacing.item.off_scale` | itemSpacing |
| `spacing.counter_axis.off_scale` | counterAxisSpacing |
| `spacing.padding.off_scale` | padding values |
| `spacing.padding.asymmetric` | padding symmetry |
| `spacing.consistency.sibling_mismatch` | cross-container |

---

## API Design

- `runSpacingRules({ layout, config? })` → `SpacingRuleResult`
- `loadSpacingConfig(version?)`
- Orchestrator: when `input.layout` present, call both layout and spacing validators

---

## UI / UX Changes

Not applicable.

---

## Security Considerations

None beyond standard logging discipline.

---

## Performance Considerations

- Filter entries with `autoLayout` first — O(n).
- Sibling comparison per parent — O(c) containers.

---

## Testing Strategy

### Unit Tests
- Off-scale itemSpacing fixture
- Inconsistent padding fixture
- Sibling mismatch fixture
- Non-auto-layout skip
- Category assertion: always `Spacing`

### Integration Tests
- Orchestrator produces both Layout and Spacing findings from same dataset
- Worker pipeline

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Category misassignment (`Layout` vs `Spacing`) | **High** | Dedicated finding factory; lint/test asserting category |
| Duplicate findings with US-021 whitespace | Medium | US-021 whitespace uses geometry; US-022 uses spacing values only |
| Implement before US-021 | Low | Can implement independently; orchestrator registration order flexible |

---

## Dependencies

| Dependency | Status |
|------------|--------|
| US-013 LayoutDataset | **COMPLETE** |
| US-021 Layout validator | **PLANNED** — shares input, not blocking |
| US-019/US-020 orchestrator | **COMPLETE/in-flight** |
| US-035 Worker | **COMPLETE** |

---

## Implementation Phases

1. Types, config, spacing scale utility
2. itemSpacing + padding validators
3. Cross-container consistency validator
4. Orchestrator registration (alongside layout)
5. Tests + docs emphasizing Spacing category

---

## Evidence Reviewed

- `specs/spacing-ux-rules/spec.md`
- `packages/design-extractor/src/types/layout.types.ts`
- BRD §9 category 4 vs §7.5 Layout grouping
- `specs/layout-ux-rules/spec.md` (boundary)

---

## Planning Assumptions

- **PA-001**: Implement after or parallel with US-021; US-021 should land first per recommended order.
- **PA-002**: `requireSymmetricPadding: false` by default (OQ-01).

---

## Open Questions — Resolutions

| ID | Resolution |
|----|------------|
| OQ-01 | Flag asymmetric padding only when config enabled |
| OQ-02 | Compare spacing among same parent's children only |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Status |
| -------------- | ---------------------- | ------ |
| FR-001–FR-009 | spacing.validator + 3 rules | Planned |
| FR-010–FR-015 | orchestrator | Planned |
| FR-016–FR-017 | worker | Planned |
| FR-018–FR-022 | exports + tests + docs | Planned |
| FR-023–FR-026 | scope | N/A |
