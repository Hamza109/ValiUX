# Feature Specification: Extract Images, Icons, and Constraints

**Feature Branch**: `014-design-media-extraction`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026):

- **Primary validation input**: Frame URL with `node-id`; media extraction runs on image/icon-bearing nodes within the **linked frame subtree** (from US-010 hierarchy).
- **Constraint boundary (overlap resolution)**: US-013 **owns** layout constraints and responsive layout data on `LayoutEntry`. US-014 **does NOT** duplicate full constraint extraction. US-014 backlog AC2 is satisfied by **referencing** US-013 `LayoutDataset` / `LayoutEntry` by `nodeId` when media nodes need constraint context for layout validation.
- **US-014 owns**: IMAGE node metadata, VECTOR/icon node metadata, image fills, export hints, intrinsic dimensions for media nodes — NOT the canonical constraint model.

**Input**: User description: "As the validation system, I want to extract images, icons, and constraint data so that visual and structural validation can reference media and layout behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Capture Image and Icon Node References and Properties (Priority: P1)

Given a design hierarchy with image-bearing rectangles, image fills, and vector/icon nodes within the target frame subtree, the system extracts media node references and properties so component classification and visual validation can reference them.

**Why this priority**: Core MVP extraction capability (US-014 AC1; BRD §7.3 Images, Icons; BRD §7.4 images/icons classification).

**Independent Test**: Provide fixture with RECTANGLE using IMAGE fill, standalone IMAGE/VECTOR nodes; run media extraction; verify each `MediaEntry` has node ID, media type, dimensions, and image-fill metadata where applicable.

**Acceptance Scenarios**:

1. **Given** a design containing image and icon elements, **When** extraction runs, **Then** image and icon node references and properties are captured (US-014 AC1; BRD §7.3).
2. **Given** a RECTANGLE with `fills` containing `type: IMAGE`, **When** extraction completes, **Then** `MediaEntry` records `mediaType`, `imageRef` (if present), and node dimensions (PROPOSED — Figma IMAGE paint).
3. **Given** a VECTOR or BOOLEAN_OPERATION node used as icon, **When** extraction completes, **Then** `MediaEntry` records `mediaKind: 'icon'` with node reference and bounding dimensions (PROPOSED).
4. **Given** extracted media entries, **When** linked to hierarchy, **Then** each entry references a valid node ID in the source subtree (US-010 dependency).

---

### User Story 2 — Reference Layout Constraints Without Duplication (Priority: P1)

Given elements that also have layout constraints, media extraction makes constraint data available for layout validation by **joining** US-013 layout output — not re-extracting constraints.

**Why this priority**: US-014 backlog AC2; cross-story overlap resolution with US-013.

**Independent Test**: Run `extractLayout()` then `extractMedia()` on fixture with constrained image node; verify `MediaEntry` may include `layoutNodeId` reference and consumer can join `LayoutEntry.constraints` from US-013 dataset — no duplicate `constraints` object on `MediaEntry`.

**Acceptance Scenarios**:

1. **Given** elements with layout constraints, **When** media extraction completes, **Then** constraint properties are available for layout validation via US-013 `LayoutEntry` join by `nodeId` (US-014 AC2 reinterpreted per boundary; BRD §7.3).
2. **Given** `MediaExtractionInput` includes optional `layout: LayoutDataset` from US-013, **When** extraction completes, **Then** `MediaEntry` may include `hasConstraints: boolean` derived from joined layout entry — not a second constraint model (PROPOSED).
3. **Given** US-013 not yet run, **When** media extraction runs standalone, **Then** media entries are still captured; constraint availability is consumer responsibility to run layout extraction (PROPOSED).
4. **Given** integration documentation, **When** reviewed, **Then** US-013 vs US-014 boundary is explicit (stakeholder decision July 6, 2026).

---

### User Story 3 — Succeed with Minimal Media Dataset (Priority: P1)

Designs with no images or icons (text-only wireframes) must not fail media extraction when the subtree is otherwise valid.

**Why this priority**: Consistent with US-011–US-013 empty-dataset posture.

**Independent Test**: Provide fixture with no IMAGE fills or VECTOR nodes; run media extraction; verify success with empty `entries`.

**Acceptance Scenarios**:

1. **Given** a subtree with no image or icon elements, **When** media extraction completes, **Then** extraction succeeds with empty `entries` (PROPOSED).
2. **Given** an empty media dataset, **When** downstream classification runs (US-016–US-018), **Then** classifiers evaluate against zero media entries without extraction-level failure (PROPOSED).

---

### User Story 4 — Consume US-010 Hierarchy and US-013 Layout as Input (Priority: P1)

Media extraction operates on the same subtree as sibling extractors, optionally consuming US-013 layout for constraint joins.

**Why this priority**: US-014 depends on US-010; sequencing after US-013 per EPIC-03 plan.

**Independent Test**: Run hierarchy → layout → media on same fixture; verify media dataset metadata and optional layout join.

**Acceptance Scenarios**:

1. **Given** completed hierarchy and optional layout datasets, **When** media extraction runs, **Then** it accepts `MediaExtractionInput` with `hierarchy: DesignHierarchy` and optional `layout?: LayoutDataset` (US-010 + US-013).
2. **Given** media types exported, **When** US-016–US-018 import them, **Then** no circular dependencies with layout or color modules (GR-004).

---

### User Story 5 — Fail Gracefully on Malformed Media Data (Priority: P1)

Malformed image paint metadata must not crash extraction.

**Why this priority**: Consistent with US-010–US-013 error posture; GR-012.

**Independent Test**: Provide IMAGE paint missing `imageRef` where required; verify skip or structured error per policy.

**Acceptance Scenarios**:

1. **Given** IMAGE fill type present but entirely missing scale/fill metadata, **When** media extraction maps it, **Then** entry captured with `imageRef` optional OR skip with documented policy (PROPOSED — prefer capture with partial metadata).
2. **Given** null subtree, **When** media extraction runs, **Then** structured error consistent with sibling extractors.
3. **Given** hierarchy root mismatch, **When** media extraction runs, **Then** `EXTRACTION_ROOT_NOT_FOUND`.

---

### Edge Cases

- **Emoji fills**: Capture as `mediaKind: 'emoji'` with paint metadata only (PROPOSED — parallel US-012 paintType).
- **Nested image in INSTANCE**: Extract from INSTANCE subtree nodes in JSON (PROPOSED — instance detail in US-015).
- **SVG icons (VECTOR)**: Classified as icon media; path data not required for MVP (PROPOSED).
- **Raster vs vector**: `mediaKind` discriminant (`image` | `icon` | `image-fill`) (PROPOSED).
- **Hidden media layers**: Include if in subtree JSON (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Media extraction (extends `packages/design-extractor`)**

- **FR-001**: System MUST accept media extraction input comprising Figma subtree JSON, US-010 `DesignHierarchy`, and optional US-013 `LayoutDataset` for constraint joins.
- **FR-002**: System MUST traverse subtree and identify image/icon media: nodes with IMAGE fills, type IMAGE, VECTOR, and icon-classified vector shapes (BRD §7.3; US-014 AC1).
- **FR-003**: System MUST capture for each media entry: `nodeId`, `name`, `parentNodeId`, `mediaKind`, `width`, `height`, optional `imageRef`, optional `scaleMode`, optional `exportSettings` hints (PROPOSED).
- **FR-004**: System MUST produce `MediaDataset` with `entries: MediaEntry[]`.
- **FR-005**: System MUST succeed with empty `entries` when no image/icon media exists (PROPOSED).
- **FR-006**: System MUST export `MediaEntry`, `MediaDataset`, `MediaExtractionResult` from `@ux-validator/design-extractor`.
- **FR-007**: System MUST expose `extractMedia(input)` as public API.

**Cross-story boundary**

- **FR-008**: System MUST NOT duplicate US-013 constraint model on `MediaEntry` — constraint data accessed via `LayoutEntry` join by `nodeId` (FR-009 US-013).
- **FR-009**: System MUST document that US-014 AC2 constraint availability is via US-013 `LayoutDataset` reference, not re-extraction.
- **FR-010**: System MAY accept optional `layout: LayoutDataset` on input to emit `hasConstraints` convenience flag per entry (PROPOSED).

**Error handling**

- **FR-011**: System MUST return structured extraction errors for invalid input (GR-012).
- **FR-012**: System MUST NOT throw at package boundary (GR-022).

**Integration**

- **FR-013**: System MUST depend on US-010 hierarchy types — no duplicate hierarchy model.
- **FR-014**: System MUST reference US-013 `LayoutEntry` type for cross-story documentation — import type only, not re-implement constraints.
- **FR-015**: System MUST extend `extractDesign()` to include media after layout (PROPOSED).
- **FR-016**: System MUST document US-016–US-018 as downstream consumers — no classification in this story.

**Testing**

- **FR-017**: Unit tests with fixtures (GR-040).
- **FR-018**: No live Figma API in tests (GR-040).

**Boundaries**

- **FR-019**: System MUST NOT implement layout/auto-layout extraction — US-013.
- **FR-020**: System MUST NOT implement variables/components — US-015.
- **FR-021**: System MUST NOT implement classification rules — US-016–US-018.
- **FR-022**: System MUST NOT modify `apps/api` or `apps/web`.

### Key Entities

- **MediaEntry**: Media node record. Attributes: `nodeId`, `name`, `parentNodeId`, `mediaKind` (`image` | `icon` | `image-fill` | `emoji`), `width`, `height`, `imageRef?`, `scaleMode?`, `hasConstraints?` (derived from layout join).
- **MediaDataset**: `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `entries[]`, `extractedAt`, optional `layoutRootNodeId?`.
- **MediaExtractionInput**: Subtree + hierarchy + optional layout dataset.
- **MediaExtractionResult**: Discriminated union.

## Non-Functional Requirements

### Performance

- **NFR-001**: Sub-second extraction per frame [ASSUMPTION].

### Security

- **NFR-002**: No token handling; no binary image download in MVP — metadata only (GR-032).

### Reliability

- **NFR-003**: Empty dataset is valid success (PROPOSED).
- **NFR-004**: Deterministic output (BRD §8).

## Success Criteria *(mandatory)*

- **SC-001**: Fixture with image and icon nodes produces `MediaEntry` records with node refs and properties (US-014 AC1).
- **SC-002**: Fixture with constrained media node — consumer can join US-013 `LayoutEntry.constraints` by `nodeId` (US-014 AC2 via boundary).
- **SC-003**: Empty media fixture returns success with empty `entries`.
- **SC-004**: ≥80% line coverage on media module (GR-040).
- **SC-005**: Types exportable from package alongside layout types.
- **SC-006**: No duplicate constraint model on `MediaEntry` (boundary SC).

## Confirmed Facts

- **CF-001**: US-010–US-012 COMPLETE; US-013 planned with `LayoutEntry` owning constraints.
- **CF-002**: BRD §7.3 lists Images, Icons, Constraints as extraction categories — constraints owned by US-013 per overlap resolution.
- **CF-003**: US-016–US-018 depend on US-010 through US-015 including media data.

## Assumptions

- **A-001 (Non-blocking)**: MVP extracts image metadata from node JSON only — no separate image download API call.
- **A-002 (Non-blocking)**: VECTOR nodes treated as icons when not image fills (PROPOSED heuristic for US-018).

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| US-010 | COMPLETE | Hierarchy input |
| US-013 | PLANNED | **Upstream for constraints** — `LayoutEntry` reference |
| US-015 | PLANNED | Sibling — instance nodes may reference media |
| US-016–US-018 | NOT COMPLETE | Downstream classification |

## Out Of Scope

- Canonical constraint extraction (US-013)
- Layout/auto-layout fields (US-013)
- Variables/components (US-015)
- Component classification (US-016–US-018)
- Binary image asset download
- `apps/api`, `apps/web`

## Open Questions

- **OQ-01 (Non-blocking)**: Include `exportSettings` from Figma nodes? [PROPOSED: capture if present]
- **OQ-02 (Non-blocking)**: Heuristic for icon vs decorative vector? [PROPOSED: all VECTOR → icon kind; US-018 refines]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-007 | US-014 AC1 | BRD §7.3 |
| FR-008–FR-010 | Overlap resolution | Stakeholder decision; US-013 spec |
| FR-011–FR-022 | Boundaries | Constitution, EPIC-03 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-013 | **Upstream** — owns `LayoutEntry.constraints`; US-014 joins by nodeId |
| US-015 | **Sibling** — component instances may contain media child nodes |
| US-016–US-018 | **Downstream** — classification consumers |
| US-035 | **Orchestrator** |

## US-013 vs US-014 Constraint Boundary

| Data | Owner | US-014 behavior |
|------|-------|-----------------|
| `constraints`, `layoutMode`, padding, spacing | US-013 `LayoutEntry` | Import/join only |
| `imageRef`, IMAGE fills, VECTOR dimensions | US-014 `MediaEntry` | Extract |
| AC2 "constraint properties available" | US-013 + join | Documented in integration contract |
