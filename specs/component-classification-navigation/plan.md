# Implementation Plan: Classify Navigation and Container Components

**Branch**: `017-component-classification-navigation` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/component-classification-navigation/spec.md`

**Prerequisites**: US-010 through US-015 **COMPLETE** — `packages/design-extractor` with `extractDesign()` returning `DesignHierarchy`, `LayoutDataset`, and `VariablesComponentsDataset`. **US-016 REQUIRED** — `@ux-validator/component-classifier` with `classifyInteractiveComponents()`, shared `ClassifiedComponent`, `ClassificationError`, and `classifyComponents()` composer stub (`specs/component-classification-interactive/`).

## Summary

Extend **`packages/component-classifier`** (established by US-016) with the **navigation/container slice**: deterministic classification of `nav_bar`, `menu`, `card`, `dialog`, `modal`, and `tab` from `extractDesign()` output via `classifyNavigationComponents(input)`. The package consumes `@ux-validator/design-extractor` and US-016 classifier types only (no extraction re-implementation), returns a discriminated union result that **never throws**, and treats empty classification as success. Extend **`classifyComponents()`** to chain US-016 interactive + US-017 navigation slices with US-018 `dataDisplay` remaining stubbed. Extend **`docs/architecture/component-classification-integration.md`** with US-017 stage flow and composer merge semantics. No worker, HTTP API, storage, or `apps/*` changes — library-only scope.

**US-017 vs upstream / downstream boundary:**

| Story | Scope | US-017 action |
|-------|-------|---------------|
| US-010–US-015 | Design extraction | **Depends on** — `DesignHierarchy`, `VariablesComponentsDataset`; optional `LayoutDataset` join |
| US-016 | Interactive classification | **Required upstream** — shared package, `ClassifiedComponent`, composer stub |
| US-017 | Navigation/container types | **Net-new work** — navigation classifiers + composer extension |
| US-018 | Data display/media types | **Sibling** — `dataDisplay` slice remains stubbed |
| US-026 | Navigation UX rules | **Downstream consumer** of navigation-slice `ClassifiedComponent` |
| US-035 | Async worker | **Integration boundary** — contract extended in architecture doc, not implemented |
| US-042 | Ephemeral storage | **Out of scope** |

**Technical approach:**

- **Extend `packages/component-classifier`:** Add navigation types, six type-specific classifiers, `navigation.classifier.ts` orchestrator, layout-structure resolver, labeled recall fixtures.
- **Primary API:** `classifyNavigationComponents(input)` → `NavigationClassificationResult`.
- **Classification pipeline (deterministic):** (1) validate input + subtree scope → (2) instance-definition match pass → (3) naming + auto-layout heuristic pass → (4) intra-slice conflict resolution (one `NavigationComponentType` per `nodeId`) → (5) return dataset.
- **High-signal signals:** `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId`; definition `name` / `key`; instance `name`; optional `LayoutEntry.autoLayout` for horizontal nav/tab rows and overlay sizing heuristics.
- **Empty success:** `{ success: true, dataset: { classifiedComponents: [], ...metadata } }`.
- **Composer:** `classifyComponents()` invokes `classifyInteractiveComponents()` then `classifyNavigationComponents()`; fail-fast on either error; US-018 stub unchanged.
- **Integration doc:** **Extend** `docs/architecture/component-classification-integration.md` (created by US-016).

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED** (`package.json` engines, `design-extractor` / US-016 plan pattern)

**Primary Dependencies**: `@ux-validator/design-extractor` (types + `extractDesign()` output shapes), `@ux-validator/component-classifier` US-016 shared types (`ClassifiedComponent`, `ClassificationError`, lookup utils) — **CONFIRMED** (spec FR-023, FR-024; US-016 plan)

**Storage**: None — in-memory dataset; US-042 deferred — **CONFIRMED**

**Testing**: Jest unit tests with fixture JSON — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package — **CONFIRMED**

**Project Type**: Monorepo — **extend** existing `packages/component-classifier` — **CONFIRMED** (implementation-guidelines.md; spec FR-001)

**Performance Goals**: Navigation classification &lt; 2 seconds per frame subtree — **ASSUMPTION** (NFR-001)

**Constraints**: Deterministic heuristics only (no ML/AI); no `apps/api` or `apps/web` changes (FR-035); no circular deps with `design-extractor` (GR-004); scope limited to frame subtree (`rootNodeId` / `hierarchyRootNodeId`); at most one navigation type per `nodeId` within navigation slice (FR-012)

**Scale/Scope**: ~12–18 new/modified source files in existing package; zero DB migrations; zero UI; architecture doc extension

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Classification in `component-classifier` | No UI |
| Single responsibility | GR-002 | **Pass** (planned) | Classifier owns type assignment only; no rules | FR-031 |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse US-016 utils, resolvers, error codes; import extraction types | FR-023, FR-024 |
| No circular deps | GR-004 | **Pass** (planned) | `component-classifier` → `design-extractor` one-way | CF-005 |
| Meaningful errors | GR-012 | **Pass** (planned) | Reuse `ClassificationError` from US-016 | FR-018, US-006 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests ≥80% line coverage on navigation module | FR-026, SC-009 |
| No secrets in output | GR-032 | **Pass** (planned) | No token handling | NFR-002 |
| Anti-hallucination | GR-093 | **Pass** | US-010–US-016 dependency explicit | Evidence section |
| Evidence traceability | GR-094 | **Pass** | Requirement coverage matrix | — |
| Documentation on behavior change | GR-073 | **Pass** (planned) | Extend integration contract doc | FR-022 |

**Post-design re-check:** No violations. GR-010–GR-014, GR-020–GR-021, GR-041–GR-042 not applicable (library-only, no HTTP/UI).

---

## Project Structure

### Documentation (this feature)

```text
specs/component-classification-navigation/
├── spec.md
├── plan.md              # This file
└── tasks.md             # Phase 2 — NOT created by this command
```

### Source Code — extends US-016 package (PROPOSED)

```text
packages/component-classifier/
├── src/
│   ├── types/
│   │   ├── classified-component.types.ts         # MODIFY — add NavigationComponentType, extend ComponentType union
│   │   ├── navigation-classification.types.ts      # NEW — Input, Dataset, Result union
│   │   └── component-classification.types.ts       # MODIFY — ComponentClassificationDataset.navigation slice
│   ├── resolvers/
│   │   ├── naming-pattern.resolver.ts              # MODIFY — add navigation/container regex families (or split navigation-naming.resolver.ts)
│   │   ├── layout-structure.resolver.ts            # NEW — auto-layout + overlay sizing signals
│   │   └── navigation-conflict.resolver.ts         # NEW — intra-slice conflict resolution (one type per nodeId)
│   ├── classifiers/
│   │   ├── nav-bar.classifier.ts                   # NEW — nav_bar signals
│   │   ├── menu.classifier.ts                      # NEW — menu signals
│   │   ├── card.classifier.ts                      # NEW — card signals
│   │   ├── dialog.classifier.ts                    # NEW — dialog signals
│   │   ├── modal.classifier.ts                     # NEW — modal signals
│   │   ├── tab.classifier.ts                       # NEW — tab signals
│   │   └── component.classifier.ts                 # MODIFY — chain US-016 + US-017; US-018 stub
│   ├── adapters/
│   │   └── extraction.adapter.ts                   # MODIFY — add toNavigationClassificationInput()
│   ├── navigation.classifier.ts                    # NEW — classifyNavigationComponents() orchestrator
│   └── index.ts                                    # MODIFY — export navigation API + types
└── test/
    ├── navigation.classifier.spec.ts
    ├── nav-bar.classifier.spec.ts
    ├── menu.classifier.spec.ts
    ├── card.classifier.spec.ts
    ├── dialog.classifier.spec.ts
    ├── modal.classifier.spec.ts
    ├── tab.classifier.spec.ts
    ├── layout-structure.resolver.spec.ts
    ├── navigation-conflict.resolver.spec.ts
    ├── component.classifier.spec.ts                # MODIFY — composer merge tests
    └── fixtures/
        ├── nav-bar-instances.json
        ├── heuristic-named-navbar.json
        ├── menu-dropdown-instances.json
        ├── inline-menu-links.json
        ├── card-instances.json
        ├── dialog-instances.json
        ├── modal-overlay-instances.json
        ├── tab-group-instances.json
        ├── tab-vs-navbar-conflict.json
        ├── dialog-vs-modal-conflict.json
        ├── no-navigation-patterns.json             # empty success
        ├── mixed-interactive-navigation.json       # composer fixture
        ├── invalid-missing-hierarchy.json            # reuse US-016 error fixtures
        ├── root-node-id-mismatch.json
        └── labeled/
            ├── navigation-recall.manifest.json     # ground-truth labels per fixture
            └── README.md                           # labeling conventions

docs/architecture/component-classification-integration.md   # MODIFY — US-017 stage flow (created by US-016)
```

**Structure decision:** US-017 extends the US-016 package per `implementation-guidelines.md` module boundary — no new package. Reuses `subtree-scope.ts`, `definition-lookup.ts`, `hierarchy-lookup.ts`, `instance-definition.resolver.ts`, and `classification-error.codes.ts` from US-016 without modification unless shared resolver signature extension is required for navigation pattern families.

**Root monorepo touch:** **None required** — package already wired by US-016 (US-016 plan Phase 1).

No changes to `apps/api` or `apps/web` (FR-035).

---

## Complexity Tracking

No constitution violations. Extending existing classifier package is mandated by architecture boundary (CF-005, CF-006) — not avoidable complexity.

---

## Technical Approach

### Confirmed architecture (from US-010–US-016)

- `extractDesign(input)` returns `{ hierarchy, typography, colors, layout, media, variablesComponents }` on success (`packages/design-extractor/src/extractors/design.extractor.ts`).
- `ComponentInstanceEntry` and `ComponentDefinitionEntry` exist in `@ux-validator/design-extractor` (`variables-components.types.ts`).
- `LayoutEntry.autoLayout` available for optional structural joins (`layout.types.ts`).
- US-016 establishes `@ux-validator/component-classifier` with discriminated union results, never throw at boundary (GR-022), `classifyComponents()` stub with `interactive` slice only.
- Pipeline stage `component_classification` follows `design_extraction` (`implementation-guidelines.md`).
- Cross-slice `nodeId` overlap between `interactive` and `navigation` slices is **allowed** — slices are independent domains (spec OQ-05).

### Integration documentation decision

**Decision: Extend `docs/architecture/component-classification-integration.md`** (created by US-016).

| Section to add | Content |
|----------------|---------|
| US-017 stage flow | `classifyNavigationComponents()` after interactive slice in composer |
| Input mapping | `NavigationClassificationInput` fields; `toNavigationClassificationInput()` adapter |
| Layout join | Optional `LayoutDataset` by `nodeId` for auto-layout heuristics |
| Empty-dataset behavior | Success with `classifiedComponents: []` |
| Composer merge | Namespaced `navigation` slice; fail-fast; US-018 `dataDisplay` stub |
| Downstream handoff | US-026 navigation rules filter by `componentType: nav_bar \| menu \| card \| dialog \| modal \| tab` |

### Proposed architecture

**1. Navigation classification input**

```typescript
import type {
  DesignHierarchy,
  VariablesComponentsDataset,
  LayoutDataset,
} from '@ux-validator/design-extractor';

interface NavigationClassificationInput {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: DesignHierarchy;
  variablesComponents: VariablesComponentsDataset;
  /** Optional — join by nodeId for auto-layout / overlay structural heuristics (A-004). */
  layout?: LayoutDataset;
}
```

Adapter helper (**PROPOSED** — extends US-016 `extraction.adapter.ts`):

```typescript
function toNavigationClassificationInput(
  extraction: DesignExtractionSuccess,
): NavigationClassificationInput;
```

**2. Extended type model (FR-003–FR-005)**

```typescript
type NavigationComponentType =
  | 'nav_bar'
  | 'menu'
  | 'card'
  | 'dialog'
  | 'modal'
  | 'tab';

/** Unified taxonomy across EPIC-04 slices — US-016 + US-017 + US-018 reserved stub */
type ComponentType =
  | InteractiveComponentType   // button | input_field | form
  | NavigationComponentType
  | DataDisplayComponentType;  // US-018 reserved stub — not implemented in US-017

interface ClassifiedComponent {
  nodeId: string;
  componentType: ComponentType;  // navigation slice uses NavigationComponentType values
  name?: string;
  parentNodeId?: string | null;
  componentId?: string;
  classificationMethod: 'instance_match' | 'heuristic';
  formGroupId?: string;          // interactive slice only — omitted on navigation entries (FR-019)
}
```

**3. Result contract (discriminated union — never throw)**

```typescript
type NavigationClassificationResult =
  | { success: true; dataset: NavigationClassificationDataset }
  | { success: false; error: ClassificationError };

interface NavigationClassificationDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  classifiedComponents: ClassifiedComponent[];
  classifiedAt: string;
}
```

Reuses US-016 error codes — no new codes required unless navigation-specific validation emerges:

| Code | Condition |
|------|-----------|
| `CLASSIFICATION_HIERARCHY_MISSING` | `hierarchy` null/undefined or empty `nodes` |
| `CLASSIFICATION_ROOT_MISMATCH` | `rootNodeId` or `hierarchyRootNodeId` ≠ `hierarchy.rootNodeId` |
| `CLASSIFICATION_VARIABLES_MISSING` | `variablesComponents` null/undefined |

**4. Classification pipeline**

```text
classifyNavigationComponents(input)
  │
  ├─ 1. validateInput(input) → error union or continue (reuse US-016 validation pattern)
  │
  ├─ 2. buildLookups(hierarchy, variablesComponents, layout?)
  │       → definitionByComponentId, nodeById, layoutByNodeId
  │
  ├─ 3. instanceMatchPass(instances, definitions)
  │       → Map<nodeId, { componentType: NavigationComponentType, classificationMethod: 'instance_match' }>
  │       → per-type classifiers delegate to extended instance-definition resolver
  │
  ├─ 4. heuristicPass(hierarchy.nodes not in step 3)
  │       → naming-pattern resolver (navigation families)
  │       → layout-structure.resolver (auto-layout rows, overlay sizing)
  │       → Map<nodeId, { componentType, classificationMethod: 'heuristic' }>
  │
  ├─ 5. navigationConflictResolver(step 3 + step 4)
  │       → instance_match wins over heuristic
  │       → exactly one NavigationComponentType per nodeId (FR-012)
  │
  └─ 6. return { success: true, dataset: { classifiedComponents, classifiedAt } }
```

**5. Instance-definition match (high-signal — FR-014)**

Extend `instance-definition.resolver.ts` (or navigation-specific wrapper) with pattern families per type. Join `ComponentInstanceEntry.componentId` → `ComponentDefinitionEntry`. Masters outside subtree referenced by `componentId` only — **CONFIRMED** by `design-extraction-integration.md` US-015 handoff.

| Signal | `nav_bar` | `menu` | `card` | `dialog` | `modal` | `tab` |
|--------|-----------|--------|--------|----------|---------|-------|
| Definition `name` / `key` | `/\b(nav[\s-]?bar|navbar|navigation|header|topbar|app[\s-]?bar)\b/i` | `/\b(menu|dropdown|popover|context[\s-]?menu|nav[\s-]?menu|submenu)\b/i` | `/\b(card|tile|panel|content[\s-]?card)\b/i` | `/\b(dialog|alert[\s-]?dialog|sheet|drawer|prompt|confirmation)\b/i` | `/\b(modal|overlay|lightbox|popup|fullscreen)\b/i` | `/\b(tab|tabs|tab[\s-]?bar|tab[\s-]?group|tab[\s-]?list)\b/i` |
| Instance `name` | fallback | fallback | fallback | fallback | fallback | fallback |

**6. Naming heuristic fallback**

For `HierarchyNode` (`FRAME` | `GROUP`) and unmatched `INSTANCE` nodes — apply same regex families to `node.name`. Hidden/invisible layers included if present in hierarchy JSON (spec edge case). **Menu scope (OQ-04 — DECISION):** classify both dropdown/popover containers and inline navigation link groups when naming/instance signals match menu patterns.

**7. Layout structural heuristics (FR-015 — PROPOSED)**

`layout-structure.resolver.ts` joins `LayoutEntry` by `nodeId`:

| Signal | Contributes to |
|--------|----------------|
| `autoLayout.layoutMode === 'HORIZONTAL'` + ≥3 direct children with similar widths | `nav_bar` or `tab` (disambiguate via naming — see §8) |
| `autoLayout.layoutMode === 'VERTICAL'` + ≥3 text-like or instance children | `menu` |
| Node `width`/`height` ≥ 80% of parent frame area (from layout join) | `modal` heuristic boost |
| Node `width`/`height` &lt; 80% of parent, centered offset | `dialog` heuristic boost |

Layout signals are **secondary** — never override `instance_match`.

**8. Dialog vs modal distinction (OQ-01 — DECISION)**

| Priority | Rule |
|----------|------|
| 1 | Instance definition name/key match — type follows matched pattern |
| 2 | Name heuristic — `modal`/`overlay`/`lightbox`/`popup` → `modal`; `dialog`/`sheet`/`drawer`/`prompt` → `dialog` |
| 3 | Layout heuristic — ≥80% parent coverage → `modal`; &lt;80% centered overlay → `dialog` |
| 4 | If both dialog and modal name patterns match same token (e.g. "Modal Dialog"), prefer `modal` when overlay sizing signal present; else `dialog` |
| 5 | If still ambiguous — skip heuristic classification for that node (no guess) |

**9. Tab vs nav_bar conflict (OQ-02 — DECISION)**

| Priority | Rule |
|----------|------|
| 1 | Instance definition match wins |
| 2 | Name match — tab-specific patterns (`tab`, `tabs`, `tab-bar`) → `tab`; nav-specific (`navbar`, `header`, `topbar`) → `nav_bar` |
| 3 | Child structure — direct children with active/inactive naming variants (`active`, `selected`, `inactive`, `default`) → `tab` |
| 4 | Horizontal auto-layout row at shallow depth without tab signals → `nav_bar` |
| 5 | If still ambiguous — skip heuristic classification |

**10. Intra-slice conflict resolution (FR-012)**

| Priority | Rule |
|----------|------|
| 1 | `instance_match` over `heuristic` |
| 2 | Among instance matches for same `nodeId` — impossible if resolver returns single type; guard defensively |
| 3 | Among heuristics — use type-priority table: `modal` &gt; `dialog` (overlay sizing), `tab` &gt; `nav_bar` (child structure), else first matching exclusive pattern |
| 4 | Never emit two `ClassifiedComponent` records for same `nodeId` in navigation slice |
| 5 | Cross-slice: node MAY appear in both `interactive` and `navigation` datasets with different `componentType` values (OQ-05) |

**11. Empty dataset handling (FR-017, NFR-003)**

Zero matches after passes 3–5 → success with empty `classifiedComponents` and provenance metadata.

**12. `classifyComponents()` composer extension (FR-020–FR-021)**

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

  return {
    success: true,
    dataset: {
      interactive: interactive.dataset,
      navigation: navigation.dataset,
      dataDisplay: emptyDataDisplayStub(), // US-018 — not implemented
    },
  };
}
```

Fail-fast: navigation error after interactive success returns error — no partial success (spec US-005 AC2). Both succeed with empty arrays → overall success (US-005 AC3).

**13. US-035 integration (document only — FR-022)**

Extend `component-classification-integration.md`:

```text
1. design_extraction → extractDesign() success
2. toComponentClassificationInput(extraction)
3. classifyComponents(input)
     ├─ classifyInteractiveComponents() → interactive slice
     ├─ classifyNavigationComponents() → navigation slice
     └─ dataDisplay stub (US-018)
4. Pass ComponentClassificationDataset to rule_validation (US-026, …) / ephemeral store (US-042)
```

**14. Recall gate formula (OQ-03 — DECISION; aligns with US-016 OQ-05 / SC-008)**

**Adopt macro-averaged per-category recall on labeled fixtures** as the SC-008 / FR-028 gate metric.

| Category | Unit of evaluation | True positive definition |
|----------|-------------------|-------------------------|
| `nav_bar` | Labeled `nodeId` expected as `nav_bar` | Classified `componentType === 'nav_bar'` |
| `menu` | Labeled `nodeId` expected as `menu` | Classified `componentType === 'menu'` |
| `card` | Labeled `nodeId` expected as `card` | Classified `componentType === 'card'` |
| `dialog` | Labeled `nodeId` expected as `dialog` | Classified `componentType === 'dialog'` |
| `modal` | Labeled `nodeId` expected as `modal` | Classified `componentType === 'modal'` |
| `tab` | Labeled `nodeId` expected as `tab` | Classified `componentType === 'tab'` |

**Formula:**

```text
recall_category = TP_category / |labeled_expected_category|
macro_recall = mean(recall_nav_bar, recall_menu, recall_card, recall_dialog, recall_modal, recall_tab)
PASS when macro_recall ≥ 0.80
```

Categories with zero labeled expected nodes in the fixture set are **excluded** from the mean (not counted as 0) — document in `labeled/README.md`.

**Labeled fixture manifest (`navigation-recall.manifest.json`):**

```json
{
  "fixtures": [
    {
      "file": "nav-bar-instances.json",
      "expected": {
        "nav_bar": ["301:10"],
        "menu": [],
        "card": [],
        "dialog": [],
        "modal": [],
        "tab": []
      }
    }
  ]
}
```

Dedicated recall aggregation spec across all `labeled/` fixtures.

---

## Architecture Impact

| Area | Impact |
|------|--------|
| Frontend (`apps/web`) | **None** — FR-035 |
| Backend (`apps/api`) | **None** — FR-035 |
| Database | **None** |
| Infrastructure | **None** |
| `packages/design-extractor` | **None** — consumer only |
| `packages/component-classifier` | **EXTEND** — US-017 navigation slice + composer |
| `docs/architecture/` | **MODIFY** `component-classification-integration.md` |
| Root `package.json` | **None** — wired by US-016 |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `navigation-classification.types.ts` | **CREATE** | `NavigationClassificationInput`, `NavigationClassificationDataset`, `NavigationClassificationResult` |
| `classified-component.types.ts` | **MODIFY** | `NavigationComponentType`, extend `ComponentType` union |
| `component-classification.types.ts` | **MODIFY** | `ComponentClassificationDataset.navigation`, input shape |
| `layout-structure.resolver.ts` | **CREATE** | Auto-layout row, overlay sizing signals |
| `naming-pattern.resolver.ts` | **MODIFY** | Navigation/container regex families |
| `navigation-conflict.resolver.ts` | **CREATE** | Intra-slice merge; one type per `nodeId` |
| `nav-bar.classifier.ts` | **CREATE** | `nav_bar` signal aggregation |
| `menu.classifier.ts` | **CREATE** | `menu` signal aggregation |
| `card.classifier.ts` | **CREATE** | `card` signal aggregation |
| `dialog.classifier.ts` | **CREATE** | `dialog` signal aggregation |
| `modal.classifier.ts` | **CREATE** | `modal` signal aggregation |
| `tab.classifier.ts` | **CREATE** | `tab` signal aggregation |
| `navigation.classifier.ts` | **CREATE** | `classifyNavigationComponents()` orchestrator |
| `component.classifier.ts` | **MODIFY** | Chain interactive + navigation; US-018 stub |
| `extraction.adapter.ts` | **MODIFY** | `toNavigationClassificationInput()`, `toComponentClassificationInput()` |
| `index.ts` | **MODIFY** | Export navigation API and types |
| `component-classification-integration.md` | **MODIFY** | US-017 flow, composer merge, US-026 handoff |
| `*.spec.ts` + fixtures | **CREATE/MODIFY** | Unit tests per FR-026, FR-027 |

---

## Data Model Changes

**None** (database). New and extended in-memory types in `@ux-validator/component-classifier`:

| Type | Key fields |
|------|------------|
| `NavigationComponentType` | `'nav_bar' \| 'menu' \| 'card' \| 'dialog' \| 'modal' \| 'tab'` |
| `ComponentType` | `InteractiveComponentType \| NavigationComponentType \| DataDisplayComponentType` (stub) |
| `NavigationClassificationDataset` | `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedComponents[]`, `classifiedAt` |
| `NavigationClassificationInput` | Provenance IDs + `hierarchy` + `variablesComponents` + optional `layout` |
| `NavigationClassificationResult` | Success dataset or `ClassificationError` |
| `ComponentClassificationDataset` | `interactive`, `navigation`, `dataDisplay` (stub) namespaced slices |

**Validation rules:**

- `NavigationComponentType` limited to six values (FR-005).
- At most one navigation `ClassifiedComponent` per `nodeId` per navigation run (FR-012).
- All classified `nodeId`s MUST exist in `hierarchy.nodes` (FR-016).
- Navigation slice entries MUST NOT require `formGroupId` (FR-019).
- Cross-slice duplicate `nodeId` across `interactive` and `navigation` allowed (OQ-05).

**Migration requirements:** None.

---

## API Design

**No HTTP endpoints** (FR-034).

### Package API

| Function | Input | Output |
|----------|-------|--------|
| `classifyNavigationComponents(input)` | `NavigationClassificationInput` | `NavigationClassificationResult` |
| `classifyComponents(input)` | `ComponentClassificationInput` | `ComponentClassificationResult` (extended) |
| `toNavigationClassificationInput(extraction)` | `extractDesign()` success slice | `NavigationClassificationInput` |
| `toComponentClassificationInput(extraction)` | `extractDesign()` success slice | `ComponentClassificationInput` |

### Request validation

Same checks as US-016 — reuse `validateClassificationInput()` or shared validator:

| Check | Error |
|-------|-------|
| Missing `hierarchy` or empty nodes | `CLASSIFICATION_HIERARCHY_MISSING` |
| `rootNodeId` ≠ `hierarchy.rootNodeId` | `CLASSIFICATION_ROOT_MISMATCH` |
| `hierarchyRootNodeId` ≠ `hierarchy.rootNodeId` | `CLASSIFICATION_ROOT_MISMATCH` |
| Missing `variablesComponents` | `CLASSIFICATION_VARIABLES_MISSING` |

### Error handling

All failure paths return `{ success: false, error }` — **MUST NOT throw** at package boundary (GR-022, FR-018).

---

## UI / UX Changes

**Not applicable** — library-only (FR-035). Classified navigation/container components support downstream navigation UX validation (US-026).

---

## Security Considerations

| Topic | Approach |
|-------|----------|
| Authentication | N/A — no HTTP surface |
| Authorization | N/A |
| Input validation | Structural validation on required fields (US-006) |
| Sensitive data | Output contains node IDs and component names only — no PAT/tokens (NFR-002, GR-032) |
| Secrets management | None in package |
| Security risks | Low — processes already-fetched design JSON |

---

## Performance Considerations

| Topic | Approach |
|-------|----------|
| Complexity | O(n) over hierarchy nodes + O(i) instances; layout join O(1) per node via map — acceptable for frame subtrees |
| Caching | None required for MVP |
| Scalability | Stateless pure functions — worker can invoke per job |
| Load expectations | Single frame subtree per validation job |
| Target | &lt; 2s per subtree (NFR-001 — ASSUMPTION) |

---

## Testing Strategy

### Unit Tests (GR-040, FR-026)

| Area | Fixtures / assertions |
|------|----------------------|
| Nav bar classification (SC-001) | `nav-bar-instances.json`, `heuristic-named-navbar.json` |
| Menu classification (SC-002) | `menu-dropdown-instances.json`, `inline-menu-links.json` |
| Card classification (SC-003) | `card-instances.json` |
| Dialog classification (SC-004) | `dialog-instances.json`, `dialog-vs-modal-conflict.json` |
| Modal classification (SC-005) | `modal-overlay-instances.json` |
| Tab classification (SC-006) | `tab-group-instances.json`, `tab-vs-navbar-conflict.json` |
| Empty dataset (SC-007) | `no-navigation-patterns.json` — success, empty array |
| Error paths (US-006) | missing hierarchy, root mismatch — no throw |
| Instance precedence | instance + heuristic both present → `instance_match` wins |
| Intra-slice conflict | one `componentType` per `nodeId` in navigation slice |
| Subtree scope | classified IDs ⊆ hierarchy node IDs |
| Composer merge (US-005) | `mixed-interactive-navigation.json` — both slices populated; `dataDisplay` stub empty |
| Composer fail-fast | navigation error after interactive success → structured error |
| Recall gate (SC-008) | `labeled/navigation-recall.manifest.json` — macro_recall ≥ 0.80 |
| Coverage (SC-009) | ≥80% lines on `navigation.classifier.ts`, `classifiers/*` navigation modules, `resolvers/layout-structure.resolver.ts`, `resolvers/navigation-conflict.resolver.ts` |

### Integration Tests

- **Pipeline smoke (PROPOSED):** `extractDesign(fixture)` → `classifyNavigationComponents(toNavigationClassificationInput(...))` — verifies FR-023 end-to-end within package tests.
- **Composer smoke:** `extractDesign(fixture)` → `classifyComponents(toComponentClassificationInput(...))` — interactive + navigation slices.
- **No `apps/api` integration tests** (FR-035).

### End-to-End Tests

**Not applicable** — no UI or HTTP.

### Acceptance Tests

Map directly to spec acceptance scenarios US-001–US-006 via fixture assertions in unit tests (GR-043).

### Regression Tests

Add labeled manifest entries when heuristics change; recall spec fails if macro_recall drops below 0.80.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| US-016 not merged before US-017 starts | HIGH | Block US-017 on US-016 completion; shared types and utils must exist |
| Heuristic false positives on generically named frames ("Header", "Card") | MEDIUM | Token-bound regex; conflict resolver; labeled recall manifest |
| Dialog vs modal ambiguity without layout data | MEDIUM | OQ-01 decision table; skip ambiguous nodes; require layout join for sizing heuristic |
| Tab vs nav_bar horizontal row confusion | MEDIUM | OQ-02 child-structure signals; dedicated conflict fixture |
| Component definitions outside subtree missing names | MEDIUM | Rely on instance `name`; document limitation |
| Cross-slice `nodeId` overlap confuses downstream rules | LOW | Document OQ-05 policy; rule engine filters by slice + `componentType` domain |
| Recall gate skewed by sparse categories | LOW | Exclude zero-label categories from macro mean; per-category breakdown in manifest |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| **US-010** | COMPLETE | `DesignHierarchy`, subtree scope |
| **US-011–US-014** | COMPLETE | Optional via `extractDesign()` adapter; layout for heuristics |
| **US-015** | COMPLETE | `VariablesComponentsDataset`, instance/definition entries |
| **US-016** | NOT COMPLETE | **Required** — package scaffold, shared types, composer stub |
| `packages/design-extractor` | COMPLETE | Type imports, `extractDesign()` in tests |
| US-018 | NOT COMPLETE | Sibling — `dataDisplay` stub only |
| US-026 | NOT COMPLETE | Downstream navigation rule consumer |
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

- Extend `classified-component.types.ts` with `NavigationComponentType`, `ComponentType` union (FR-003–FR-005)
- Create `navigation-classification.types.ts` (FR-002)
- Extend `component-classification.types.ts` with `navigation` slice
- Export from `index.ts`
- **Gate:** US-016 package merged and building

### Phase 2: User Story 3 — Input Validation & Adapter (P1)

- `toNavigationClassificationInput()` in `extraction.adapter.ts`
- `toComponentClassificationInput()` composing interactive + navigation inputs
- Input validation in `navigation.classifier.ts` (reuse US-016 validation)
- Unit tests for validation and adapter (US-003, US-006)

### Phase 3: User Story 1 — Nav Bar & Menu Classification (P1)

- Extend naming-pattern resolver with nav_bar/menu families
- `nav-bar.classifier.ts`, `menu.classifier.ts`
- `layout-structure.resolver.ts` — horizontal row signal
- Instance + heuristic fixtures (US-001)

### Phase 4: User Story 2 — Container Classification (P1)

- `card.classifier.ts`, `dialog.classifier.ts`, `modal.classifier.ts`, `tab.classifier.ts`
- `navigation-conflict.resolver.ts` — dialog/modal, tab/nav_bar disambiguation (OQ-01, OQ-02)
- Container fixtures + conflict fixtures (US-002)

### Phase 5: User Story 4 — Empty Success (P1)

- `no-navigation-patterns.json` explicit empty-path tests (SC-007)
- Verify zero throw on valid empty subtree

### Phase 6: User Story 5 — Composer Extension (P1)

- Extend `component.classifier.ts` — chain US-016 + US-017; fail-fast; US-018 stub
- `mixed-interactive-navigation.json` composer tests (US-005)
- `component.classifier.spec.ts` updates

### Phase 7: Docs, Recall Gate & Pipeline Smoke

- Extend `component-classification-integration.md` (FR-022)
- Labeled manifest + recall aggregation test (SC-008, OQ-03)
- Coverage verification ≥80% on navigation module (SC-009)
- Pipeline smoke: `extractDesign` → `classifyNavigationComponents` and `classifyComponents`

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/component-classification-navigation/spec.md` |
| US-016 spec | `specs/component-classification-interactive/spec.md` |
| US-016 plan | `specs/component-classification-interactive/plan.md` |
| US-016 tasks | `specs/component-classification-interactive/tasks.md` |
| Reference plan depth | `specs/design-color-extraction/plan.md` |
| User story US-017 | `docs/backlog/user-stories.md` |
| Constitution | `.specify/memory/constitution.md` |
| Module boundaries | `docs/architecture/implementation-guidelines.md` |
| Extraction integration contract | `docs/architecture/design-extraction-integration.md` |
| Validation entry workflow | `docs/product/validation-entry-workflow.md` |
| Design extractor types | `packages/design-extractor/src/types/variables-components.types.ts`, `layout.types.ts`, `hierarchy.types.ts` |
| Design extractor composer | `packages/design-extractor/src/extractors/design.extractor.ts` |
| Monorepo root | `package.json` |

---

## Planning Assumptions

- **PA-001**: US-010 through US-015 are merged and green — **CONFIRMED** (CF-001).
- **PA-002**: US-016 is merged before US-017 implementation starts — **REQUIRED** (spec Dependencies; CF-006).
- **PA-003**: US-016 shared utils (`subtree-scope`, `definition-lookup`, `hierarchy-lookup`, `instance-definition.resolver`, error codes) are reusable without breaking interactive tests — **PROPOSED**.
- **PA-004**: Regex heuristic tables in this plan are starting points; tuned during fixture labeling without spec change — **PROPOSED**.
- **PA-005**: `layout` join is optional enrichment; minimum input is hierarchy + variables/components only (A-004) — **CONFIRMED**.
- **PA-006**: Recall gate uses macro-averaged per-category recall per US-016 OQ-05 / SC-008 — **PROPOSED** (aligns with interactive slice metric).
- **PA-007**: Cross-slice `nodeId` overlap is allowed; rule engine responsibility to disambiguate by slice domain (OQ-05) — **PROPOSED**.
- **PA-008**: `packages/component-classifier` does not yet exist in repository — US-016 creates it; US-017 extends it — **CONFIRMED** (glob search — zero files).

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-01 | Deterministic dialog vs modal heuristic rules | **Resolved in plan** — naming patterns + overlay sizing threshold (§8) |
| OQ-02 | Tab vs nav_bar for horizontal item rows | **Resolved in plan** — instance match, naming, child active/inactive structure (§9) |
| OQ-03 | Fixture set composition and ground-truth labeling | **Resolved in plan** — `labeled/navigation-recall.manifest.json` + README (§14) |
| OQ-04 | Menu includes dropdown only or inline link groups | **Resolved in plan** — both when signals match (§6) |
| OQ-05 | Cross-slice `nodeId` overlap policy | **Resolved in plan** — allowed; independent slices (§10, PA-007) |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
| -------------- | ---------------------- | -------- | ------ |
| FR-001 | Extend `packages/component-classifier` | implementation-guidelines.md | Planned |
| FR-002 | `classifyNavigationComponents()` in `navigation.classifier.ts` | spec FR-002 | Planned |
| FR-003 | Export navigation types from `index.ts` | spec entities | Planned |
| FR-004 | Extend `ComponentType` with US-017 values | classified-component.types.ts | Planned |
| FR-005 | `NavigationComponentType` — 6 values only | spec FR-005 | Planned |
| FR-006 | `nav-bar.classifier.ts` | US-001 | Planned |
| FR-007 | `menu.classifier.ts` | US-001 | Planned |
| FR-008 | `card.classifier.ts` | US-002 | Planned |
| FR-009 | `dialog.classifier.ts` | US-002 | Planned |
| FR-010 | `modal.classifier.ts` | US-002 | Planned |
| FR-011 | `tab.classifier.ts` | US-002 | Planned |
| FR-012 | `navigation-conflict.resolver.ts` | spec FR-012 | Planned |
| FR-013 | Deterministic regex + instance + layout rules only | A-001 | Planned |
| FR-014 | Extended `instance-definition.resolver.ts` | US-015 types | Planned |
| FR-015 | `layout-structure.resolver.ts` | layout.types.ts | Planned |
| FR-016 | `subtree-scope.ts` reuse + hierarchy filter | validation-entry-workflow | Planned |
| FR-017 | Empty array success path | navigation.classifier.ts | Planned |
| FR-018 | Result discriminated union, no throw | GR-022 | Planned |
| FR-019 | `ClassifiedComponent` without required `formGroupId` | spec FR-019 | Planned |
| FR-020 | `component.classifier.ts` chain | US-005 | Planned |
| FR-021 | US-018 `dataDisplay` stub unchanged | component.classifier.ts | Planned |
| FR-022 | Extend `component-classification-integration.md` | US-016 plan | Planned |
| FR-023 | `toNavigationClassificationInput()` + pipeline smoke | extractDesign() | Planned |
| FR-024 | Import from `@ux-validator/design-extractor` + US-016 types | GR-004 | Planned |
| FR-025 | Document US-026 handoff in integration doc | FR-025 | Planned |
| FR-026 | Unit tests per classifier/resolver | test/*.spec.ts | Planned |
| FR-027 | Fixture JSON, no live Figma | test/fixtures/ | Planned |
| FR-028 | Macro-recall ≥ 0.80 on labeled set | recall manifest test | Planned |
| FR-029 | No button/input/form classifiers in US-017 | scope boundary | N/A |
| FR-030 | No US-018 types in US-017 classifiers | scope boundary | N/A |
| FR-031 | No rule evaluation | out of scope | N/A |
| FR-032 | No worker | out of scope | N/A |
| FR-033 | No storage | out of scope | N/A |
| FR-034 | No HTTP endpoints | out of scope | N/A |
| FR-035 | No apps/api or apps/web changes | out of scope | N/A |
| NFR-001 | O(n) pipeline; perf not gated in CI | ASSUMPTION | Planned |
| NFR-002 | No secrets in package | GR-032 | Planned |
| NFR-003 | Empty = success | FR-017 | Planned |
| NFR-004 | Deterministic pure functions | no randomness | Planned |
| SC-001 | Nav bar fixture tests | nav-bar fixtures | Planned |
| SC-002 | Menu fixture tests | menu fixtures | Planned |
| SC-003 | Card fixture tests | card fixtures | Planned |
| SC-004 | Dialog fixture tests | dialog fixtures | Planned |
| SC-005 | Modal fixture tests | modal fixtures | Planned |
| SC-006 | Tab fixture tests | tab fixtures | Planned |
| SC-007 | Empty fixture test | no-navigation-patterns.json | Planned |
| SC-008 | Macro-recall gate | §14 formula | Planned |
| SC-009 | ≥80% line coverage | jest collectCoverageFrom | Planned |
| SC-010 | One-way import, no circular dep | package.json deps | Planned |
| SC-011 | Callable without worker | library API | Planned |

## Cross-Story Dependency Diagram

```text
US-008/009 (job + nodeId)
        │
        ▼
figma-connector (fetchFigmaFileNodes)
        │
        ▼
US-010..US-015 extractDesign() ──► DesignExtractionResult
        │
        ▼
US-016 classifyInteractiveComponents() ──► interactive slice
        │
        ▼
US-017 classifyNavigationComponents() ──► navigation slice
        │
        ├──► classifyComponents() composer (US-016 + US-017 + US-018 stub)
        ├──► US-026 (navigation rules)
        └──► US-035 worker (component_classification stage — future)
```
