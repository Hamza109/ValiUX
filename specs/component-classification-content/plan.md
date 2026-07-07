# Implementation Plan: Classify Content and Status Components

**Branch**: `018-component-classification-content` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/component-classification-content/spec.md`

**Prerequisites**: US-010 through US-015 **COMPLETE** — `packages/design-extractor` with `extractDesign()` returning `DesignHierarchy`, `LayoutDataset`, `MediaDataset`, and `VariablesComponentsDataset`. **US-016 REQUIRED** — `@ux-validator/component-classifier` with `classifyInteractiveComponents()`, shared `ClassifiedComponent`, `ClassificationError`, and `classifyComponents()` composer stub. **US-017 REQUIRED** — `classifyNavigationComponents()`, composer chaining interactive + navigation slices with `dataDisplay` stub reserved for US-018 (`specs/component-classification-interactive/`, `specs/component-classification-navigation/`).

## Summary

Extend **`packages/component-classifier`** (established by US-016, extended by US-017) with the **content/status slice**: deterministic classification of `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, and `icon` from `extractDesign()` output via `classifyContentComponents(input)`. Image and icon classification **joins** US-014 `MediaEntry` records by `nodeId` — MUST NOT re-extract media metadata (`design-extraction-integration.md` MediaEntry boundary). Status and structural content types use `ComponentInstanceEntry` + `ComponentDefinitionEntry` as high-signal signals with naming and optional layout heuristics as fallback. **Complete** `classifyComponents()` to chain all three EPIC-04 slices (`interactive`, `navigation`, `content`) — replacing the US-017 `dataDisplay` stub with a populated `ContentClassificationDataset`. Extend **`docs/architecture/component-classification-integration.md`** with US-018 stage flow, media join semantics, and completed composer merge. No worker, HTTP API, storage, or `apps/*` changes — library-only scope.

**US-018 vs upstream / downstream boundary:**

| Story | Scope | US-018 action |
|-------|-------|---------------|
| US-010–US-015 | Design extraction | **Depends on** — `DesignHierarchy`, `VariablesComponentsDataset`, `MediaDataset`; optional `LayoutDataset` join |
| US-014 | Media extraction | **Upstream** — `MediaEntry` / `MediaDataset`; US-018 classifies via join only (FR-020) |
| US-016 | Interactive classification | **Required upstream** — shared package, `ClassifiedComponent`, composer stub |
| US-017 | Navigation/container types | **Required upstream** — composer chains interactive + navigation; `dataDisplay` stub replaced |
| US-018 | Content/status types | **Net-new work** — eight type classifiers + composer completion |
| US-019–US-030 | UX rule engine | **Downstream consumer** of content-slice `ClassifiedComponent` |
| US-035 | Async worker | **Integration boundary** — contract extended in architecture doc, not implemented |
| US-042 | Ephemeral storage | **Out of scope** |

**Technical approach:**

- **Extend `packages/component-classifier`:** Add content types, eight type-specific classifiers, `content.classifier.ts` orchestrator, `media-join.resolver.ts`, `content-conflict.resolver.ts`, labeled recall fixtures.
- **Primary API:** `classifyContentComponents(input)` → `ContentClassificationResult`.
- **Classification pipeline (deterministic):** (1) validate input + subtree scope → (2) instance-definition match pass (list, table, badge, chip, alert, avatar) → (3) media join pass (image, icon from `MediaEntry`) → (4) naming + layout heuristic pass → (5) intra-slice conflict resolution (one `ContentComponentType` per `nodeId`) → (6) return dataset.
- **High-signal signals:** `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId`; `MediaEntry.mediaKind` joined by `nodeId` for image/icon; optional `LayoutEntry.autoLayout` for list/table structural heuristics.
- **Precedence:** `instance_match` > `media_join` > `heuristic` within content slice; avatar instance wins over generic `image` from media join (spec edge case).
- **Empty success:** `{ success: true, dataset: { classifiedComponents: [], ...metadata } }`.
- **Composer:** `classifyComponents()` invokes all three slice classifiers; fail-fast on any error; `content` slice replaces `dataDisplay` stub (OQ-05).
- **Integration doc:** **Extend** `docs/architecture/component-classification-integration.md` (created by US-016, extended by US-017).

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED** (`package.json` engines, `design-extractor` / US-016 plan pattern)

**Primary Dependencies**: `@ux-validator/design-extractor` (types + `extractDesign()` output shapes including `MediaDataset`, `MediaEntry`, `MediaKind`), US-016/017 classifier shared types (`ClassifiedComponent`, `ClassificationError`, lookup utils) — **CONFIRMED** (spec FR-028, FR-029)

**Storage**: None — in-memory dataset; US-042 deferred — **CONFIRMED**

**Testing**: Jest unit tests with fixture JSON — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package — **CONFIRMED**

**Project Type**: Monorepo — **extend** existing `packages/component-classifier` — **CONFIRMED** (implementation-guidelines.md; spec FR-001)

**Performance Goals**: Content classification &lt; 2 seconds per frame subtree — **ASSUMPTION** (NFR-001)

**Constraints**: Deterministic heuristics only (no ML/AI); no `apps/api` or `apps/web` changes (FR-040); no circular deps with `design-extractor` (GR-004); scope limited to frame subtree (`rootNodeId` / `hierarchyRootNodeId`); at most one content type per `nodeId` within content slice (FR-014); MUST NOT re-extract media (FR-020); macro-averaged per-category recall ≥ 0.80 on labeled fixtures (FR-033, SC-010)

**Scale/Scope**: ~18–24 new/modified source files in existing package; zero DB migrations; zero UI; architecture doc extension; completes full EPIC-04 taxonomy (17 types across three slices)

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Classification in `component-classifier` | No UI |
| Single responsibility | GR-002 | **Pass** (planned) | Classifier owns type assignment only; no rules, no media extraction | FR-020, FR-036 |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse US-016/017 utils, resolvers, error codes; consume `MediaEntry` from US-014 | FR-029, design-extraction-integration.md |
| No circular deps | GR-004 | **Pass** (planned) | `component-classifier` → `design-extractor` one-way | CF-005 |
| Meaningful errors | GR-012 | **Pass** (planned) | Reuse `ClassificationError` from US-016 | FR-022, US-007 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests ≥80% line coverage on content module | FR-031, SC-011 |
| No secrets in output | GR-032 | **Pass** (planned) | No token handling | NFR-002 |
| Anti-hallucination | GR-093 | **Pass** | US-010–US-017 dependency explicit; MediaEntry boundary documented | Evidence section |
| Evidence traceability | GR-094 | **Pass** | Requirement coverage matrix | — |
| Documentation on behavior change | GR-073 | **Pass** (planned) | Extend integration contract doc | FR-027 |

**Post-design re-check:** No violations. GR-010–GR-014, GR-020–GR-021, GR-041–GR-042 not applicable (library-only, no HTTP/UI).

---

## Project Structure

### Documentation (this feature)

```text
specs/component-classification-content/
├── spec.md
├── plan.md              # This file
└── tasks.md             # Phase 2 — NOT created by this command
```

### Source Code — extends US-016/017 package (PROPOSED)

```text
packages/component-classifier/
├── src/
│   ├── types/
│   │   ├── classified-component.types.ts         # MODIFY — add ContentComponentType, extend ComponentType union, add 'media_join' to ClassificationMethod
│   │   ├── content-classification.types.ts         # NEW — Input, Dataset, Result union
│   │   └── component-classification.types.ts       # MODIFY — replace dataDisplay stub with content slice
│   ├── resolvers/
│   │   ├── naming-pattern.resolver.ts              # MODIFY — add content/status regex families
│   │   ├── layout-structure.resolver.ts              # MODIFY — add list/table structural signals (or content-layout.resolver.ts)
│   │   ├── media-join.resolver.ts                  # NEW — MediaEntry → image/icon signals (no re-extraction)
│   │   └── content-conflict.resolver.ts            # NEW — intra-slice conflict resolution (one type per nodeId)
│   ├── classifiers/
│   │   ├── list.classifier.ts                      # NEW — list signals
│   │   ├── table.classifier.ts                     # NEW — table signals
│   │   ├── badge.classifier.ts                     # NEW — badge signals
│   │   ├── chip.classifier.ts                      # NEW — chip signals
│   │   ├── alert.classifier.ts                     # NEW — alert signals
│   │   ├── avatar.classifier.ts                    # NEW — avatar signals
│   │   ├── image.classifier.ts                     # NEW — image via media join
│   │   ├── icon.classifier.ts                      # NEW — icon via media join
│   │   └── component.classifier.ts                 # MODIFY — chain US-016 + US-017 + US-018; remove dataDisplay stub
│   ├── adapters/
│   │   └── extraction.adapter.ts                   # MODIFY — add toContentClassificationInput()
│   ├── content.classifier.ts                       # NEW — classifyContentComponents() orchestrator
│   └── index.ts                                    # MODIFY — export content API + types
└── test/
    ├── content.classifier.spec.ts
    ├── list.classifier.spec.ts
    ├── table.classifier.spec.ts
    ├── badge.classifier.spec.ts
    ├── chip.classifier.spec.ts
    ├── alert.classifier.spec.ts
    ├── avatar.classifier.spec.ts
    ├── image.classifier.spec.ts
    ├── icon.classifier.spec.ts
    ├── media-join.resolver.spec.ts
    ├── content-conflict.resolver.spec.ts
    ├── component.classifier.spec.ts                # MODIFY — full three-slice composer tests
    └── fixtures/
        ├── list-instances.json
        ├── heuristic-vertical-list.json
        ├── table-instances.json
        ├── heuristic-grid-table.json
        ├── badge-instances.json
        ├── chip-instances.json
        ├── badge-vs-chip-conflict.json
        ├── alert-banner-instances.json
        ├── alert-toast-instances.json
        ├── avatar-instances.json
        ├── avatar-vs-image-conflict.json
        ├── image-media-entries.json                # MediaDataset from US-014 extraction output
        ├── icon-media-entries.json
        ├── list-vs-table-conflict.json
        ├── no-content-patterns.json                # empty success
        ├── mixed-all-slices.json                   # composer fixture — interactive + navigation + content
        ├── invalid-missing-hierarchy.json            # reuse US-016 error fixtures
        ├── root-node-id-mismatch.json
        └── labeled/
            ├── content-recall.manifest.json        # ground-truth labels per fixture (8 categories)
            └── README.md                           # labeling conventions

docs/architecture/component-classification-integration.md   # MODIFY — US-018 stage flow, media join, completed composer
```

**Structure decision:** US-018 extends the US-016/017 package per `implementation-guidelines.md` module boundary — no new package. Reuses `subtree-scope.ts`, `definition-lookup.ts`, `hierarchy-lookup.ts`, `instance-definition.resolver.ts`, and `classification-error.codes.ts` from US-016 without modification unless shared resolver signature extension is required for content pattern families.

**Repository status:** `packages/component-classifier/` **not present** in repository at plan time — **CONFIRMED** (glob search). US-016 creates package; US-017 extends; US-018 completes composer.

**Root monorepo touch:** **None required** — package wired by US-016 (US-016 plan Phase 1).

No changes to `apps/api` or `apps/web` (FR-040).

---

## Complexity Tracking

No constitution violations. Extending existing classifier package and completing EPIC-04 taxonomy is mandated by architecture boundary (CF-005, CF-006, CF-007) — not avoidable complexity.

---

## Technical Approach

### Confirmed architecture (from US-010–US-017)

- `extractDesign(input)` returns `{ hierarchy, typography, colors, layout, media, variablesComponents }` on success (`packages/design-extractor/src/extractors/design.extractor.ts`).
- `MediaEntry` with `mediaKind: 'image' | 'icon' | 'image-fill' | 'emoji'` exists in `@ux-validator/design-extractor` (`media.types.ts`; `figma-media.mapper.ts`).
- `ComponentInstanceEntry` and `ComponentDefinitionEntry` exist in `@ux-validator/design-extractor` (`variables-components.types.ts`).
- `LayoutEntry.autoLayout` available for optional structural joins (`layout.types.ts`).
- US-014 owns media extraction; US-016–US-018 are documented downstream consumers — classification must not duplicate media fields on `ClassifiedComponent` (`design-extraction-integration.md` US-013 vs US-014 boundary).
- US-016 establishes `@ux-validator/component-classifier` with discriminated union results, never throw at boundary (GR-022).
- US-017 extends `classifyComponents()` with `dataDisplay` stub — US-018 replaces with `content` slice (spec OQ-05, A-006).
- Cross-slice `nodeId` overlap between slices is **allowed** — slices are independent domains (spec OQ-06; US-017 OQ-05).

### Integration documentation decision

**Decision: Extend `docs/architecture/component-classification-integration.md`** (created by US-016, extended by US-017).

| Section to add | Content |
|----------------|---------|
| US-018 stage flow | `classifyContentComponents()` as third slice in composer |
| Input mapping | `ContentClassificationInput` fields; `toContentClassificationInput()` adapter; **required** `media` dataset for image/icon join |
| Media join boundary | Classify `image`/`icon` from `MediaEntry` by `nodeId`; no `imageRef`, `scaleMode`, dimensions on `ClassifiedComponent`; consumers join `MediaDataset` when needed |
| Layout join | Optional `LayoutDataset` by `nodeId` for list/table structural heuristics |
| Empty-dataset behavior | Success with `classifiedComponents: []` |
| Composer completion | Namespaced `interactive`, `navigation`, `content` slices; fail-fast; **no** `dataDisplay` stub |
| Downstream handoff | US-019–US-030 rule engine filters by `componentType: list \| table \| badge \| chip \| alert \| avatar \| image \| icon` |

### Proposed architecture

**1. Content classification input**

```typescript
import type {
  DesignHierarchy,
  VariablesComponentsDataset,
  MediaDataset,
  LayoutDataset,
} from '@ux-validator/design-extractor';

interface ContentClassificationInput {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: DesignHierarchy;
  variablesComponents: VariablesComponentsDataset;
  /** Required for image/icon classification — join by nodeId (FR-012, FR-013). */
  media: MediaDataset;
  /** Optional — join by nodeId for list/table structural heuristics (A-005). */
  layout?: LayoutDataset;
}
```

Adapter helper (**PROPOSED** — extends US-016/017 `extraction.adapter.ts`):

```typescript
function toContentClassificationInput(
  extraction: DesignExtractionSuccess,
): ContentClassificationInput;
```

Maps `extractDesign()` success shape including `media` dataset. Empty `MediaDataset` (`entries: []`) is valid — image/icon classification produces zero media-join results (spec US-003 AC4).

**2. Extended type model (FR-003–FR-005)**

```typescript
type ContentComponentType =
  | 'list'
  | 'table'
  | 'badge'
  | 'chip'
  | 'alert'
  | 'avatar'
  | 'image'
  | 'icon';

/** Unified taxonomy across EPIC-04 slices — US-016 + US-017 + US-018 complete */
type ComponentType =
  | InteractiveComponentType   // button | input_field | form
  | NavigationComponentType    // nav_bar | menu | card | dialog | modal | tab
  | ContentComponentType;

type ClassificationMethod =
  | 'instance_match'
  | 'media_join'    // NEW — US-018 image/icon from MediaEntry
  | 'heuristic';

interface ClassifiedComponent {
  nodeId: string;
  componentType: ComponentType;
  name?: string;
  parentNodeId?: string | null;
  componentId?: string;
  classificationMethod: ClassificationMethod;
  formGroupId?: string;          // interactive slice only — omitted on content entries (FR-023)
}
```

**3. Result contract (discriminated union — never throw)**

```typescript
type ContentClassificationResult =
  | { success: true; dataset: ContentClassificationDataset }
  | { success: false; error: ClassificationError };

interface ContentClassificationDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  classifiedComponents: ClassifiedComponent[];
  classifiedAt: string;
}
```

Reuses US-016 error codes — add optional `CLASSIFICATION_MEDIA_MISSING` only if strict validation of `media` is adopted; **PROPOSED: treat missing `media` as empty dataset** (success with zero image/icon joins) to align with optional-enrichment pattern for layout — document in integration doc. Spec FR-028 requires media for full scope; adapter always passes `media` from `extractDesign()`.

| Code | Condition |
|------|-----------|
| `CLASSIFICATION_HIERARCHY_MISSING` | `hierarchy` null/undefined or empty `nodes` |
| `CLASSIFICATION_ROOT_MISMATCH` | `rootNodeId` or `hierarchyRootNodeId` ≠ `hierarchy.rootNodeId` |
| `CLASSIFICATION_VARIABLES_MISSING` | `variablesComponents` null/undefined |

**4. Classification pipeline**

```text
classifyContentComponents(input)
  │
  ├─ 1. validateInput(input) → error union or continue
  │
  ├─ 2. buildLookups(hierarchy, variablesComponents, media, layout?)
  │       → definitionByComponentId, nodeById, mediaByNodeId, layoutByNodeId
  │
  ├─ 3. instanceMatchPass(instances, definitions)
  │       → list, table, badge, chip, alert, avatar
  │       → Map<nodeId, { componentType, classificationMethod: 'instance_match' }>
  │
  ├─ 4. mediaJoinPass(media.entries, nodes not in step 3)
  │       → media-join.resolver maps MediaKind → image | icon
  │       → Map<nodeId, { componentType, classificationMethod: 'media_join' }>
  │       → MUST NOT read raw Figma JSON or duplicate MediaEntry fields (FR-020, FR-021)
  │
  ├─ 5. heuristicPass(hierarchy.nodes not in steps 3–4)
  │       → naming-pattern resolver (content/status families)
  │       → layout-structure resolver (list/table repetition, grid signals)
  │       → Map<nodeId, { componentType, classificationMethod: 'heuristic' }>
  │
  ├─ 6. contentConflictResolver(steps 3 + 4 + 5)
  │       → precedence: instance_match > media_join > heuristic
  │       → exactly one ContentComponentType per nodeId (FR-014)
  │
  └─ 7. return { success: true, dataset: { classifiedComponents, classifiedAt } }
```

**5. Instance-definition match (high-signal — FR-016)**

Extend `instance-definition.resolver.ts` (or content-specific wrapper) with pattern families per type. Join `ComponentInstanceEntry.componentId` → `ComponentDefinitionEntry`.

| Signal | `list` | `table` | `badge` | `chip` | `alert` | `avatar` |
|--------|--------|---------|---------|--------|---------|----------|
| Definition `name` / `key` | `/\b(list|list[\s-]?item|list[\s-]?view|vertical[\s-]?list)\b/i` | `/\b(table|data[\s-]?table|grid|datagrid|spreadsheet)\b/i` | `/\b(badge|notification[\s-]?badge|count[\s-]?badge|status[\s-]?badge|indicator)\b/i` | `/\b(chip|tag|filter[\s-]?chip|removable[\s-]?tag|pill)\b/i` | `/\b(alert|banner|callout|toast|snackbar|notice|warning|info[\s-]?banner|validation[\s-]?message)\b/i` | `/\b(avatar|profile[\s-]?pic|user[\s-]?avatar|profile[\s-]?image|user[\s-]?photo)\b/i` |
| Instance `name` | fallback | fallback | fallback | fallback | fallback | fallback |

**Tag** in component library naming maps to `chip` unless badge-specific signals present (spec edge case — badge vs chip).

**6. Media join pass (FR-012, FR-013 — US-014 boundary)**

`media-join.resolver.ts` maps `MediaEntry` → content type using **only** `nodeId` and `mediaKind`:

| `MediaKind` (from US-014) | `ContentComponentType` | Notes |
|---------------------------|------------------------|-------|
| `'image'` | `image` | IMAGE node type |
| `'image-fill'` | `image` | RECTANGLE/etc. with IMAGE fill |
| `'icon'` | `icon` | VECTOR, BOOLEAN_OPERATION |
| `'emoji'` | — | **PROPOSED: skip** — not in FR-012/FR-013 scope; no classification from emoji unless stakeholder extends |

Rules:

- Skip `nodeId` already classified in instance pass (avatar wins over `image` — spec US-003 AC3).
- Emit `ClassifiedComponent` with `classificationMethod: 'media_join'`; **no** `imageRef`, `width`, `height`, `scaleMode`, or `mediaKind` on output (FR-021).
- Empty `media.entries` → zero image/icon classifications; other passes unaffected (US-003 AC4).

**7. Naming heuristic fallback**

For `HierarchyNode` (`FRAME` | `GROUP`) and unmatched `INSTANCE` nodes — apply same regex families to `node.name`. Hidden/invisible layers included if present in hierarchy JSON.

**8. Layout structural heuristics for list/table (FR-017 — PROPOSED; resolves OQ-02)**

`layout-structure.resolver.ts` (extend US-017 module or add `content-layout.resolver.ts`) joins `LayoutEntry` by `nodeId`:

| Signal | Contributes to |
|--------|----------------|
| `autoLayout.layoutMode === 'VERTICAL'` + ≥3 direct children with homogeneous types/names | `list` heuristic boost |
| Repeated child naming pattern (`item`, `row`, `entry`, numeric suffix) | `list` heuristic boost |
| `autoLayout.layoutMode === 'HORIZONTAL'` or `'VERTICAL'` with column-header-like first child + ≥2 data rows | `table` heuristic boost |
| Child named `header` / `thead` / `column` + multiple row children | `table` heuristic boost |
| Grid-like equal-width children in 2+ columns | `table` heuristic boost |

Layout signals are **secondary** — never override `instance_match` or `media_join`.

**9. Badge vs chip distinction (OQ-01 — DECISION)**

| Priority | Rule |
|----------|------|
| 1 | Instance definition name/key match — type follows matched pattern |
| 2 | Name heuristic — `chip`/`tag`/`filter`/`pill`/`removable` → `chip`; `badge`/`count`/`notification`/`indicator`/`status` → `badge` |
| 3 | Structure heuristic — single compact label with numeric-only text child → `badge`; label + dismiss/close icon child → `chip` |
| 4 | Generic `tag` token without dismiss/count signals → `chip` |
| 5 | If both badge and chip patterns match — skip heuristic classification (no guess) |

**10. List vs table distinction (OQ-02 — DECISION)**

| Priority | Rule |
|----------|------|
| 1 | Instance definition match wins |
| 2 | Name match — `table`/`grid`/`datagrid` → `table`; `list`/`list-item` → `list` |
| 3 | Layout — column header row + data rows → `table`; vertical homogeneous repetition without headers → `list` |
| 4 | If both list and table layout signals — prefer `table` when header row detected; else `list` |
| 5 | If still ambiguous — skip heuristic classification |

**11. Alert scope (OQ-04 — DECISION)**

Classify as `alert` when instance or naming signals match:

- Prominent banners/callouts (`alert`, `banner`, `callout`, `notice`)
- Toast/snackbar containers (`toast`, `snackbar`)
- Inline validation message frames (`validation`, `error-message`, `helper-text` when parent form context absent in content slice)

**12. Avatar vs image conflict (spec edge case — A-004)**

| Priority | Rule |
|----------|------|
| 1 | `avatar` instance_match on node → retain `avatar`; suppress `image` media_join for same `nodeId` |
| 2 | Circular frame named `avatar`/`profile` with image `MediaEntry` child — classify **container** as `avatar` if instance/heuristic matches; image child may still get `image` in media pass unless nested avatar pattern applies |
| 3 | Raw image node with only `MediaEntry` and no avatar signals → `image` via `media_join` |

**13. Intra-slice conflict resolution (FR-014)**

| Priority | Rule |
|----------|------|
| 1 | `instance_match` over `media_join` over `heuristic` |
| 2 | Among same method — single resolver output per node; defensive dedup |
| 3 | Never emit two `ClassifiedComponent` records for same `nodeId` in content slice |
| 4 | Cross-slice: node MAY appear in `interactive`, `navigation`, and `content` with different `componentType` (OQ-06) — e.g., `icon` in content slice and `button` in interactive slice |

**14. Empty dataset handling (FR-019, NFR-003)**

Zero matches after passes 3–6 → success with empty `classifiedComponents` and provenance metadata.

**15. `classifyComponents()` composer completion (FR-024–FR-026)**

```typescript
export function classifyComponents(
  input: ComponentClassificationInput,
): ComponentClassificationResult {
  const interactive = classifyInteractiveComponents(input.interactive);
  if (!interactive.success) {
    return { success: false, error: interactive.error };
  }

  const navigation = classifyNavigationComponents(input.navigation);
  if (!navigation.success) {
    return { success: false, error: navigation.error };
  }

  const content = classifyContentComponents(input.content);
  if (!content.success) {
    return { success: false, error: content.error };
  }

  return {
    success: true,
    dataset: {
      interactive: interactive.dataset,
      navigation: navigation.dataset,
      content: content.dataset,   // replaces US-017 dataDisplay stub
    },
  };
}
```

Fail-fast: any slice error aborts composer — no partial success (US-006 AC2). All three succeed with empty arrays → overall success (US-006 AC3).

**16. US-035 integration (document only — FR-027)**

Extend `component-classification-integration.md`:

```text
1. design_extraction → extractDesign() success
2. toComponentClassificationInput(extraction)
3. classifyComponents(input)
     ├─ classifyInteractiveComponents() → interactive slice
     ├─ classifyNavigationComponents() → navigation slice
     └─ classifyContentComponents() → content slice (MediaDataset join)
4. Pass ComponentClassificationDataset to rule_validation (US-019–US-030) / ephemeral store (US-042)
```

**17. Recall gate formula (OQ-03 — DECISION; aligns with US-016 OQ-05 / US-017 FR-028)**

**Adopt macro-averaged per-category recall on labeled fixtures** as the SC-010 / FR-033 gate metric.

| Category | Unit of evaluation | True positive definition |
|----------|-------------------|-------------------------|
| `list` | Labeled `nodeId` expected as `list` | Classified `componentType === 'list'` |
| `table` | Labeled `nodeId` expected as `table` | Classified `componentType === 'table'` |
| `badge` | Labeled `nodeId` expected as `badge` | Classified `componentType === 'badge'` |
| `chip` | Labeled `nodeId` expected as `chip` | Classified `componentType === 'chip'` |
| `alert` | Labeled `nodeId` expected as `alert` | Classified `componentType === 'alert'` |
| `avatar` | Labeled `nodeId` expected as `avatar` | Classified `componentType === 'avatar'` |
| `image` | Labeled `nodeId` expected as `image` | Classified `componentType === 'image'` (typically `media_join`) |
| `icon` | Labeled `nodeId` expected as `icon` | Classified `componentType === 'icon'` (typically `media_join`) |

**Formula:**

```text
recall_category = TP_category / |labeled_expected_category|
macro_recall = mean(recall_list, recall_table, recall_badge, recall_chip,
                    recall_alert, recall_avatar, recall_image, recall_icon)
PASS when macro_recall ≥ 0.80
```

Categories with zero labeled expected nodes in the fixture set are **excluded** from the mean (not counted as 0) — document in `labeled/README.md`.

**Labeled fixture manifest (`content-recall.manifest.json`):**

```json
{
  "fixtures": [
    {
      "file": "list-instances.json",
      "expected": {
        "list": ["401:10"],
        "table": [],
        "badge": [],
        "chip": [],
        "alert": [],
        "avatar": [],
        "image": [],
        "icon": []
      }
    },
    {
      "file": "image-media-entries.json",
      "expected": {
        "list": [],
        "table": [],
        "badge": [],
        "chip": [],
        "alert": [],
        "avatar": [],
        "image": ["501:20", "501:21"],
        "icon": []
      }
    }
  ]
}
```

Minimum fixture coverage per category (**PROPOSED**): ≥2 labeled positive `nodeId`s per category across the manifest set where pattern exists in BRD §7.4.

Dedicated recall aggregation spec across all `labeled/` fixtures.

---

## Architecture Impact

| Area | Impact |
|------|--------|
| Frontend (`apps/web`) | **None** — FR-040 |
| Backend (`apps/api`) | **None** — FR-040 |
| Database | **None** |
| Infrastructure | **None** |
| `packages/design-extractor` | **None** — consumer only; `MediaEntry` types consumed, not modified |
| `packages/component-classifier` | **EXTEND** — US-018 content slice + composer completion |
| `docs/architecture/` | **MODIFY** `component-classification-integration.md` |
| Root `package.json` | **None** — wired by US-016 |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `content-classification.types.ts` | **CREATE** | `ContentClassificationInput`, `ContentClassificationDataset`, `ContentClassificationResult` |
| `classified-component.types.ts` | **MODIFY** | `ContentComponentType`, complete `ComponentType` union, `media_join` method |
| `component-classification.types.ts` | **MODIFY** | Replace `dataDisplay` stub with `content` slice |
| `media-join.resolver.ts` | **CREATE** | `MediaEntry.mediaKind` → `image`/`icon`; no field duplication |
| `naming-pattern.resolver.ts` | **MODIFY** | Content/status regex families |
| `layout-structure.resolver.ts` | **MODIFY** | List/table structural signals |
| `content-conflict.resolver.ts` | **CREATE** | Intra-slice merge; precedence instance > media > heuristic |
| `list.classifier.ts` | **CREATE** | `list` signal aggregation |
| `table.classifier.ts` | **CREATE** | `table` signal aggregation |
| `badge.classifier.ts` | **CREATE** | `badge` signal aggregation |
| `chip.classifier.ts` | **CREATE** | `chip` signal aggregation |
| `alert.classifier.ts` | **CREATE** | `alert` signal aggregation |
| `avatar.classifier.ts` | **CREATE** | `avatar` signal aggregation |
| `image.classifier.ts` | **CREATE** | `image` via media join delegation |
| `icon.classifier.ts` | **CREATE** | `icon` via media join delegation |
| `content.classifier.ts` | **CREATE** | `classifyContentComponents()` orchestrator |
| `component.classifier.ts` | **MODIFY** | Chain all three slices; remove `dataDisplay` stub |
| `extraction.adapter.ts` | **MODIFY** | `toContentClassificationInput()`, update `toComponentClassificationInput()` |
| `index.ts` | **MODIFY** | Export content API and types |
| `component-classification-integration.md` | **MODIFY** | US-018 flow, media join, completed composer |
| `*.spec.ts` + fixtures | **CREATE/MODIFY** | Unit tests per FR-031, FR-032 |

---

## Data Model Changes

**None** (database). New and extended in-memory types in `@ux-validator/component-classifier`:

| Type | Key fields |
|------|------------|
| `ContentComponentType` | `'list' \| 'table' \| 'badge' \| 'chip' \| 'alert' \| 'avatar' \| 'image' \| 'icon'` |
| `ComponentType` | `InteractiveComponentType \| NavigationComponentType \| ContentComponentType` — **17 values complete** |
| `ClassificationMethod` | `'instance_match' \| 'media_join' \| 'heuristic'` |
| `ContentClassificationDataset` | `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedComponents[]`, `classifiedAt` |
| `ContentClassificationInput` | Provenance IDs + `hierarchy` + `variablesComponents` + `media` + optional `layout` |
| `ContentClassificationResult` | Success dataset or `ClassificationError` |
| `ComponentClassificationDataset` | `interactive`, `navigation`, `content` — **no** `dataDisplay` stub |

**Validation rules:**

- `ContentComponentType` limited to eight values (FR-005).
- At most one content `ClassifiedComponent` per `nodeId` per content run (FR-014).
- All classified `nodeId`s MUST exist in `hierarchy.nodes` (FR-018).
- Content slice entries MUST NOT require `formGroupId` (FR-023).
- Content slice MUST NOT duplicate `MediaEntry` fields on `ClassifiedComponent` (FR-021).
- Cross-slice duplicate `nodeId` across slices allowed (OQ-06).

**Migration requirements:** None. **Breaking change (PROPOSED):** US-017 consumers referencing `dataDisplay` stub must migrate to `content` slice when US-018 merges — document in integration doc.

---

## API Design

**No HTTP endpoints** (FR-039).

### Package API

| Function | Input | Output |
|----------|-------|--------|
| `classifyContentComponents(input)` | `ContentClassificationInput` | `ContentClassificationResult` |
| `classifyComponents(input)` | `ComponentClassificationInput` | `ComponentClassificationResult` (completed) |
| `toContentClassificationInput(extraction)` | `extractDesign()` success slice | `ContentClassificationInput` |
| `toComponentClassificationInput(extraction)` | `extractDesign()` success slice | `ComponentClassificationInput` (all three slices) |
| `resolveMediaJoin(entry)` | `MediaEntry` | `image` \| `icon` \| null |
| `resolveContentConflict(signals)` | Per-node signal map | Single `ContentComponentType` or skip |

### Request validation

Same checks as US-016 — reuse `validateClassificationInput()` or shared validator:

| Check | Error |
|-------|-------|
| Missing `hierarchy` or empty nodes | `CLASSIFICATION_HIERARCHY_MISSING` |
| `rootNodeId` ≠ `hierarchy.rootNodeId` | `CLASSIFICATION_ROOT_MISMATCH` |
| `hierarchyRootNodeId` ≠ `hierarchy.rootNodeId` | `CLASSIFICATION_ROOT_MISMATCH` |
| Missing `variablesComponents` | `CLASSIFICATION_VARIABLES_MISSING` |

### Error handling

All failure paths return `{ success: false, error }` — **MUST NOT throw** at package boundary (GR-022, FR-022).

---

## UI / UX Changes

**Not applicable** — library-only (FR-040). Classified content/status components support downstream UX validation and component-level reporting (US-019–US-030).

---

## Security Considerations

| Topic | Approach |
|-------|----------|
| Authentication | N/A — no HTTP surface |
| Authorization | N/A |
| Input validation | Structural validation on required fields (US-007) |
| Sensitive data | Output contains node IDs and component names only — no PAT/tokens, no `imageRef` URLs duplicated from media (NFR-002, GR-032) |
| Secrets management | None in package |
| Security risks | Low — processes already-fetched design JSON and extraction datasets |

---

## Performance Considerations

| Topic | Approach |
|-------|----------|
| Complexity | O(n) hierarchy + O(i) instances + O(m) media entries; layout join O(1) per node via map |
| Caching | None required for MVP |
| Scalability | Stateless pure functions — worker can invoke per job |
| Load expectations | Single frame subtree per validation job |
| Target | &lt; 2s per subtree (NFR-001 — ASSUMPTION) |

---

## Testing Strategy

### Unit Tests (GR-040, FR-031)

| Area | Fixtures / assertions |
|------|----------------------|
| List classification (SC-001) | `list-instances.json`, `heuristic-vertical-list.json` |
| Table classification (SC-002) | `table-instances.json`, `heuristic-grid-table.json` |
| Badge classification (SC-003) | `badge-instances.json`, `badge-vs-chip-conflict.json` |
| Chip classification (SC-004) | `chip-instances.json` |
| Alert classification (SC-005) | `alert-banner-instances.json`, `alert-toast-instances.json` |
| Avatar classification (SC-006) | `avatar-instances.json`, `avatar-vs-image-conflict.json` |
| Image classification (SC-007) | `image-media-entries.json` — `media_join`, no MediaEntry field duplication |
| Icon classification (SC-008) | `icon-media-entries.json` — `media_join` |
| Empty dataset (SC-009) | `no-content-patterns.json` — success, empty array |
| Error paths (US-007) | missing hierarchy, root mismatch — no throw |
| Instance precedence | avatar instance + image MediaEntry → `avatar` only on instance node |
| Media join boundary | assert `ClassifiedComponent` has no `imageRef`, `mediaKind`, dimensions |
| Intra-slice conflict | one `componentType` per `nodeId` in content slice |
| List vs table | `list-vs-table-conflict.json` |
| Subtree scope | classified IDs ⊆ hierarchy node IDs |
| Composer completion (US-006, SC-014) | `mixed-all-slices.json` — interactive + navigation + content populated; no stub |
| Composer fail-fast | content error after interactive+navigation success → structured error |
| Recall gate (SC-010) | `labeled/content-recall.manifest.json` — macro_recall ≥ 0.80 |
| Coverage (SC-011) | ≥80% lines on `content.classifier.ts`, content `classifiers/*`, `media-join.resolver.ts`, `content-conflict.resolver.ts` |

### Integration Tests

- **Pipeline smoke (PROPOSED):** `extractDesign(fixture)` → `classifyContentComponents(toContentClassificationInput(...))` — verifies FR-028 end-to-end including `MediaDataset` join.
- **Composer smoke:** `extractDesign(fixture)` → `classifyComponents(toComponentClassificationInput(...))` — all three slices; 17-type taxonomy complete.
- **Media boundary smoke:** verify classifier does not import `extractMedia` or `figma-media.mapper` — only `MediaEntry` types.
- **No `apps/api` integration tests** (FR-040).

### End-to-End Tests

**Not applicable** — no UI or HTTP.

### Acceptance Tests

Map directly to spec acceptance scenarios US-001–US-007 via fixture assertions in unit tests (GR-043).

### Regression Tests

Add labeled manifest entries when heuristics change; recall spec fails if macro_recall drops below 0.80.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| US-016/017 not merged before US-018 starts | HIGH | Block US-018 on US-016 + US-017 completion; shared types, composer, and utils must exist |
| Media join misclassifies decorative vectors as icons | MEDIUM | Rely on US-014 `mediaKind`; labeled recall manifest; instance precedence |
| Avatar vs image overlap on same node | MEDIUM | Instance pass before media pass; dedicated conflict fixture |
| Badge vs chip naming ambiguity | MEDIUM | OQ-01 decision table; skip ambiguous nodes; labeled fixtures |
| List vs table structural similarity | MEDIUM | OQ-02 header-row signal; instance match priority |
| `dataDisplay` → `content` rename breaks US-017 consumers | LOW | Document breaking change; US-017 stub was never production-complete |
| Empty MediaDataset yields zero image/icon without error | LOW | Document expected behavior; adapter always passes media from extractDesign |
| Recall gate skewed by sparse categories | LOW | Exclude zero-label categories from macro mean; per-category breakdown |
| Cross-slice nodeId overlap confuses downstream rules | LOW | Document OQ-06; rule engine filters by slice + componentType domain |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| **US-010** | COMPLETE | `DesignHierarchy`, subtree scope |
| **US-013** | COMPLETE | Optional `LayoutDataset` for list/table heuristics |
| **US-014** | COMPLETE | `MediaDataset`, `MediaEntry`, `MediaKind` for image/icon join |
| **US-015** | COMPLETE | `VariablesComponentsDataset`, instance/definition entries |
| **US-016** | NOT COMPLETE | **Required** — package scaffold, shared types, composer stub |
| **US-017** | NOT COMPLETE | **Required** — navigation slice, composer extension, `dataDisplay` stub |
| `packages/design-extractor` | COMPLETE | Type imports, `extractDesign()` in tests |
| US-019–US-030 | NOT COMPLETE | Downstream rule consumers |
| US-035 | NOT COMPLETE | Orchestration — contract doc extension only |
| US-042 | NOT COMPLETE | Storage — out of scope |

### External

| Dependency | Usage |
|------------|-------|
| Jest, ts-jest, TypeScript | Test/build — same as US-016 |
| No new third-party runtime libraries | **PROPOSED** — pure TypeScript heuristics |

### Infrastructure

None.

---

## Implementation Phases

### Phase 1: Types & Package Extension Scaffold

- Extend `classified-component.types.ts` with `ContentComponentType`, complete `ComponentType` union, `media_join` method (FR-003–FR-005)
- Create `content-classification.types.ts` (FR-002)
- Modify `component-classification.types.ts` — `content` slice replaces `dataDisplay` (OQ-05)
- Export from `index.ts`
- **Gate:** US-016 and US-017 merged and building

### Phase 2: User Story 4 — Input Validation & Adapter (P1)

- `toContentClassificationInput()` in `extraction.adapter.ts` — includes `media` from extraction
- Update `toComponentClassificationInput()` with `content` input
- Input validation in `content.classifier.ts` (reuse US-016 validation)
- Unit tests for validation and adapter (US-004, US-007)

### Phase 3: User Story 1 — List & Table Classification (P1)

- Extend naming-pattern and layout-structure resolvers with list/table families
- `list.classifier.ts`, `table.classifier.ts`
- `content-conflict.resolver.ts` — list vs table disambiguation (OQ-02)
- Instance + heuristic fixtures (US-001)

### Phase 4: User Story 2 — Status Component Classification (P1)

- `badge.classifier.ts`, `chip.classifier.ts`, `alert.classifier.ts`, `avatar.classifier.ts`
- Badge vs chip conflict rules (OQ-01)
- Alert banner + toast fixtures (OQ-04)
- Status fixtures + conflict fixtures (US-002)

### Phase 5: User Story 3 — Image & Icon Media Join (P1)

- `media-join.resolver.ts` — MediaKind mapping; no re-extraction (FR-020)
- `image.classifier.ts`, `icon.classifier.ts`
- Avatar vs image precedence in orchestrator pipeline order
- Media join fixtures; assert no MediaEntry field duplication (US-003)

### Phase 6: User Story 5 — Empty Success (P1)

- `no-content-patterns.json` explicit empty-path tests (SC-009)
- Empty `MediaDataset` path — success, zero image/icon (US-003 AC4)

### Phase 7: User Story 6 — Composer Completion (P1)

- Extend `component.classifier.ts` — chain all three slices; fail-fast; remove `dataDisplay` stub
- `mixed-all-slices.json` composer tests (US-006, SC-014)
- `component.classifier.spec.ts` updates

### Phase 8: Docs, Recall Gate & Pipeline Smoke

- Extend `component-classification-integration.md` (FR-027)
- Labeled manifest + recall aggregation test (SC-010, OQ-03)
- Coverage verification ≥80% on content module (SC-011)
- Pipeline smoke: `extractDesign` → `classifyContentComponents` and completed `classifyComponents`

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/component-classification-content/spec.md` |
| US-016 spec | `specs/component-classification-interactive/spec.md` |
| US-016 plan | `specs/component-classification-interactive/plan.md` |
| US-017 spec | `specs/component-classification-navigation/spec.md` |
| US-017 plan | `specs/component-classification-navigation/plan.md` |
| Constitution | `.specify/memory/constitution.md` |
| Module boundaries | `docs/architecture/implementation-guidelines.md` |
| Extraction integration contract | `docs/architecture/design-extraction-integration.md` |
| Validation entry workflow | `docs/product/validation-entry-workflow.md` |
| Media types | `packages/design-extractor/src/types/media.types.ts` |
| Media mapper | `packages/design-extractor/src/mappers/figma-media.mapper.ts` |
| Design extractor types | `packages/design-extractor/src/types/variables-components.types.ts`, `layout.types.ts`, `hierarchy.types.ts` |
| Design extractor composer | `packages/design-extractor/src/extractors/design.extractor.ts` |
| Monorepo root | `package.json` |
| Repository glob | `packages/component-classifier/` — not present (US-016/017 planned) |

---

## Planning Assumptions

- **PA-001**: US-010 through US-015 are merged and green — **CONFIRMED** (CF-001).
- **PA-002**: US-016 and US-017 are merged before US-018 implementation starts — **REQUIRED** (spec Dependencies; CF-006, CF-007).
- **PA-003**: US-016/017 shared utils (`subtree-scope`, `definition-lookup`, `hierarchy-lookup`, `instance-definition.resolver`, error codes) are reusable without breaking prior slice tests — **PROPOSED**.
- **PA-004**: Regex heuristic tables in this plan are starting points; tuned during fixture labeling without spec change — **PROPOSED**.
- **PA-005**: `layout` join is optional enrichment; `media` is required on input adapter path from `extractDesign()` but empty entries array is valid — **PROPOSED** (aligns A-003, A-005).
- **PA-006**: Recall gate uses macro-averaged per-category recall per US-016 OQ-05 — **PROPOSED** (FR-033, SC-010).
- **PA-007**: Composer slice key is `content`, not `dataDisplay` — **PROPOSED** (OQ-05, A-006).
- **PA-008**: Cross-slice `nodeId` overlap is allowed; rule engine responsibility to disambiguate by slice domain (OQ-06) — **PROPOSED**.
- **PA-009**: `emoji` MediaKind is excluded from image classification in MVP — **PROPOSED** (not in FR-012/FR-013 text).
- **PA-010**: `packages/component-classifier` does not yet exist — US-016 creates it; US-017 extends; US-018 completes — **CONFIRMED** (glob search).

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-01 | Deterministic badge vs chip heuristic rules | **Resolved in plan** — naming + structure signals (§9) |
| OQ-02 | Deterministic list vs table rules for repeated-child containers | **Resolved in plan** — vertical repetition vs header/grid (§10) |
| OQ-03 | Fixture set composition and ground-truth labeling | **Resolved in plan** — `labeled/content-recall.manifest.json` + README (§17) |
| OQ-04 | Alert includes inline validation and toast containers | **Resolved in plan** — both when signals match (§11) |
| OQ-05 | Composer slice key `dataDisplay` vs `content` | **Resolved in plan** — `content` slice (§15, PA-007) |
| OQ-06 | Cross-slice `nodeId` overlap policy | **Resolved in plan** — allowed; independent slices (§13, PA-008) |
| OQ-07 | Classify `emoji` MediaKind as `image` | **PROPOSED defer** — skip in MVP (§6, PA-009); stakeholder may extend post-MVP |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
| -------------- | ---------------------- | -------- | ------ |
| FR-001 | Extend `packages/component-classifier` | implementation-guidelines.md | Planned |
| FR-002 | `classifyContentComponents()` in `content.classifier.ts` | spec FR-002 | Planned |
| FR-003 | Export content types from `index.ts` | spec entities | Planned |
| FR-004 | Complete `ComponentType` union with US-018 values | classified-component.types.ts | Planned |
| FR-005 | `ContentComponentType` — 8 values only | spec FR-005 | Planned |
| FR-006 | `list.classifier.ts` | US-001 | Planned |
| FR-007 | `table.classifier.ts` | US-001 | Planned |
| FR-008 | `badge.classifier.ts` | US-002 | Planned |
| FR-009 | `chip.classifier.ts` | US-002 | Planned |
| FR-010 | `alert.classifier.ts` | US-002 | Planned |
| FR-011 | `avatar.classifier.ts` | US-002 | Planned |
| FR-012 | `image.classifier.ts` + `media-join.resolver.ts` | US-014 MediaEntry | Planned |
| FR-013 | `icon.classifier.ts` + `media-join.resolver.ts` | US-014 MediaEntry | Planned |
| FR-014 | `content-conflict.resolver.ts` | spec FR-014 | Planned |
| FR-015 | Deterministic regex + instance + layout + media join only | A-001 | Planned |
| FR-016 | Extended `instance-definition.resolver.ts` | US-015 types | Planned |
| FR-017 | Layout join for list/table heuristics | layout.types.ts | Planned |
| FR-018 | `subtree-scope.ts` reuse + hierarchy filter | validation-entry-workflow | Planned |
| FR-019 | Empty array success path | content.classifier.ts | Planned |
| FR-020 | No media extraction; no extractMedia import | design-extraction-integration.md | Planned |
| FR-021 | No MediaEntry fields on ClassifiedComponent | media-join.resolver.ts | Planned |
| FR-022 | Result discriminated union, no throw | GR-022 | Planned |
| FR-023 | `ClassifiedComponent` without required `formGroupId` | spec FR-023 | Planned |
| FR-024 | `component.classifier.ts` — full three-slice chain | US-006 | Planned |
| FR-025 | Namespaced `interactive`, `navigation`, `content` | component-classification.types.ts | Planned |
| FR-026 | Fail-fast composer semantics | component.classifier.ts | Planned |
| FR-027 | Extend `component-classification-integration.md` | US-016/017 plan | Planned |
| FR-028 | `toContentClassificationInput()` + pipeline smoke | extractDesign() | Planned |
| FR-029 | Import from `@ux-validator/design-extractor` + US-016/017 types | GR-004 | Planned |
| FR-030 | Document US-019–US-030 handoff in integration doc | FR-030 | Planned |
| FR-031 | Unit tests per classifier/resolver | test/*.spec.ts | Planned |
| FR-032 | Fixture JSON, no live Figma | test/fixtures/ | Planned |
| FR-033 | Macro-recall ≥ 0.80 on labeled set | §17 formula | Planned |
| FR-034 | No button/input/form classifiers | scope boundary | N/A |
| FR-035 | No nav/container classifiers | scope boundary | N/A |
| FR-036 | No rule evaluation | out of scope | N/A |
| FR-037 | No worker | out of scope | N/A |
| FR-038 | No storage | out of scope | N/A |
| FR-039 | No HTTP endpoints | out of scope | N/A |
| FR-040 | No apps/api or apps/web changes | out of scope | N/A |
| NFR-001 | O(n) pipeline; perf not gated in CI | ASSUMPTION | Planned |
| NFR-002 | No secrets in package | GR-032 | Planned |
| NFR-003 | Empty = success | FR-019 | Planned |
| NFR-004 | Deterministic pure functions | no randomness | Planned |
| SC-001 | List fixture tests | list fixtures | Planned |
| SC-002 | Table fixture tests | table fixtures | Planned |
| SC-003 | Badge fixture tests | badge fixtures | Planned |
| SC-004 | Chip fixture tests | chip fixtures | Planned |
| SC-005 | Alert fixture tests | alert fixtures | Planned |
| SC-006 | Avatar fixture tests | avatar fixtures | Planned |
| SC-007 | Image media-join tests | image-media-entries.json | Planned |
| SC-008 | Icon media-join tests | icon-media-entries.json | Planned |
| SC-009 | Empty fixture test | no-content-patterns.json | Planned |
| SC-010 | Macro-recall gate | §17 formula | Planned |
| SC-011 | ≥80% line coverage | jest collectCoverageFrom | Planned |
| SC-012 | One-way import, no circular dep | package.json deps | Planned |
| SC-013 | Callable without worker | library API | Planned |
| SC-014 | Composer three-slice completion | mixed-all-slices.json | Planned |

## Cross-Story Dependency Diagram

```text
US-008/009 (job + nodeId)
        │
        ▼
figma-connector (fetchFigmaFileNodes)
        │
        ▼
US-010..US-015 extractDesign() ──► DesignExtractionResult
        │                              (hierarchy, layout, media, variablesComponents, …)
        │
        ├─► US-014 MediaEntry ──────────────┐
        │                                  │ join by nodeId (no re-extract)
        ▼                                  ▼
US-016 classifyInteractiveComponents() ──► interactive slice (button, input_field, form)
        │
        ▼
US-017 classifyNavigationComponents() ──► navigation slice (nav_bar, menu, card, dialog, modal, tab)
        │
        ▼
US-018 classifyContentComponents() ──► content slice (list, table, badge, chip, alert, avatar, image, icon)
        │
        ├──► classifyComponents() composer — EPIC-04 complete (17 types)
        ├──► US-019–US-030 (content/status UX rules)
        └──► US-035 worker (component_classification stage — future)
```
