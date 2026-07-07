# Feature Specification: Classify Interactive UI Components

**Feature Branch**: `016-component-classification-interactive`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id`; interactive component classification runs on nodes within the **linked frame subtree** (from US-010 hierarchy).
- **No file-level frame selection**: Classification MUST NOT assume file-only URLs or frame picker flows.
- **Upstream**: US-010 `DesignHierarchy` rooted at job `figmaNodeId` — not discovered from a file frame list.

**Input**: User description: "As the validation system, I want to classify buttons, input fields, and forms in the design so that interactive element UX rules can be applied accurately."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Classify Button Patterns (Priority: P1)

Given extracted design data within the target frame subtree, the system identifies elements matching button patterns and labels them as buttons so button UX rules can target CTAs accurately.

**Why this priority**: Core MVP classification capability (US-016 AC1; BRD §7.4 Buttons; downstream US-025 button rules).

**Independent Test**: Provide fixture subtree with component instances and frames matching button patterns (e.g., design-system Button instances, button-named frames); run interactive classification; verify each matching element is labeled `button` with node reference and traceable classification metadata.

**Acceptance Scenarios**:

1. **Given** extracted elements matching button patterns, **When** interactive classification runs, **Then** matching elements are labeled as `button` (US-016 AC1; BRD §7.4).
2. **Given** a `ComponentInstanceEntry` whose master definition name or key indicates a button component, **When** classification runs, **Then** the instance is classified as `button` with reference to `instanceNodeId` and `componentId` (PROPOSED — high-signal path via US-015).
3. **Given** a node with button-like naming or structural pattern but no component instance, **When** deterministic heuristics run, **Then** the node MAY be classified as `button` when heuristic confidence meets the fixture precision threshold (PROPOSED — heuristic fallback).
4. **Given** a classified button, **When** downstream button rules run (future US-025), **Then** the rule engine can filter `ClassifiedComponent` records by `componentType: button` without re-classifying (PROPOSED).

---

### User Story 2 — Classify Input Field Patterns (Priority: P1)

Given extracted design data within the target frame subtree, the system identifies elements matching input field patterns and labels them as input fields so form UX rules can evaluate labels, states, and validation messaging.

**Why this priority**: Core MVP classification capability (US-016 AC2; BRD §7.4 Input fields; downstream US-024 form rules).

**Independent Test**: Provide fixture subtree with text-field instances, input-named frames, and placeholder text patterns; run interactive classification; verify each matching element is labeled `input_field`.

**Acceptance Scenarios**:

1. **Given** extracted elements matching input field patterns, **When** interactive classification runs, **Then** matching elements are labeled as `input_field` (US-016 AC2; BRD §7.4).
2. **Given** a `ComponentInstanceEntry` whose master definition indicates a text field or input component, **When** classification runs, **Then** the instance is classified as `input_field` (PROPOSED — high-signal path via US-015).
3. **Given** an input field classified within a form grouping, **When** classification completes, **Then** the `ClassifiedComponent` references the parent `formGroupId` when the input belongs to an identified form (US-016 AC3 linkage — PROPOSED).
4. **Given** a node classified as both button-like and input-like signals, **When** classification resolves conflict, **Then** exactly one `componentType` is assigned per node — no duplicate classifications for the same `nodeId` (PROPOSED).

---

### User Story 3 — Identify Form Groupings (Priority: P1)

Given multiple input fields arranged in a form structure within the target frame subtree, the system identifies form groupings so form-level UX rules can evaluate the collection holistically.

**Why this priority**: Core MVP classification capability (US-016 AC3; BRD §7.4 Forms; downstream US-024 form rules).

**Independent Test**: Provide fixture with a container frame grouping multiple input field instances plus an optional submit button; run interactive classification; verify a `FormGrouping` record links the container to member input fields.

**Acceptance Scenarios**:

1. **Given** grouped input fields forming a form structure, **When** classification runs, **Then** form groupings are identified with a stable `formGroupId`, container node reference, and member input field node references (US-016 AC3; BRD §7.4).
2. **Given** a form grouping with a submit button among its descendants, **When** classification completes, **Then** the optional submit button node MAY be associated with the form grouping without reclassifying the button as a non-button type (PROPOSED).
3. **Given** isolated input fields not contained in a recognizable form structure, **When** classification completes, **Then** input fields are still classified individually; no form grouping is required (PROPOSED — form grouping is additive).
4. **Given** nested containers with input fields, **When** form grouping runs, **Then** groupings reflect the nearest qualifying ancestor container [NEEDS CLARIFICATION: maximum nesting depth for form container detection — PROPOSED: single-level container with two or more input_field members].

---

### User Story 4 — Consume Design Extraction Output (Priority: P1)

Interactive classification operates on the same target frame subtree as design extraction, consuming shared types from `@ux-validator/design-extractor` without duplicating extraction logic.

**Why this priority**: US-016 depends on US-010 through US-015; establishes `packages/component-classifier` as downstream consumer per architecture boundary.

**Independent Test**: Run `extractDesign()` on a fixture, pass result to `classifyInteractiveComponents()`; verify all classified node IDs exist in source hierarchy subtree and provenance metadata matches extraction `rootNodeId`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` from `extractDesign()`, **When** interactive classification runs, **Then** it accepts input comprising hierarchy, variables/components dataset (instances and definitions), and provenance IDs scoped to the same frame subtree (US-010–US-015 dependency).
2. **Given** `ComponentInstanceEntry` records from US-015, **When** classification runs, **Then** instance metadata (`instanceNodeId`, `componentId`, `name`, `overrides`) is a primary classification signal (architecture handoff — design-extraction-integration.md).
3. **Given** optional layout and media datasets from US-013/US-014, **When** classifiers need structural or icon context, **Then** classifiers join by `nodeId` without duplicating layout or media fields on `ClassifiedComponent` (PROPOSED — consumer join pattern).
4. **Given** shared types exported from `@ux-validator/component-classifier`, **When** downstream rule stories import them, **Then** no circular dependency with `@ux-validator/design-extractor` (GR-004).

---

### User Story 5 — Succeed with Empty Classification (Priority: P1)

Designs with no recognizable buttons, input fields, or forms must not fail classification when the subtree is otherwise valid.

**Why this priority**: Consistent with US-011–US-015 empty-dataset posture; prevents false pipeline failures on non-interactive frames.

**Independent Test**: Provide fixture with layout and typography only (no button/input/form patterns); run interactive classification; verify success with empty `classifiedComponents` and empty `formGroupings` — no error.

**Acceptance Scenarios**:

1. **Given** a subtree with no elements matching button, input field, or form patterns, **When** classification completes, **Then** classification succeeds with empty `classifiedComponents` and empty `formGroupings` (PROPOSED — parallel to extraction empty-dataset posture).
2. **Given** an empty classification dataset, **When** downstream interactive UX rules run (future US-024, US-025), **Then** rules evaluate against zero classified components without classification-level failure (PROPOSED).

---

### User Story 6 — Fail Gracefully on Invalid Input (Priority: P2)

Malformed or inconsistent classification input must return structured errors — not unhandled exceptions.

**Why this priority**: Consistent with extraction error posture; BRD §8 Reliability; GR-022.

**Independent Test**: Provide classification input with missing hierarchy or mismatched `rootNodeId`; verify structured error in discriminated union result — no thrown exception at package boundary.

**Acceptance Scenarios**:

1. **Given** classification input with null or missing required hierarchy reference, **When** classification runs, **Then** a structured error is returned (GR-012; BRD §8).
2. **Given** `rootNodeId` on input mismatches hierarchy `rootNodeId`, **When** classification runs, **Then** structured error is returned consistent with extraction integrity checks (PROPOSED).
3. **Given** any classification failure path, **When** the function returns, **Then** it MUST NOT throw unhandled exceptions at package boundary (GR-022).

---

### Edge Cases

- **Design-system button/input instances**: Classify via `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId` (PROPOSED — primary high-signal path).
- **Non-component heuristic matches**: FRAME/GROUP nodes with naming patterns (e.g., "Button", "TextField") MAY be classified when instance metadata is absent (PROPOSED).
- **Hidden/invisible layers**: Include if present in subtree JSON; classification does not filter visibility (PROPOSED — rules may flag separately).
- **Duplicate instance and heuristic signals**: One `componentType` per `nodeId`; instance match takes precedence over name heuristics (PROPOSED).
- **Single input field without container**: Classified as `input_field` without a `FormGrouping` (PROPOSED).
- **Form with zero input fields**: No `FormGrouping` produced — grouping requires at least two `input_field` members [PROPOSED — minimum member count].
- **Submit-only container**: Container with button but no inputs does not produce a form grouping (PROPOSED).
- **Nodes outside frame subtree**: MUST NOT be classified — scope limited to extraction subtree (validation-entry-workflow).

## Requirements *(mandatory)*

### Functional Requirements

**Package establishment (`packages/component-classifier`)**

- **FR-001**: System MUST establish `@ux-validator/component-classifier` as a library package owning interactive component classification (BRD §7.4 Buttons, Input fields, Forms; architecture — implementation-guidelines.md).
- **FR-002**: System MUST expose `classifyInteractiveComponents(input)` returning `InteractiveClassificationResult` as the primary public entry point for US-016 scope.
- **FR-003**: System MUST export shared types (`InteractiveComponentType`, `ClassifiedComponent`, `FormGrouping`, `InteractiveClassificationDataset`, `InteractiveClassificationInput`, `InteractiveClassificationResult`) from `@ux-validator/component-classifier`.
- **FR-004**: System MUST define `InteractiveComponentType` as exactly: `button`, `input_field`, `form` — no other BRD §7.4 types in US-016 scope.

**Classification behavior**

- **FR-005**: System MUST classify elements matching button patterns as `button` (US-016 AC1; BRD §7.4).
- **FR-006**: System MUST classify elements matching input field patterns as `input_field` (US-016 AC2; BRD §7.4).
- **FR-007**: System MUST identify form groupings when grouped input fields form a recognizable form structure, producing `FormGrouping` records linking container to member input fields (US-016 AC3; BRD §7.4).
- **FR-008**: System MUST assign at most one `InteractiveComponentType` per classified `nodeId` within a single classification run (PROPOSED).
- **FR-009**: System MUST use deterministic heuristics for MVP classification — NOT machine learning or AI inference (architecture constraint; BRD §12 risk mitigation — deterministic rules first).
- **FR-010**: System MUST consume `ComponentInstanceEntry` and `ComponentDefinitionEntry` from US-015 as high-signal classification inputs (design-extraction-integration.md).
- **FR-011**: System MUST scope classification to the target frame subtree identified by extraction provenance (`rootNodeId`, `hierarchyRootNodeId`) — not whole-file discovery (validation-entry-workflow).
- **FR-012**: System MUST succeed with empty `classifiedComponents` and empty `formGroupings` when no interactive patterns match (PROPOSED — empty-dataset posture).

**Result contract**

- **FR-013**: System MUST return `InteractiveClassificationResult` as a discriminated union — success with dataset or structured error — never throw at package boundary (GR-022).
- **FR-014**: Each `ClassifiedComponent` MUST include: `nodeId`, `componentType`, `name` (when available), `parentNodeId`, and `formGroupId` when the component belongs to an identified form grouping (PROPOSED).
- **FR-015**: Each `FormGrouping` MUST include: `formGroupId`, `containerNodeId`, `memberNodeIds` (input field node IDs), and optional associated submit `buttonNodeId` (PROPOSED).

**Upstream / downstream integration**

- **FR-016**: System MUST accept input derived from successful `extractDesign()` output — hierarchy plus variables/components dataset at minimum; MUST NOT re-implement extraction logic (GR-002; module boundary).
- **FR-017**: System MUST depend on `@ux-validator/design-extractor` types — classifier MUST NOT duplicate hierarchy or extraction models (GR-004).
- **FR-018**: System MUST document that `ClassifiedComponent` records are consumed by downstream UX rule stories (US-024 Forms, US-025 Buttons, and broader US-019–US-030 rule engine) — no rule evaluation in this story.
- **FR-019**: System MUST document future `classifyComponents(designExtractionResult)` composer that chains US-016, US-017, and US-018 — composer implementation MAY be deferred; US-016 delivers the interactive slice only (architecture context — PROPOSED).

**Testing**

- **FR-020**: Interactive classification business logic MUST have unit tests covering button classification, input field classification, form grouping, empty dataset, and error paths (GR-040).
- **FR-021**: Unit tests MUST use fixture JSON representing Figma subtree and extraction outputs — no live Figma API (GR-040).
- **FR-022**: Fixture-based classification precision MUST be ≥80% on the agreed interactive component fixture set [PROPOSED — precision metric; fixture set defined during implementation planning].

**Boundaries**

- **FR-023**: System MUST NOT classify navigation bars, cards, dialogs, modals, tabs, menus, lists, tables, badges, chips, alerts, avatars, images, or icons — owned by US-017 and US-018.
- **FR-024**: System MUST NOT evaluate UX rules or produce rule findings — deferred to US-024, US-025, and US-019–US-030.
- **FR-025**: System MUST NOT implement async worker orchestration — deferred to US-035.
- **FR-026**: System MUST NOT implement ephemeral storage — deferred to US-042.
- **FR-027**: System MUST NOT add new public HTTP API endpoints.
- **FR-028**: System MUST NOT modify `apps/api` or `apps/web`.

### Key Entities

- **InteractiveComponentType**: Enumeration of interactive types owned by US-016. Values: `button`, `input_field`, `form`. Note: `form` as a type applies to form container nodes when explicitly classified; form membership is primarily expressed via `FormGrouping` and `formGroupId` on member components (PROPOSED).
- **ClassifiedComponent**: A design element labeled with an interactive type. Attributes: `nodeId`, `componentType`, `name?`, `parentNodeId?`, `formGroupId?`, `componentId?` (when matched via instance), `classificationMethod` (`instance_match` | `heuristic` — PROPOSED).
- **FormGrouping**: Identified collection of input fields forming a form. Attributes: `formGroupId`, `containerNodeId`, `memberNodeIds[]`, `buttonNodeId?`, `name?`.
- **InteractiveClassificationDataset**: Classification output for one run. Attributes: `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedComponents[]`, `formGroupings[]`, `classifiedAt`.
- **InteractiveClassificationInput**: Classification input scoped to one frame subtree. Attributes: provenance IDs, `DesignHierarchy`, `VariablesComponentsDataset` (instances and definitions), optional references to layout/media datasets for consumer joins (PROPOSED).
- **InteractiveClassificationResult**: Discriminated union — success with `InteractiveClassificationDataset` or structured `ClassificationError`.

## Non-Functional Requirements

### Performance

- **NFR-001**: Interactive classification for a typical frame subtree SHOULD complete in under 2 seconds [ASSUMPTION — supports BRD §8 total pipeline budget; not independently verified].

### Security

- **NFR-002**: No token handling in classifier package; no secrets in classification output (GR-032).

### Reliability

- **NFR-003**: Empty classification dataset is a valid success outcome — not an error (PROPOSED).
- **NFR-004**: Deterministic output for identical input — same classifications on repeated runs (BRD §8 Maintainability).

### Accessibility

- Not applicable — no UI. Classified interactive components support downstream accessibility and form UX validation (US-024, US-025).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture with button-pattern elements, classification labels all expected buttons as `button` (US-016 AC1).
- **SC-002**: Given fixture with input-field-pattern elements, classification labels all expected input fields as `input_field` (US-016 AC2).
- **SC-003**: Given fixture with grouped input fields in a form structure, classification produces at least one `FormGrouping` with correct member references (US-016 AC3).
- **SC-004**: Given fixture with no interactive patterns, classification returns success with empty arrays (PROPOSED).
- **SC-005**: Fixture-based classification precision ≥80% on the interactive component fixture set (PROPOSED — BRD §11 high accuracy; backlog US-016 notes).
- **SC-006**: Unit tests pass with ≥80% line coverage on interactive classification module (GR-040).
- **SC-007**: Classification types importable from `@ux-validator/component-classifier` without circular dependency on `@ux-validator/design-extractor` (GR-004).
- **SC-008**: `classifyInteractiveComponents` callable independently of async worker — same library boundary pattern as extractors (US-035 integration boundary — PROPOSED).

## Confirmed Facts

- **CF-001**: US-010 through US-015 are **COMPLETE** in `packages/design-extractor` with `extractDesign()` composer returning hierarchy, typography, colors, layout, media, and variables/components datasets.
- **CF-002**: BRD §7.4 lists Buttons, Input fields, and Forms as required component classification categories; US-016 owns exactly these three types for EPIC-04.
- **CF-003**: BRD §7.5 and §9 define downstream form and button UX rules consuming classified components (US-024, US-025).
- **CF-004**: `ComponentInstanceEntry` and `ComponentDefinitionEntry` types exist in `@ux-validator/design-extractor` (US-015).
- **CF-005**: Module boundary: classification in `component-classifier`, extraction in `design-extractor` — no classification logic in extractor package (implementation-guidelines.md).
- **CF-006**: US-035 worker and US-042 storage are NOT implemented.
- **CF-007**: Pipeline stage `component_classification` is PROPOSED after `design_extraction` (implementation-guidelines.md).
- **CF-008**: BRD §11 cites high accuracy in component classification as a project success metric.

## Assumptions

- **A-001 (Non-blocking)**: MVP classification uses deterministic heuristics over instance metadata, definition names, hierarchy parent-child structure, and node naming — not ML/AI.
- **A-002 (Non-blocking)**: `ComponentInstanceEntry` match against `ComponentDefinitionEntry` by `componentId` is the highest-confidence classification signal.
- **A-003 (Non-blocking)**: Form grouping requires at least two classified `input_field` members within a shared ancestor container (PROPOSED).
- **A-004 (Non-blocking)**: When instance metadata and heuristics conflict, instance match wins (PROPOSED).
- **A-005 (Non-blocking)**: Layout and media datasets are optional enrichment joins — not required for minimum viable classification input.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-010** | **COMPLETE** | Provides `DesignHierarchy`, subtree scope |
| **US-011** | **COMPLETE** | Sibling extraction output in `extractDesign()` |
| **US-012** | **COMPLETE** | Sibling extraction output |
| **US-013** | **COMPLETE** | Optional layout join for structural heuristics |
| **US-014** | **COMPLETE** | Optional media join for icon context |
| **US-015** | **COMPLETE** | Provides `ComponentInstanceEntry`, `ComponentDefinitionEntry` |
| US-017 | **NOT COMPLETE** | Sibling classifier — navigation/container types |
| US-018 | **NOT COMPLETE** | Sibling classifier — data display/media types |
| US-024 | **NOT COMPLETE** | Downstream form rule consumer |
| US-025 | **NOT COMPLETE** | Downstream button rule consumer |
| US-035 | **NOT COMPLETE** | Pipeline orchestration — invokes classification in `component_classification` stage |
| US-042 | **NOT COMPLETE** | Ephemeral storage |

## Out Of Scope

- Navigation bars, cards, dialogs, modals, tabs, menus (US-017)
- Lists, tables, badges, chips, alerts, avatars, images, icons (US-018)
- Full `classifyComponents()` composer merging US-016/017/018 results (PROPOSED — future orchestration within package)
- UX rule evaluation or findings (US-024, US-025, US-019–US-030)
- Machine learning or AI-based classification
- Async worker pipeline implementation (US-035)
- Ephemeral storage (US-042)
- UI changes
- HTTP API endpoints
- `apps/api` and `apps/web` changes
- Design extraction logic (US-010–US-015)

## Open Questions

- **OQ-01 (Non-blocking)**: Minimum heuristic signals for button vs decorative frame? [PROPOSED: instance definition name/key + naming patterns; detailed rules in plan.md]
- **OQ-02 (Non-blocking)**: Maximum ancestor depth when resolving form container? [PROPOSED: nearest FRAME/GROUP ancestor containing ≥2 input fields]
- **OQ-03 (Non-blocking)**: Classify form container node as `componentType: form` in addition to `FormGrouping`, or grouping-only? [PROPOSED: `FormGrouping` is canonical; optional `form` type on container when heuristics identify explicit Form component instance]
- **OQ-04 (Non-blocking)**: Fixture set composition and ground-truth labeling process for ≥80% precision gate? [PROPOSED: defined in plan.md with labeled fixtures per pattern type]
- **OQ-05 (Blocking for precision SC-005)**: Exact precision formula — per-node accuracy vs per-category recall? [NEEDS CLARIFICATION: PROPOSED — macro-averaged per-category recall across button, input_field, form_grouping fixtures]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-004 | US-016 scope | BRD §7.4; architecture implementation-guidelines.md |
| FR-005 | US-016 AC1 | BRD §7.4 Buttons |
| FR-006 | US-016 AC2 | BRD §7.4 Input fields |
| FR-007 | US-016 AC3 | BRD §7.4 Forms |
| FR-008–FR-012 | Architecture context | design-extraction-integration.md; validation-entry-workflow |
| FR-013 | GR-022 | Constitution |
| FR-014–FR-015 | US-016 AC; entities | Key Entities section |
| FR-016–FR-019 | US-010–US-015; downstream | extractDesign(); US-024, US-025 |
| FR-020–FR-022 | GR-040; BRD §11 | Constitution; backlog US-016 notes |
| FR-023–FR-028 | Scope boundaries | US-017, US-018, US-035 |
| NFR-001–NFR-004 | BRD §8 | Performance, reliability |
| SC-001–SC-003 | US-016 AC1–AC3 | Backlog acceptance criteria |
| SC-004 | Empty-dataset posture | design-extraction-integration.md |
| SC-005 | BRD §11 | Backlog US-016 notes |
| SC-006 | GR-040 | Constitution |
| SC-007 | GR-004 | Constitution |
| SC-008 | US-035 boundary | Extraction library pattern |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-010–US-015 | **Upstream** — provides `extractDesign()` output and shared types |
| US-017 | **Sibling** — navigation/container classification in same package |
| US-018 | **Sibling** — data display/media classification in same package |
| US-024 | **Downstream** — form UX rule consumer |
| US-025 | **Downstream** — button UX rule consumer |
| US-035 | **Orchestrator** — invokes classification in `component_classification` stage |
| US-042 | **Storage** — ephemeral retention of classification artifacts |
