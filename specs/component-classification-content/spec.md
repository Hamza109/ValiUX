# Feature Specification: Classify Content and Status Components

**Feature Branch**: `018-component-classification-content`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id`; content and status component classification runs on nodes within the **linked frame subtree** (from US-010 hierarchy).
- **No file-level frame selection**: Classification MUST NOT assume file-only URLs or frame picker flows.
- **Upstream**: US-010 `DesignHierarchy` rooted at job `figmaNodeId` — not discovered from a file frame list.
- **Media boundary (overlap resolution)**: US-014 owns `MediaEntry` / `MediaDataset` extraction. US-018 **classifies** images and icons by joining `MediaEntry` records by `nodeId` plus hierarchy context — MUST NOT re-extract media metadata (design-extraction-integration.md; design-media-extraction spec).
- **Instance boundary**: US-015 `ComponentInstanceEntry` is the high-signal path for badge, chip, alert, and avatar patterns.

**Input**: User description: "As the validation system, I want to classify lists, tables, badges, chips, alerts, avatars, images, and icons so content and status element issues can be reported at the component level."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Classify List and Table Structures (Priority: P1)

Given extracted design data within the target frame subtree, the system identifies elements matching list and table structural patterns and labels them accordingly so content-layout UX rules can target repeating data structures at the component level.

**Why this priority**: Core MVP classification capability (US-018 AC1; BRD §7.4 Lists, Tables).

**Independent Test**: Provide fixture subtree with vertical list frames (repeated row items), table/grid layouts, and design-system List/Table component instances; run content classification; verify each matching element is labeled `list` or `table` with node reference and traceable classification metadata.

**Acceptance Scenarios**:

1. **Given** extracted elements matching list structural patterns, **When** content classification runs, **Then** matching elements are labeled as `list` (US-018 AC1; BRD §7.4).
2. **Given** extracted elements matching table structural patterns, **When** content classification runs, **Then** matching elements are labeled as `table` (US-018 AC1; BRD §7.4).
3. **Given** a `ComponentInstanceEntry` whose master definition name or key indicates a List or Table component, **When** classification runs, **Then** the instance is classified with the matching content type, referencing `instanceNodeId` and `componentId` (PROPOSED — high-signal path via US-015).
4. **Given** a node with list- or table-like naming or repeated-child structural pattern but no component instance, **When** deterministic heuristics run, **Then** the node MAY be classified as `list` or `table` when heuristic confidence meets the fixture recall threshold (PROPOSED — heuristic fallback via hierarchy and optional US-013 layout join).
5. **Given** a classified list or table, **When** downstream content UX rules run (future US-019–US-030), **Then** the rule engine can filter `ClassifiedComponent` records by `componentType: list` or `componentType: table` without re-classifying (PROPOSED).

---

### User Story 2 — Classify Status Components (Priority: P1)

Given extracted design data within the target frame subtree, the system identifies elements matching badge, chip, alert, and avatar patterns and labels them accordingly so status and identity UX issues can be reported at the component level.

**Why this priority**: Core MVP classification capability (US-018 AC2; BRD §7.4 Badges, Chips, Alerts, Avatars).

**Independent Test**: Provide fixture subtree with badge/chip/tag instances, alert/banner frames, and avatar component instances; run content classification; verify each matching element is labeled `badge`, `chip`, `alert`, or `avatar` as appropriate.

**Acceptance Scenarios**:

1. **Given** extracted elements matching badge patterns, **When** content classification runs, **Then** matching elements are labeled as `badge` (US-018 AC2; BRD §7.4).
2. **Given** extracted elements matching chip patterns, **When** content classification runs, **Then** matching elements are labeled as `chip` (US-018 AC2; BRD §7.4).
3. **Given** extracted elements matching alert patterns, **When** content classification runs, **Then** matching elements are labeled as `alert` (US-018 AC2; BRD §7.4).
4. **Given** extracted elements matching avatar patterns, **When** content classification runs, **Then** matching elements are labeled as `avatar` (US-018 AC2; BRD §7.4).
5. **Given** a `ComponentInstanceEntry` whose master definition indicates a Badge, Chip, Tag, Alert, Banner, or Avatar component, **When** classification runs, **Then** the instance is classified with the matching status type (PROPOSED — high-signal path via US-015).
6. **Given** a node classified with conflicting status signals, **When** classification resolves conflict, **Then** exactly one `componentType` is assigned per node — no duplicate classifications for the same `nodeId` (PROPOSED).

---

### User Story 3 — Classify Images and Icons via Media Dataset Join (Priority: P1)

Given media entries already extracted by US-014, the system classifies image and icon nodes as content components by joining `MediaEntry` records — without re-implementing media extraction.

**Why this priority**: US-018 AC2; BRD §7.4 Images, Icons; critical overlap resolution with US-014 — classification consumes extraction output, does not duplicate it.

**Independent Test**: Run `extractDesign()` on a fixture with IMAGE fills and VECTOR icon nodes; pass result including `MediaDataset` to `classifyContentComponents()`; verify each qualifying `MediaEntry` produces a `ClassifiedComponent` with `componentType: image` or `componentType: icon`; verify no new media metadata fields are produced beyond join references.

**Acceptance Scenarios**:

1. **Given** a `MediaEntry` with `mediaKind` indicating raster or image-fill media, **When** content classification runs, **Then** the corresponding node is classified as `image` joined by `nodeId` (US-018 AC2; BRD §7.4).
2. **Given** a `MediaEntry` with `mediaKind` indicating icon/vector media, **When** content classification runs, **Then** the corresponding node is classified as `icon` joined by `nodeId` (US-018 AC2; BRD §7.4).
3. **Given** a node with both `MediaEntry` and `ComponentInstanceEntry` signals (e.g., Avatar instance containing image fill), **When** classification runs, **Then** instance match takes precedence over media-kind classification for `componentType` assignment (PROPOSED — avatar instance wins over generic `image`).
4. **Given** an empty `MediaDataset`, **When** content classification runs, **Then** no `image` or `icon` classifications are produced from media join; classification still succeeds for other content types or with empty results (PROPOSED).
5. **Given** content classification completes, **When** media metadata is needed by downstream rules, **Then** consumers join `MediaEntry` by `nodeId` — `ClassifiedComponent` does not duplicate `imageRef`, dimensions, or `mediaKind` fields (PROPOSED — consumer join pattern per design-extraction-integration.md).

---

### User Story 4 — Consume Design Extraction Output (Priority: P1)

Content and status classification operates on the same target frame subtree as design extraction, consuming shared types from `@ux-validator/design-extractor` and extending `@ux-validator/component-classifier` established by US-016/017 without duplicating extraction logic.

**Why this priority**: US-018 depends on US-010 through US-017; extends the classifier package as downstream consumer per architecture boundary.

**Independent Test**: Run `extractDesign()` on a fixture, pass result to `classifyContentComponents()`; verify all classified node IDs exist in source hierarchy subtree and provenance metadata matches extraction `rootNodeId`.

**Acceptance Scenarios**:

1. **Given** a successful `DesignExtractionResult` from `extractDesign()`, **When** content classification runs, **Then** it accepts input comprising hierarchy, variables/components dataset (instances and definitions), media dataset, and provenance IDs scoped to the same frame subtree (US-010–US-015 dependency).
2. **Given** `ComponentInstanceEntry` records from US-015, **When** classification runs, **Then** instance metadata (`instanceNodeId`, `componentId`, `name`, `overrides`) is a primary classification signal for badge, chip, alert, and avatar patterns (architecture handoff — design-extraction-integration.md).
3. **Given** `MediaEntry` records from US-014, **When** image/icon classification runs, **Then** classifiers join by `nodeId` without traversing raw Figma JSON for media properties (PROPOSED — media boundary).
4. **Given** optional layout dataset from US-013, **When** list/table heuristics need repeated-child or grid structure context, **Then** classifiers join `LayoutEntry` by `nodeId` without duplicating layout fields on `ClassifiedComponent` (PROPOSED — consumer join pattern).
5. **Given** shared types exported from `@ux-validator/component-classifier`, **When** downstream rule stories import them, **Then** no circular dependency with `@ux-validator/design-extractor` (GR-004).

---

### User Story 5 — Succeed with Empty Classification (Priority: P1)

Designs with no recognizable lists, tables, status components, images, or icons must not fail classification when the subtree is otherwise valid.

**Why this priority**: Consistent with US-016/017 empty-dataset posture and US-011–US-015 extraction posture; prevents false pipeline failures on frames without content/status patterns.

**Independent Test**: Provide fixture with typography and colors only (no list/table/status/media patterns); run content classification; verify success with empty `classifiedComponents` — no error.

**Acceptance Scenarios**:

1. **Given** a subtree with no elements matching content or status patterns, **When** classification completes, **Then** classification succeeds with empty `classifiedComponents` (PROPOSED — parallel to US-016/017 empty-dataset posture).
2. **Given** an empty content classification dataset, **When** downstream UX rules run (future US-019–US-030), **Then** rules evaluate against zero classified components without classification-level failure (PROPOSED).

---

### User Story 6 — Complete Component Classification Composer (Priority: P1)

The shared `classifyComponents()` composer established by US-016 and extended by US-017 MUST be completed to invoke content classification alongside interactive and navigation classification, merging all three namespaced slices.

**Why this priority**: US-018 completes EPIC-04 component taxonomy; architecture decision chains US-016, US-017, and US-018 in a single package composer.

**Independent Test**: Run `classifyComponents()` on a fixture with interactive, navigation, and content/status patterns; verify result dataset includes populated `interactive`, `navigation`, and `content` slices; no stub remains for US-018 scope.

**Acceptance Scenarios**:

1. **Given** valid classification input, **When** `classifyComponents()` runs, **Then** it invokes `classifyInteractiveComponents()`, `classifyNavigationComponents()`, and `classifyContentComponents()` and merges results into a namespaced `ComponentClassificationDataset` (PROPOSED — completes US-016 FR-019 / US-017 FR-020).
2. **Given** content classification fails with structured error, **When** `classifyComponents()` runs, **Then** the composer returns the structured error without partial success (PROPOSED — fail-fast consistent with US-017).
3. **Given** all three slice classifiers succeed with empty arrays, **When** `classifyComponents()` runs, **Then** overall classification succeeds (PROPOSED).
4. **Given** `classifyComponents()` completes, **When** the result is inspected, **Then** the `content` slice replaces the US-017 `dataDisplay` stub with populated or empty `ContentClassificationDataset` — not a placeholder (PROPOSED).

---

### User Story 7 — Fail Gracefully on Invalid Input (Priority: P2)

Malformed or inconsistent classification input must return structured errors — not unhandled exceptions.

**Why this priority**: Consistent with US-016/017 error posture; BRD §8 Reliability; GR-022.

**Independent Test**: Provide classification input with missing hierarchy or mismatched `rootNodeId`; verify structured error in discriminated union result — no thrown exception at package boundary.

**Acceptance Scenarios**:

1. **Given** classification input with null or missing required hierarchy reference, **When** classification runs, **Then** a structured error is returned (GR-012; BRD §8).
2. **Given** `rootNodeId` on input mismatches hierarchy `rootNodeId`, **When** classification runs, **Then** structured error is returned consistent with extraction integrity checks (PROPOSED).
3. **Given** any classification failure path, **When** the function returns, **Then** it MUST NOT throw unhandled exceptions at package boundary (GR-022).

---

### Edge Cases

- **Design-system list/table/badge/chip/alert/avatar instances**: Classify via `ComponentInstanceEntry` joined to `ComponentDefinitionEntry` by `componentId` (PROPOSED — primary high-signal path).
- **Image/icon via MediaEntry only**: Nodes with `MediaEntry` but no component instance are classified as `image` or `icon` based on `mediaKind` join — not re-extracted from Figma JSON (PROPOSED — US-014 boundary).
- **Avatar vs image conflict**: Circular image or avatar component instance takes precedence over generic `image` classification from `MediaEntry` (PROPOSED).
- **Badge vs chip conflict**: Instance definition name/key takes precedence; heuristic fallback assigns one type per node [NEEDS CLARIFICATION: deterministic badge vs chip heuristic rules — PROPOSED: compact pill/tag naming patterns distinguish chip; numeric/status indicator naming patterns distinguish badge].
- **List vs table conflict**: Repeated vertical children MAY indicate `list`; grid or column-header structure MAY indicate `table` — instance match wins (PROPOSED).
- **Non-component heuristic matches**: FRAME/GROUP nodes with naming patterns (e.g., "List", "Table", "Badge", "Alert") MAY be classified when instance metadata is absent (PROPOSED).
- **Auto-layout structure signals**: Vertical auto-layout with repeated homogeneous children MAY contribute to `list` heuristics; row/column grid patterns MAY contribute to `table` heuristics when instance metadata is absent (PROPOSED — via US-013 layout join).
- **Hidden/invisible layers**: Include if present in subtree JSON; classification does not filter visibility (PROPOSED — rules may flag separately).
- **Duplicate instance and heuristic signals**: One `componentType` per `nodeId` within the content slice; instance match takes precedence over media join and name/layout heuristics (PROPOSED).
- **Nested lists or tables**: Each qualifying node MAY be classified independently; classification does not collapse nested containers into a single record unless each node independently matches (PROPOSED).
- **Nodes outside frame subtree**: MUST NOT be classified — scope limited to extraction subtree (validation-entry-workflow).
- **Cross-slice `nodeId` overlap**: A node MAY appear in multiple composer slices (e.g., `button` in interactive slice and `icon` in content slice) when types belong to different classification domains — same-slice duplicate prohibited (PROPOSED — aligns with US-017 OQ-05).

## Requirements *(mandatory)*

### Functional Requirements

**Package extension (`packages/component-classifier`)**

- **FR-001**: System MUST extend `@ux-validator/component-classifier` with content and status component classification — US-018 scope only (BRD §7.4 Lists, Tables, Badges, Chips, Alerts, Avatars, Images, Icons; architecture — implementation-guidelines.md).
- **FR-002**: System MUST expose `classifyContentComponents(input)` returning `ContentClassificationResult` as the primary public entry point for US-018 scope.
- **FR-003**: System MUST export shared types (`ContentComponentType`, `ContentClassificationDataset`, `ContentClassificationInput`, `ContentClassificationResult`) from `@ux-validator/component-classifier`, reusing `ClassifiedComponent` and `ClassificationError` from US-016 where applicable.
- **FR-004**: System MUST extend the unified `ComponentType` enumeration to include US-018 values: `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon` — completing the BRD §7.4 taxonomy alongside US-016 and US-017 values (PROPOSED — unified taxonomy across EPIC-04 slices).
- **FR-005**: System MUST define `ContentComponentType` as exactly: `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon` — no other BRD §7.4 types in US-018 scope.

**Classification behavior — list and table patterns (AC1)**

- **FR-006**: System MUST classify elements matching list structural patterns as `list` (US-018 AC1; BRD §7.4).
- **FR-007**: System MUST classify elements matching table structural patterns as `table` (US-018 AC1; BRD §7.4).

**Classification behavior — status patterns (AC2)**

- **FR-008**: System MUST classify elements matching badge patterns as `badge` (US-018 AC2; BRD §7.4).
- **FR-009**: System MUST classify elements matching chip patterns as `chip` (US-018 AC2; BRD §7.4).
- **FR-010**: System MUST classify elements matching alert patterns as `alert` (US-018 AC2; BRD §7.4).
- **FR-011**: System MUST classify elements matching avatar patterns as `avatar` (US-018 AC2; BRD §7.4).

**Classification behavior — media patterns (AC2; US-014 boundary)**

- **FR-012**: System MUST classify nodes as `image` by joining `MediaEntry` records from US-014 by `nodeId` where `mediaKind` indicates image or image-fill media — MUST NOT re-extract media metadata (US-018 AC2; BRD §7.4; design-media-extraction spec).
- **FR-013**: System MUST classify nodes as `icon` by joining `MediaEntry` records from US-014 by `nodeId` where `mediaKind` indicates icon/vector media — MUST NOT re-extract media metadata (US-018 AC2; BRD §7.4; design-media-extraction spec).

**Classification behavior — shared rules**

- **FR-014**: System MUST assign at most one `ContentComponentType` per classified `nodeId` within a single content classification run (PROPOSED).
- **FR-015**: System MUST use deterministic heuristics for MVP classification — NOT machine learning or AI inference (architecture constraint; BRD §12 risk mitigation — deterministic rules first).
- **FR-016**: System MUST consume `ComponentInstanceEntry` and `ComponentDefinitionEntry` from US-015 as high-signal classification inputs for badge, chip, alert, avatar, list, and table patterns (design-extraction-integration.md).
- **FR-017**: System MUST use optional layout dataset joins from US-013 for repeated-child and grid structural heuristics when instance metadata is insufficient (PROPOSED — consumer join pattern).
- **FR-018**: System MUST scope classification to the target frame subtree identified by extraction provenance (`rootNodeId`, `hierarchyRootNodeId`) — not whole-file discovery (validation-entry-workflow).
- **FR-019**: System MUST succeed with empty `classifiedComponents` when no content or status patterns match (PROPOSED — empty-dataset posture).

**Media extraction boundary**

- **FR-020**: System MUST NOT implement media extraction logic — image/icon metadata capture remains owned by US-014 `extractMedia()` (GR-002; design-extraction-integration.md).
- **FR-021**: System MUST NOT duplicate `MediaEntry` fields (`imageRef`, `scaleMode`, `width`, `height`, `mediaKind`, etc.) on `ClassifiedComponent` — consumers join `MediaDataset` by `nodeId` when media properties are needed (PROPOSED).

**Result contract**

- **FR-022**: System MUST return `ContentClassificationResult` as a discriminated union — success with dataset or structured error — never throw at package boundary (GR-022).
- **FR-023**: Each content-slice `ClassifiedComponent` MUST include: `nodeId`, `componentType`, `name` (when available), `parentNodeId`, and `classificationMethod` (`instance_match` | `media_join` | `heuristic` — PROPOSED); MUST NOT require `formGroupId` (interactive-only field from US-016).

**Composer integration**

- **FR-024**: System MUST extend `classifyComponents()` to invoke `classifyContentComponents()` and include a populated `content` slice in `ComponentClassificationDataset` alongside `interactive` and `navigation` slices — replacing the US-017 `dataDisplay` stub (US-016 FR-019 / US-017 FR-020 completion).
- **FR-025**: System MUST merge all three classification slices into a single `ComponentClassificationDataset` with namespaced `interactive`, `navigation`, and `content` slices (PROPOSED).
- **FR-026**: System MUST apply fail-fast error semantics in `classifyComponents()` — any slice structured error aborts the composer without partial success (PROPOSED — consistent with US-017).
- **FR-027**: System MUST extend `docs/architecture/component-classification-integration.md` with US-018 stage flow, input mapping (including `MediaDataset` join), empty-dataset behavior, and completed composer merge semantics (US-016/017 plan decision — PROPOSED).

**Upstream / downstream integration**

- **FR-028**: System MUST accept input derived from successful `extractDesign()` output — hierarchy, variables/components dataset, and media dataset at minimum for full US-018 scope; MUST NOT re-implement extraction logic (GR-002; module boundary).
- **FR-029**: System MUST depend on `@ux-validator/design-extractor` types and US-016/017 classifier types — classifier MUST NOT duplicate hierarchy, media, or extraction models (GR-004).
- **FR-030**: System MUST document that content-slice `ClassifiedComponent` records are consumed by downstream UX rule stories and component-level reporting (US-019–US-030 rule engine) — no rule evaluation in this story.

**Testing**

- **FR-031**: Content classification business logic MUST have unit tests covering list, table, badge, chip, alert, avatar, image, and icon classification, media join boundary, empty dataset, composer completion, and error paths (GR-040).
- **FR-032**: Unit tests MUST use fixture JSON representing Figma subtree and extraction outputs — no live Figma API (GR-040).
- **FR-033**: Fixture-based classification recall MUST use macro-averaged per-category recall ≥80% on the agreed content/status fixture set (PROPOSED — aligns with US-016 OQ-05 resolution and US-017 FR-028).

**Boundaries**

- **FR-034**: System MUST NOT classify buttons, input fields, or forms — owned by US-016.
- **FR-035**: System MUST NOT classify navigation bars, menus, cards, dialogs, modals, or tabs — owned by US-017.
- **FR-036**: System MUST NOT evaluate UX rules or produce rule findings — deferred to US-019–US-030.
- **FR-037**: System MUST NOT implement async worker orchestration — deferred to US-035.
- **FR-038**: System MUST NOT implement ephemeral storage — deferred to US-042.
- **FR-039**: System MUST NOT add new public HTTP API endpoints.
- **FR-040**: System MUST NOT modify `apps/api` or `apps/web`.

### Key Entities

- **ComponentType**: Unified enumeration spanning EPIC-04 classification slices. US-018 completes with: `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon`. US-016 contributes: `button`, `input_field`, `form`. US-017 contributes: `nav_bar`, `menu`, `card`, `dialog`, `modal`, `tab` (PROPOSED).
- **ContentComponentType**: Enumeration of content and status types owned by US-018. Values: `list`, `table`, `badge`, `chip`, `alert`, `avatar`, `image`, `icon`.
- **ClassifiedComponent**: Reused from US-016. A design element labeled with a component type. Attributes: `nodeId`, `componentType`, `name?`, `parentNodeId?`, `componentId?` (when matched via instance), `classificationMethod` (`instance_match` | `media_join` | `heuristic` — PROPOSED). Content slice entries use `ContentComponentType` values for `componentType`.
- **ContentClassificationDataset**: Classification output for one content/status run. Attributes: `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `classifiedComponents[]`, `classifiedAt`.
- **ContentClassificationInput**: Classification input scoped to one frame subtree. Attributes: provenance IDs, `DesignHierarchy`, `VariablesComponentsDataset` (instances and definitions), `MediaDataset` (for image/icon join), optional reference to layout dataset for list/table structural heuristics (PROPOSED).
- **ContentClassificationResult**: Discriminated union — success with `ContentClassificationDataset` or structured `ClassificationError` (shared error type from US-016 — PROPOSED).
- **ComponentClassificationDataset**: Composer output completed by US-018. Attributes: namespaced slices — `interactive` (US-016), `navigation` (US-017), `content` (US-018 — replaces US-017 `dataDisplay` stub).
- **ComponentClassificationResult**: Composer discriminated union — success with `ComponentClassificationDataset` or structured error (US-016/017 stub completed — PROPOSED).

## Non-Functional Requirements

### Performance

- **NFR-001**: Content classification for a typical frame subtree SHOULD complete in under 2 seconds [ASSUMPTION — supports BRD §8 total pipeline budget; not independently verified].

### Security

- **NFR-002**: No token handling in classifier package; no secrets in classification output (GR-032).

### Reliability

- **NFR-003**: Empty content classification dataset is a valid success outcome — not an error (PROPOSED).
- **NFR-004**: Deterministic output for identical input — same classifications on repeated runs (BRD §8 Maintainability).

### Accessibility

- Not applicable — no UI. Classified content and status components support downstream UX validation and component-level reporting in validation results (US-019–US-030).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture with list-pattern elements, classification labels all expected elements as `list` (US-018 AC1).
- **SC-002**: Given fixture with table-pattern elements, classification labels all expected elements as `table` (US-018 AC1).
- **SC-003**: Given fixture with badge-pattern elements, classification labels all expected elements as `badge` (US-018 AC2).
- **SC-004**: Given fixture with chip-pattern elements, classification labels all expected elements as `chip` (US-018 AC2).
- **SC-005**: Given fixture with alert-pattern elements, classification labels all expected elements as `alert` (US-018 AC2).
- **SC-006**: Given fixture with avatar-pattern elements, classification labels all expected elements as `avatar` (US-018 AC2).
- **SC-007**: Given fixture with image media entries from US-014 extraction, classification labels corresponding nodes as `image` via `MediaEntry` join — no re-extraction (US-018 AC2).
- **SC-008**: Given fixture with icon media entries from US-014 extraction, classification labels corresponding nodes as `icon` via `MediaEntry` join — no re-extraction (US-018 AC2).
- **SC-009**: Given fixture with no content or status patterns, classification returns success with empty `classifiedComponents` (PROPOSED).
- **SC-010**: Fixture-based macro-averaged per-category recall ≥80% on the content/status fixture set across all eight US-018 categories (PROPOSED — aligns with US-016 OQ-05 resolution; BRD §11 high accuracy).
- **SC-011**: Unit tests pass with ≥80% line coverage on content classification module (GR-040).
- **SC-012**: Content classification types importable from `@ux-validator/component-classifier` without circular dependency on `@ux-validator/design-extractor` (GR-004).
- **SC-013**: `classifyContentComponents` and completed `classifyComponents` callable independently of async worker — same library boundary pattern as US-016/017 (US-035 integration boundary — PROPOSED).
- **SC-014**: `classifyComponents()` returns populated `interactive`, `navigation`, and `content` slices on mixed fixture — US-018 stub no longer present (PROPOSED).

## Confirmed Facts

- **CF-001**: US-010 through US-015 are **COMPLETE** in `packages/design-extractor` with `extractDesign()` composer returning hierarchy, typography, colors, layout, media, and variables/components datasets.
- **CF-002**: BRD §7.4 lists Lists, Tables, Badges, Chips, Alerts, Avatars, Images, and Icons as required component classification categories; US-018 owns exactly these eight types for EPIC-04.
- **CF-003**: US-014 owns `MediaEntry` / `MediaDataset` extraction; US-016–US-018 are documented downstream consumers — classification must not duplicate media extraction (design-extraction-integration.md; design-media-extraction spec).
- **CF-004**: `ComponentInstanceEntry` and `ComponentDefinitionEntry` types exist in `@ux-validator/design-extractor` (US-015); high-signal for badge, chip, alert, avatar, list, and table instance patterns.
- **CF-005**: Module boundary: classification in `component-classifier`, extraction in `design-extractor` — no classification logic in extractor package (implementation-guidelines.md).
- **CF-006**: US-016 establishes `@ux-validator/component-classifier` with `classifyInteractiveComponents()`, shared `ClassifiedComponent`, and `classifyComponents()` composer stub (specs/component-classification-interactive/spec.md).
- **CF-007**: US-017 extends composer to chain interactive + navigation slices; `dataDisplay` stub reserved for US-018 (specs/component-classification-navigation/spec.md).
- **CF-008**: US-035 worker and US-042 storage are NOT implemented.
- **CF-009**: Pipeline stage `component_classification` is PROPOSED after `design_extraction` (implementation-guidelines.md).
- **CF-010**: BRD §11 cites high accuracy in component classification as a project success metric.
- **CF-011**: US-016 OQ-05 resolved to macro-averaged per-category recall as the fixture quality gate metric (specs/component-classification-interactive/plan.md; US-017 FR-028).

## Assumptions

- **A-001 (Non-blocking)**: MVP classification uses deterministic heuristics over instance metadata, definition names, hierarchy parent-child structure, node naming, `MediaEntry` joins, and optional auto-layout structure — not ML/AI.
- **A-002 (Non-blocking)**: `ComponentInstanceEntry` match against `ComponentDefinitionEntry` by `componentId` is the highest-confidence classification signal for status and structural content types.
- **A-003 (Non-blocking)**: `MediaEntry` join by `nodeId` is the canonical path for `image` and `icon` classification — raw Figma JSON traversal for media properties is prohibited in US-018.
- **A-004 (Non-blocking)**: When instance metadata, media join, and heuristics conflict, instance match wins; among non-instance signals, media join wins over naming heuristics for image/icon nodes (PROPOSED).
- **A-005 (Non-blocking)**: Layout dataset from US-013 is optional enrichment for list/table structural heuristics — not required for minimum viable classification input.
- **A-006 (Non-blocking)**: Composer slice key `content` replaces the US-017 `dataDisplay` stub naming for the US-018 dataset (PROPOSED).

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-010** | **COMPLETE** | Provides `DesignHierarchy`, subtree scope |
| **US-011** | **COMPLETE** | Sibling extraction output in `extractDesign()` |
| **US-012** | **COMPLETE** | Sibling extraction output |
| **US-013** | **COMPLETE** | Optional layout join for list/table structural heuristics |
| **US-014** | **COMPLETE** | Provides `MediaEntry`, `MediaDataset` for image/icon classification join |
| **US-015** | **COMPLETE** | Provides `ComponentInstanceEntry`, `ComponentDefinitionEntry` |
| **US-016** | **NOT COMPLETE** | **Required** — establishes `@ux-validator/component-classifier`, shared types, composer stub |
| **US-017** | **NOT COMPLETE** | **Required** — extends composer with navigation slice; `dataDisplay` stub for US-018 |
| US-019–US-030 | **NOT COMPLETE** | Downstream rule engine consumers |
| US-035 | **NOT COMPLETE** | Pipeline orchestration — invokes classification in `component_classification` stage |
| US-042 | **NOT COMPLETE** | Ephemeral storage |

## Out Of Scope

- Buttons, input fields, forms (US-016)
- Navigation bars, menus, cards, dialogs, modals, tabs (US-017)
- Media extraction or `MediaEntry` field capture (US-014)
- UX rule evaluation or findings (US-019–US-030)
- Machine learning or AI-based classification
- Async worker pipeline implementation (US-035)
- Ephemeral storage (US-042)
- UI changes
- HTTP API endpoints
- `apps/api` and `apps/web` changes
- Design extraction logic (US-010–US-015)

## Open Questions

- **OQ-01 (Non-blocking)**: Deterministic heuristic rules distinguishing `badge` from `chip` when instance metadata is absent? [PROPOSED: naming patterns and size/label structure signals; detailed rules in plan.md]
- **OQ-02 (Non-blocking)**: Deterministic heuristic rules distinguishing `list` from `table` for repeated-child containers? [PROPOSED: vertical homogeneous repetition → list; column headers or grid layout → table; detailed rules in plan.md]
- **OQ-03 (Non-blocking)**: Fixture set composition and ground-truth labeling process for ≥80% recall gate? [PROPOSED: defined in plan.md with labeled fixtures per pattern type]
- **OQ-04 (Non-blocking)**: Should `alert` classification include inline validation messages and toast containers, or only prominent banner/callout patterns? [PROPOSED: both when naming/instance signals match alert pattern]
- **OQ-05 (Non-blocking)**: Composer slice key — retain `dataDisplay` from US-017 plans or rename to `content`? [PROPOSED: `content` slice key with `ContentClassificationDataset`; fulfills US-017 stub contract]
- **OQ-06 (Non-blocking)**: Cross-slice `nodeId` overlap when the same node could appear in content and another slice (e.g., icon inside button)? [PROPOSED: allowed — each slice is independent; rule engine joins by `nodeId` and `componentType` domain]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-005 | US-018 scope | BRD §7.4; architecture implementation-guidelines.md |
| FR-006–FR-007 | US-018 AC1 | BRD §7.4 Lists, Tables |
| FR-008–FR-011 | US-018 AC2 | BRD §7.4 Badges, Chips, Alerts, Avatars |
| FR-012–FR-013 | US-018 AC2; US-014 boundary | BRD §7.4 Images, Icons; design-media-extraction spec |
| FR-014–FR-019 | Architecture context | US-016/017 patterns; validation-entry-workflow; design-extraction-integration.md |
| FR-020–FR-021 | US-014 overlap resolution | design-extraction-integration.md; stakeholder decision |
| FR-022–FR-023 | Result contract | US-016 ClassifiedComponent pattern; GR-022 |
| FR-024–FR-027 | Composer completion; integration doc | US-016 FR-019; US-017 FR-020/021 |
| FR-028–FR-030 | US-010–US-017; downstream | extractDesign(); US-019–US-030 |
| FR-031–FR-033 | GR-040; BRD §11; US-016 OQ-05 | Constitution; US-017 FR-028 recall gate |
| FR-034–FR-040 | Scope boundaries | US-016, US-017, US-035 |
| NFR-001–NFR-004 | BRD §8 | Performance, reliability |
| SC-001–SC-002 | US-018 AC1 | Backlog acceptance criteria |
| SC-003–SC-008 | US-018 AC2 | Backlog acceptance criteria |
| SC-009 | Empty-dataset posture | US-016/017 spec; design-extraction-integration.md |
| SC-010 | BRD §11; US-016 OQ-05 | Macro recall gate resolution |
| SC-011 | GR-040 | Constitution |
| SC-012 | GR-004 | Constitution |
| SC-013 | US-035 boundary | US-016/017 library pattern |
| SC-014 | Composer completion | US-016 FR-019; US-017 FR-021 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-010–US-015 | **Upstream** — provides `extractDesign()` output and shared types |
| US-014 | **Upstream** — provides `MediaEntry` for image/icon join; US-018 MUST NOT re-extract |
| US-015 | **Upstream** — provides `ComponentInstanceEntry` for badge/chip/alert/avatar/list/table instance match |
| US-016 | **Required upstream** — establishes classifier package, shared types, composer stub |
| US-017 | **Required upstream** — extends composer with navigation slice; defers content slice to US-018 |
| US-019–US-030 | **Downstream** — rule engine and component-level reporting consumers |
| US-035 | **Orchestrator** — invokes classification in `component_classification` stage |
| US-042 | **Storage** — ephemeral retention of classification artifacts |
