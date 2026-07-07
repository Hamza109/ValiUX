# Implementation Plan: Extract Typography Attributes

**Branch**: `011-design-typography-extraction` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/design-typography-extraction/spec.md`

**Prerequisites**: US-010 plan approved — `packages/design-extractor` with hierarchy types (`specs/design-hierarchy-extraction/`)

## Summary

Extend **`packages/design-extractor`** (created by US-010) with a **typography extraction module** that traverses the same Figma subtree, identifies `TEXT` nodes, and produces a **`TypographyDataset`** with font family, size, weight, line height, and related text properties. Deliver shared typography types, `extractTypography()` entry point, unit tests with fixtures, and extend the US-035 integration contract. No worker, no API, no rule evaluation — library-only scope.

**US-011 vs US-010 / upstream / downstream boundary:**

| Story | Scope | US-011 action |
|-------|-------|---------------|
| US-010 | Hierarchy extraction, base package, shared types | **Depends on** — import `DesignHierarchy`, extend same package; input rooted at job `figmaNodeId` ([workflow](../../docs/product/validation-entry-workflow.md)) |
| US-011 | Typography extraction module | **Net-new work** — typography extractor in `design-extractor` |
| US-019 | Typography UX rules | **Downstream consumer** of `TypographyDataset` |
| US-035 | Async worker | **Integration boundary** — contract extended, not implemented |
| US-042 | Ephemeral storage | **Out of scope** |

**Technical approach:**

- **Extend `packages/design-extractor`:** Add `typography.types.ts`, `typography.extractor.ts`, `mapFigmaTextStyle()` mapper from Figma TEXT node style payload → `TypographyEntry`.
- **Input contract:** `TypographyExtractionInput { fileId, rootNodeId, rootDocument, hierarchy: DesignHierarchy }` — hierarchy used for provenance and cross-validation, not re-traversal of FRAME/GROUP.
- **Traversal:** DFS/BFS on raw subtree JSON; collect TEXT nodes; map style fields.
- **Empty success:** Return `{ success: true, dataset: { entries: [] } }` when zero TEXT nodes.
- **Exports:** Add typography types and functions to `index.ts` alongside hierarchy exports.
- **Integration doc:** Extend `docs/architecture/design-extraction-integration.md` with typography step after hierarchy.
- **Tests:** Fixture JSON with varied text styles, empty frame, malformed text node.

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/design-extractor` (US-010 — same package), Figma node JSON input — **CONFIRMED** (planned dependency)

**Storage**: None — in-memory dataset; US-042 deferred — **CONFIRMED**

**Testing**: Jest unit tests with fixtures — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package — **CONFIRMED**

**Project Type**: Monorepo — extend existing `packages/design-extractor` — **PROPOSED**

**Performance Goals**: Sub-second typography extraction per frame — **ASSUMPTION**

**Constraints**: Must import US-010 types — no duplicate hierarchy model; sequenced after US-010 Phase 2

**Scale/Scope**: ~8–12 new files in existing package; zero migrations; zero UI

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Typography in design-extractor | — |
| Single responsibility | GR-002 | **Pass** (planned) | Typography module separate file | hierarchy.extractor vs typography.extractor |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse US-010 types and package | FR-012 |
| No circular deps | GR-004 | **Pass** (planned) | Typography imports hierarchy types only | — |
| Meaningful errors | GR-012 | **Pass** (planned) | Structured errors | FR-009 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests | FR-015 |
| Anti-hallucination | GR-093 | **Pass** | US-010 dependency explicit | — |
| Evidence traceability | GR-094 | **Pass** | Coverage matrix | — |

**Post-design re-check:** No violations.

---

## Project Structure

### Documentation (this feature)

```text
specs/design-typography-extraction/
├── spec.md
├── plan.md              # This file
├── tasks.md
└── validation-report.md
```

### Source Code — extends US-010 package (PROPOSED)

```text
packages/design-extractor/src/
├── types/
│   ├── typography.types.ts           # NEW — TypographyEntry, TypographyDataset
│   └── typography-extraction.types.ts # NEW — Input, Result
├── extractors/
│   └── typography.extractor.ts       # NEW — extractTypography()
├── mappers/
│   └── figma-text-style.mapper.ts    # NEW — Figma style → TypographyEntry
└── index.ts                          # MODIFY — export typography API

packages/design-extractor/test/
├── typography.extractor.spec.ts      # NEW
├── figma-text-style.mapper.spec.ts   # NEW
└── fixtures/
    ├── multi-text-styles.json        # NEW
    ├── no-text-nodes.json            # NEW
    └── text-missing-style.json       # NEW

docs/architecture/design-extraction-integration.md  # MODIFY — add typography step
```

---

## Complexity Tracking

No constitution violations. Typography module follows same pattern as hierarchy extractor (US-010).

---

## Technical Approach

### Confirmed architecture (from US-010)

- `packages/design-extractor` exists with `extractHierarchy()`, `DesignHierarchy`, `HierarchyNode`.
- Figma subtree JSON from `figma-connector.fetchFigmaFileNodes`.
- Result discriminated union pattern for errors.

### Proposed architecture

**1. Typography extraction input**

```typescript
interface TypographyExtractionInput {
  fileId: string;
  rootNodeId: string;
  rootDocument: FigmaNodeDocument;
  hierarchy: DesignHierarchy; // US-010 output — provenance + validation
}
```

**2. Style mapping**

Map Figma TEXT node fields (PROPOSED — verify against API):

| Figma field | TypographyEntry field |
|-------------|----------------------|
| `style.fontFamily` | `fontFamily` |
| `style.fontSize` | `fontSize` |
| `style.fontWeight` | `fontWeight` |
| `style.lineHeightPx` or `lineHeightPercentFontSize` | `lineHeight` (normalized) |
| `style.letterSpacing` | `letterSpacing` |
| `style.textAlignHorizontal` | `textAlignHorizontal` |
| `style.textAlignVertical` | `textAlignVertical` |
| `style.textDecoration` | `textDecoration` |
| `style.textCase` | `textCase` |
| `characters` | `characters` (optional) |

**3. Empty dataset handling**

If traversal finds zero TEXT nodes → `{ success: true, dataset: { entries: [], ...metadata } }`.

**4. US-035 integration (extend contract)**

Stage `design_extraction` sequence:

1. `extractHierarchy(input)` → `DesignHierarchy`
2. `extractTypography({ ...input, hierarchy })` → `TypographyDataset`
3. Pass both to downstream stages / ephemeral store (US-042)

**5. Combined normalized model (PROPOSED)**

```typescript
interface DesignExtractionResult {
  hierarchy: DesignHierarchy;
  typography: TypographyDataset;
}
```

Optional helper `extractDesign(input)` composing both — **PROPOSED for US-035 convenience**; individual functions remain primary for independent testing.

---

## Architecture Impact

| Area | Impact |
|------|--------|
| Frontend | **None** |
| Backend | **None** — library only |
| Database | **None** |
| `packages/design-extractor` | **EXTEND** — typography module |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `typography.types.ts` | **CREATE** | TypographyEntry, TypographyDataset |
| `typography-extraction.types.ts` | **CREATE** | Input/Result types |
| `typography.extractor.ts` | **CREATE** | TEXT node traversal + collection |
| `figma-text-style.mapper.ts` | **CREATE** | Style field mapping |
| `typography.extractor.spec.ts` | **CREATE** | Unit tests |
| `design-extraction-integration.md` | **MODIFY** | Add typography step |
| `index.ts` | **MODIFY** | Export typography API |

---

## Data Model Changes

**None** (database). New in-memory types:

- `TypographyEntry`
- `TypographyDataset`
- `TypographyExtractionResult`

---

## API Design

**No HTTP endpoints** (FR-019).

Package API:

| Function | Input | Output |
|----------|-------|--------|
| `extractTypography(input)` | Subtree + hierarchy | `TypographyExtractionResult` |
| `mapFigmaTextStyle(node)` | Figma TEXT node | `TypographyEntry` or error |

---

## UI / UX Changes

**Not applicable.**

---

## Security Considerations

- Do not log `characters` text content at info level (GR-033; NFR-002).
- No token handling in typography module.

---

## Performance Considerations

- Single pass traversal — O(n) over subtree nodes.
- Can share traversal utility with hierarchy extractor (PROPOSED refactor — optional, not required).

---

## Testing Strategy

### Unit Tests (GR-040)

- Multi-text fixture → all entries captured with correct style fields
- No-text fixture → empty entries, success true
- Malformed text node → structured error (per OQ-03 policy)
- Hierarchy cross-reference — parentNodeId populated
- Style mapper unit tests for field normalization (line height variants)

### Integration / E2E

- **Not applicable** — library only.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| US-010 not implemented first | **HIGH** | Tasks blocked until US-010 T015 complete |
| Figma style field variance | MEDIUM | Mapper unit tests + spike T003 |
| Line height normalization ambiguity | LOW | Document normalized format; OQ in mapper tests |
| Including characters raises privacy concerns | LOW | Optional field; no logging (GR-033) |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| **US-010** | Planned | `DesignHierarchy`, package scaffold |
| `packages/figma-connector` | COMPLETE | Subtree JSON source |
| US-008 / US-009 | COMPLETE | Job provenance |

### Downstream

| Story | Consumes |
|-------|----------|
| US-019 | `TypographyDataset`, `TypographyEntry` |
| US-035 | `extractTypography()` in pipeline |

---

## Implementation Phases

### Phase 1: Typography Types & Style Mapper

- Define typography types
- Implement Figma TEXT style mapper
- Mapper unit tests

### Phase 2: Typography Extractor

- Implement `extractTypography()`
- Empty dataset success path
- Error handling

### Phase 3: Unit Tests & Fixtures

- Fixture JSON
- Extractor unit tests
- Coverage verification

### Phase 4: Integration & Exports

- Update package exports
- Extend integration contract doc
- Optional `extractDesign()` composer

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/design-typography-extraction/spec.md` |
| US-010 spec/plan | `specs/design-hierarchy-extraction/` |
| User story US-011 | `docs/backlog/user-stories.md` |
| Constitution | `.specify/memory/constitution.md` |
| BRD §7.3, §7.5, §9 | `docs/ux-validator-brd.md` |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` |

---

## Planning Assumptions

- **PA-001**: US-010 `packages/design-extractor` merged before US-011 implementation starts.
- **PA-002**: Figma TEXT nodes include `style` object with fontFamily and fontSize for typical designs.
- **PA-003**: Typography extraction runs on same subtree JSON as hierarchy — no second Figma API call.
- **PA-004**: `characters` field included as optional on TypographyEntry (OQ-04).

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-03 | Partial style fail vs best-effort | Non-blocking — fail if fontFamily AND fontSize absent |
| OQ-04 | Include characters string | Non-blocking — optional field |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Status |
| -------------- | ---------------------- | ------ |
| FR-001 | TypographyExtractionInput with hierarchy ref | Planned |
| FR-002 | TEXT node filter in traversal | typography.extractor.ts |
| FR-003 | Style fields via mapper | figma-text-style.mapper.ts |
| FR-004 | TypographyDataset output | typography.types.ts |
| FR-005 | parentNodeId on entry | typography.extractor.ts |
| FR-006 | Empty entries success | typography.extractor.ts |
| FR-007 | Export from index.ts | index.ts |
| FR-008 | extractTypography() public API | typography.extractor.ts |
| FR-009–FR-011 | Result union + validation | typography.extractor.ts |
| FR-012 | Import DesignHierarchy from US-010 | typography.types.ts |
| FR-013 | Document US-019 consumer in integration doc | design-extraction-integration.md |
| FR-014 | No storage | Out of scope |
| FR-015–FR-016 | Unit tests + fixtures | test/ |
| FR-017–FR-020 | Boundaries | Out of scope notes |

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
        ▼
US-011 extractTypography() ──► TypographyDataset
        │
        ├──► US-019 (typography rules)
        └──► US-035 worker (orchestration — future)
```
