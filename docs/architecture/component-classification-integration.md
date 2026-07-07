# Component Classification Integration Contract

**Status**: Active  
**Date**: July 6, 2026  
**Features**: US-016 — Classify Interactive UI Components; US-017 — Classify Navigation and Container Components; US-018 — Classify Content and Status Components  
**Package**: `@ux-validator/component-classifier`

This document defines how the future US-035 async worker `component_classification` pipeline stage consumes design extraction output and emits classified component datasets. It is a **contract only** — no worker, HTTP API, or storage implementation lives in US-016.

**Upstream**: See [design-extraction-integration.md](./design-extraction-integration.md) for `extractDesign()` contract (US-010–US-015).

---

## Pipeline position

```text
validation job (queued)
  │
  ├─ design_extraction  → extractDesign() success
  │
  ├─ component_classification  → classifyComponents() chains interactive + navigation + content slices
  │
  └─ rule_validation (US-019+)  → consumes ClassifiedComponent by componentType
```

---

## Upstream input

`classifyInteractiveComponents()` accepts `InteractiveClassificationInput` built from `extractDesign()` success:

| Field | Source |
|-------|--------|
| `fileId` | `hierarchy.fileId` |
| `rootNodeId` | `variablesComponents.rootNodeId` |
| `hierarchyRootNodeId` | `hierarchy.rootNodeId` |
| `hierarchy` | `DesignHierarchy` |
| `variablesComponents` | `VariablesComponentsDataset` |
| `layout` (optional) | `LayoutDataset` |
| `media` (optional) | `MediaDataset` |

Adapter: `toInteractiveClassificationInput(extraction)` in `@ux-validator/component-classifier`.

`classifyNavigationComponents()` accepts `NavigationClassificationInput`:

| Field | Source |
|-------|--------|
| `fileId` | `hierarchy.fileId` |
| `rootNodeId` | `variablesComponents.rootNodeId` |
| `hierarchyRootNodeId` | `hierarchy.rootNodeId` |
| `hierarchy` | `DesignHierarchy` |
| `variablesComponents` | `VariablesComponentsDataset` |
| `layout` (optional) | `LayoutDataset` — auto-layout and overlay sizing heuristics |

Adapter: `toNavigationClassificationInput(extraction)`.

Composer adapter: `toComponentClassificationInput(extraction)` builds all three slices.

`classifyContentComponents()` accepts `ContentClassificationInput`:

| Field | Source |
|-------|--------|
| `fileId` | `hierarchy.fileId` |
| `rootNodeId` | `variablesComponents.rootNodeId` |
| `hierarchyRootNodeId` | `hierarchy.rootNodeId` |
| `hierarchy` | `DesignHierarchy` |
| `variablesComponents` | `VariablesComponentsDataset` |
| `media` | `MediaDataset` — required for image/icon join by `nodeId` |
| `layout` (optional) | `LayoutDataset` — list/table structural heuristics |

Adapter: `toContentClassificationInput(extraction)`.

---

## US-018 content slice output

```typescript
type ContentClassificationResult =
  | { success: true; dataset: ContentClassificationDataset }
  | { success: false; error: ClassificationError };
```

**`ContentClassificationDataset` fields:**

| Field | Description |
|-------|-------------|
| `classifiedComponents` | `ContentClassifiedComponent[]` — `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon` |
| `classifiedAt` | ISO timestamp |
| Provenance | `fileId`, `rootNodeId`, `hierarchyRootNodeId` |

**Media join boundary:** US-014 extracts `MediaEntry`; US-018 classifies `image`/`icon` via `media_join` using only `nodeId` and `mediaKind`. No re-extraction. Avatar `instance_match` wins over `image` media join on the same `nodeId`.

**Classification precedence (content slice):** `instance_match` > `media_join` > `heuristic`

---

## Composer output (EPIC-04 complete)

```typescript
type ComponentClassificationResult =
  | { success: true; dataset: { interactive: InteractiveClassificationDataset; navigation: NavigationClassificationDataset; content: ContentClassificationDataset } }
  | { success: false; error: ClassificationError };
```

`classifyComponents(input)` runs all three slice classifiers with **fail-fast** error propagation.

---

## US-017 navigation slice output

```typescript
type NavigationClassificationResult =
  | { success: true; dataset: NavigationClassificationDataset }
  | { success: false; error: ClassificationError };
```

**`NavigationClassificationDataset` fields:**

| Field | Description |
|-------|-------------|
| `classifiedComponents` | `NavigationClassifiedComponent[]` — `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab` |
| `classifiedAt` | ISO timestamp |
| Provenance | `fileId`, `rootNodeId`, `hierarchyRootNodeId` |

**Layout join:** `LayoutEntry.autoLayout` contributes secondary heuristic signals. Layout never overrides `instance_match`.

**Cross-slice overlap:** A `nodeId` may appear in multiple slices with different `componentType` values — slices are independent domains.

---

## US-016 interactive slice output

```typescript
type InteractiveClassificationResult =
  | { success: true; dataset: InteractiveClassificationDataset }
  | { success: false; error: ClassificationError };
```

**`InteractiveClassificationDataset` fields:**

| Field | Description |
|-------|-------------|
| `classifiedComponents` | `ClassifiedComponent[]` — `button`, `input_field`, optional `form` |
| `formGroupings` | `FormGrouping[]` — canonical form representation |
| `classifiedAt` | ISO timestamp |
| Provenance | `fileId`, `rootNodeId`, `hierarchyRootNodeId` |

**`ClassifiedComponent` key fields:** `nodeId`, `componentType`, `name`, `parentNodeId`, `classificationMethod` (`instance_match` \| `heuristic`), optional `componentId`, optional `formGroupId`.

---

## Classification methods

| Method | Signal source |
|--------|---------------|
| `instance_match` | `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId` |
| `media_join` | `MediaEntry` joined by `nodeId` (US-018 image/icon only) |
| `heuristic` | Naming patterns on `HierarchyNode` (`FRAME` / `GROUP`) and layout structure |

Instance match wins over heuristic when both apply to the same `nodeId`.

---

## Empty dataset handling

Valid subtrees with no interactive patterns return:

```json
{
  "success": true,
  "dataset": {
    "classifiedComponents": [],
    "formGroupings": [],
    "classifiedAt": "..."
  }
}
```

This is **success**, not an error — mirrors design extraction empty-dataset semantics.

---

## Error handling

The package **never throws** at the public boundary. Validation failures return structured errors:

| Code | Condition |
|------|-----------|
| `CLASSIFICATION_HIERARCHY_MISSING` | Empty or missing hierarchy |
| `CLASSIFICATION_ROOT_MISMATCH` | Provenance ID mismatch |
| `CLASSIFICATION_VARIABLES_MISSING` | Missing `variablesComponents` |
| `CLASSIFICATION_SCOPE_VIOLATION` | Internal subtree guard |

---

## Downstream consumers

| Story | Consumes |
|-------|----------|
| US-024 | `FormGrouping`, `input_field` with `formGroupId` |
| US-025 | `ClassifiedComponent` where `componentType === 'button'` |
| US-026 | `ClassifiedComponent` where `componentType` is `nav_bar`, `menu`, `card`, `dialog`, `modal`, or `tab` |
| US-019–US-030 | Rule engine filters by `componentType` |

---

## US-018 acceptance matrix

| Criterion | Verification |
|-----------|--------------|
| SC-001 List recall | `list-instances.json`, `content-recall.spec.ts` |
| SC-002 Table recall | `table-instances.json`, `content-recall.spec.ts` |
| SC-003 Media join | `image-media-entries.json`, `icon-media-entries.json` |
| SC-004 Avatar vs image | `avatar-vs-image-conflict.json` |
| SC-005 Empty success | `no-content-patterns.json` |
| SC-010 Macro recall ≥80% | `content-recall.spec.ts` |
| SC-012 No throw boundary | `content.classifier.spec.ts` validation tests |

---

## US-017 acceptance matrix

| Criterion | Verification |
|-----------|--------------|
| SC-001 Nav bar recall | `nav-bar` fixtures, `navigation-recall.spec.ts` |
| SC-002 Menu recall | `menu` fixtures, `navigation-recall.spec.ts` |
| SC-003 Container recall | card/dialog/modal/tab fixtures |
| SC-004 Empty success | `no-navigation-patterns.json` |
| SC-008 Macro recall ≥80% | `navigation-recall.spec.ts` |
| SC-010 No throw boundary | `navigation.classifier.spec.ts` validation tests |

---

## US-016 acceptance matrix

| Criterion | Verification |
|-----------|--------------|
| SC-001 Button recall | `button.classifier.spec.ts`, labeled manifest |
| SC-002 Input field recall | `input-field.classifier.spec.ts`, labeled manifest |
| SC-003 Form grouping | `form-grouping.classifier.spec.ts`, `form-with-submit.json` |
| SC-004 Empty success | `no-interactive-patterns.json` |
| SC-005 Macro recall ≥80% | `interactive-precision.spec.ts` |
| SC-006 Coverage ≥80% | Jest `collectCoverageFrom` on classifiers/resolvers |
| SC-007 No circular deps | One-way import from `design-extractor` |
| SC-008 No throw boundary | `interactive.classifier.spec.ts` validation tests |

---

## Performance

Classification is O(n) over hierarchy nodes and component instances. Target: **< 2 seconds per frame subtree** (NFR-001). Not CI-gated.

---

## Out of scope

- UX rule evaluation (US-019+)
- Async worker implementation (US-035)
- HTTP API / dashboard changes
- Ephemeral storage (US-042)

---

## Composer API (EPIC-04 complete)

`classifyComponents(input)` runs `classifyInteractiveComponents()`, `classifyNavigationComponents()`, and `classifyContentComponents()` with fail-fast error propagation:

```typescript
{
  success: true,
  dataset: {
    interactive: InteractiveClassificationDataset,
    navigation: NavigationClassificationDataset,
    content: ContentClassificationDataset,
  }
}
```

**EPIC-04 taxonomy (17 types):** `button`, `input_field`, `form`, `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab`, `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon`

---

## CI verification

```bash
npm run test -w @ux-validator/component-classifier
npm run build -w @ux-validator/component-classifier
```
