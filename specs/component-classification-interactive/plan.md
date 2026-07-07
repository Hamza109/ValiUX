# Implementation Plan: Classify Interactive UI Components

**Branch**: `016-component-classification-interactive` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/component-classification-interactive/spec.md`

**Prerequisites**: US-010 through US-015 **COMPLETE** — `packages/design-extractor` with `extractDesign()` returning `DesignHierarchy` and `VariablesComponentsDataset` (`specs/design-hierarchy-extraction/` through `specs/design-variables-components-extraction/`)

## Summary

Establish **`packages/component-classifier`** as a new domain library owning EPIC-04 component type assignment. US-016 delivers the **interactive slice**: deterministic classification of `button`, `input_field`, and form groupings from `extractDesign()` output via `classifyInteractiveComponents(input)`. The package consumes `@ux-validator/design-extractor` types only (no extraction re-implementation), returns a discriminated union result that **never throws**, and treats empty classification as success. A **`classifyComponents()` composer stub** documents the future US-016/017/018 merge without implementing sibling classifiers. No worker, HTTP API, storage, or `apps/*` changes — library-only scope.

**US-016 vs upstream / downstream boundary:**

| Story | Scope | US-016 action |
|-------|-------|---------------|
| US-010–US-015 | Design extraction | **Depends on** — `DesignHierarchy`, `VariablesComponentsDataset`; optional `LayoutDataset` / `MediaDataset` joins |
| US-016 | Interactive classification | **Net-new work** — `packages/component-classifier` scaffold + interactive classifiers |
| US-017 | Navigation/container types | **Sibling** — same package; deferred |
| US-018 | Data display/media types | **Sibling** — same package; deferred |
| US-024 | Form UX rules | **Downstream consumer** of `ClassifiedComponent`, `FormGrouping` |
| US-025 | Button UX rules | **Downstream consumer** of `ClassifiedComponent` |
| US-035 | Async worker | **Integration boundary** — `component_classification` stage contract documented, not implemented |
| US-042 | Ephemeral storage | **Out of scope** |

**Technical approach:**

- **Create `packages/component-classifier`:** Mirror `design-extractor` package conventions (TypeScript strict, Jest, `src/` + `test/fixtures/`).
- **Primary API:** `classifyInteractiveComponents(input)` → `InteractiveClassificationResult`.
- **Classification pipeline (deterministic):** (1) validate input + subtree scope → (2) instance-definition match pass → (3) naming/structural heuristic pass → (4) conflict resolution (one type per `nodeId`) → (5) form grouping pass → (6) attach `formGroupId` on members.
- **High-signal signals:** `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId`; definition `name` / `key`; instance `name`; `componentProperties` overrides (TEXT variant labels); optional `LayoutEntry.autoLayout` for form-container structure heuristics.
- **Empty success:** `{ success: true, dataset: { classifiedComponents: [], formGroupings: [], ...metadata } }`.
- **Integration doc:** **Create** `docs/architecture/component-classification-integration.md` (see rationale below).
- **Root monorepo:** Add `@ux-validator/component-classifier` to workspace build order after `design-extractor` (**PROPOSED** — `package.json` workspaces already include `packages/*`; extend root `build` script).

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ — **CONFIRMED** (`package.json` engines, `design-extractor` pattern)

**Primary Dependencies**: `@ux-validator/design-extractor` (types + `extractDesign()` output shapes) — **CONFIRMED**

**Storage**: None — in-memory dataset; US-042 deferred — **CONFIRMED**

**Testing**: Jest unit tests with fixture JSON — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package — **CONFIRMED**

**Project Type**: Monorepo — **new** `packages/component-classifier` — **CONFIRMED** (implementation-guidelines.md)

**Performance Goals**: Interactive classification &lt; 2 seconds per frame subtree — **ASSUMPTION** (NFR-001)

**Constraints**: Deterministic heuristics only (no ML/AI); no `apps/api` or `apps/web` changes; no circular deps with `design-extractor` (GR-004); scope limited to frame subtree (`rootNodeId` / `hierarchyRootNodeId`)

**Scale/Scope**: ~15–20 new source files; zero DB migrations; zero UI; one new architecture doc

---

## Constitution Check

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Classification in `component-classifier` | No UI |
| Single responsibility | GR-002 | **Pass** (planned) | Classifier owns type assignment only; no rules | FR-024 |
| Reuse before creation | GR-003 | **Pass** (planned) | Import extraction types; no duplicate hierarchy model | FR-016, FR-017 |
| No circular deps | GR-004 | **Pass** (planned) | `component-classifier` → `design-extractor` one-way | CF-005 |
| Meaningful errors | GR-012 | **Pass** (planned) | Structured `ClassificationError` messages | FR-013, US-006 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture unit tests ≥80% line coverage | FR-020, SC-006 |
| No secrets in output | GR-032 | **Pass** (planned) | No token handling | NFR-002 |
| Anti-hallucination | GR-093 | **Pass** | US-010–US-015 dependency explicit | Evidence section |
| Evidence traceability | GR-094 | **Pass** | Requirement coverage matrix | — |
| Documentation on behavior change | GR-073 | **Pass** (planned) | New integration contract doc | FR-018, FR-019 |

**Post-design re-check:** No violations. GR-010–GR-014, GR-020–GR-021, GR-041–GR-042 not applicable (library-only, no HTTP/UI).

---

## Project Structure

### Documentation (this feature)

```text
specs/component-classification-interactive/
├── spec.md
├── plan.md              # This file
└── tasks.md             # Phase 2 — NOT created by this command
```

### Source Code — new package (PROPOSED)

```text
packages/component-classifier/
├── package.json                          # NEW — @ux-validator/component-classifier
├── tsconfig.json                         # NEW — mirror design-extractor
├── jest.config.js                        # NEW — collectCoverageFrom classifiers/resolvers
├── src/
│   ├── index.ts                          # NEW — public exports + classifyComponents stub
│   ├── types/
│   │   ├── interactive-classification.types.ts   # Input, Dataset, Result union
│   │   ├── classified-component.types.ts         # ClassifiedComponent, FormGrouping, enums
│   │   └── classification-error.codes.ts         # CLASSIFICATION_* codes
│   ├── utils/
│   │   ├── subtree-scope.ts              # NEW — nodeId ∈ hierarchy subtree guard
│   │   ├── definition-lookup.ts            # NEW — componentId → ComponentDefinitionEntry map
│   │   └── hierarchy-lookup.ts           # NEW — nodeId → HierarchyNode, ancestor walk
│   ├── resolvers/
│   │   ├── instance-definition.resolver.ts # NEW — instance + definition → type signal
│   │   ├── naming-pattern.resolver.ts      # NEW — name/key regex heuristics
│   │   └── conflict.resolver.ts            # NEW — one componentType per nodeId
│   ├── classifiers/
│   │   ├── button.classifier.ts            # NEW — button signals
│   │   ├── input-field.classifier.ts       # NEW — input field signals
│   │   ├── form-grouping.classifier.ts     # NEW — FormGrouping assembly
│   │   └── component.classifier.ts         # NEW — classifyComponents() stub (US-017/018 deferred)
│   └── interactive.classifier.ts           # NEW — classifyInteractiveComponents() orchestrator
└── test/
    ├── interactive.classifier.spec.ts
    ├── button.classifier.spec.ts
    ├── input-field.classifier.spec.ts
    ├── form-grouping.classifier.spec.ts
    ├── instance-definition.resolver.spec.ts
    ├── naming-pattern.resolver.spec.ts
    ├── conflict.resolver.spec.ts
    └── fixtures/
        ├── button-component-instances.json       # design-system Button INSTANCE
        ├── heuristic-named-buttons.json          # FRAME named "Primary Button"
        ├── input-field-instances.json            # TextField / Input instances
        ├── form-with-submit.json                 # container + ≥2 inputs + submit button
        ├── isolated-single-input.json            # input_field without FormGrouping
        ├── no-interactive-patterns.json          # typography/layout only → empty success
        ├── conflict-button-input-signals.json    # dual signals → single winner
        ├── invalid-missing-hierarchy.json        # error path fixture metadata
        ├── root-node-id-mismatch.json            # error path
        └── labeled/
            ├── interactive-precision.manifest.json  # ground-truth labels per fixture
            └── README.md                            # labeling conventions

docs/architecture/component-classification-integration.md   # NEW — US-035 stage contract
```

**Structure decision:** New standalone package per `implementation-guidelines.md` module boundary (`component-classifier` owns type assignment). Does not extend `design-extractor` — confirmed by CF-005 and `variables-components.types.ts` out-of-scope comment for US-016–US-018.

**Root monorepo touch (PROPOSED):**

```text
package.json   # MODIFY — add component-classifier to `build` script after design-extractor
```

No changes to `apps/api` or `apps/web` (FR-028).

---

## Complexity Tracking

No constitution violations. New package is mandated by architecture boundary (CF-005) — not an avoidable fourth module.

---

## Technical Approach

### Confirmed architecture (from US-010–US-015)

- `extractDesign(input)` returns `{ hierarchy, typography, colors, layout, media, variablesComponents }` on success (`packages/design-extractor/src/extractors/design.extractor.ts`).
- `ComponentInstanceEntry` and `ComponentDefinitionEntry` exist in `@ux-validator/design-extractor` (`variables-components.types.ts`).
- `DesignHierarchy.nodes` provides `id`, `name`, `type`, `parentId`, `childIds`, `depth` for subtree scoping and ancestor walks.
- `LayoutEntry.autoLayout` available for optional structural joins (`layout.types.ts`).
- Extraction packages use discriminated union results and never throw at boundary — US-016 mirrors this pattern (GR-022).
- Pipeline stage `component_classification` follows `design_extraction` (`implementation-guidelines.md`).

### Integration documentation decision

**Decision: Create `docs/architecture/component-classification-integration.md`** (do not extend `design-extraction-integration.md`).

| Option | Rationale |
|--------|-----------|
| **Create new doc (chosen)** | Classification is a **separate pipeline stage** (`component_classification`, stage 4). US-017/US-018 will extend the same package and doc. Keeps extraction contract focused on US-010–US-015 fetch/traverse/normalize concerns. Matches module boundary table in `implementation-guidelines.md`. |
| Extend `design-extraction-integration.md` | Would blur extraction vs classification ownership; doc is already 360+ lines covering six extractors; downstream handoff section already defers classification to US-016–US-018 with a one-line pointer. |

**Cross-linking (required in both docs):**

- `design-extraction-integration.md` — add one-row pointer under downstream boundary: "See [component-classification-integration.md](./component-classification-integration.md)".
- New doc — upstream section references `extractDesign()` and `design-extraction-integration.md`.

### Proposed architecture

**1. Interactive classification input**

```typescript
import type {
  DesignHierarchy,
  VariablesComponentsDataset,
  LayoutDataset,
  MediaDataset,
} from '@ux-validator/design-extractor';

interface InteractiveClassificationInput {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: DesignHierarchy;
  variablesComponents: VariablesComponentsDataset;
  /** Optional — join by nodeId for auto-layout / structural heuristics (A-005). */
  layout?: LayoutDataset;
  /** Optional — join by nodeId for icon context on instances (A-005). */
  media?: MediaDataset;
}
```

Adapter helper (**PROPOSED**):

```typescript
function toInteractiveClassificationInput(
  extraction: DesignExtractionSuccess,
): InteractiveClassificationInput;
```

Maps `extractDesign()` success shape → classifier input using shared provenance IDs.

**2. Result contract (discriminated union — never throw)**

```typescript
type InteractiveClassificationResult =
  | { success: true; dataset: InteractiveClassificationDataset }
  | { success: false; error: ClassificationError };

interface ClassificationError {
  code: string;
  message: string;
  nodeId?: string;
}
```

Error codes (**PROPOSED**):

| Code | Condition |
|------|-----------|
| `CLASSIFICATION_HIERARCHY_MISSING` | `hierarchy` null/undefined or empty `nodes` |
| `CLASSIFICATION_ROOT_MISMATCH` | `rootNodeId` or `hierarchyRootNodeId` ≠ `hierarchy.rootNodeId` |
| `CLASSIFICATION_VARIABLES_MISSING` | `variablesComponents` null/undefined |
| `CLASSIFICATION_SCOPE_VIOLATION` | Internal guard — candidate `nodeId` not in subtree (should not surface if pipeline correct) |

**3. Classification pipeline**

```text
classifyInteractiveComponents(input)
  │
  ├─ 1. validateInput(input) → error union or continue
  │
  ├─ 2. buildLookups(hierarchy, variablesComponents, layout?)
  │       → definitionByComponentId, instanceByNodeId, nodeById, layoutByNodeId
  │
  ├─ 3. instanceMatchPass(instances, definitions)
  │       → Map<nodeId, { componentType, classificationMethod: 'instance_match' }>
  │
  ├─ 4. heuristicPass(hierarchy.nodes not in step 3)
  │       → naming-pattern.resolver + optional auto-layout signals
  │       → Map<nodeId, { componentType, classificationMethod: 'heuristic' }>
  │
  ├─ 5. conflictResolver(step 3 + step 4)
  │       → instance_match wins over heuristic; button vs input_field priority by signal strength
  │       → exactly one InteractiveComponentType per nodeId (FR-008)
  │
  ├─ 6. formGroupingPass(classified input_fields, hierarchy)
  │       → nearest FRAME/GROUP ancestor with ≥2 input_field descendants (OQ-02)
  │       → optional submit button association among descendants (not re-typed)
  │
  ├─ 7. attachFormGroupIds(classifiedComponents, formGroupings)
  │
  └─ 8. return { success: true, dataset: { classifiedComponents, formGroupings, classifiedAt } }
```

**4. Instance-definition match (high-signal — FR-010)**

Join `ComponentInstanceEntry.componentId` → `ComponentDefinitionEntry`.

| Signal | Button (`button`) | Input field (`input_field`) | Form container (`form` — optional, OQ-03) |
|--------|-------------------|----------------------------|-------------------------------------------|
| Definition `name` | `/\b(button|btn|cta|submit|primary[\s-]?action)\b/i` | `/\b(text[\s-]?field|input|textfield|search|password|email[\s-]?field)\b/i` | `/\b(form|signup|sign[\s-]?up|login|checkout)\b/i` |
| Definition `key` | same patterns when present | same | same |
| Instance `name` | fallback when definition outside subtree | fallback | fallback |
| `componentProperties` TEXT override | e.g. `Label=Submit` boosts button confidence | placeholder-like TEXT overrides boost input confidence | — |

Masters referenced only by `componentId` (may be outside subtree) — **CONFIRMED** by `design-extraction-integration.md` US-015 handoff.

**5. Naming heuristic fallback (OQ-01 — PROPOSED)**

For `HierarchyNode` (`FRAME` | `GROUP`) and unmatched `INSTANCE` nodes:

- Apply same regex families to `node.name`.
- **Do not** classify purely decorative nodes with ambiguous names unless pattern matches full-token rules above.
- Hidden/invisible layers: include if present in hierarchy JSON (spec edge case — no visibility filter).

**6. Conflict resolution (FR-008)**

| Priority | Rule |
|----------|------|
| 1 | `instance_match` over `heuristic` |
| 2 | If both heuristic button and input signals: prefer `input_field` when name matches input patterns exclusively; prefer `button` when button patterns exclusive; if both match, skip heuristic classification (no guess) |
| 3 | Never emit two `ClassifiedComponent` records for same `nodeId` |

**7. Form grouping (FR-007, A-003)**

Algorithm (**PROPOSED** — resolves OQ-02):

1. Collect all `input_field` classified `nodeId`s.
2. For each input, walk `parentId` chain upward within hierarchy.
3. First `FRAME` or `GROUP` ancestor that directly or indirectly contains **≥ 2** distinct classified `input_field` descendants → form container candidate.
4. Emit `FormGrouping` with stable `formGroupId` (deterministic: `form:{containerNodeId}`).
5. `memberNodeIds` = all classified `input_field` node IDs whose nearest qualifying container is this node.
6. Optional `buttonNodeId`: first `button` classified descendant of same container (submit association — does not change button `componentType`).
7. Nested containers: **nearest** qualifying ancestor wins (single-level grouping semantics per spec edge case).
8. Submit-only container (button, zero inputs): no grouping.
9. Single isolated input: classified `input_field` only; no `FormGrouping`.

**8. `form` component type (OQ-03 — PROPOSED)**

- **Canonical form representation:** `FormGrouping` records + `formGroupId` on member `ClassifiedComponent` entries.
- **Optional:** emit `ClassifiedComponent` with `componentType: 'form'` on container when instance-definition match identifies an explicit Form component — not required for US-016 AC3.

**9. Empty dataset handling (FR-012, NFR-003)**

Zero matches after passes 3–6 → success with empty arrays and provenance metadata (`fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedAt` ISO timestamp).

**10. `classifyComponents()` composer stub (FR-019)**

```typescript
/**
 * Future composer — chains US-016, US-017, US-018.
 * US-016: delegates to classifyInteractiveComponents only.
 */
export function classifyComponents(
  input: ComponentClassificationInput,
): ComponentClassificationResult {
  const interactive = classifyInteractiveComponents(input.interactive);
  if (!interactive.success) {
    return { success: false, error: interactive.error };
  }
  return {
    success: true,
    dataset: {
      interactive: interactive.dataset,
      // navigation: [] — US-017
      // dataDisplay: [] — US-018
    },
  };
}
```

Export types for future slices; no US-017/US-018 logic in US-016.

**11. US-035 integration (document only)**

Stage `component_classification` sequence in new integration doc:

```text
1. design_extraction → extractDesign() success
2. toInteractiveClassificationInput(extraction)
3. classifyInteractiveComponents(input) → InteractiveClassificationDataset
4. (future) classifyComponents() when US-017/018 complete
5. Pass dataset to rule_validation (US-024, US-025, …) / ephemeral store (US-042)
```

Failure handling: classification error → fail job with `error.message` (parallel to extraction stage). Empty dataset → continue pipeline.

**12. Precision gate formula (OQ-05 — DECISION)**

**Adopt macro-averaged per-category recall on labeled fixtures** as the SC-005 / FR-022 gate metric.

| Category | Unit of evaluation | True positive definition |
|----------|-------------------|-------------------------|
| `button` | Labeled `nodeId` expected as `button` | Classified `componentType === 'button'` for that `nodeId` |
| `input_field` | Labeled `nodeId` expected as `input_field` | Classified `componentType === 'input_field'` |
| `form_grouping` | Labeled `formGroupId` / container + members | `FormGrouping` exists with matching `containerNodeId` and superset of expected `memberNodeIds` |

**Formula:**

```text
recall_category = TP_category / |labeled_expected_category|
macro_recall = mean(recall_button, recall_input_field, recall_form_grouping)
PASS when macro_recall ≥ 0.80
```

**Rationale:** Recall fits classification MVP goals (find interactive elements for rules) better than precision alone; macro-averaging prevents one category from dominating; per-category breakdown aids heuristic tuning. False-positive rate tracked in fixture manifest but not gated in US-016.

**Labeled fixture manifest (`interactive-precision.manifest.json`):**

```json
{
  "fixtures": [
    {
      "file": "button-component-instances.json",
      "expected": { "buttons": ["201:10"], "inputFields": [], "formGroupings": [] }
    }
  ]
}
```

Dedicated precision spec aggregates manifest across all `labeled/` fixtures.

---

## Architecture Impact

| Area | Impact |
|------|--------|
| Frontend (`apps/web`) | **None** — FR-028 |
| Backend (`apps/api`) | **None** — FR-028 |
| Database | **None** |
| Infrastructure | **None** |
| `packages/design-extractor` | **None** — consumer only; optional one-line cross-link in integration doc |
| `packages/component-classifier` | **CREATE** — US-016 establishes package |
| `docs/architecture/` | **CREATE** `component-classification-integration.md`; minor cross-link in `design-extraction-integration.md` |
| Root `package.json` | **MODIFY** (PROPOSED) — build script includes new package |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `package.json` | **CREATE** | Workspace package; dependency on `@ux-validator/design-extractor` |
| `interactive-classification.types.ts` | **CREATE** | Input, dataset, result union types |
| `classified-component.types.ts` | **CREATE** | `InteractiveComponentType`, `ClassifiedComponent`, `FormGrouping`, `ClassificationMethod` |
| `classification-error.codes.ts` | **CREATE** | Error code constants |
| `subtree-scope.ts` | **CREATE** | Verify `nodeId` in hierarchy subtree |
| `definition-lookup.ts` | **CREATE** | `componentId` → definition map |
| `hierarchy-lookup.ts` | **CREATE** | Parent/ancestor walks, descendant collection |
| `instance-definition.resolver.ts` | **CREATE** | Instance + definition → type signal |
| `naming-pattern.resolver.ts` | **CREATE** | Regex heuristics on names/keys |
| `conflict.resolver.ts` | **CREATE** | Merge signals; one type per node |
| `button.classifier.ts` | **CREATE** | Button-specific signal aggregation |
| `input-field.classifier.ts` | **CREATE** | Input-field signal aggregation |
| `form-grouping.classifier.ts` | **CREATE** | `FormGrouping` assembly |
| `interactive.classifier.ts` | **CREATE** | `classifyInteractiveComponents()` orchestrator |
| `component.classifier.ts` | **CREATE** | `classifyComponents()` stub |
| `index.ts` | **CREATE** | Public exports |
| `component-classification-integration.md` | **CREATE** | US-035 stage contract, handoffs to US-024/US-025 |
| `design-extraction-integration.md` | **MODIFY** | Cross-link to classification doc |
| `*.spec.ts` + fixtures | **CREATE** | Unit tests per FR-020, FR-021 |

---

## Data Model Changes

**None** (database). New in-memory types in `@ux-validator/component-classifier`:

| Type | Key fields |
|------|------------|
| `InteractiveComponentType` | `'button' \| 'input_field' \| 'form'` |
| `ClassificationMethod` | `'instance_match' \| 'heuristic'` |
| `ClassifiedComponent` | `nodeId`, `componentType`, `name?`, `parentNodeId?`, `formGroupId?`, `componentId?`, `classificationMethod` |
| `FormGrouping` | `formGroupId`, `containerNodeId`, `memberNodeIds[]`, `buttonNodeId?`, `name?` |
| `InteractiveClassificationDataset` | `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedComponents[]`, `formGroupings[]`, `classifiedAt` |
| `InteractiveClassificationInput` | Provenance IDs + `hierarchy` + `variablesComponents` + optional `layout`/`media` |
| `InteractiveClassificationResult` | Success dataset or `ClassificationError` |
| `ComponentClassificationResult` | Stub wrapper for future US-017/018 slices |

**Validation rules:**

- `InteractiveComponentType` limited to three values (FR-004).
- At most one `ClassifiedComponent` per `nodeId` per run (FR-008).
- All classified `nodeId`s MUST exist in `hierarchy.nodes` (FR-011).
- `formGroupId` on members MUST reference an emitted `FormGrouping.formGroupId` when present.

**Migration requirements:** None.

---

## API Design

**No HTTP endpoints** (FR-027).

### Package API

| Function | Input | Output |
|----------|-------|--------|
| `classifyInteractiveComponents(input)` | `InteractiveClassificationInput` | `InteractiveClassificationResult` |
| `classifyComponents(input)` | `ComponentClassificationInput` (stub) | `ComponentClassificationResult` |
| `toInteractiveClassificationInput(extraction)` | `extractDesign()` success slice | `InteractiveClassificationInput` |
| `resolveInstanceDefinitionMatch(instance, definition)` | Instance + definition | Type signal or null |
| `resolveNamingPattern(name, key?)` | Node/definition name | Type signal or null |
| `resolveFormGroupings(inputFields, hierarchy, buttons)` | Classified sets | `FormGrouping[]` |

### Request validation

| Check | Error |
|-------|-------|
| Missing `hierarchy` or empty nodes | `CLASSIFICATION_HIERARCHY_MISSING` |
| `rootNodeId` ≠ `hierarchy.rootNodeId` | `CLASSIFICATION_ROOT_MISMATCH` |
| `hierarchyRootNodeId` ≠ `hierarchy.rootNodeId` | `CLASSIFICATION_ROOT_MISMATCH` |
| Missing `variablesComponents` | `CLASSIFICATION_VARIABLES_MISSING` |

### Error handling

All failure paths return `{ success: false, error }` — **MUST NOT throw** at package boundary (GR-022, FR-013).

---

## UI / UX Changes

**Not applicable** — library-only (FR-028). Classified components support downstream form/button UX validation (US-024, US-025).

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
| Complexity | O(n) over hierarchy nodes + O(i) instances; form grouping O(inputs × depth) — acceptable for frame subtrees |
| Caching | None required for MVP |
| Scalability | Stateless pure functions — worker can invoke per job |
| Load expectations | Single frame subtree per validation job |
| Target | &lt; 2s per subtree (NFR-001 — ASSUMPTION) |

---

## Testing Strategy

### Unit Tests (GR-040, FR-020)

| Area | Fixtures / assertions |
|------|----------------------|
| Button classification (SC-001) | `button-component-instances.json`, `heuristic-named-buttons.json` |
| Input field classification (SC-002) | `input-field-instances.json` |
| Form grouping (SC-003) | `form-with-submit.json` — `FormGrouping` members + optional `buttonNodeId` |
| Empty dataset (SC-004) | `no-interactive-patterns.json` — success, empty arrays |
| Error paths (US-006) | missing hierarchy, `root-node-id-mismatch.json` — no throw |
| Conflict resolution | `conflict-button-input-signals.json` — single type per node |
| Instance precedence | instance + heuristic both present → `instance_match` wins |
| Subtree scope | classified IDs ⊆ hierarchy node IDs |
| Isolated input | `isolated-single-input.json` — no form grouping |
| Precision gate (SC-005) | `labeled/interactive-precision.manifest.json` — macro_recall ≥ 0.80 |
| Coverage (SC-006) | ≥80% lines on `classifiers/`, `resolvers/`, `interactive.classifier.ts` |

### Integration Tests

- **Pipeline smoke (PROPOSED):** `extractDesign(fixture)` → `classifyInteractiveComponents(toInteractiveClassificationInput(...))` — verifies FR-016 end-to-end within package tests using shared fixtures built from `design-extractor` test helpers pattern.
- **No `apps/api` integration tests** (FR-028).

### End-to-End Tests

**Not applicable** — no UI or HTTP.

### Acceptance Tests

Map directly to spec acceptance scenarios US-001–US-006 via fixture assertions in unit tests (GR-043).

### Regression Tests

Add labeled manifest entries when heuristics change; precision spec fails if macro_recall drops below 0.80.

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Heuristic false positives on generically named frames | MEDIUM | Token-bound regex; conflict resolver; labeled precision manifest |
| Component definitions outside subtree missing names | MEDIUM | Rely on instance `name` + `componentProperties`; document limitation |
| Form nesting ambiguity | MEDIUM | Nearest-ancestor rule (OQ-02); dedicated nested fixture |
| FR-022 says "precision" vs recall-based gate | LOW | OQ-05 decision documented; align SC-005 wording in validation report |
| Monorepo build omitting new package | LOW | Update root `build` script in Phase 1 |
| US-017/US-018 type namespace collision | LOW | Stub `classifyComponents` uses namespaced dataset slices |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| **US-010** | COMPLETE | `DesignHierarchy`, subtree scope |
| **US-011–US-014** | COMPLETE | Optional via `extractDesign()` adapter; layout for heuristics |
| **US-015** | COMPLETE | `VariablesComponentsDataset`, instance/definition entries |
| `packages/design-extractor` | COMPLETE | Type imports, `extractDesign()` in tests |
| US-017, US-018 | NOT COMPLETE | Sibling classifiers — stub only |
| US-024, US-025 | NOT COMPLETE | Downstream rule consumers |
| US-035 | NOT COMPLETE | Orchestration — contract doc only |
| US-042 | NOT COMPLETE | Storage — out of scope |

### External

| Dependency | Usage |
|------------|-------|
| Jest, ts-jest, TypeScript | Test/build — same as `design-extractor` |
| No new third-party runtime libraries | **PROPOSED** — pure TypeScript heuristics |

### Infrastructure

None.

---

## Implementation Phases

### Phase 1: Package Scaffold & Types

- Create `packages/component-classifier` (`package.json`, `tsconfig.json`, `jest.config.js`)
- Add `@ux-validator/design-extractor` workspace dependency
- Define all public types and error codes (FR-001–FR-004, FR-014–FR-015)
- Export from `index.ts`
- Update root `build` script (PROPOSED)

### Phase 2: User Story 4 — Input Validation & Lookups (P1)

- `subtree-scope.ts`, `definition-lookup.ts`, `hierarchy-lookup.ts`
- Input validation in `interactive.classifier.ts`
- `toInteractiveClassificationInput()` adapter
- Unit tests for validation and scope guards (US-006)

### Phase 3: User Story 1 — Button Classification (P1)

- `naming-pattern.resolver.ts`, `instance-definition.resolver.ts`
- `button.classifier.ts`
- Instance match + heuristic fixtures (US-001 AC1–AC3)

### Phase 4: User Story 2 — Input Field Classification (P1)

- `input-field.classifier.ts`
- `conflict.resolver.ts` — one type per node (US-002 AC4)
- Input fixtures + conflict fixture

### Phase 5: User Story 3 — Form Grouping (P1)

- `form-grouping.classifier.ts`
- `formGroupId` attachment on members
- Form fixtures: grouped, isolated, submit-only, nested (US-003)

### Phase 6: User Story 5 — Empty Success (P1)

- Explicit empty-path tests (SC-004)
- Verify zero throw on valid empty subtree

### Phase 7: Composer Stub, Docs & Precision Gate

- `component.classifier.ts` stub (`classifyComponents`)
- Create `component-classification-integration.md` (FR-018, FR-019)
- Cross-link `design-extraction-integration.md`
- Labeled manifest + precision aggregation test (SC-005, OQ-05)
- Coverage verification ≥80% (SC-006)
- Pipeline smoke: `extractDesign` → `classifyInteractiveComponents`

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/component-classification-interactive/spec.md` |
| Reference plan depth | `specs/design-color-extraction/plan.md` |
| US-010–US-015 plans | `specs/design-hierarchy-extraction/` … `specs/design-variables-components-extraction/` |
| User story US-016 | `docs/backlog/user-stories.md` |
| Constitution | `.specify/memory/constitution.md` |
| Module boundaries | `docs/architecture/implementation-guidelines.md` |
| Extraction integration contract | `docs/architecture/design-extraction-integration.md` |
| Validation entry workflow | `docs/product/validation-entry-workflow.md` |
| Design extractor types | `packages/design-extractor/src/types/variables-components.types.ts`, `hierarchy.types.ts`, `layout.types.ts` |
| Design extractor composer | `packages/design-extractor/src/extractors/design.extractor.ts` |
| Component mapper | `packages/design-extractor/src/mappers/figma-component.mapper.ts` |
| Test patterns | `packages/design-extractor/test/variables-components.extractor.spec.ts` |
| Monorepo root | `package.json` |

---

## Planning Assumptions

- **PA-001**: US-010 through US-015 are merged and green before US-016 implementation starts — **CONFIRMED** (CF-001).
- **PA-002**: `VariablesComponentsDataset.instances` and `definitions` are sufficient for MVP instance matching without raw Figma JSON re-parse — **PROPOSED**.
- **PA-003**: Regex heuristic tables above are starting points; tuned during fixture labeling without spec change — **PROPOSED**.
- **PA-004**: `layout` join is optional enrichment; minimum input is hierarchy + variables/components only (A-005) — **CONFIRMED**.
- **PA-005**: `classifyComponents()` stub ships in US-016 but full merge waits for US-017/US-018 — **CONFIRMED** (FR-019).
- **PA-006**: Precision gate uses macro-averaged per-category recall per OQ-05 decision — **PROPOSED** (resolves blocking OQ-05).

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-01 | Minimum heuristic signals for button vs decorative frame | **Resolved in plan** — regex token rules + skip ambiguous dual-match |
| OQ-02 | Form container ancestor depth | **Resolved in plan** — nearest FRAME/GROUP with ≥2 inputs |
| OQ-03 | `form` type on container vs grouping-only | **Resolved in plan** — `FormGrouping` canonical; optional `form` type on explicit Form instance |
| OQ-04 | Fixture labeling process | **Resolved in plan** — `labeled/interactive-precision.manifest.json` + README |
| OQ-05 | Precision formula | **Resolved in plan** — macro-averaged per-category recall ≥ 0.80 |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
| -------------- | ---------------------- | -------- | ------ |
| FR-001 | `packages/component-classifier` package scaffold | implementation-guidelines.md | Planned |
| FR-002 | `classifyInteractiveComponents()` in `interactive.classifier.ts` | spec FR-002 | Planned |
| FR-003 | Export types from `index.ts` | spec entities | Planned |
| FR-004 | `InteractiveComponentType` enum — 3 values only | spec FR-004 | Planned |
| FR-005 | `button.classifier.ts` + instance/heuristic resolvers | US-001 | Planned |
| FR-006 | `input-field.classifier.ts` | US-002 | Planned |
| FR-007 | `form-grouping.classifier.ts` | US-003 | Planned |
| FR-008 | `conflict.resolver.ts` | spec FR-008 | Planned |
| FR-009 | Deterministic regex + instance rules only | A-001 | Planned |
| FR-010 | `instance-definition.resolver.ts` | US-015 types | Planned |
| FR-011 | `subtree-scope.ts` + hierarchy node filter | validation-entry-workflow | Planned |
| FR-012 | Empty arrays success path | interactive.classifier.ts | Planned |
| FR-013 | Result discriminated union, no throw | GR-022 | Planned |
| FR-014 | `ClassifiedComponent` fields | classified-component.types.ts | Planned |
| FR-015 | `FormGrouping` fields | classified-component.types.ts | Planned |
| FR-016 | `toInteractiveClassificationInput()` + pipeline smoke test | extractDesign() | Planned |
| FR-017 | Import from `@ux-validator/design-extractor` only | GR-004 | Planned |
| FR-018 | Document US-024/US-025 handoff | component-classification-integration.md | Planned |
| FR-019 | `classifyComponents()` stub | component.classifier.ts | Planned |
| FR-020 | Unit tests per classifier/resolver | test/*.spec.ts | Planned |
| FR-021 | Fixture JSON, no live Figma | test/fixtures/ | Planned |
| FR-022 | Macro-recall ≥ 0.80 on labeled set | precision manifest test | Planned |
| FR-023 | No US-017/US-018 types in classifiers | scope boundary | Planned |
| FR-024 | No rule evaluation | out of scope | N/A |
| FR-025 | No worker | out of scope | N/A |
| FR-026 | No storage | out of scope | N/A |
| FR-027 | No HTTP endpoints | out of scope | N/A |
| FR-028 | No apps/api or apps/web changes | out of scope | N/A |
| NFR-001 | O(n) pipeline; perf not gated in CI | ASSUMPTION | Planned |
| NFR-002 | No secrets in package | GR-032 | Planned |
| NFR-003 | Empty = success | FR-012 | Planned |
| NFR-004 | Deterministic pure functions | no randomness | Planned |
| SC-001 | Button fixture tests | button fixtures | Planned |
| SC-002 | Input field fixture tests | input fixtures | Planned |
| SC-003 | Form grouping fixture tests | form fixtures | Planned |
| SC-004 | Empty fixture test | no-interactive-patterns.json | Planned |
| SC-005 | Macro-recall precision spec | OQ-05 formula | Planned |
| SC-006 | ≥80% line coverage | jest collectCoverageFrom | Planned |
| SC-007 | One-way import from design-extractor | package.json deps | Planned |
| SC-008 | Callable without worker | library API | Planned |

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
US-016 classifyInteractiveComponents() ──► InteractiveClassificationDataset
        │
        ├──► (future) US-017 navigation/container slice
        ├──► (future) US-018 data-display slice
        ├──► (future) classifyComponents() composer
        ├──► US-024 (form rules)
        ├──► US-025 (button rules)
        └──► US-035 worker (component_classification stage — future)
```
