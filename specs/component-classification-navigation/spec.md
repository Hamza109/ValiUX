# Feature Specification: Classify Navigation and Container Components

**Feature Branch**: `017-component-classification-navigation`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id`; navigation and container component classification runs on nodes within the **linked frame subtree** (from US-010 hierarchy).
- **No file-level frame selection**: Classification MUST NOT assume file-only URLs or frame picker flows.
- **Upstream**: US-010 `DesignHierarchy` rooted at job `figmaNodeId` — not discovered from a file frame list.

**Input**: User description: "As the validation system, I want to classify navigation bars, cards, dialogs, modals, tabs, and menus so navigation and container UX rules can be applied."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Classify Navigation Bar and Menu Patterns (Priority: P1)

Given extracted design data within the target frame subtree, the system identifies elements matching navigation bar and menu patterns and labels them accordingly so navigation UX rules can target structural navigation elements accurately.

**Why this priority**: Core MVP classification capability (US-017 AC1; BRD §7.4 Navigation bars, Menus; downstream US-026 navigation rules).

**Independent Test**: Provide fixture subtree with component instances and frames matching navigation patterns (e.g., design-system Navbar/Header instances, horizontal nav frames, dropdown/menu instances); run navigation classification; verify each matching element is labeled `nav_bar` or `menu` with node reference and traceable classification metadata.

**Acceptance Scenarios**:

1. **Given** extracted elements matching navigation bar patterns, **When** navigation classification runs, **Then** matching elements are labeled as `nav_bar` (US-017 AC1; BRD §7.4).
2. **Given** extracted elements matching menu patterns, **When** navigation classification runs, **Then** matching elements are labeled as `menu` (US-017 AC1; BRD §7.4).
3. **Given** a `ComponentInstanceEntry` whose master definition name or key indicates a navigation bar or menu component, **When** classification runs, **Then** the instance is classified with the matching navigation type, referencing `instanceNodeId` and `componentId` (PROPOSED — high-signal path via US-015).
4. **Given** a node with navigation-like naming or structural pattern but no component instance, **When** deterministic heuristics run, **Then** the node MAY be classified as `nav_bar` or `menu` when heuristic confidence meets the fixture recall threshold (PROPOSED — heuristic fallback).
5. **Given** a classified navigation component, **When** downstream navigation rules run (future US-026), **Then** the rule engine can filter `ClassifiedComponent` records by `componentType: nav_bar` or `componentType: menu` without re-classifying (PROPOSED).

---

### User Story 2 — Classify Container Element Patterns (Priority: P1)

Given extracted design data within the target frame subtree, the system identifies elements matching card, dialog, modal, and tab container patterns and labels them accordingly so structural and container UX rules can evaluate layout, hierarchy, and interaction affordances at the component level.

**Why this priority**: Core MVP classification capability (US-017 AC2; BRD §7.4 Cards, Dialogs, Modals, Tabs).

**Independent Test**: Provide fixture subtree with card instances, dialog/modal overlays, and tab group frames; run navigation classification; verify each matching element is labeled `card`, `dialog`, `modal`, or `tab` as appropriate.

**Acceptance Scenarios**:

1. **Given** extracted elements matching card patterns, **When** navigation classification runs, **Then** matching elements are labeled as `card` (US-017 AC2; BRD §7.4).
2. **Given** extracted elements matching dialog patterns, **When** navigation classification runs, **Then** matching elements are labeled as `dialog` (US-017 AC2; BRD §7.4).
3. **Given** extracted elements matching modal patterns, **When** navigation classification runs, **Then** matching elements are labeled as `modal` (US-017 AC2; BRD §7.4).
4. **Given** extracted elements matching tab patterns, **When** navigation classification runs, **Then** matching elements are labeled as `tab` (US-017 AC2; BRD §7.4).
5. **Given** a `ComponentInstanceEntry` whose master definition indicates a Card, Dialog, Modal, or Tab component, **When** classification runs, **Then** the instance is classified with the matching container type (PROPOSED — high-signal path via US-015).
6. **Given** a node classified with conflicting container or navigation signals, **When** classification resolves conflict, **Then** exactly one `componentType` is assigned per node — no duplicate classifications for the same `nodeId` (PROPOSED).

---

### User Story 3 — Consume Design Extraction Output (Priority: P1)

Navigation and container classification operates on the same target frame subtree as design extraction, consuming shared types from `@ux-validator/design-extractor` and extending `@ux-validator/component-classifier` established by US-016 without duplicating extraction logic.

**Why this priority**: US-017 depends on US-010 through US-016; extends the classifier package as downstream consumer per architecture boundary.

**Independent Test**: Run `extractDesign()` on a fixture, pass result to `classifyNavigationComponents()`; verify all classified node IDs exist in source hierarchy subtree and provenance metadata matches extraction `rootNodeId`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` from `extractDesign()`, **When** navigation classification runs, **Then** it accepts input comprising hierarchy, variables/components dataset (instances and definitions), and provenance IDs scoped to the same frame subtree (US-010–US-015 dependency).
2. **Given** `ComponentInstanceEntry` records from US-015, **When** classification runs, **Then** instance metadata (`instanceNodeId`, `componentId`, `name`, `overrides`) is a primary classification signal (architecture handoff — design-extraction-integration.md).
3. **Given** optional layout dataset from US-013, **When** classifiers need auto-layout structure or constraint context (e.g., horizontal nav bars, tab rows), **Then** classifiers join by `nodeId` without duplicating layout fields on `ClassifiedComponent` (PROPOSED — consumer join pattern).
4. **Given** shared types exported from `@ux-validator/component-classifier`, **When** downstream rule stories import them, **Then** no circular dependency with `@ux-validator/design-extractor` (GR-004).

---

### User Story 4 — Succeed with Empty Classification (Priority: P1)

Designs with no recognizable navigation bars, menus, cards, dialogs, modals, or tabs must not fail classification when the subtree is otherwise valid.

**Why this priority**: Consistent with US-016 empty-dataset posture and US-011–US-015 extraction posture; prevents false pipeline failures on frames without navigation/container patterns.

**Independent Test**: Provide fixture with layout and typography only (no navigation/container patterns); run navigation classification; verify success with empty `classifiedComponents` — no error.

**Acceptance Scenarios**:

1. **Given** a subtree with no elements matching navigation or container patterns, **When** classification completes, **Then** classification succeeds with empty `classifiedComponents` (PROPOSED — parallel to US-016 empty-dataset posture).
2. **Given** an empty navigation classification dataset, **When** downstream navigation UX rules run (future US-026), **Then** rules evaluate against zero classified components without classification-level failure (PROPOSED).

---

### User Story 5 — Extend Component Classification Composer (Priority: P1)

The shared `classifyComponents()` composer established as a stub in US-016 MUST be extended to invoke navigation classification alongside interactive classification, preserving namespaced dataset slices for future US-018 integration.

**Why this priority**: Architecture decision in US-016 plan — single package composer chains US-016, US-017, and US-018; US-017 delivers the navigation/container slice.

**Independent Test**: Run `classifyComponents()` on a fixture with both interactive and navigation/container patterns; verify result dataset includes `interactive` slice from US-016 and `navigation` slice from US-017; US-018 slice remains stubbed.

**Acceptance Scenarios**:

1. **Given** valid classification input, **When** `classifyComponents()` runs, **Then** it invokes `classifyInteractiveComponents()` and `classifyNavigationComponents()` and merges results into a namespaced `ComponentClassificationDataset` (PROPOSED — US-016 FR-019 extension).
2. **Given** navigation classification fails with structured error, **When** `classifyComponents()` runs, **Then** the composer returns the structured error without partial success (PROPOSED — fail-fast consistent with US-016 stub).
3. **Given** interactive classification succeeds and navigation classification succeeds with empty arrays, **When** `classifyComponents()` runs, **Then** overall classification succeeds (PROPOSED).
4. **Given** `classifyComponents()` completes, **When** US-018 is not yet implemented, **Then** the data-display slice remains empty or stubbed — no US-018 logic in US-017 scope (PROPOSED).

---

### User Story 6 — Fail Gracefully on Invalid Input (Priority: P2)

Malformed or inconsistent classification input must return structured errors — not unhandled exceptions.

**Why this priority**: Consistent with US-016 error posture; BRD §8 Reliability; GR-022.

**Independent Test**: Provide classification input with missing hierarchy or mismatched `rootNodeId`; verify structured error in discriminated union result — no thrown exception at package boundary.

**Acceptance Scenarios**:

1. **Given** classification input with null or missing required hierarchy reference, **When** classification runs, **Then** a structured error is returned (GR-012; BRD §8).
2. **Given** `rootNodeId` on input mismatches hierarchy `rootNodeId`, **When** classification runs, **Then** structured error is returned consistent with extraction integrity checks (PROPOSED).
3. **Given** any classification failure path, **When** the function returns, **Then** it MUST NOT throw unhandled exceptions at package boundary (GR-022).

---

### Edge Cases

- **Design-system nav/menu/card/dialog/modal/tab instances**: Classify via `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId` (PROPOSED — primary high-signal path).
- **Non-component heuristic matches**: FRAME/GROUP nodes with naming patterns (e.g., "Navbar", "Card", "Modal", "Tab") MAY be classified when instance metadata is absent (PROPOSED).
- **Auto-layout structure signals**: Horizontal auto-layout containers with repeated child items MAY contribute to `nav_bar`, `menu`, or `tab` heuristics when instance metadata is absent (PROPOSED — high-signal structural path via US-013 layout join).
- **Dialog vs modal distinction**: When both signals appear, instance definition name/key takes precedence; heuristic fallback assigns one type per node [NEEDS CLARIFICATION: deterministic dialog vs modal heuristic rules — PROPOSED: overlay/full-screen naming patterns distinguish modal; inline/sheet naming patterns distinguish dialog].
- **Tab vs nav_bar conflict**: Horizontal item row at page top MAY match both patterns — instance match wins; otherwise nearest naming pattern or tab-specific child structure (e.g., active/inactive tab states) determines assignment (PROPOSED).
- **Hidden/invisible layers**: Include if present in subtree JSON; classification does not filter visibility (PROPOSED — rules may flag separately).
- **Duplicate instance and heuristic signals**: One `componentType` per `nodeId`; instance match takes precedence over name and layout heuristics (PROPOSED).
- **Nested cards or menus**: Each qualifying node MAY be classified independently; classification does not collapse nested containers into a single record unless each node independently matches (PROPOSED).
- **Nodes outside frame subtree**: MUST NOT be classified — scope limited to extraction subtree (validation-entry-workflow).
- **Overlap with US-016 interactive types**: A node already classified as `button`, `input_field`, or `form` by interactive classification is out of US-017 scope for reclassification — navigation classifier operates on its own slice; composer merge preserves one record per slice per `nodeId` [PROPOSED — cross-slice duplicate `nodeId` allowed across slices only when types are from different classification domains; same-slice duplicate prohibited].

## Requirements *(mandatory)*

### Functional Requirements

**Package extension (`packages/component-classifier`)**

- **FR-001**: System MUST extend `@ux-validator/component-classifier` with navigation and container component classification — US-017 scope only (BRD §7.4 Navigation bars, Menus, Cards, Dialogs, Modals, Tabs; architecture — implementation-guidelines.md).
- **FR-002**: System MUST expose `classifyNavigationComponents(input)` returning `NavigationClassificationResult` as the primary public entry point for US-017 scope.
- **FR-003**: System MUST export shared types (`NavigationComponentType`, `NavigationClassificationDataset`, `NavigationClassificationInput`, `NavigationClassificationResult`) from `@ux-validator/component-classifier`, reusing `ClassifiedComponent` and `ClassificationError` from US-016 where applicable.
- **FR-004**: System MUST extend the unified `ComponentType` enumeration to include US-017 values: `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab` — in addition to US-016 values (`button`, `input_field`, `form`) and reserved US-018 values defined in the shared type stub (PROPOSED — unified taxonomy across EPIC-04 slices).
- **FR-005**: System MUST define `NavigationComponentType` as exactly: `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab` — no other BRD §7.4 types in US-017 scope.

**Classification behavior — navigation patterns (AC1)**

- **FR-006**: System MUST classify elements matching navigation bar patterns as `nav_bar` (US-017 AC1; BRD §7.4).
- **FR-007**: System MUST classify elements matching menu patterns as `menu` (US-017 AC1; BRD §7.4).

**Classification behavior — container patterns (AC2)**

- **FR-008**: System MUST classify elements matching card patterns as `card` (US-017 AC2; BRD §7.4).
- **FR-009**: System MUST classify elements matching dialog patterns as `dialog` (US-017 AC2; BRD §7.4).
- **FR-010**: System MUST classify elements matching modal patterns as `modal` (US-017 AC2; BRD §7.4).
- **FR-011**: System MUST classify elements matching tab patterns as `tab` (US-017 AC2; BRD §7.4).

**Classification behavior — shared rules**

- **FR-012**: System MUST assign at most one `NavigationComponentType` per classified `nodeId` within a single navigation classification run (PROPOSED).
- **FR-013**: System MUST use deterministic heuristics for MVP classification — NOT machine learning or AI inference (architecture constraint; BRD §12 risk mitigation — deterministic rules first).
- **FR-014**: System MUST consume `ComponentInstanceEntry` and `ComponentDefinitionEntry` from US-015 as high-signal classification inputs (design-extraction-integration.md).
- **FR-015**: System MUST use optional layout dataset joins from US-013 for auto-layout and structural heuristics when instance metadata is insufficient (PROPOSED — consumer join pattern).
- **FR-016**: System MUST scope classification to the target frame subtree identified by extraction provenance (`rootNodeId`, `hierarchyRootNodeId`) — not whole-file discovery (validation-entry-workflow).
- **FR-017**: System MUST succeed with empty `classifiedComponents` when no navigation or container patterns match (PROPOSED — empty-dataset posture).

**Result contract**

- **FR-018**: System MUST return `NavigationClassificationResult` as a discriminated union — success with dataset or structured error — never throw at package boundary (GR-022).
- **FR-019**: Each navigation-slice `ClassifiedComponent` MUST include: `nodeId`, `componentType`, `name` (when available), `parentNodeId`, and `classificationMethod` (`instance_match` | `heuristic` — PROPOSED); MUST NOT require `formGroupId` (interactive-only field from US-016).

**Composer integration**

- **FR-020**: System MUST extend `classifyComponents()` to invoke `classifyNavigationComponents()` and include a `navigation` slice in `ComponentClassificationDataset` alongside the existing `interactive` slice (US-016 FR-019 extension).
- **FR-021**: System MUST leave US-018 data-display classification as stub/empty in `classifyComponents()` — no US-018 logic in US-017 scope (PROPOSED).
- **FR-022**: System MUST extend `docs/architecture/component-classification-integration.md` with US-017 stage flow, input mapping, empty-dataset behavior, and composer merge semantics (US-016 plan decision — PROPOSED; document creation/extension in US-017).

**Upstream / downstream integration**

- **FR-023**: System MUST accept input derived from successful `extractDesign()` output — hierarchy plus variables/components dataset at minimum; MUST NOT re-implement extraction logic (GR-002; module boundary).
- **FR-024**: System MUST depend on `@ux-validator/design-extractor` types and US-016 classifier types — classifier MUST NOT duplicate hierarchy or extraction models (GR-004).
- **FR-025**: System MUST document that navigation-slice `ClassifiedComponent` records are consumed by downstream UX rule stories (US-026 Navigation, and broader US-019–US-030 rule engine) — no rule evaluation in this story.

**Testing**

- **FR-026**: Navigation classification business logic MUST have unit tests covering navigation bar, menu, card, dialog, modal, and tab classification, empty dataset, composer merge, and error paths (GR-040).
- **FR-027**: Unit tests MUST use fixture JSON representing Figma subtree and extraction outputs — no live Figma API (GR-040).
- **FR-028**: Fixture-based classification recall MUST use macro-averaged per-category recall ≥80% on the agreed navigation/container fixture set (PROPOSED — aligns with US-016 OQ-05 resolution: macro-averaged per-category recall).

**Boundaries**

- **FR-029**: System MUST NOT classify buttons, input fields, or forms — owned by US-016.
- **FR-030**: System MUST NOT classify lists, tables, badges, chips, alerts, avatars, images, or icons — owned by US-018.
- **FR-031**: System MUST NOT evaluate UX rules or produce rule findings — deferred to US-026 and US-019–US-030.
- **FR-032**: System MUST NOT implement async worker orchestration — deferred to US-035.
- **FR-033**: System MUST NOT implement ephemeral storage — deferred to US-042.
- **FR-034**: System MUST NOT add new public HTTP API endpoints.
- **FR-035**: System MUST NOT modify `apps/api` or `apps/web`.

### Key Entities

- **ComponentType**: Unified enumeration spanning EPIC-04 classification slices. US-017 extends with: `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab`. US-016 contributes: `button`, `input_field`, `form`. US-018 values reserved in shared stub (PROPOSED).
- **NavigationComponentType**: Enumeration of navigation and container types owned by US-017. Values: `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab`.
- **ClassifiedComponent**: Reused from US-016. A design element labeled with a component type. Attributes: `nodeId`, `componentType`, `name?`, `parentNodeId?`, `componentId?` (when matched via instance), `classificationMethod` (`instance_match` | `heuristic` — PROPOSED). Navigation slice entries use `NavigationComponentType` values for `componentType`.
- **NavigationClassificationDataset**: Classification output for one navigation/container run. Attributes: `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedComponents[]`, `classifiedAt`.
- **NavigationClassificationInput**: Classification input scoped to one frame subtree. Attributes: provenance IDs, `DesignHierarchy`, `VariablesComponentsDataset` (instances and definitions), optional reference to layout dataset for structural heuristics (PROPOSED).
- **NavigationClassificationResult**: Discriminated union — success with `NavigationClassificationDataset` or structured `ClassificationError` (shared error type from US-016 — PROPOSED).
- **ComponentClassificationDataset**: Composer output extended by US-017. Attributes: namespaced slices — `interactive` (US-016), `navigation` (US-017), `dataDisplay` stub (US-018 — PROPOSED).
- **ComponentClassificationResult**: Composer discriminated union — success with `ComponentClassificationDataset` or structured error (US-016 stub extended — PROPOSED).

## Non-Functional Requirements

### Performance

- **NFR-001**: Navigation classification for a typical frame subtree SHOULD complete in under 2 seconds [ASSUMPTION — supports BRD §8 total pipeline budget; not independently verified].

### Security

- **NFR-002**: No token handling in classifier package; no secrets in classification output (GR-032).

### Reliability

- **NFR-003**: Empty navigation classification dataset is a valid success outcome — not an error (PROPOSED).
- **NFR-004**: Deterministic output for identical input — same classifications on repeated runs (BRD §8 Maintainability).

### Accessibility

- Not applicable — no UI. Classified navigation and container components support downstream navigation UX validation (US-026) and structural analysis in reports.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture with navigation bar-pattern elements, classification labels all expected elements as `nav_bar` (US-017 AC1).
- **SC-002**: Given fixture with menu-pattern elements, classification labels all expected elements as `menu` (US-017 AC1).
- **SC-003**: Given fixture with card-pattern elements, classification labels all expected elements as `card` (US-017 AC2).
- **SC-004**: Given fixture with dialog-pattern elements, classification labels all expected elements as `dialog` (US-017 AC2).
- **SC-005**: Given fixture with modal-pattern elements, classification labels all expected elements as `modal` (US-017 AC2).
- **SC-006**: Given fixture with tab-pattern elements, classification labels all expected elements as `tab` (US-017 AC2).
- **SC-007**: Given fixture with no navigation or container patterns, classification returns success with empty `classifiedComponents` (PROPOSED).
- **SC-008**: Fixture-based macro-averaged per-category recall ≥80% on the navigation/container fixture set across all six US-017 categories (PROPOSED — aligns with US-016 OQ-05 resolution; BRD §11 high accuracy).
- **SC-009**: Unit tests pass with ≥80% line coverage on navigation classification module (GR-040).
- **SC-010**: Navigation classification types importable from `@ux-validator/component-classifier` without circular dependency on `@ux-validator/design-extractor` (GR-004).
- **SC-011**: `classifyNavigationComponents` and extended `classifyComponents` callable independently of async worker — same library boundary pattern as US-016 (US-035 integration boundary — PROPOSED).

## Confirmed Facts

- **CF-001**: US-010 through US-015 are **COMPLETE** in `packages/design-extractor` with `extractDesign()` composer returning hierarchy, typography, colors, layout, media, and variables/components datasets.
- **CF-002**: BRD §7.4 lists Navigation bars, Menus, Cards, Dialogs, Modals, and Tabs as required component classification categories; US-017 owns exactly these six types for EPIC-04.
- **CF-003**: BRD §7.5 Navigation defines downstream navigation UX rules (consistency, active states, touch target size, menu hierarchy) consuming classified navigation components (US-026).
- **CF-004**: `ComponentInstanceEntry` and `ComponentDefinitionEntry` types exist in `@ux-validator/design-extractor` (US-015).
- **CF-005**: Module boundary: classification in `component-classifier`, extraction in `design-extractor` — no classification logic in extractor package (implementation-guidelines.md).
- **CF-006**: US-016 establishes `@ux-validator/component-classifier` with `classifyInteractiveComponents()`, shared `ClassifiedComponent`, and `classifyComponents()` composer stub chaining US-016 only (specs/component-classification-interactive/spec.md).
- **CF-007**: US-035 worker and US-042 storage are NOT implemented.
- **CF-008**: Pipeline stage `component_classification` is PROPOSED after `design_extraction` (implementation-guidelines.md).
- **CF-009**: BRD §11 cites high accuracy in component classification as a project success metric.
- **CF-010**: US-016 OQ-05 resolved to macro-averaged per-category recall as the fixture quality gate metric (specs/component-classification-interactive/plan.md).

## Assumptions

- **A-001 (Non-blocking)**: MVP classification uses deterministic heuristics over instance metadata, definition names, hierarchy parent-child structure, node naming, and optional auto-layout structure — not ML/AI.
- **A-002 (Non-blocking)**: `ComponentInstanceEntry` match against `ComponentDefinitionEntry` by `componentId` is the highest-confidence classification signal.
- **A-003 (Non-blocking)**: When instance metadata and heuristics conflict, instance match wins (PROPOSED).
- **A-004 (Non-blocking)**: Layout dataset from US-013 is optional enrichment for structural heuristics — not required for minimum viable classification input.
- **A-005 (Non-blocking)**: `NavigationComponentType` values use snake_case identifiers (`nav_bar`, not `navigation_bar`) for consistency with existing classifier naming conventions (PROPOSED).

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-010** | **COMPLETE** | Provides `DesignHierarchy`, subtree scope |
| **US-011** | **COMPLETE** | Sibling extraction output in `extractDesign()` |
| **US-012** | **COMPLETE** | Sibling extraction output |
| **US-013** | **COMPLETE** | Optional layout join for auto-layout/structural heuristics |
| **US-014** | **COMPLETE** | Sibling extraction output |
| **US-015** | **COMPLETE** | Provides `ComponentInstanceEntry`, `ComponentDefinitionEntry` |
| **US-016** | **NOT COMPLETE** | **Required** — establishes `@ux-validator/component-classifier`, shared types, composer stub |
| US-018 | **NOT COMPLETE** | Sibling classifier — data display/media types; stub in composer |
| US-026 | **NOT COMPLETE** | Downstream navigation rule consumer |
| US-035 | **NOT COMPLETE** | Pipeline orchestration — invokes classification in `component_classification` stage |
| US-042 | **NOT COMPLETE** | Ephemeral storage |

## Out Of Scope

- Buttons, input fields, forms (US-016)
- Lists, tables, badges, chips, alerts, avatars, images, icons (US-018)
- Full US-018 `dataDisplay` slice implementation
- UX rule evaluation or findings (US-026, US-019–US-030)
- Machine learning or AI-based classification
- Async worker pipeline implementation (US-035)
- Ephemeral storage (US-042)
- UI changes
- HTTP API endpoints
- `apps/api` and `apps/web` changes
- Design extraction logic (US-010–US-015)

## Open Questions

- **OQ-01 (Non-blocking)**: Deterministic heuristic rules distinguishing `dialog` from `modal` when instance metadata is absent? [PROPOSED: naming patterns and overlay/full-screen structural signals; detailed rules in plan.md]
- **OQ-02 (Non-blocking)**: Deterministic heuristic rules distinguishing `tab` from `nav_bar` for horizontal item rows? [PROPOSED: tab-specific naming, active-state child patterns, or tab component instance keys; detailed rules in plan.md]
- **OQ-03 (Non-blocking)**: Fixture set composition and ground-truth labeling process for ≥80% recall gate? [PROPOSED: defined in plan.md with labeled fixtures per pattern type]
- **OQ-04 (Non-blocking)**: Should `menu` classification include dropdown/popover containers only, or also inline navigation link groups? [PROPOSED: both when naming/instance signals match menu pattern]
- **OQ-05 (Non-blocking)**: Cross-slice `nodeId` overlap policy when the same node could appear in both interactive and navigation slices? [PROPOSED: allowed — each slice is independent; rule engine joins by `nodeId` and `componentType` domain]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-005 | US-017 scope | BRD §7.4; architecture implementation-guidelines.md |
| FR-006–FR-007 | US-017 AC1 | BRD §7.4 Navigation bars, Menus |
| FR-008–FR-011 | US-017 AC2 | BRD §7.4 Cards, Dialogs, Modals, Tabs |
| FR-012–FR-017 | Architecture context | US-016 patterns; validation-entry-workflow; design-extraction-integration.md |
| FR-018–FR-019 | Result contract | US-016 ClassifiedComponent pattern; GR-022 |
| FR-020–FR-022 | Composer; integration doc | US-016 FR-019; US-016 plan.md |
| FR-023–FR-025 | US-010–US-016; downstream | extractDesign(); US-026 |
| FR-026–FR-028 | GR-040; BRD §11; US-016 OQ-05 | Constitution; US-016 plan.md precision gate |
| FR-029–FR-035 | Scope boundaries | US-016, US-018, US-035 |
| NFR-001–NFR-004 | BRD §8 | Performance, reliability |
| SC-001–SC-002 | US-017 AC1 | Backlog acceptance criteria |
| SC-003–SC-006 | US-017 AC2 | Backlog acceptance criteria |
| SC-007 | Empty-dataset posture | US-016 spec; design-extraction-integration.md |
| SC-008 | BRD §11; US-016 OQ-05 | Macro recall gate resolution |
| SC-009 | GR-040 | Constitution |
| SC-010 | GR-004 | Constitution |
| SC-011 | US-035 boundary | US-016 library pattern |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-010–US-015 | **Upstream** — provides `extractDesign()` output and shared types |
| US-016 | **Required upstream** — establishes classifier package, shared types, composer stub |
| US-018 | **Sibling** — data display/media classification in same package; stub in composer |
| US-026 | **Downstream** — navigation UX rule consumer |
| US-035 | **Orchestrator** — invokes classification in `component_classification` stage |
| US-042 | **Storage** — ephemeral retention of classification artifacts |
