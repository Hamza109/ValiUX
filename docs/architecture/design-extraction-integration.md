# Design Extraction Integration Contract

**Status**: Active  
**Date**: July 6, 2026  
**Features**: US-010 — Extract Frame and Node Hierarchy; US-011 — Extract Typography Attributes; US-012 — Extract Color Information; US-013 — Extract Layout and Constraints; US-014 — Extract Images and Icons; US-015 — Extract Design Variables and Component Instances  
**Package**: `@ux-validator/design-extractor`

This document defines how the future US-035 async worker `design_extraction` pipeline stage invokes hierarchy, typography, color, layout, media, and variables/components extraction. It is a **contract only** — no worker, HTTP API, or storage implementation lives in US-010 through US-015.

---

## Primary input assumption

Per [validation entry workflow](../product/validation-entry-workflow.md):

- Every validation job has `figmaFileId` + `figmaNodeId` before pipeline execution.
- Figma fetch uses node-scoped `GET /v1/files/{fileId}/nodes?ids={nodeId}` — **not** whole-file discovery or `listTopLevelFrames`.
- All extractors operate on the **linked frame subtree** rooted at job `figmaNodeId`.

---

## US-035 `design_extraction` stage flow

```text
validation job (queued)
  │
  ├─ 1. Load job → fileId, nodeId, user PAT
  │
  ├─ 2. figma-connector.fetchFigmaFileNodes(token, fileId, [nodeId])
  │       → FigmaNodesResponse
  │
  ├─ 3. design-extractor.toExtractionInput(fileId, nodeId, nodesResponse)
  │       → ExtractionInput
  │
  ├─ 4. design-extractor.extractHierarchy(input)
  │       → ExtractionResult → DesignHierarchy
  │
  ├─ 5a. success: design-extractor.extractTypography({ ...input, hierarchy })
  │       → TypographyExtractionResult → TypographyDataset
  │
  ├─ 5b. hierarchy failure: mark job failed with error.message (no partial hierarchy)
  │
  ├─ 5c. typography failure: mark job failed with error.message (no partial typography)
  │
  ├─ 6a. success: design-extractor.extractColors({ ...input, hierarchy })
  │       → ColorExtractionResult → ColorDataset
  │
  ├─ 6b. color failure: mark job failed with error.message (no partial colors)
  │
  ├─ 7a. success: design-extractor.extractLayout({ ...input, hierarchy })
  │       → LayoutExtractionResult → LayoutDataset
  │
  ├─ 7b. layout failure: mark job failed with error.message (no partial layout)
  │
  ├─ 8a. success: design-extractor.extractMedia({ ...input, hierarchy, layout })
  │       → MediaExtractionResult → MediaDataset
  │
  ├─ 8b. media failure: mark job failed with error.message (no partial media)
  │
  ├─ 9a. success: design-extractor.extractVariablesAndComponents({ ...input, hierarchy })
  │       → VariablesComponentsExtractionResult → VariablesComponentsDataset
  │
  └─ 9b. variables/components failure: mark job failed with error.message (no partial dataset)
```

### Combined helper (`extractDesign`)

For pipeline convenience, `extractDesign(input)` composes steps 4–9a:

```typescript
import { extractDesign } from '@ux-validator/design-extractor';

const result = extractDesign(extractionInput);
// result.success → {
//   hierarchy: DesignHierarchy,
//   typography: TypographyDataset,
//   colors: ColorDataset,
//   layout: LayoutDataset,
//   media: MediaDataset,
//   variablesComponents: VariablesComponentsDataset,
// }
```

Individual extractors remain the primary APIs for unit testing and partial pipeline runs.

### Failure handling

| Condition | Error code | Worker action |
|-----------|------------|---------------|
| Node missing from API response | `EXTRACTION_ROOT_NOT_FOUND` | Fail job with message |
| Node missing id/name/type | `EXTRACTION_MALFORMED_NODE` | Fail job with message |
| Root is not FRAME/GROUP (hierarchy only) | `EXTRACTION_EMPTY_DOCUMENT` | Fail job with message |
| Hierarchy rootNodeId mismatch (sibling extractors) | `EXTRACTION_ROOT_NOT_FOUND` | Fail job with message |
| TEXT node missing fontFamily and fontSize | `EXTRACTION_MALFORMED_NODE` | Fail job with message |
| SOLID paint missing color object | `EXTRACTION_MALFORMED_NODE` | Fail job with message |

The extractors **never throw** at the package boundary — callers inspect `success` on result unions.

### Empty dataset success paths

| Extractor | Empty condition | Success shape |
|-----------|-----------------|---------------|
| Typography (US-011) | Zero `TEXT` nodes | `{ success: true, dataset: { entries: [], ...metadata } }` |
| Colors (US-012) | Zero extractable SOLID colors | `{ success: true, dataset: { entries: [], contrastPairs: [], ...metadata } }` |
| Layout (US-013) | Zero nodes with constraints or auto-layout | `{ success: true, dataset: { entries: [], ...metadata } }` |
| Media (US-014) | Zero image/icon/emoji nodes | `{ success: true, dataset: { entries: [], ...metadata } }` |
| Variables/components (US-015) | Zero bindings, instances, and definitions | `{ success: true, dataset: { bindings: [], instances: [], definitions: [], ...metadata } }` |

Empty datasets are valid success outcomes — downstream rule engines evaluate against zero entries without extraction-level failure.

---

## Upstream / downstream boundary

| Story | Role | Relationship |
|-------|------|--------------|
| **US-005** | Figma PAT | Upstream — worker resolves token |
| **US-008 / US-009** | Job creation | Upstream — provides `figmaFileId`, `figmaNodeId` |
| **`figma-connector`** | Figma fetch | Upstream — `fetchFigmaFileNodes` supplies JSON; **no extraction logic** |
| **US-010** | Hierarchy extraction | `extractHierarchy`, `DesignHierarchy`, `HierarchyNode` |
| **US-011** | Typography extraction | `extractTypography`, `TypographyDataset` — consumes US-010 hierarchy |
| **US-012** | Color extraction | `extractColors`, `ColorDataset` — consumes US-010 hierarchy |
| **US-013** | Layout extraction | `extractLayout`, `LayoutDataset` — consumes US-010 hierarchy |
| **US-014** | Media extraction | `extractMedia`, `MediaDataset` — consumes US-010 hierarchy; optional US-013 layout join |
| **US-015** | Variables/components | `extractVariablesAndComponents`, `VariablesComponentsDataset` — consumes US-010 hierarchy |
| **US-016–US-018** | Classification | **Downstream consumer** of `ComponentInstanceEntry`, `ComponentDefinitionEntry` |
| **US-019** | Typography UX rules | **Active downstream consumer** — `runTypographyRules(typography)` via [rule-engine-integration.md](./rule-engine-integration.md) |
| **US-020** | Color UX rules | **Active downstream consumer** — `runColorRules(colors)` via [rule-engine-integration.md](./rule-engine-integration.md) |
| **US-021** | Layout UX rules | **Active downstream consumer** — `runLayoutRules(layout)` via [rule-engine-integration.md](./rule-engine-integration.md) |
| **US-022** | Spacing UX rules | **Active downstream consumer** — `runSpacingRules(layout)` with `category: Spacing` (BRD §9 cat 4) |
| **US-023** | Accessibility rules | **Downstream consumer** of `contrastPairs` |
| **US-029** | Consistency rules | **Downstream consumer** of `VariableBindingEntry`, component entries |
| **US-035** | Async worker | Orchestrator — invokes steps 2–9 above |
| **US-042** | Ephemeral storage | Downstream — persists extracted artifacts (not implemented) |

### Dependency direction

```text
figma-connector  ←  design-extractor  ←  rule-engine (typography), component-classifier
```

`@ux-validator/design-extractor` does **not** depend on `figma-connector` at build time. The adapter accepts a minimal local `FigmaNodesResponse` shape mirroring the connector response — avoiding circular dependencies (GR-004).

### US-013 vs US-014 vs US-015 constraint boundary

| Concern | Owner | Join pattern |
|---------|-------|--------------|
| Constraints, auto-layout | US-013 `LayoutEntry` | Canonical source — `LayoutEntry.constraints` |
| Image/icon metadata | US-014 `MediaEntry` | Join `LayoutEntry` by `nodeId` for `hasConstraints` — no constraint duplication on `MediaEntry` |
| Variable bindings | US-015 `VariableBindingEntry` | Subtree `boundVariables` on nodes API — no layout/media duplication |
| Component instances | US-015 `ComponentInstanceEntry` | Join `MediaEntry` by child `nodeId` for instance icons — consumer responsibility |
| Component masters | US-015 `ComponentDefinitionEntry` | Masters outside subtree referenced by `componentId` only |

### US-015 handoff to US-029 and US-016–US-018

US-029 (consistency validation) imports variables/components types:

```typescript
import {
  type VariablesComponentsDataset,
  type VariableBindingEntry,
  type ComponentInstanceEntry,
  type ComponentDefinitionEntry,
} from '@ux-validator/design-extractor';
```

US-016–US-018 (classification) consume `ComponentInstanceEntry` and `ComponentDefinitionEntry` to classify design system usage. Rule evaluation and classification are **out of scope** for US-015.

---

## Explicit out of scope

| Item | Deferred to |
|------|-------------|
| Hierarchy extraction (beyond US-010) | US-010 (complete) |
| Typography extraction (beyond US-011) | US-011 (complete) |
| Color extraction (beyond US-012) | US-012 (complete) |
| Layout extraction (beyond US-013) | US-013 (complete) |
| Media extraction (beyond US-014) | US-014 (complete) |
| Variables/components extraction (beyond US-015) | US-015 (complete) |
| Typography UX rule evaluation | US-019 |
| Color UX rule evaluation / contrast ratio calculation | US-020, US-023 |
| Layout/spacing rule evaluation | US-021, US-022 |
| Consistency rule evaluation | US-029 |
| Component classification | US-016–US-018 — see [component-classification-integration.md](./component-classification-integration.md) |
| File-level Figma Variables API | US-035 (optional enrichment — OQ-01) |
| Async worker / pipeline stage orchestration | US-035 |
| Ephemeral storage / retention | US-042 — **ACTIVE** (`design_snapshots` + filesystem/S3 storage) |
| Public HTTP endpoints | US-035 |
| Dashboard / UI changes | N/A |
| `apps/api` changes | Out of scope |
| `apps/web` changes | Out of scope |

---

## US-011 acceptance verification matrix

| Criterion | Verification | Task reference |
|-----------|--------------|----------------|
| **SC-001** — 3+ TEXT nodes capture font family, size, weight, line height | `multi-text-styles.json` fixture; `typography.extractor.spec.ts` | T018 |
| **SC-002** — zero TEXT nodes returns empty entries, success true | `no-text-nodes.json` fixture; `typography.extractor.spec.ts` | T019 |
| **SC-003** — ≥80% line coverage on typography module | Jest coverage on `typography.extractor.ts` + `mappers/` | T022 |
| **SC-004** — types importable from package | `index.ts` exports | T014 |
| **SC-005** — no duplicated hierarchy model | `TypographyExtractionInput.hierarchy: DesignHierarchy` | T001–T002 |

Cross-reference: `specs/design-typography-extraction/spec.md` — Success Criteria.

---

## US-012 acceptance verification matrix

| Criterion | Verification | Task reference |
|-----------|--------------|----------------|
| **SC-001** — fill, stroke, text, background entries captured | `multi-color-elements.json` fixture; `color.extractor.spec.ts` | T023 |
| **SC-002** — text-on-background produces ContrastPair | `text-on-background.json` fixture; `color.extractor.spec.ts` | T024 |
| **SC-003** — no solid colors returns empty arrays, success true | `no-solid-colors.json` fixture; `color.extractor.spec.ts` | T025 |
| **SC-004** — ≥80% line coverage on color module | Jest coverage on `color.extractor.ts`, `figma-paint.mapper.ts`, `contrast-pair.resolver.ts` | T028 |
| **SC-005** — types importable from package | `index.ts` exports | T018 |
| **SC-006** — no duplicated hierarchy model | `ColorExtractionInput.hierarchy: DesignHierarchy` | T001–T002 |

Cross-reference: `specs/design-color-extraction/spec.md` — Success Criteria.

---

## US-013 acceptance verification matrix

| Criterion | Verification | Task reference |
|-----------|--------------|----------------|
| **SC-001** — constraints and auto-layout captured | `constrained-nodes.json`, `auto-layout-frame.json`; `layout.extractor.spec.ts` | T020 |
| **SC-002** — zero layout metadata returns empty entries | `no-layout-metadata.json` fixture | T021 |
| **SC-003** — ≥80% coverage on layout module | Jest coverage on `layout.extractor.ts`, `figma-layout.mapper.ts` | T025 |
| **SC-004** — types importable from package | `index.ts` exports | T015 |
| **SC-005** — no duplicated hierarchy model | `LayoutExtractionInput.hierarchy: DesignHierarchy` | T001–T002 |

Cross-reference: `specs/design-layout-extraction/spec.md` — Success Criteria.

---

## US-014 acceptance verification matrix

| Criterion | Verification | Task reference |
|-----------|--------------|----------------|
| **SC-001** — image and icon entries captured | `image-and-icon-nodes.json` fixture; `media.extractor.spec.ts` | T020 |
| **SC-002** — layout join sets hasConstraints without duplicating constraints | `constrained-image-with-layout.json`; `deriveHasConstraints` | T021 |
| **SC-003** — zero media nodes returns empty entries | `no-media-nodes.json` fixture | T022 |
| **SC-004** — ≥80% coverage on media module | Jest coverage on `media.extractor.ts`, `figma-media.mapper.ts` | T025 |
| **SC-005** — types importable from package | `index.ts` exports | T015 |
| **SC-006** — no constraint duplication on MediaEntry | `media.extractor.spec.ts` asserts no `constraints` field | T009 |

Cross-reference: `specs/design-media-extraction/spec.md` — Success Criteria.

---

## US-015 acceptance verification matrix

| Criterion | Verification | Task reference |
|-----------|--------------|----------------|
| **SC-001** — boundVariables produce binding entries | `bound-variables-nodes.json`; `variables-components.extractor.spec.ts` | T020 |
| **SC-002** — INSTANCE entries with overrides captured | `component-instance-overrides.json` | T021 |
| **SC-003** — COMPONENT/COMPONENT_SET definitions captured | `component-master-and-instance.json` | T022 |
| **SC-004** — empty fixture returns success with empty arrays | `no-variables-or-components.json` | T023 |
| **SC-005** — ≥80% coverage on variables/components module | Jest coverage on extractor + mappers | T025 |
| **SC-006** — integration doc documents full US-010–US-015 pipeline | This document | T030–T035 |
| **SC-007** — `extractDesign()` returns all six datasets | `variables-components.extractor.spec.ts` | T024 |

Cross-reference: `specs/design-variables-components-extraction/spec.md` — Success Criteria.

---

## Workspace consumption

Add a workspace dependency in the consuming package:

```json
{
  "dependencies": {
    "@ux-validator/design-extractor": "0.1.0"
  }
}
```

Import shared types and extraction functions:

```typescript
import {
  extractHierarchy,
  extractTypography,
  extractColors,
  extractLayout,
  extractMedia,
  extractVariablesAndComponents,
  extractDesign,
  deriveHasConstraints,
  toExtractionInput,
  type DesignHierarchy,
  type HierarchyNode,
  type TypographyDataset,
  type TypographyEntry,
  type ColorDataset,
  type ColorEntry,
  type ContrastPair,
  type LayoutDataset,
  type LayoutEntry,
  type MediaDataset,
  type MediaEntry,
  type VariablesComponentsDataset,
  type VariableBindingEntry,
  type ComponentInstanceEntry,
  type ComponentDefinitionEntry,
  type ExtractionResult,
  type TypographyExtractionResult,
  type ColorExtractionResult,
  type LayoutExtractionResult,
  type MediaExtractionResult,
  type VariablesComponentsExtractionResult,
} from '@ux-validator/design-extractor';
```

Build order: root `npm run build` compiles `@ux-validator/design-extractor` after `@ux-validator/figma-connector`.

---

## Figma nodes API depth (OQ-01)

**Finding**: `GET /v1/files/{file_key}/nodes?ids={node_id}` returns the requested node and its **full descendant subtree** by default. Unlike the file document endpoint, the nodes endpoint has **no `depth` query parameter**. For typical frame nesting depths, a single nodes fetch is sufficient. If truncation is observed in production, US-035 must add supplemental fetch logic — no depth param exists on this endpoint today.

Documented in: `packages/design-extractor/src/adapters/figma-node.adapter.ts`.

---

## PROPOSED US-035 optional variables API enrichment (OQ-01, OQ-02)

**US-015 MVP (confirmed)**: Variable bindings are extracted from subtree `boundVariables` on the nodes API response. When bindings are present on nodes, no supplemental API call is required for extraction success.

**US-035 optional enrichment (PROPOSED)**:

```text
GET /v1/files/{file_key}/variables/local
```

US-035 MAY call this endpoint to:

- Resolve `VariableBindingEntry.resolvedValue` when bindings contain only variable IDs
- Enrich `collectionId` and variable metadata for consistency rules (US-029)

**OQ-02**: When bindings contain IDs without embedded values, value resolution is deferred to the US-035 worker — not required for US-015 AC1.

**Spike finding (T003)**: Figma nodes API returns `boundVariables` on nodes when variables are bound in the subtree. Shape: property-path keys (`fills`, `strokes`, `characters`, etc.) mapping to `VARIABLE_ALIAS` objects or arrays. Optional `resolvedValue` and `collectionId` may appear when the API embeds them. File-level variables API remains optional for name/value enrichment.

---

## Evidence

- `specs/design-hierarchy-extraction/spec.md` — FR-017–FR-020
- `specs/design-typography-extraction/spec.md` — FR-013–FR-020, SC-001–SC-005
- `specs/design-color-extraction/spec.md` — FR-013–FR-022, SC-001–SC-006
- `specs/design-layout-extraction/spec.md` — SC-001–SC-005
- `specs/design-media-extraction/spec.md` — SC-001–SC-006
- `specs/design-variables-components-extraction/spec.md` — FR-001–FR-022, SC-001–SC-007
- `docs/architecture/implementation-guidelines.md` — module boundaries
- `docs/product/validation-entry-workflow.md` — frame URL + nodeId primary input
