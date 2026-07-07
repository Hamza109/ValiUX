# Implementation Plan: Validate Layout UX Rules

**Branch**: `021-validate-layout-ux-rules` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/layout-ux-rules/spec.md`

**Prerequisites**: US-013 **COMPLETE** — `LayoutDataset`; US-019 **COMPLETE** — orchestrator; US-020 **RECOMMENDED FIRST** — shared category union extension

## Summary

Extend `@ux-validator/rule-engine` with **layout UX validators** covering BRD §7.5 Layout (excluding spacing consistency): alignment, grid consistency, whitespace, and responsive layout indicators. Deliver `runLayoutRules(input)`, register in orchestrator with `category: 'Layout'`, load `rule-sets/layout/v1.json`, wire worker `ctx.extraction.layout`. **Does not** implement spacing value rules — US-022 owns `category: 'Spacing'`.

**US-021 vs US-022 boundary:**

| Area | US-021 (`Layout`) | US-022 (`Spacing`) |
|------|-------------------|---------------------|
| Alignment | Yes | No |
| Grid consistency | Yes | No |
| Whitespace (geometry) | Yes | No |
| Responsive indicators | Yes | No |
| itemSpacing / padding values | No | Yes |

**Technical approach:**

- Layout module: alignment, grid, whitespace, responsive validators.
- Shared input: `LayoutDataset` from US-013.
- Orchestrator registers layout validator separately from spacing (US-022).
- Cross-story: `RuleFinding.category` includes `'Layout'`; `RuleValidationInput.layout?`.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (`LayoutDataset`, `LayoutEntry`, `LayoutConstraints`, `AutoLayoutProperties`) — **CONFIRMED**

**Storage**: JSON config only — **CONFIRMED**

**Testing**: Jest + labeled fixtures — **CONFIRMED**

**Performance Goals**: &lt;2s for &lt;100 layout entries — **ASSUMPTION**

**Scale/Scope**: ~18–22 new source files; orchestrator + worker updates

---

## Constitution Check

| Gate | Rule ID | Status |
|------|---------|--------|
| GR-001 Domain logic in rule-engine | **Pass** (planned) |
| GR-003 Reuse LayoutDataset | **Pass** (planned) |
| GR-004 No circular deps | **Pass** (planned) |
| GR-040 Unit tests | **Pass** (planned) |
| GR-041 Integration tests | **Pass** (planned) |
| GR-073 Documentation | **Pass** (planned) |

---

## Project Structure

```text
packages/rule-engine/src/
├── types/layout-rule.types.ts             # NEW
├── rule-sets/layout/v1.json               # NEW
├── config/load-layout-config.ts           # NEW
├── utils/
│   ├── geometry.ts                        # NEW — bbox overlap, gap calc
│   ├── grid-inference.ts                  # NEW — snap-to-grid detection
│   └── finding-factory.ts                 # UPDATE — createLayoutFinding()
├── validators/layout/
│   ├── layout.validator.ts                # NEW — runLayoutRules
│   ├── alignment.rule.ts                  # NEW
│   ├── grid-consistency.rule.ts           # NEW
│   ├── whitespace.rule.ts                 # NEW
│   └── responsive-indicators.rule.ts      # NEW
├── orchestrator/run-rule-validation.ts    # UPDATE
└── index.ts                               # UPDATE

apps/worker/src/pipeline/stages/rule-validation.stage.ts  # UPDATE
```

---

## Data Model

### LayoutRuleConfig v1 (PROPOSED)

| Field | Default |
|-------|---------|
| `alignmentTolerancePx` | 1 |
| `gridStepPx` | 8 |
| `minWhitespaceGapPx` | 0 |
| `overlapSeverity` | `high` |
| `responsivePolicies` | array of constraint violation patterns |

### Rule IDs (PROPOSED)

| Rule ID | Area |
|---------|------|
| `layout.alignment.sibling_misalignment` | Alignment |
| `layout.grid.off_grid_position` | Grid |
| `layout.whitespace.overlap` | Whitespace |
| `layout.whitespace.excessive_gap` | Whitespace |
| `layout.responsive.missing_constraints` | Responsive |
| `layout.responsive.conflicting_sizing` | Responsive |

---

## API Design

- `runLayoutRules({ layout, config? })` → `LayoutRuleResult`
- `loadLayoutConfig(version?)`
- Orchestrator merges layout findings; spacing validator (US-022) uses same `layout` input separately

---

## UI / UX Changes

Not applicable.

---

## Security Considerations

No sensitive data; log node IDs only.

---

## Performance Considerations

- Sibling alignment: O(s) per parent group.
- Grid check: O(n) per entry.
- Whitespace overlap: O(n²) worst case — acceptable for &lt;100 entries.

---

## Testing Strategy

### Unit Tests
- Per-rule fixtures: misalignment, off-grid, overlap, constraint violations
- Geometry utilities
- Empty dataset

### Integration Tests
- Orchestrator with layout dataset
- Worker stage end-to-end

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Grid inference ambiguity | Medium | Configurable `gridStepPx`; document heuristic |
| Overlap with US-022 scope | High | Strict rule ID namespace; code review boundary |
| layoutMode NONE frames | Medium | Separate code paths for absolute vs auto-layout alignment |

---

## Dependencies

| Dependency | Status |
|------------|--------|
| US-013 LayoutDataset | **COMPLETE** |
| US-019/US-020 type extensions | **PLANNED** — category union |
| US-035 Worker | **COMPLETE** |

---

## Implementation Phases

1. Types, config, geometry utilities
2. Alignment + grid validators
3. Whitespace + responsive validators
4. Orchestrator registration
5. Worker wire + tests + docs

---

## Evidence Reviewed

- `specs/layout-ux-rules/spec.md`
- `packages/design-extractor/src/types/layout.types.ts`
- `specs/typography-ux-rules/plan.md`
- `docs/architecture/rule-engine-integration.md`

---

## Planning Assumptions

- **PA-001**: Implement after US-020 category union landed (or in same PR with coordinated types PR).
- **PA-002**: Whitespace uses bounding-box geometry — not auto-layout spacing fields.

---

## Open Questions — Resolutions

| ID | Resolution |
|----|------------|
| OQ-01 | Configurable `gridStepPx` default 8 |
| OQ-02 | `responsivePolicies` in v1.json |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Status |
| -------------- | ---------------------- | ------ |
| FR-001–FR-009 | layout.validator + 4 rules | Planned |
| FR-010–FR-015 | orchestrator + types | Planned |
| FR-016–FR-018 | worker stage | Planned |
| FR-019–FR-025 | exports + docs + tests | Planned |
| FR-026–FR-029 | scope exclusions | N/A |
