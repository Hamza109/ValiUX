# Feature Specification: Extract Layout and Auto Layout Properties

**Feature Branch**: `013-design-layout-extraction`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id`; layout extraction runs on all layout-bearing nodes within the **linked frame subtree** (from US-010 hierarchy).
- **No file-level frame selection**: Layout features MUST NOT assume file-only URLs or frame picker flows.
- **Upstream**: US-010 `DesignHierarchy` rooted at job `figmaNodeId` — not discovered from a file frame list.
- **Constraint ownership**: US-013 **owns** the full constraint and responsive layout model (`LayoutEntry.constraints`, `layoutMode`, auto-layout sizing). US-014 MUST reference `LayoutEntry` — not duplicate constraint extraction (cross-story boundary).

**Input**: User description: "As the validation system, I want to extract layout and auto layout properties so that alignment, spacing, and responsive layout rules can be evaluated."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Capture Position, Dimensions, and Auto Layout Properties (Priority: P1)

Given a design hierarchy with positioned and auto-layout elements within the target frame subtree, the system extracts geometric layout and Figma auto-layout properties so layout and spacing UX rules can be evaluated.

**Why this priority**: Core MVP extraction capability (US-013 AC1; BRD §7.3 Auto Layout properties; BRD §7.5 Layout alignment/spacing; BRD §9 categories 3–4).

**Independent Test**: Provide fixture Figma subtree with FRAME using auto-layout (horizontal/vertical), padding, item spacing, and alignment; run layout extraction against US-010 hierarchy input; verify each entry captures position, dimensions, padding, spacing, alignment, and auto-layout mode.

**Acceptance Scenarios**:

1. **Given** a design with positioned and auto-layout elements, **When** layout extraction runs, **Then** position, dimensions, padding, spacing, alignment, and auto layout properties are captured with node ID references (US-013 AC1; BRD §7.3).
2. **Given** a FRAME with `layoutMode` HORIZONTAL or VERTICAL, **When** extraction completes, **Then** `layoutMode`, axis alignment fields, and item spacing are captured on the `LayoutEntry` (PROPOSED — Figma auto-layout fields).
3. **Given** a node with explicit width and height from bounding box, **When** extraction completes, **Then** `width`, `height`, `x`, and `y` (or equivalent bounding-box coordinates) are captured (PROPOSED).
4. **Given** extracted layout entries, **When** linked to hierarchy, **Then** each entry references a valid node ID present in the source subtree (US-010 dependency).

---

### User Story 2 — Capture Constraints and Responsive Layout Indicators (Priority: P1)

Given elements with Figma layout constraints and sizing modes, the system captures constraint and layout-mode data needed for responsive layout rule checks.

**Why this priority**: US-013 AC2; BRD §7.5 Layout — responsive layout indicators; downstream US-021 depends on this data.

**Independent Test**: Provide fixture with nodes using `constraints` (e.g. LEFT/RIGHT, TOP/BOTTOM) and `layoutSizingHorizontal`/`layoutSizingVertical`; verify `LayoutEntry` includes constraint model consumable by layout rules without re-parsing raw Figma JSON.

**Acceptance Scenarios**:

1. **Given** elements with responsive layout indicators, **When** extraction completes, **Then** constraint and layout mode data needed for responsive layout rule checks is available on `LayoutEntry` (US-013 AC2; BRD §7.5).
2. **Given** a node with `constraints.horizontal` and `constraints.vertical`, **When** extraction completes, **Then** horizontal and vertical constraint values are captured (PROPOSED — Figma constraint enum).
3. **Given** auto-layout child with `layoutGrow` or `layoutAlign`, **When** extraction completes, **Then** child layout participation fields are captured on the child `LayoutEntry` (PROPOSED).
4. **Given** US-014 media extraction runs later, **When** it needs constraint data for layout validation, **Then** it references US-013 `LayoutEntry` by `nodeId` — US-014 does not re-extract constraints (cross-story boundary).

---

### User Story 3 — Succeed with Minimal Layout Dataset (Priority: P1)

Designs with no extractable layout metadata beyond hierarchy structure must not fail layout extraction when the subtree is otherwise valid.

**Why this priority**: Consistent with US-011/US-012 empty-dataset posture; prevents false pipeline failures on sparse wireframes.

**Independent Test**: Provide fixture with minimal nodes lacking auto-layout and constraints; run layout extraction; verify success with empty `entries` — no error.

**Acceptance Scenarios**:

1. **Given** a subtree with no auto-layout frames and no constraint-bearing nodes beyond defaults, **When** layout extraction completes, **Then** extraction succeeds with empty `entries` (PROPOSED — parallel to US-012 AC3 posture).
2. **Given** an empty layout dataset, **When** downstream layout rules run (future US-021/US-022), **Then** rules evaluate against zero entries without extraction-level failure (PROPOSED).

---

### User Story 4 — Consume US-010 Hierarchy as Input (Priority: P1)

Layout extraction operates on the same target frame subtree as hierarchy, typography, and color extraction, using shared types from `packages/design-extractor`.

**Why this priority**: US-013 depends on US-010; cross-story orchestration requirement.

**Independent Test**: Run hierarchy extraction then layout extraction on same fixture; verify layout dataset metadata references hierarchy `rootNodeId` and all entry node IDs exist in subtree.

**Acceptance Scenarios**:

1. **Given** a completed US-010 hierarchy extraction result and the same Figma subtree, **When** layout extraction runs, **Then** it accepts `LayoutExtractionInput` comprising subtree JSON and `DesignHierarchy` (US-010 dependency).
2. **Given** layout extraction, **When** it traverses the subtree, **Then** it inspects all node types for layout-bearing properties — not limited to FRAME nodes (PROPOSED).
3. **Given** shared package types from US-010, **When** layout types are exported, **Then** US-021 and US-022 rule validators can import `LayoutDataset` / `LayoutEntry` without circular dependencies (GR-004).

---

### User Story 5 — Fail Gracefully on Malformed Layout Data (Priority: P1)

Partial or malformed layout payloads must not produce silent omission when strict validation applies.

**Why this priority**: Consistent with US-010–US-012 error posture; BRD §8 Reliability; GR-012.

**Independent Test**: Provide fixture node with `absoluteBoundingBox` missing required dimensions; verify structured error or explicit skip policy — not silent corruption.

**Acceptance Scenarios**:

1. **Given** a node marked as layout-bearing but missing required bounding-box dimensions, **When** layout extraction maps it, **Then** extraction fails with `EXTRACTION_MALFORMED_NODE` OR skips that node with documented policy [NEEDS CLARIFICATION: strict fail vs skip single node — PROPOSED: skip node when bounding box entirely absent; fail when auto-layout parent has invalid child spacing type].
2. **Given** Figma subtree is null or invalid, **When** layout extraction runs, **Then** structured error returned consistent with US-010–US-012 extraction error pattern (BRD §8).
3. **Given** `input.hierarchy.rootNodeId` mismatches `input.rootNodeId`, **When** layout extraction runs, **Then** structured error with `EXTRACTION_ROOT_NOT_FOUND` (consistent with typography/color integrity check).

---

### Edge Cases

- **Hidden/invisible layers**: Include if present in subtree JSON (PROPOSED — validation may flag separately in US-021).
- **Nested auto-layout**: Each FRAME/GROUP with `layoutMode` produces its own `LayoutEntry`; children captured independently (PROPOSED).
- **layoutMode NONE with manual positioning**: Capture position/dimensions and constraints; auto-layout fields null or absent (PROPOSED).
- **Rotated nodes**: Capture bounding box as provided by Figma API; rotation angle deferred unless present in JSON (PROPOSED — OQ-01).
- **Component instances**: Extract layout from INSTANCE subtree nodes present in JSON (PROPOSED — instance metadata in US-015).
- **Zero-size bounding boxes**: Skip or flag per OQ-02 policy (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Layout extraction (extends `packages/design-extractor`)**

- **FR-001**: System MUST accept layout extraction input comprising Figma subtree JSON and US-010 `DesignHierarchy` for the same target frame.
- **FR-002**: System MUST traverse the target subtree and identify layout-bearing properties on all nodes: position, dimensions, padding, spacing, alignment, auto-layout mode, and constraints (BRD §7.3; US-013 AC1).
- **FR-003**: System MUST capture for each layout-bearing node: node ID, node name (if present), parent node ID, bounding-box position and dimensions, padding (top/right/bottom/left), item spacing, axis alignment, `layoutMode`, and child layout participation fields where applicable (US-013 AC1).
- **FR-004**: System MUST capture Figma `constraints` (horizontal and vertical) on each applicable `LayoutEntry` for responsive layout rule inputs (US-013 AC2; BRD §7.5).
- **FR-005**: System MUST produce a `LayoutDataset` containing ordered `entries: LayoutEntry[]`.
- **FR-006**: System MUST succeed with empty `entries` when no extractable layout metadata exists beyond hierarchy defaults (PROPOSED — empty-dataset posture).
- **FR-007**: System MUST export shared TypeScript types (`LayoutEntry`, `LayoutConstraints`, `LayoutDataset`, `LayoutExtractionResult`) from `@ux-validator/design-extractor` alongside US-010–US-012 types.
- **FR-008**: System MUST expose `extractLayout(input)` as a public function callable independently of the async worker (US-035 integration boundary).

**Cross-story boundary (US-013 vs US-014)**

- **FR-009**: System MUST own the canonical constraint model on `LayoutEntry` — US-014 MUST reference `LayoutEntry` by `nodeId` and MUST NOT duplicate full constraint extraction (cross-story boundary).
- **FR-010**: System MUST document in integration contract that US-021 (layout rules) and US-022 (spacing rules) consume `LayoutDataset` — no rule evaluation in this story.

**Error handling**

- **FR-011**: System MUST return structured extraction errors (same result pattern as hierarchy/typography/color extraction) when input subtree is null or invalid (GR-012; BRD §8).
- **FR-012**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).

**Upstream / downstream integration**

- **FR-013**: System MUST depend on US-010 shared types (`DesignHierarchy`, `HierarchyNode`) — layout module MUST NOT duplicate hierarchy model.
- **FR-014**: System MUST NOT implement ephemeral storage — deferred to US-042.
- **FR-015**: System MUST extend `extractDesign()` composer to include layout extraction result after colors (PROPOSED — US-035 convenience).

**Testing**

- **FR-016**: Layout extraction business logic MUST have unit tests covering layout capture, constraints, empty dataset, and error paths (GR-040).
- **FR-017**: Unit tests MUST use fixture JSON — no live Figma API (GR-040).

**Boundaries**

- **FR-018**: System MUST NOT implement hierarchy, typography, or color extraction — owned by US-010–US-012.
- **FR-019**: System MUST NOT implement image/icon media metadata extraction — owned by US-014.
- **FR-020**: System MUST NOT implement variables or component instance extraction — owned by US-015.
- **FR-021**: System MUST NOT implement async worker orchestration — deferred to US-035.
- **FR-022**: System MUST NOT add new public HTTP API endpoints.
- **FR-023**: System MUST NOT evaluate layout or spacing UX rules — deferred to US-021/US-022.
- **FR-024**: System MUST NOT modify `apps/api` or `apps/web`.

### Key Entities

- **LayoutConstraints**: Responsive constraint model. Attributes: `horizontal` (PROPOSED Figma enum), `vertical` (PROPOSED Figma enum).
- **AutoLayoutProperties**: Auto-layout configuration. Attributes: `layoutMode` (`NONE` | `HORIZONTAL` | `VERTICAL`), `primaryAxisAlignItems`, `counterAxisAlignItems`, `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`, `itemSpacing`, `counterAxisSpacing`, `layoutWrap` (PROPOSED — if present in API).
- **LayoutEntry**: Single node layout record. Attributes: `nodeId`, `name`, `parentNodeId`, `x`, `y`, `width`, `height`, `constraints?`, `autoLayout?`, `layoutSizingHorizontal?`, `layoutSizingVertical?`, `layoutGrow?`, `layoutAlign?`.
- **LayoutDataset**: Collection for one extraction run. Attributes: `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `entries[]`, `extractedAt`.
- **LayoutExtractionInput**: Figma subtree JSON + `DesignHierarchy` reference + provenance IDs.
- **LayoutExtractionResult**: Discriminated union — success with dataset or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Layout extraction for typical frame SHOULD complete in under 1 second [ASSUMPTION — supports BRD §8 30s total budget].

### Security

- **NFR-002**: No token handling in layout module; no secrets in layout values (GR-032).

### Reliability

- **NFR-003**: Empty dataset is a valid success outcome — not an error (PROPOSED).
- **NFR-004**: Deterministic output for identical input (BRD §8 Maintainability).

### Accessibility

- Not applicable — no UI. Layout data supports downstream layout/accessibility rules.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture with auto-layout FRAME (padding, spacing, alignment), layout extraction captures position, dimensions, padding, spacing, alignment, and auto layout properties (US-013 AC1).
- **SC-002**: Given fixture with nodes using Figma constraints, extraction captures constraint data on `LayoutEntry` for responsive layout checks (US-013 AC2).
- **SC-003**: Given fixture with no layout metadata, extraction returns success with empty `entries` (PROPOSED).
- **SC-004**: Unit tests pass with ≥80% line coverage on layout extractor module (GR-040).
- **SC-005**: Layout types importable alongside hierarchy, typography, and color types from `@ux-validator/design-extractor`.
- **SC-006**: US-010 hierarchy types referenced — no duplicated hierarchy model in layout module.

## Confirmed Facts

- **CF-001**: US-010, US-011, and US-012 are **COMPLETE** in `packages/design-extractor` with `extractDesign()` chaining hierarchy → typography → colors.
- **CF-002**: BRD §7.3 lists Auto Layout properties and Constraints as required extraction categories.
- **CF-003**: BRD §7.5 Layout defines alignment, spacing, and responsive layout indicators as validation inputs.
- **CF-004**: US-035 worker and US-042 storage are NOT implemented.
- **CF-005**: Module boundary: layout extraction in `design-extractor`, not `figma-connector`.
- **CF-006**: Error codes `EXTRACTION_ROOT_NOT_FOUND`, `EXTRACTION_MALFORMED_NODE`, `EXTRACTION_EMPTY_DOCUMENT` exist in US-010 package.
- **CF-007**: US-014 backlog AC2 references constraints — resolved by US-013 ownership; US-014 references `LayoutEntry` (stakeholder decision July 6, 2026).

## Assumptions

- **A-001 (Non-blocking)**: Figma nodes expose `absoluteBoundingBox`, `constraints`, and auto-layout fields on FRAME/COMPONENT/INSTANCE types (PROPOSED — verify in implementation spike).
- **A-002 (Non-blocking)**: MVP captures constraint enums as strings mirroring Figma API values.
- **A-003 (Non-blocking)**: Layout entries are produced for all nodes with resolvable bounding boxes; auto-layout fields populated only when `layoutMode` is not `NONE`.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-010** | **COMPLETE** | Provides `DesignHierarchy`, shared package, subtree input contract |
| **US-011** | **COMPLETE** | Sibling extractor pattern |
| **US-012** | **COMPLETE** | Sibling extractor; `extractDesign()` composer |
| US-008 / US-009 | **COMPLETE** | Upstream job fileId + nodeId |
| `packages/figma-connector` | **COMPLETE** | Provides Figma subtree JSON |
| **US-014** | **PLANNED** | Downstream sibling — references `LayoutEntry` for constraints; does not duplicate |
| US-021 | **NOT COMPLETE** | Downstream layout rule consumer |
| US-022 | **NOT COMPLETE** | Downstream spacing rule consumer |
| US-035 | **NOT COMPLETE** | Pipeline orchestration — integration boundary |
| US-042 | **NOT COMPLETE** | Ephemeral storage |

## Out Of Scope

- Hierarchy, typography, color extraction (US-010–US-012)
- Image/icon media metadata extraction (US-014)
- Variables and component instance extraction (US-015)
- Layout/spacing UX rule evaluation (US-021, US-022)
- Async worker pipeline (US-035)
- Ephemeral storage (US-042)
- UI changes
- HTTP API endpoints
- `apps/api` and `apps/web` changes

## Open Questions

- **OQ-01 (Non-blocking)**: Capture `rotation` angle on layout entries? [PROPOSED: defer unless field present and needed by US-021]
- **OQ-02 (Non-blocking)**: Policy for zero-width/zero-height bounding boxes? [PROPOSED: skip entry, log in test only]
- **OQ-03 (Non-blocking)**: Strict fail vs skip for malformed auto-layout parent? [PROPOSED: skip single node when bounding box absent]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-008 | US-013 AC1, AC2 | BRD §7.3, §7.5; backlog US-013 |
| FR-009 | Cross-story boundary | Stakeholder decision; US-014 overlap resolution |
| FR-010 | US-021, US-022 downstream | BRD §7.5, §9 |
| FR-011–FR-012 | BRD §8 | GR-012, GR-022 |
| FR-013 | US-010 dependency | Cross-story orchestration |
| FR-014 | US-042 | Backlog |
| FR-015 | US-035, US-012 composer | design.extractor.ts |
| FR-016–FR-017 | GR-040 | Constitution |
| FR-018–FR-024 | Scope boundaries | EPIC-03 stories |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-010 | **Upstream** — provides hierarchy types and package foundation |
| US-011 / US-012 | **Sibling** — parallel extractor pattern in same package |
| US-014 | **Sibling** — owns media metadata; **references** `LayoutEntry` for constraints — does not re-extract |
| US-015 | **Sibling** — component instance layout uses same subtree; instance metadata separate |
| US-021 | **Downstream** — layout rule validation consumer |
| US-022 | **Downstream** — spacing rule validation consumer |
| US-035 | **Orchestrator** — invokes extraction in `design_extraction` stage |
| US-042 | **Storage** — ephemeral retention of extracted datasets |

## US-013 vs US-014 Constraint Boundary

| Concern | Owner | Consumer |
|---------|-------|----------|
| `constraints.horizontal` / `constraints.vertical` | **US-013** (`LayoutEntry.constraints`) | US-021, US-014 (reference by nodeId) |
| `layoutMode`, padding, spacing, alignment | **US-013** (`LayoutEntry.autoLayout`) | US-021, US-022 |
| IMAGE / VECTOR / icon node media metadata | **US-014** (`MediaEntry`) | US-016–US-018 |
| Image fills, export hints, dimensions for media nodes | **US-014** | US-018 classification |

US-014 backlog AC2 ("constraint properties available for layout validation") is satisfied by **importing or joining** US-013 `LayoutDataset` — not by a second constraint extractor.
