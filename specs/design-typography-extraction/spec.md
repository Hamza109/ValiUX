# Feature Specification: Extract Typography Attributes

**Feature Branch**: `011-design-typography-extraction`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id`; typography extraction runs on TEXT nodes within the **linked frame subtree** (from US-010 hierarchy).
- **No file-level frame selection**: Typography features MUST NOT assume file-only URLs or frame picker flows.
- **Upstream**: US-010 `DesignHierarchy` rooted at job `figmaNodeId` — not discovered from a file frame list.

**Input**: User description: "As the validation system, I want to extract typography data from the design so that typography rules can be evaluated against actual font usage."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Capture Typography from Text Elements (Priority: P1)

Given a design hierarchy with text elements (Figma `TEXT` nodes) within the target frame subtree, the system extracts typography attributes for each text node so typography UX rules can be evaluated.

**Why this priority**: Core MVP extraction capability (US-011 AC1; BRD §7.3 typography; BRD §7.5 Typography rules; BRD §9 category 1).

**Independent Test**: Provide fixture Figma subtree with multiple TEXT nodes ( varied fonts, sizes, weights); run typography extraction against US-010 hierarchy input; verify each text element has captured font family, size, weight, line height, and related properties.

**Acceptance Scenarios**:

1. **Given** a design with text elements, **When** typography extraction runs, **Then** font family, size, weight, line height, and related text properties are captured for each text node (US-011 AC1; BRD §7.3).
2. **Given** a text node with styled characters (mixed formatting), **When** extraction completes, **Then** the primary/base style attributes are captured at node level (PROPOSED — character-level overrides deferred unless present in Figma style object).
3. **Given** extracted typography entries, **When** linked to hierarchy, **Then** each entry references the parent hierarchy node ID for downstream component-level reporting (PROPOSED — supports US-019 typography rules).

---

### User Story 2 — Succeed with Empty Typography Dataset (Priority: P1)

Designs without text elements (icon-only frames, placeholder screens) must not fail typography extraction.

**Why this priority**: US-011 AC2; prevents false pipeline failures on valid non-text designs.

**Independent Test**: Provide fixture with zero TEXT nodes; run typography extraction; verify success with empty `typography` array — no error.

**Acceptance Scenarios**:

1. **Given** a design with no text elements, **When** typography extraction completes, **Then** extraction succeeds with an empty typography dataset and no error (US-011 AC2).
2. **Given** an empty typography dataset, **When** downstream typography rules run (future US-019), **Then** rules evaluate against zero entries without extraction-level failure (PROPOSED — rule engine handles empty input).

---

### User Story 3 — Consume US-010 Hierarchy as Input (Priority: P1)

Typography extraction operates on the same target frame subtree as hierarchy extraction, using shared types from `packages/design-extractor`.

**Why this priority**: US-011 depends on US-010; cross-story orchestration requirement.

**Independent Test**: Run hierarchy extraction then typography extraction on same fixture; verify typography entries reference valid node IDs present in source subtree.

**Acceptance Scenarios**:

1. **Given** a completed US-010 hierarchy extraction result and the same Figma subtree, **When** typography extraction runs, **Then** it accepts `DesignHierarchy` (or equivalent shared input) plus raw subtree JSON as input (US-010 dependency).
2. **Given** typography extraction, **When** it traverses the subtree, **Then** it discovers TEXT nodes regardless of whether they are direct children of hierarchy nodes (TEXT nodes are not hierarchy containers — PROPOSED).
3. **Given** shared package types from US-010, **When** typography types are exported, **Then** US-019 rule validator can import typography dataset types without circular dependencies (GR-004).

---

### User Story 4 — Fail Gracefully on Malformed Text Data (Priority: P1)

Partial or malformed text node data must not produce silent omission of text elements when extraction should fail.

**Why this priority**: Consistent with US-010 error posture; BRD §8 Reliability; GR-012.

**Independent Test**: Provide fixture TEXT node missing style payload; verify structured error — not silent skip of unparseable required fields.

**Acceptance Scenarios**:

1. **Given** a TEXT node with completely missing style information, **When** typography extraction encounters it, **Then** extraction fails with meaningful error OR captures best-effort defaults with explicit `unknown` markers [NEEDS CLARIFICATION: strict fail vs best-effort for partial Figma style data — PROPOSED: fail if font family and font size both absent; best-effort otherwise].
2. **Given** Figma subtree is null or invalid, **When** typography extraction runs, **Then** structured error returned consistent with US-010 extraction error pattern (BRD §8).

---

### Edge Cases

- **Hidden/invisible text layers**: Include if present in subtree JSON (PROPOSED — validation may flag separately in US-019).
- **Text inside component instances**: Extract from INSTANCE subtree if TEXT nodes appear in JSON (PROPOSED — instance extraction detail in US-015; typography captures visible TEXT nodes in subtree).
- **Mixed font family (per-character styles)**: Capture node-level primary style; note mixed formatting flag if detectable (PROPOSED).
- **Auto-resized text vs fixed size**: Capture `fontSize` from Figma style; include text auto-resize mode if available in node properties (PROPOSED — aids US-019 readability rules).
- **Zero font size or missing font family**: Treat as malformed if both absent; otherwise best-effort (see OQ-03).
- **Text in GROUP/FRAME not in hierarchy node list**: Still extracted — TEXT nodes are typography entities, not hierarchy containers.

## Requirements *(mandatory)*

### Functional Requirements

**Typography extraction (extends `packages/design-extractor`)**

- **FR-001**: System MUST accept typography extraction input comprising Figma subtree JSON and US-010 `DesignHierarchy` (or shared `ExtractionInput`) for the same target frame.
- **FR-002**: System MUST traverse the target subtree and identify all nodes with `type === 'TEXT'`.
- **FR-003**: System MUST capture for each text node: node ID, display name (if present), font family, font size, font weight, line height, letter spacing, text alignment, text decoration, and text case — as available in Figma node style payload (BRD §7.3; US-011 AC1).
- **FR-004**: System MUST produce a `TypographyDataset` containing an ordered list of `TypographyEntry` records.
- **FR-005**: System MUST include parent node ID reference on each typography entry for structural context (PROPOSED — links to Figma parent, not necessarily hierarchy container).
- **FR-006**: System MUST succeed with an empty `entries` array when no TEXT nodes exist in the subtree (US-011 AC2).
- **FR-007**: System MUST export shared TypeScript types (`TypographyEntry`, `TypographyDataset`, `TypographyExtractionResult`) from `@ux-validator/design-extractor` alongside US-010 hierarchy types (cross-story requirement).
- **FR-008**: System MUST expose `extractTypography(input)` as a public function callable independently of the async worker (US-035 integration boundary — same pattern as US-010).

**Error handling**

- **FR-009**: System MUST return structured extraction errors (same result pattern as hierarchy extraction) when input subtree is null or invalid (GR-012; BRD §8).
- **FR-010**: System MUST NOT silently skip TEXT nodes that have identifiable IDs but fail required field validation when strict validation applies (PROPOSED — see OQ-03).
- **FR-011**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).

**Upstream / downstream integration**

- **FR-012**: System MUST depend on US-010 shared types (`DesignHierarchy`, `HierarchyNode`) — typography module MUST NOT duplicate hierarchy model (cross-story requirement).
- **FR-013**: System MUST document that typography dataset is consumed by US-019 (Typography UX Rules) and scoring (BRD §7.5, §9 category 1) — no rule evaluation in this story.
- **FR-014**: System MUST NOT implement ephemeral storage — deferred to US-042 (US-010 notes apply).

**Testing**

- **FR-015**: Typography extraction business logic MUST have unit tests covering text capture, empty dataset, and error paths (GR-040).
- **FR-016**: Unit tests MUST use fixture JSON — no live Figma API (GR-040).

**Boundaries**

- **FR-017**: System MUST NOT implement hierarchy extraction — owned by US-010 (`specs/design-hierarchy-extraction/`).
- **FR-018**: System MUST NOT implement async worker orchestration — deferred to US-035.
- **FR-019**: System MUST NOT add new public HTTP API endpoints.
- **FR-020**: System MUST NOT evaluate typography UX rules — deferred to US-019.

### Key Entities

- **TypographyEntry**: Single text element typography record. Attributes: nodeId, name, parentNodeId, fontFamily, fontSize, fontWeight, lineHeight, letterSpacing, textAlignHorizontal, textAlignVertical, textDecoration, textCase, characters (optional raw text — PROPOSED for content rules in US-028; include if BRD content validation needs it).
- **TypographyDataset**: Collection for one extraction run. Attributes: fileId, rootNodeId, entries[], extractedAt, linked hierarchy rootNodeId.
- **TypographyExtractionInput**: Figma subtree JSON + DesignHierarchy reference + provenance IDs.
- **TypographyExtractionResult**: Discriminated union — success with dataset or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Typography extraction for typical frame SHOULD complete in under 1 second [ASSUMPTION — supports BRD §8 30s total budget].

### Security

- **NFR-002**: Extracted text content MUST NOT be logged at info level in production pipelines (GR-033 — text may contain PII; log node IDs only).

### Reliability

- **NFR-003**: Empty dataset is a valid success outcome — not an error (US-011 AC2).
- **NFR-004**: Deterministic output for identical input (BRD §8 Maintainability).

### Accessibility

- Not applicable — no UI.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture with 3+ TEXT nodes, typography extraction captures font family, size, weight, and line height for each (US-011 AC1).
- **SC-002**: Given fixture with no TEXT nodes, extraction returns success with empty entries array (US-011 AC2).
- **SC-003**: Unit tests pass with ≥80% line coverage on typography extractor module (GR-040).
- **SC-004**: Typography types importable alongside hierarchy types from `@ux-validator/design-extractor`.
- **SC-005**: US-010 hierarchy types referenced — no duplicated hierarchy model in typography module.

## Confirmed Facts

- **CF-001**: US-010 defines `packages/design-extractor` with `DesignHierarchy` and `HierarchyNode` types — **Planned** in `specs/design-hierarchy-extraction/` (dependency).
- **CF-002**: BRD §7.3 lists Typography as a required extraction category.
- **CF-003**: BRD §7.5 and §9 category 1 define typography as first UX validation category consuming extracted data.
- **CF-004**: US-035 worker and US-042 storage are NOT implemented.
- **CF-005**: Figma TEXT nodes expose style via `style` object on node document (Figma API — **PROPOSED**; verify in implementation spike).
- **CF-006**: Module boundary: typography extraction in `design-extractor`, not `figma-connector`.

## Assumptions

- **A-001 (Non-blocking)**: Figma TEXT node `style` object contains fontFamily, fontSize, fontWeight, lineHeightPx or equivalent fields.
- **A-002 (Non-blocking)**: Node-level style is sufficient for MVP typography rules; per-character style overrides are out of scope unless trivially available.
- **A-003 (Non-blocking)**: Including raw `characters` text on TypographyEntry supports future content rules (US-028) — optional field.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-010** | **Planned** (same orchestration) | Provides `DesignHierarchy`, shared package, subtree input contract |
| US-008 / US-009 | **COMPLETE** | Upstream job fileId + nodeId |
| `packages/figma-connector` | **COMPLETE** | Provides Figma subtree JSON |
| US-019 | **NOT COMPLETE** | Downstream typography rule consumer |
| US-035 | **NOT COMPLETE** | Pipeline orchestration — integration boundary |
| US-042 | **NOT COMPLETE** | Ephemeral storage |

## Out Of Scope

- Hierarchy extraction (US-010)
- Color, layout, image extraction (US-012–US-014)
- Typography UX rule evaluation (US-019)
- Async worker pipeline (US-035)
- Ephemeral storage (US-042)
- UI changes
- HTTP API endpoints

## Open Questions

- **OQ-03 (Non-blocking)**: Strict fail vs best-effort when TEXT node has partial style (missing fontFamily or fontSize)? [PROPOSED: fail only when both absent]
- **OQ-04 (Non-blocking)**: Include raw `characters` string on TypographyEntry? [PROPOSED: yes — optional field for downstream content rules]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-008 | US-011 AC1, AC2 | BRD §7.3; backlog US-011 |
| FR-009–FR-011 | BRD §8 | GR-012, GR-022 |
| FR-012 | US-010 dependency | Cross-story orchestration |
| FR-013 | US-019 downstream | BRD §7.5, §9 |
| FR-014 | US-042 | Backlog |
| FR-015–FR-016 | GR-040 | Constitution |
| FR-017–FR-020 | Scope boundaries | US-010, US-019, US-035 |
| NFR-001–NFR-004 | BRD §8 | Performance, reliability |
| NFR-002 | GR-033 | Secure logging |
| SC-001–SC-005 | Acceptance criteria | US-011 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-010 | **Upstream** — provides `packages/design-extractor` foundation and hierarchy types |
| US-012–US-015 | **Sibling** — parallel extractors in same package pattern |
| US-019 | **Downstream** — typography rule validation consumer |
| US-035 | **Orchestrator** — invokes extraction in `design_extraction` stage |
| US-042 | **Storage** — ephemeral retention of extracted datasets |
