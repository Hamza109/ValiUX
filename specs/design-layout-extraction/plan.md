# Implementation Plan: Extract Layout and Auto Layout Properties

**Branch**: `013-design-layout-extraction` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/design-layout-extraction/spec.md`

**Prerequisites**: US-010, US-011, US-012 **COMPLETE** — `packages/design-extractor` with hierarchy, typography, and color types.

## Summary

Extend **`packages/design-extractor`** with a **layout extraction module** that traverses the same Figma subtree, captures position, dimensions, padding, spacing, alignment, auto-layout properties, and **canonical constraint data** on `LayoutEntry` records, and produces a **`LayoutDataset`**. Deliver shared layout types, `extractLayout()` entry point, unit tests with fixtures, and extend the US-035 integration contract. US-013 **owns constraints** — US-014 references `LayoutEntry` by `nodeId`. No worker, no API, no rule evaluation — library-only scope.

**US-013 vs upstream / downstream boundary:**

| Story | Scope | US-013 action |
|-------|-------|---------------|
| US-010 | Hierarchy extraction, base package | **Depends on** — import `DesignHierarchy` |
| US-011 / US-012 | Typography / color | **Sibling** — extend `extractDesign()` after colors |
| US-013 | Layout extraction module | **Net-new work** — layout extractor in `design-extractor` |
| US-014 | Images/icons media | **Sibling** — references `LayoutEntry`; no constraint duplication |
| US-021 / US-022 | Layout/spacing rules | **Downstream consumers** of `LayoutDataset` |
| US-035 | Async worker | **Integration boundary** — contract extended, not implemented |

**Technical approach:**

- **Extend `packages/design-extractor`:** Add `layout.types.ts`, `layout-extraction.types.ts`, `figma-layout.mapper.ts`, `layout.extractor.ts`.
- **Input contract:** `LayoutExtractionInput { fileId, rootNodeId, rootDocument, hierarchy: DesignHierarchy }`.
- **Traversal:** DFS on raw subtree JSON; map layout fields per node.
- **Constraints:** Capture on `LayoutEntry.constraints` — canonical model for EPIC-03.
- **Empty success:** `{ success: true, dataset: { entries: [] } }` when no layout metadata.
- **Exports:** Add layout types and `extractLayout()` to `index.ts`.
- **Tests:** Fixtures with auto-layout frame, constrained nodes, empty wireframe, malformed bounding box.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (US-010–US-012), Figma node JSON — **CONFIRMED**

**Storage**: None — in-memory dataset; US-042 deferred — **CONFIRMED**

**Testing**: Jest unit tests with fixtures — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package — **CONFIRMED**

**Project Type**: Monorepo — extend `packages/design-extractor` — **CONFIRMED**

**Performance Goals**: Sub-second layout extraction per frame — **ASSUMPTION**

**Constraints**: Import US-010 types; no duplicate hierarchy; no `apps/api` or `apps/web` changes

**Scale/Scope**: ~8–12 new files; zero migrations; zero UI

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Layout in design-extractor | — |
| Single responsibility | GR-002 | **Pass** (planned) | layout.extractor vs siblings | Separate module files |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse US-010 types, error codes | FR-013 |
| No circular deps | GR-004 | **Pass** (planned) | Layout imports hierarchy only | — |
| Meaningful errors | GR-012 | **Pass** (planned) | Structured errors | FR-011 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests | FR-016 |
| Anti-hallucination | GR-093 | **Pass** | Dependencies explicit | — |

**Post-design re-check:** No violations.

---

## Project Structure

### Documentation

```text
specs/design-layout-extraction/
├── spec.md
├── plan.md
├── tasks.md
└── validation-report.md
```

### Source Code (PROPOSED)

```text
packages/design-extractor/src/
├── types/
│   ├── layout.types.ts                 # NEW — LayoutEntry, LayoutConstraints, LayoutDataset
│   ├── layout-extraction.types.ts      # NEW — Input, Result
│   └── figma-node.types.ts             # MODIFY — absoluteBoundingBox, constraints, layoutMode, padding, spacing
├── mappers/
│   └── figma-layout.mapper.ts          # NEW — Figma node → LayoutEntry
├── extractors/
│   ├── layout.extractor.ts             # NEW — extractLayout()
│   └── design.extractor.ts             # MODIFY — chain layout after colors
└── index.ts                            # MODIFY — export layout API

packages/design-extractor/test/
├── figma-layout.mapper.spec.ts         # NEW
├── layout.extractor.spec.ts            # NEW
└── fixtures/
    ├── auto-layout-frame.json          # NEW
    ├── constrained-nodes.json          # NEW
    ├── no-layout-metadata.json         # NEW
    └── missing-bounding-box.json       # NEW
```

---

## Technical Approach

### 1. Layout extraction input

```typescript
interface LayoutExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument;
  hierarchy: DesignHierarchy;
}
```

### 2. Figma layout field mapping (PROPOSED)

| Figma field | LayoutEntry field |
|-------------|-------------------|
| `absoluteBoundingBox.x/y/width/height` | `x`, `y`, `width`, `height` |
| `constraints` | `constraints: LayoutConstraints` |
| `layoutMode`, padding*, itemSpacing | `autoLayout: AutoLayoutProperties` |
| `layoutSizingHorizontal/Vertical` | sizing fields on entry |
| `layoutGrow`, `layoutAlign` | child participation fields |

### 3. Constraint ownership

US-013 captures `constraints` on every applicable node. US-014 joins `LayoutDataset.entries` by `nodeId` when media nodes need constraint context — no second extractor.

### 4. Empty dataset

Zero nodes with resolvable bounding boxes or layout metadata → empty `entries`, success true.

### 5. US-035 integration (extend contract)

Pipeline after colors:

1. `extractLayout({ ...input, hierarchy })` → `LayoutDataset`

### 6. Combined model (extend US-012)

```typescript
interface DesignExtractionResult {
  hierarchy: DesignHierarchy;
  typography: TypographyDataset;
  colors: ColorDataset;
  layout: LayoutDataset;  // NEW
}
```

---

## Architecture Impact

| Area | Impact |
|------|--------|
| Frontend | **None** |
| Backend (`apps/api`) | **None** |
| Web (`apps/web`) | **None** |
| `packages/design-extractor` | **EXTEND** |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `layout.types.ts` | **CREATE** | LayoutEntry, LayoutConstraints, LayoutDataset |
| `layout-extraction.types.ts` | **CREATE** | Input/Result types |
| `figma-node.types.ts` | **MODIFY** | Layout-related Figma shapes |
| `figma-layout.mapper.ts` | **CREATE** | Node → LayoutEntry |
| `layout.extractor.ts` | **CREATE** | Subtree traversal + collection |
| `design.extractor.ts` | **MODIFY** | Extend `extractDesign()` |
| `layout.extractor.spec.ts` | **CREATE** | Unit tests |

---

## Testing Strategy

### Unit Tests (GR-040)

- Auto-layout fixture → padding, spacing, alignment captured
- Constrained nodes fixture → `LayoutConstraints` on entries
- No-layout-metadata fixture → empty arrays, success true
- Malformed bounding box → error or skip per OQ-03
- Cross-story: hierarchy + layout on same fixture

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Figma layout field variance | MEDIUM | Spike + mapper tests |
| US-014 constraint overlap confusion | MEDIUM | Document boundary in spec + integration doc |
| Auto-layout on INSTANCE vs FRAME | MEDIUM | Fixture coverage for both types |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| US-010–US-012 | COMPLETE | Package scaffold, `extractDesign()` |
| US-014 | PLANNED | References `LayoutEntry` — implement after US-013 |

### Downstream

| Story | Consumes |
|-------|----------|
| US-014 | `LayoutEntry` by nodeId (reference, not re-extract) |
| US-021 | `LayoutDataset` |
| US-022 | `LayoutDataset` (spacing fields) |
| US-035 | `extractLayout()` in pipeline |

---

## Implementation Phases

### Phase 1: Layout Types & Mapper

- Define layout types
- Extend `figma-node.types.ts`
- Implement Figma layout mapper
- Mapper unit tests

### Phase 2: Layout Extractor Core

- Implement `extractLayout()`
- Empty dataset success path
- Error handling
- Package exports

### Phase 3: Unit Tests & Fixtures

- Fixture JSON
- Extractor unit tests
- Coverage verification

### Phase 4: Integration & Composer

- Extend `extractDesign()` with layout
- Note integration doc update deferred to US-015 Phase 5 (full US-010–US-015 pipeline)

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Status |
| -------------- | ---------------------- | ------ |
| FR-001–FR-008 | layout.extractor.ts, types | Planned |
| FR-009 | spec boundary + types export | Planned |
| FR-010 | integration doc note (US-015) | Planned |
| FR-011–FR-012 | layout.extractor.ts | Planned |
| FR-013–FR-024 | boundaries | Planned |

## Cross-Story Dependency Diagram

```text
US-010 extractHierarchy() ──► DesignHierarchy
        │
        ├──► US-011 typography ──► TypographyDataset
        ├──► US-012 colors ──► ColorDataset
        └──► US-013 layout ──► LayoutDataset (owns constraints)
                    │
                    ├──► US-014 media (references LayoutEntry)
                    ├──► US-021 layout rules
                    └──► US-022 spacing rules
```
