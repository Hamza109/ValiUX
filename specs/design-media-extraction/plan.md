# Implementation Plan: Extract Images, Icons, and Constraints

**Branch**: `014-design-media-extraction` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Prerequisites**: US-010–US-012 **COMPLETE**; US-013 **planned/implemented** — `LayoutEntry` exported.

## Summary

Extend **`packages/design-extractor`** with **media extraction** for images, icons, and image-fill metadata. **Do not** duplicate US-013 constraint model — optional `layout: LayoutDataset` input enables `hasConstraints` join flag. Library-only scope.

**Technical approach:**

- `media.types.ts`, `media-extraction.types.ts`, `figma-media.mapper.ts`, `media.extractor.ts`
- `MediaExtractionInput { fileId, rootNodeId, rootDocument, hierarchy, layout?: LayoutDataset }`
- Identify IMAGE paints, VECTOR nodes, IMAGE type nodes
- Extend `extractDesign()` after layout
- Unit tests: image rectangle, vector icon, empty wireframe, layout join

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED**

**Primary Dependencies**: US-010–US-013 types — **CONFIRMED**

**Testing**: Jest fixtures — **CONFIRMED**

**Constraints**: No constraint duplication; implement after US-013 Phase 2

---

## Constitution Check

| Gate | Rule ID | Status |
|------|---------|--------|
| GR-001–GR-004 | Domain package, reuse, no cycles | **Pass** (planned) |
| GR-040 | Unit tests | **Pass** (planned) |
| GR-093–GR-094 | Traceability | **Pass** |

---

## Project Structure (PROPOSED)

```text
packages/design-extractor/src/
├── types/media.types.ts
├── types/media-extraction.types.ts
├── mappers/figma-media.mapper.ts
├── extractors/media.extractor.ts
└── extractors/design.extractor.ts    # MODIFY

packages/design-extractor/test/
├── figma-media.mapper.spec.ts
├── media.extractor.spec.ts
└── fixtures/
    ├── image-and-icon-nodes.json
    ├── image-fill-rectangle.json
    ├── no-media-nodes.json
    └── constrained-image-with-layout.json
```

---

## Technical Approach

### Media kind detection (PROPOSED)

| Figma signal | MediaEntry.mediaKind |
|--------------|---------------------|
| `type: IMAGE` | `image` |
| `fills[].type: IMAGE` | `image-fill` |
| `type: VECTOR` (and similar) | `icon` |
| `fills[].type: EMOJI` | `emoji` |

### Constraint join

```typescript
function deriveHasConstraints(
  nodeId: string,
  layout?: LayoutDataset,
): boolean {
  return layout?.entries.some(
    (e) => e.nodeId === nodeId && e.constraints != null,
  ) ?? false;
}
```

No `constraints` field on `MediaEntry`.

### Pipeline position

`extractHierarchy` → `extractTypography` → `extractColors` → `extractLayout` → **`extractMedia`**

---

## Components

| Component | Action |
|-----------|--------|
| `media.types.ts` | CREATE |
| `figma-media.mapper.ts` | CREATE |
| `media.extractor.ts` | CREATE |
| `design.extractor.ts` | MODIFY |

---

## Testing Strategy

- Image/icon fixture → SC-001
- Layout join fixture → SC-002
- Empty fixture → SC-003
- ≥80% coverage

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| US-013 not merged before US-014 | HIGH | Enforce task sequencing |
| Icon heuristic ambiguity | MEDIUM | Document; US-018 refines |

---

## Implementation Phases

1. Media types & mapper
2. Media extractor core
3. Unit tests & fixtures
4. Composer extension

---

## Cross-Story Dependency Diagram

```text
US-013 LayoutDataset ──► US-014 extractMedia (optional join)
                              │
                              └──► US-015 / US-016–US-018
```
