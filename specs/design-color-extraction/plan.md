# Implementation Plan: Extract Color Information

**Branch**: `012-design-color-extraction` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/design-color-extraction/spec.md`

**Prerequisites**: US-010 and US-011 **COMPLETE** — `packages/design-extractor` with hierarchy and typography types (`specs/design-hierarchy-extraction/`, `specs/design-typography-extraction/`)

## Summary

Extend **`packages/design-extractor`** with a **color extraction module** that traverses the same Figma subtree, identifies fills, strokes, frame backgrounds, and text colors, and produces a **`ColorDataset`** with normalized `ColorEntry` records and **`ContrastPair`** records for text-on-background contrast evaluation inputs. Deliver shared color types, `extractColors()` entry point, unit tests with fixtures, and extend the US-035 integration contract. No worker, no API, no rule evaluation — library-only scope in `packages/design-extractor` only.

**US-012 vs upstream / downstream boundary:**

| Story | Scope | US-012 action |
|-------|-------|---------------|
| US-010 | Hierarchy extraction, base package | **Depends on** — import `DesignHierarchy`; input rooted at job `figmaNodeId` |
| US-011 | Typography extraction | **Sibling** — same package pattern; extend `extractDesign()` |
| US-012 | Color extraction module | **Net-new work** — color extractor in `design-extractor` |
| US-020 | Color UX rules | **Downstream consumer** of `ColorDataset`, `ContrastPair` |
| US-023 | Accessibility rules | **Downstream consumer** of `contrastPairs` |
| US-035 | Async worker | **Integration boundary** — contract extended, not implemented |
| US-042 | Ephemeral storage | **Out of scope** |

**Technical approach:**

- **Extend `packages/design-extractor`:** Add `color.types.ts`, `color-extraction.types.ts`, `figma-paint.mapper.ts`, `contrast-pair.resolver.ts`, `color.extractor.ts`.
- **Input contract:** `ColorExtractionInput { fileId, rootNodeId, rootDocument, hierarchy: DesignHierarchy }` — same shape as typography input.
- **Traversal:** DFS on raw subtree JSON; collect color-bearing properties per node type.
- **Normalization:** Map Figma `color { r, g, b, a }` (0–1) → `ColorValue` with `hex` and `rgba`.
- **Contrast pairs:** For each TEXT node with solid text fill, walk ancestors for first solid background (`backgroundColor` or visible `fills`).
- **Empty success:** Return `{ success: true, dataset: { entries: [], contrastPairs: [] } }` when no extractable solid colors.
- **Exports:** Add color types and `extractColors()` to `index.ts`.
- **Integration doc:** Extend `docs/architecture/design-extraction-integration.md` with color step after typography.
- **Tests:** Fixtures with multi-color frame, text-on-background, no-colors wireframe, malformed paint.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (US-010/US-011 — same package), Figma node JSON input — **CONFIRMED**

**Storage**: None — in-memory dataset; US-042 deferred — **CONFIRMED**

**Testing**: Jest unit tests with fixtures — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package — **CONFIRMED**

**Project Type**: Monorepo — extend existing `packages/design-extractor` — **CONFIRMED**

**Performance Goals**: Sub-second color extraction per frame — **ASSUMPTION**

**Constraints**: Must import US-010 types; no duplicate hierarchy model; no `apps/api` or `apps/web` changes

**Scale/Scope**: ~10–14 new files in existing package; zero migrations; zero UI

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Color in design-extractor | — |
| Single responsibility | GR-002 | **Pass** (planned) | color.extractor vs hierarchy/typography | Separate module files |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse US-010 types, error codes, traversal patterns | FR-012 |
| No circular deps | GR-004 | **Pass** (planned) | Color imports hierarchy types only | — |
| Meaningful errors | GR-012 | **Pass** (planned) | Structured errors | FR-009 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests | FR-016 |
| Anti-hallucination | GR-093 | **Pass** | US-010/US-011 dependency explicit | — |
| Evidence traceability | GR-094 | **Pass** | Coverage matrix | — |

**Post-design re-check:** No violations.

---

## Project Structure

### Documentation (this feature)

```text
specs/design-color-extraction/
├── spec.md
├── plan.md              # This file
├── tasks.md
└── validation-report.md
```

### Source Code — extends US-010/US-011 package (PROPOSED)

```text
packages/design-extractor/src/
├── types/
│   ├── color.types.ts                  # NEW — ColorValue, ColorEntry, ContrastPair, ColorDataset
│   ├── color-extraction.types.ts       # NEW — Input, Result
│   └── figma-node.types.ts             # MODIFY — extend with FigmaPaint, FigmaColor shapes
├── mappers/
│   └── figma-paint.mapper.ts           # NEW — Figma paint → ColorEntry
├── resolvers/
│   └── contrast-pair.resolver.ts       # NEW — TEXT + ancestor background → ContrastPair
├── extractors/
│   └── color.extractor.ts              # NEW — extractColors()
├── extractors/
│   └── design.extractor.ts             # MODIFY — extend extractDesign() with colors
└── index.ts                            # MODIFY — export color API

packages/design-extractor/test/
├── figma-paint.mapper.spec.ts          # NEW
├── contrast-pair.resolver.spec.ts      # NEW
├── color.extractor.spec.ts             # NEW
└── fixtures/
    ├── multi-color-elements.json       # NEW — fills, strokes, text, background
    ├── text-on-background.json         # NEW — contrast pair fixture
    ├── no-solid-colors.json            # NEW — empty dataset
    └── solid-paint-missing-color.json  # NEW — error fixture

docs/architecture/design-extraction-integration.md  # MODIFY — add color step
```

---

## Complexity Tracking

No constitution violations. Color module follows same pattern as typography extractor (US-011).

---

## Technical Approach

### Confirmed architecture (from US-010/US-011)

- `packages/design-extractor` exists with `extractHierarchy()`, `extractTypography()`, `extractDesign()`, shared error codes.
- Figma subtree JSON from `figma-connector.fetchFigmaFileNodes`.
- Result discriminated union pattern for errors.
- `FigmaNodeDocument` in `figma-node.types.ts` — extend with paint shapes.

### Proposed architecture

**1. Color extraction input**

```typescript
interface ColorExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument;
  hierarchy: DesignHierarchy;
}
```

**2. Figma paint mapping**

| Figma field | ColorEntry field |
|-------------|------------------|
| `fills[i]` (SOLID) | `usage: 'fill' \| 'text'` (text when node.type === 'TEXT') |
| `strokes[i]` (SOLID) | `usage: 'stroke'` |
| `backgroundColor` (FRAME) | `usage: 'background'` |
| `color.r/g/b/a` | `ColorValue.rgba` + `ColorValue.hex` |
| Paint `type` | `paintType` |
| Array index | `paintIndex` |

**3. Color normalization**

```typescript
// Figma channels 0–1 → hex #RRGGBB / #RRGGBBAA
function normalizeFigmaColor(color: FigmaColor): ColorValue
```

**4. Contrast pair resolution**

```typescript
function resolveContrastPairs(
  entries: ColorEntry[],
  subtree: FigmaNodeDocument,
): ContrastPair[]
```

Algorithm (PROPOSED):

1. Find all TEXT nodes with solid text color entries.
2. For each, walk parent chain upward.
3. First ancestor with `backgroundColor` or visible SOLID fill → background.
4. Emit `ContrastPair` with `pairType: 'text-on-background'`.
5. Skip when foreground or background is non-solid or unresolved.

**5. Empty dataset handling**

If traversal finds zero extractable SOLID colors → `{ success: true, dataset: { entries: [], contrastPairs: [] } }`.

**6. US-035 integration (extend contract)**

Stage `design_extraction` sequence:

1. `extractHierarchy(input)` → `DesignHierarchy`
2. `extractTypography({ ...input, hierarchy })` → `TypographyDataset`
3. `extractColors({ ...input, hierarchy })` → `ColorDataset`
4. Pass all to downstream stages / ephemeral store (US-042)

**7. Combined normalized model (extend US-011)**

```typescript
interface DesignExtractionResult {
  hierarchy: DesignHierarchy;
  typography: TypographyDataset;
  colors: ColorDataset;  // NEW
}
```

Extend `extractDesign()` to chain color extraction after typography — fail-fast on any extractor error.

---

## Architecture Impact

| Area | Impact |
|------|--------|
| Frontend | **None** |
| Backend (`apps/api`) | **None** — library only |
| Web (`apps/web`) | **None** |
| Database | **None** |
| `packages/design-extractor` | **EXTEND** — color module |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `color.types.ts` | **CREATE** | ColorValue, ColorEntry, ContrastPair, ColorDataset |
| `color-extraction.types.ts` | **CREATE** | Input/Result types |
| `figma-node.types.ts` | **MODIFY** | FigmaPaint, FigmaColor interfaces |
| `figma-paint.mapper.ts` | **CREATE** | Paint → ColorEntry mapping |
| `contrast-pair.resolver.ts` | **CREATE** | TEXT/background pair resolution |
| `color.extractor.ts` | **CREATE** | Subtree traversal + collection |
| `design.extractor.ts` | **MODIFY** | Extend `extractDesign()` with colors |
| `color.extractor.spec.ts` | **CREATE** | Unit tests |
| `design-extraction-integration.md` | **MODIFY** | Add color step + US-020/US-023 handoff |

---

## Data Model Changes

**None** (database). New in-memory types:

- `ColorValue`
- `ColorEntry`
- `ContrastPair`
- `ColorDataset`
- `ColorExtractionResult`

---

## API Design

**No HTTP endpoints** (FR-020).

Package API:

| Function | Input | Output |
|----------|-------|--------|
| `extractColors(input)` | Subtree + hierarchy | `ColorExtractionResult` |
| `mapFigmaSolidPaint(node, paint, usage, index)` | Figma paint | `ColorEntry` or error |
| `resolveContrastPairs(entries, subtree)` | Entries + tree | `ContrastPair[]` |
| `normalizeFigmaColor(color)` | Figma color | `ColorValue` |

---

## UI / UX Changes

**Not applicable.**

---

## Security Considerations

- No token handling in color module.
- No logging of sensitive design content beyond node IDs (GR-033).

---

## Performance Considerations

- Single pass traversal — O(n) over subtree nodes.
- Contrast resolution O(t × d) where t = text nodes, d = tree depth — acceptable for frame subtrees.
- Optional: share traversal utility with typography extractor (PROPOSED refactor — not required).

---

## Testing Strategy

### Unit Tests (GR-040)

- Multi-color fixture → entries for fill, stroke, text, background
- Text-on-background fixture → at least one ContrastPair
- No-solid-colors fixture → empty arrays, success true
- Malformed SOLID paint → structured error (OQ-08)
- Hierarchy cross-reference — metadata rootNodeId matches
- Mapper unit tests for rgba→hex normalization (edge alpha values)
- Contrast resolver unit tests for ancestor walk, gradient skip

### Integration / E2E

- **Not applicable** — library only; no `apps/api` tests.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Figma paint field variance | MEDIUM | Spike T003; mapper tests T006 |
| Ancestor background resolution ambiguity | MEDIUM | Explicit resolver tests T008; document PROPOSED algorithm |
| Gradient contrast expectations | LOW | Exclude from pairs; document OQ-05 |
| Overlap with US-020 contrast calculation | LOW | US-012 prepares pairs only; US-020 computes ratios |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| **US-010** | COMPLETE | `DesignHierarchy`, package scaffold, error codes |
| **US-011** | COMPLETE | Sibling pattern, `extractDesign()` composer |
| `packages/figma-connector` | COMPLETE | Subtree JSON source |
| US-008 / US-009 | COMPLETE | Job provenance |

### Downstream

| Story | Consumes |
|-------|----------|
| US-020 | `ColorDataset`, `ColorEntry`, `ContrastPair` |
| US-023 | `contrastPairs` for accessibility contrast |
| US-035 | `extractColors()` in pipeline |

---

## Implementation Phases

### Phase 1: Color Types & Paint Mapper

- Define color types
- Extend `figma-node.types.ts` with paint shapes
- Implement Figma SOLID paint mapper + normalization
- Mapper unit tests

### Phase 2: Contrast Pair Resolver

- Implement ancestor-walk background resolution
- Resolver unit tests

### Phase 3: Color Extractor Core

- Implement `extractColors()`
- Empty dataset success path
- Error handling (reuse US-010/US-011 patterns)
- Package exports

### Phase 4: Unit Tests, Integration & Composer

- Fixture JSON
- Extractor unit tests
- Coverage verification
- Extend integration contract doc
- Extend `extractDesign()` composer

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/design-color-extraction/spec.md` |
| US-010/US-011 specs/plans | `specs/design-hierarchy-extraction/`, `specs/design-typography-extraction/` |
| User story US-012 | `docs/backlog/user-stories.md` |
| Constitution | `.specify/memory/constitution.md` |
| BRD §7.3, §7.5, §9 | `docs/ux-validator-brd.md` |
| Integration contract | `docs/architecture/design-extraction-integration.md` |
| Implemented package | `packages/design-extractor/` |

---

## Planning Assumptions

- **PA-001**: US-010 and US-011 merged and green before US-012 implementation starts — **CONFIRMED**.
- **PA-002**: Figma SOLID paints include `color` object with r/g/b/a for typical designs.
- **PA-003**: Color extraction runs on same subtree JSON as hierarchy/typography — no second Figma API call.
- **PA-004**: Contrast pair scope is TEXT-on-ancestor-background only for MVP (OQ-06).

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-05 | Gradient stop colors in entries | Non-blocking — paintType only |
| OQ-06 | Button text on button fill pairs | Non-blocking — deferred to US-020 |
| OQ-07 | Zero-alpha paints | Non-blocking — skip |
| OQ-08 | Malformed SOLID paint policy | Non-blocking — fail if color object entirely missing |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Status |
| -------------- | ---------------------- | ------ |
| FR-001 | ColorExtractionInput with hierarchy ref | Planned |
| FR-002 | Traversal for fills/strokes/background | color.extractor.ts |
| FR-003 | ColorEntry via mapper | figma-paint.mapper.ts |
| FR-004 | ColorDataset output | color.types.ts |
| FR-005 | ContrastPair resolution | contrast-pair.resolver.ts |
| FR-006 | Empty arrays success | color.extractor.ts |
| FR-007 | Export from index.ts | index.ts |
| FR-008 | extractColors() public API | color.extractor.ts |
| FR-009–FR-011 | Result union + validation | color.extractor.ts |
| FR-012 | Import DesignHierarchy | color-extraction.types.ts |
| FR-013 | Document US-020/US-023 in integration doc | design-extraction-integration.md |
| FR-014 | No storage | Out of scope |
| FR-015 | Extend extractDesign() | design.extractor.ts |
| FR-016–FR-017 | Unit tests + fixtures | test/ |
| FR-018–FR-022 | Boundaries | Out of scope notes |

## Cross-Story Dependency Diagram

```text
US-008/009 (job + nodeId)
        │
        ▼
figma-connector (fetchFigmaFileNodes)
        │
        ▼
US-010 extractHierarchy() ──► DesignHierarchy
        │
        ├──► US-011 extractTypography() ──► TypographyDataset
        │
        └──► US-012 extractColors() ──► ColorDataset
                    │
                    ├──► US-020 (color rules)
                    ├──► US-023 (accessibility/contrast)
                    └──► US-035 worker (orchestration — future)
```
