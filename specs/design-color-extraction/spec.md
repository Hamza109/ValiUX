# Feature Specification: Extract Color Information

**Feature Branch**: `012-design-color-extraction`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id`; color extraction runs on all color-bearing nodes within the **linked frame subtree** (from US-010 hierarchy).
- **No file-level frame selection**: Color features MUST NOT assume file-only URLs or frame picker flows.
- **Upstream**: US-010 `DesignHierarchy` rooted at job `figmaNodeId` — not discovered from a file frame list.

**Input**: User description: "As the validation system, I want to extract color data from the design so that color consistency and contrast rules can be evaluated."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Capture Color Values from Design Elements (Priority: P1)

Given a design hierarchy with elements that have fills, strokes, and text colors within the target frame subtree, the system extracts normalized color values for each relevant usage so color UX rules can be evaluated.

**Why this priority**: Core MVP extraction capability (US-012 AC1; BRD §7.3 Colors; BRD §7.5 Color rules; BRD §9 category 2).

**Independent Test**: Provide fixture Figma subtree with FRAME background, RECTANGLE fills/strokes, and TEXT node text colors; run color extraction against US-010 hierarchy input; verify each captured element has normalized color values with usage type and node reference.

**Acceptance Scenarios**:

1. **Given** a design with fills, strokes, and text colors, **When** color extraction runs, **Then** color values are captured for relevant design elements with node ID, usage type (`fill`, `stroke`, `text`, `background`), and normalized color representation (US-012 AC1; BRD §7.3).
2. **Given** a FRAME with `backgroundColor`, **When** extraction completes, **Then** a `background` usage entry is captured for that frame (PROPOSED — Figma FRAME `backgroundColor` field).
3. **Given** a node with multiple SOLID fills or strokes, **When** extraction completes, **Then** each visible SOLID paint is captured as a separate entry with paint index (PROPOSED — supports layered fills).
4. **Given** extracted color entries, **When** linked to hierarchy, **Then** each entry references a valid node ID present in the source subtree (US-010 dependency).

---

### User Story 2 — Prepare Foreground/Background Pairs for Contrast (Priority: P1)

Given extracted colors on text and ancestor background surfaces, the system produces identifiable foreground/background pairs so contrast ratio rules can run without re-traversing the Figma tree.

**Why this priority**: US-012 AC2; BRD §7.5 Color — contrast ratio; downstream US-020 and US-023 depend on prepared pairs.

**Independent Test**: Provide fixture with TEXT on colored FRAME background; run color extraction; verify `contrastPairs` includes at least one pair with foreground text color, resolved background color, and both node IDs.

**Acceptance Scenarios**:

1. **Given** extracted color pairs applicable to text and background, **When** contrast evaluation inputs are prepared, **Then** foreground/background pairs are identifiable with `foregroundNodeId`, `backgroundNodeId`, `foregroundColor`, and `backgroundColor` (US-012 AC2; BRD §7.5).
2. **Given** a TEXT node with solid text fill on a parent FRAME with solid background, **When** pair resolution runs, **Then** a `text-on-background` contrast pair is produced linking text color to nearest ancestor background (PROPOSED).
3. **Given** a TEXT node whose ancestors have no resolvable solid background, **When** pair resolution runs, **Then** no contrast pair is produced for that text node — extraction still succeeds (PROPOSED — contrast rules may flag missing background separately in US-020).
4. **Given** gradient or image fills on text or background, **When** pair resolution runs, **Then** pairs are not produced for non-solid paints; gradient/image colors remain in `entries` with `paintType` metadata (PROPOSED — WCAG contrast requires solid colors).

---

### User Story 3 — Succeed with Minimal Color Dataset (Priority: P1)

Designs with no extractable solid colors (edge-case empty wireframes) must not fail color extraction when the subtree is otherwise valid.

**Why this priority**: Consistent with US-011 empty-dataset posture; prevents false pipeline failures on valid sparse designs.

**Independent Test**: Provide fixture with nodes lacking fills, strokes, and backgrounds; run color extraction; verify success with empty `entries` and empty `contrastPairs` — no error.

**Acceptance Scenarios**:

1. **Given** a subtree with no SOLID fills, strokes, text colors, or frame backgrounds, **When** color extraction completes, **Then** extraction succeeds with empty `entries` and empty `contrastPairs` (PROPOSED — parallel to US-011 AC2).
2. **Given** an empty color dataset, **When** downstream color rules run (future US-020), **Then** rules evaluate against zero entries without extraction-level failure (PROPOSED).

---

### User Story 4 — Consume US-010 Hierarchy as Input (Priority: P1)

Color extraction operates on the same target frame subtree as hierarchy and typography extraction, using shared types from `packages/design-extractor`.

**Why this priority**: US-012 depends on US-010; cross-story orchestration requirement.

**Independent Test**: Run hierarchy extraction then color extraction on same fixture; verify color dataset metadata references hierarchy `rootNodeId` and all entry node IDs exist in subtree.

**Acceptance Scenarios**:

1. **Given** a completed US-010 hierarchy extraction result and the same Figma subtree, **When** color extraction runs, **Then** it accepts `ColorExtractionInput` comprising subtree JSON and `DesignHierarchy` (US-010 dependency).
2. **Given** color extraction, **When** it traverses the subtree, **Then** it inspects all node types for color-bearing properties — not limited to hierarchy container nodes (PROPOSED).
3. **Given** shared package types from US-010, **When** color types are exported, **Then** US-020 and US-023 rule validators can import color dataset types without circular dependencies (GR-004).

---

### User Story 5 — Fail Gracefully on Malformed Color Data (Priority: P1)

Partial or malformed color payloads must not produce silent omission when strict validation applies.

**Why this priority**: Consistent with US-010/US-011 error posture; BRD §8 Reliability; GR-012.

**Independent Test**: Provide fixture SOLID paint missing `color` channels; verify structured error — not silent skip.

**Acceptance Scenarios**:

1. **Given** a SOLID paint object present but missing all RGB channels, **When** color extraction maps it, **Then** extraction fails with `EXTRACTION_MALFORMED_NODE` OR skips that paint with explicit `unknown` marker [NEEDS CLARIFICATION: strict fail vs skip single paint — PROPOSED: fail if SOLID paint exists but color object is entirely absent; skip paints with partial opacity-only data].
2. **Given** Figma subtree is null or invalid, **When** color extraction runs, **Then** structured error returned consistent with US-010/US-011 extraction error pattern (BRD §8).
3. **Given** `input.hierarchy.rootNodeId` mismatches `input.rootNodeId`, **When** color extraction runs, **Then** structured error with `EXTRACTION_ROOT_NOT_FOUND` (consistent with typography integrity check).

---

### Edge Cases

- **Hidden/invisible layers**: Include if present in subtree JSON (PROPOSED — validation may flag separately in US-020).
- **Gradient fills**: Capture in `entries` with `paintType`; exclude from `contrastPairs` (PROPOSED).
- **Image/emoji fills**: Capture paint type metadata; no normalized solid color unless extractable (PROPOSED).
- **TEXT without fills**: Use first visible SOLID fill from `fills` array; if absent, no text color entry and no contrast pair (PROPOSED).
- **Nested GROUP/FRAME backgrounds**: Contrast resolution walks ancestors until first resolvable solid background (PROPOSED).
- **Strokes on non-text elements**: Captured as `stroke` usage entries; not used for text contrast pairs unless explicitly scoped (PROPOSED).
- **Component instances**: Extract colors from INSTANCE subtree nodes present in JSON (PROPOSED — instance detail in US-015).
- **Zero-opacity paints**: Skip paints where computed alpha is 0 (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Color extraction (extends `packages/design-extractor`)**

- **FR-001**: System MUST accept color extraction input comprising Figma subtree JSON and US-010 `DesignHierarchy` (or shared `ExtractionInput` + hierarchy) for the same target frame.
- **FR-002**: System MUST traverse the target subtree and identify color-bearing properties on all nodes: `fills`, `strokes`, FRAME `backgroundColor`, and TEXT text colors via `fills`.
- **FR-003**: System MUST capture for each extractable SOLID color: node ID, node name (if present), parent node ID, usage type (`fill` | `stroke` | `text` | `background`), normalized color value (hex and/or rgba), paint index, and raw `paintType` (BRD §7.3; US-012 AC1).
- **FR-004**: System MUST produce a `ColorDataset` containing ordered `entries: ColorEntry[]` and `contrastPairs: ContrastPair[]`.
- **FR-005**: System MUST resolve `ContrastPair` records for TEXT nodes with solid foreground and nearest ancestor solid background (US-012 AC2; BRD §7.5 contrast ratio).
- **FR-006**: System MUST succeed with empty `entries` and empty `contrastPairs` when no extractable solid colors exist in the subtree (PROPOSED — parallel empty-dataset posture).
- **FR-007**: System MUST export shared TypeScript types (`ColorEntry`, `ContrastPair`, `ColorDataset`, `ColorExtractionResult`, `ColorValue`) from `@ux-validator/design-extractor` alongside US-010/US-011 types.
- **FR-008**: System MUST expose `extractColors(input)` as a public function callable independently of the async worker (US-035 integration boundary — same pattern as US-010/US-011).

**Error handling**

- **FR-009**: System MUST return structured extraction errors (same result pattern as hierarchy/typography extraction) when input subtree is null or invalid (GR-012; BRD §8).
- **FR-010**: System MUST NOT silently skip nodes with identifiable IDs when a SOLID paint fails required color validation under strict policy (PROPOSED — see OQ-08).
- **FR-011**: System MUST NOT throw unhandled exceptions at package boundary (GR-022).

**Upstream / downstream integration**

- **FR-012**: System MUST depend on US-010 shared types (`DesignHierarchy`, `HierarchyNode`) — color module MUST NOT duplicate hierarchy model.
- **FR-013**: System MUST document that color dataset and contrast pairs are consumed by US-020 (Color UX Rules) and US-023 (Accessibility — contrast) — no rule evaluation in this story.
- **FR-014**: System MUST NOT implement ephemeral storage — deferred to US-042.
- **FR-015**: System MUST extend `extractDesign()` composer (US-011) to optionally include color extraction result (PROPOSED — US-035 convenience).

**Testing**

- **FR-016**: Color extraction business logic MUST have unit tests covering color capture, contrast pair resolution, empty dataset, and error paths (GR-040).
- **FR-017**: Unit tests MUST use fixture JSON — no live Figma API (GR-040).

**Boundaries**

- **FR-018**: System MUST NOT implement hierarchy or typography extraction — owned by US-010/US-011.
- **FR-019**: System MUST NOT implement async worker orchestration — deferred to US-035.
- **FR-020**: System MUST NOT add new public HTTP API endpoints.
- **FR-021**: System MUST NOT evaluate color UX rules or compute contrast ratios — deferred to US-020/US-023.
- **FR-022**: System MUST NOT modify `apps/api` or `apps/web`.

### Key Entities

- **ColorValue**: Normalized color. Attributes: `hex` (e.g. `#RRGGBB` or `#RRGGBBAA`), `rgba` (`{ r, g, b, a }` with 0–1 channels — PROPOSED), `opacity` (0–1).
- **ColorEntry**: Single color usage on a node. Attributes: `nodeId`, `name`, `parentNodeId`, `usage`, `color`, `paintIndex?`, `paintType` (`SOLID` | `GRADIENT_*` | `IMAGE` | `EMOJI` — PROPOSED enum subset).
- **ContrastPair**: Foreground/background pair for contrast checks. Attributes: `pairId`, `textNodeId`, `foregroundNodeId`, `backgroundNodeId`, `foregroundColor`, `backgroundColor`, `pairType` (`text-on-background` — PROPOSED).
- **ColorDataset**: Collection for one extraction run. Attributes: `fileId`, `rootNodeId`, `hierarchyRootNodeId`, `entries[]`, `contrastPairs[]`, `extractedAt`.
- **ColorExtractionInput**: Figma subtree JSON + `DesignHierarchy` reference + provenance IDs.
- **ColorExtractionResult**: Discriminated union — success with dataset or structured error.

## Non-Functional Requirements

### Performance

- **NFR-001**: Color extraction for typical frame SHOULD complete in under 1 second [ASSUMPTION — supports BRD §8 30s total budget].

### Security

- **NFR-002**: No token handling in color module; no secrets in color values (GR-032).

### Reliability

- **NFR-003**: Empty dataset is a valid success outcome — not an error (PROPOSED).
- **NFR-004**: Deterministic output for identical input (BRD §8 Maintainability).

### Accessibility

- Not applicable — no UI. Contrast **pair preparation** supports downstream accessibility validation (US-023).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture with FRAME background, RECTANGLE fill/stroke, and TEXT color, color extraction captures at least one entry per usage type (US-012 AC1).
- **SC-002**: Given fixture with TEXT on solid FRAME background, extraction produces at least one `ContrastPair` with foreground and background colors (US-012 AC2).
- **SC-003**: Given fixture with no solid colors, extraction returns success with empty arrays (PROPOSED).
- **SC-004**: Unit tests pass with ≥80% line coverage on color extractor module (GR-040).
- **SC-005**: Color types importable alongside hierarchy and typography types from `@ux-validator/design-extractor`.
- **SC-006**: US-010 hierarchy types referenced — no duplicated hierarchy model in color module.

## Confirmed Facts

- **CF-001**: US-010 and US-011 are **COMPLETE** in `packages/design-extractor` with `DesignHierarchy`, `TypographyDataset`, and `extractDesign()` composer.
- **CF-002**: BRD §7.3 lists Colors as a required extraction category.
- **CF-003**: BRD §7.5 and §9 category 2 define color as second UX validation category consuming extracted data.
- **CF-004**: US-035 worker and US-042 storage are NOT implemented.
- **CF-005**: Figma nodes expose colors via `fills`, `strokes`, and FRAME `backgroundColor` (Figma API — **PROPOSED**; verify in implementation spike).
- **CF-006**: Module boundary: color extraction in `design-extractor`, not `figma-connector`.
- **CF-007**: Error codes `EXTRACTION_ROOT_NOT_FOUND`, `EXTRACTION_MALFORMED_NODE`, `EXTRACTION_EMPTY_DOCUMENT` exist in US-010 package.

## Assumptions

- **A-001 (Non-blocking)**: Figma SOLID paints use `color: { r, g, b, a }` with channels in 0–1 range.
- **A-002 (Non-blocking)**: MVP contrast pair resolution covers TEXT-on-ancestor-background only; button-label-on-button-fill pairs deferred to US-020/US-016 if needed.
- **A-003 (Non-blocking)**: Gradient and image paints are recorded but excluded from `contrastPairs`.
- **A-004 (Non-blocking)**: Normalized `hex` uses uppercase `#RRGGBB` for opaque colors and `#RRGGBBAA` when alpha &lt; 1.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| **US-010** | **COMPLETE** | Provides `DesignHierarchy`, shared package, subtree input contract |
| **US-011** | **COMPLETE** | Sibling extractor pattern; shared `extractDesign()` composer |
| US-008 / US-009 | **COMPLETE** | Upstream job fileId + nodeId |
| `packages/figma-connector` | **COMPLETE** | Provides Figma subtree JSON |
| US-020 | **NOT COMPLETE** | Downstream color rule consumer |
| US-023 | **NOT COMPLETE** | Downstream accessibility/contrast consumer |
| US-035 | **NOT COMPLETE** | Pipeline orchestration — integration boundary |
| US-042 | **NOT COMPLETE** | Ephemeral storage |

## Out Of Scope

- Hierarchy extraction (US-010)
- Typography extraction (US-011)
- Layout, image, variables extraction (US-013–US-015)
- Color UX rule evaluation or contrast ratio calculation (US-020, US-023)
- Async worker pipeline (US-035)
- Ephemeral storage (US-042)
- UI changes
- HTTP API endpoints
- `apps/api` and `apps/web` changes

## Open Questions

- **OQ-05 (Non-blocking)**: Include gradient stop colors in `entries`? [PROPOSED: record paintType only; stop colors deferred]
- **OQ-06 (Non-blocking)**: Resolve button text on button fill as contrast pair in US-012? [PROPOSED: no — TEXT-on-ancestor-background only; US-020 may extend]
- **OQ-07 (Non-blocking)**: Treat fully transparent SOLID paints as extractable? [PROPOSED: skip when alpha === 0]
- **OQ-08 (Non-blocking)**: Strict fail vs skip for malformed SOLID paint? [PROPOSED: fail when SOLID paint present but `color` object entirely missing]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-008 | US-012 AC1, AC2 | BRD §7.3; backlog US-012 |
| FR-009–FR-011 | BRD §8 | GR-012, GR-022 |
| FR-012 | US-010 dependency | Cross-story orchestration |
| FR-013 | US-020, US-023 downstream | BRD §7.5, §9 |
| FR-014 | US-042 | Backlog |
| FR-015 | US-035, US-011 composer | design.extractor.ts |
| FR-016–FR-017 | GR-040 | Constitution |
| FR-018–FR-022 | Scope boundaries | US-010, US-011, US-020, US-035 |
| NFR-001–NFR-004 | BRD §8 | Performance, reliability |
| SC-001–SC-006 | Acceptance criteria | US-012 |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-010 | **Upstream** — provides `packages/design-extractor` foundation and hierarchy types |
| US-011 | **Sibling** — parallel extractor pattern in same package |
| US-013–US-015 | **Sibling** — future extractors |
| US-020 | **Downstream** — color rule validation consumer |
| US-023 | **Downstream** — accessibility/contrast consumer |
| US-035 | **Orchestrator** — invokes extraction in `design_extraction` stage |
| US-042 | **Storage** — ephemeral retention of extracted datasets |
