# Feature Specification: Extract Design Variables and Component Instances

**Feature Branch**: `015-design-variables-components-extraction`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026):

- **Primary validation input**: Frame URL with `node-id`; variables and component extraction runs on the **linked frame subtree** and bound variable references within that subtree.
- **Variables API**: Subtree-bound `boundVariables` on nodes is **MVP scope**. File-level Figma Variables API (`GET /v1/files/{file_key}/variables/local`) is **PROPOSED optional enrichment** for US-035 — document as OQ/discovery; not required for AC1 if bindings present on nodes.
- **Sequencing**: Implement after US-013 (layout) and US-014 (media) — component instances may reference media child nodes.

**Input**: User description: "As the validation system, I want to extract design variables and component instances so that consistency and design system adherence can be evaluated."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Capture Variable Bindings and Values (Priority: P1)

Given Figma nodes with variable bindings in the target subtree, the system extracts binding references and resolved values where available in node JSON so consistency rules can evaluate design-token usage.

**Why this priority**: US-015 AC1; BRD §7.3 Variables; downstream US-029 consistency validation.

**Independent Test**: Provide fixture nodes with `boundVariables` on fills or strokes; run variables extraction; verify `VariableBindingEntry` records variable ID, field path, and resolved value if present in JSON.

**Acceptance Scenarios**:

1. **Given** a design using Figma variables, **When** extraction runs, **Then** variable bindings and values are captured (US-015 AC1; BRD §7.3).
2. **Given** a node with `boundVariables.fills` reference, **When** extraction completes, **Then** `VariableBindingEntry` includes `nodeId`, `propertyPath`, and `variableId` (PROPOSED — Figma boundVariables shape).
3. **Given** resolved variable values embedded in node JSON, **When** extraction completes, **Then** `resolvedValue` captured when API provides it (PROPOSED).
4. **Given** subtree with no variable bindings, **When** extraction completes, **Then** success with empty `bindings[]` (PROPOSED).

---

### User Story 2 — Capture Component Instance References and Overrides (Priority: P1)

Given INSTANCE nodes in the subtree, the system extracts instance references to master components and property overrides.

**Why this priority**: US-015 AC2; BRD §7.3 Component instances; US-016–US-018 classification.

**Independent Test**: Provide fixture with INSTANCE nodes having `componentId` and `componentProperties` overrides; verify `ComponentInstanceEntry` records.

**Acceptance Scenarios**:

1. **Given** a design with component instances, **When** extraction completes, **Then** instance references and overrides are captured (US-015 AC2; BRD §7.3).
2. **Given** an INSTANCE with `componentId`, **When** extraction completes, **Then** `ComponentInstanceEntry` includes `instanceNodeId`, `componentId`, and `name` (PROPOSED).
3. **Given** `componentProperties` overrides on INSTANCE, **When** extraction completes, **Then** overrides captured as typed key-value records (PROPOSED).
4. **Given** nested instances, **When** extraction completes, **Then** each INSTANCE in subtree produces an entry (PROPOSED).

---

### User Story 3 — Capture Component Master Definitions (Priority: P1)

Given COMPONENT nodes (masters) present in the subtree JSON, the system captures component definitions alongside instances.

**Why this priority**: US-015 AC3; BRD §7.3 Components.

**Independent Test**: Provide fixture with COMPONENT master and INSTANCE referencing it; verify both `ComponentDefinitionEntry` and `ComponentInstanceEntry`.

**Acceptance Scenarios**:

1. **Given** a design with Figma components (masters), **When** extraction completes, **Then** component definitions captured alongside instances (US-015 AC3; BRD §7.3).
2. **Given** a COMPONENT node in subtree, **When** extraction completes, **Then** `ComponentDefinitionEntry` includes `componentNodeId`, `name`, and `key` if present (PROPOSED).
3. **Given** INSTANCE references master outside subtree, **When** extraction completes, **Then** instance entry captured with `componentId`; definition entry absent unless master in subtree (PROPOSED — partial definition acceptable).
4. **Given** COMPONENT_SET in subtree, **When** extraction completes, **Then** variant set metadata captured or deferred per OQ-03 (PROPOSED).

---

### User Story 4 — Consume Sibling Extractor Outputs (Priority: P1)

Variables/components extraction uses US-010 hierarchy and aligns with US-013 layout and US-014 media sibling datasets.

**Why this priority**: EPIC-03 orchestration; US-016–US-018 depend on full extraction stack.

**Independent Test**: Run full `extractDesign()` chain through variables/components; verify datasets share `rootNodeId` metadata.

**Acceptance Scenarios**:

1. **Given** `VariablesComponentsExtractionInput` with `hierarchy: DesignHierarchy`, **When** extraction runs, **Then** same input contract as color/layout/media siblings (US-010 pattern).
2. **Given** instance child nodes are media icons, **When** US-014 already ran, **Then** component entries reference `instanceNodeId` only — media join is consumer responsibility (PROPOSED).
3. **Given** exported types, **When** US-029 imports them, **Then** no circular dependencies (GR-004).

---

### User Story 5 — Fail Gracefully and Extend Pipeline (Priority: P1)

Malformed component metadata must not crash extraction; pipeline composer includes full US-010–US-015 chain.

**Why this priority**: BRD §8; US-035 integration completion.

**Independent Test**: INSTANCE missing `componentId`; verify skip or error per policy. Verify `extractDesign()` returns all six datasets.

**Acceptance Scenarios**:

1. **Given** INSTANCE without `componentId`, **When** extraction maps it, **Then** skip entry OR fail with `EXTRACTION_MALFORMED_NODE` [PROPOSED: skip with warning flag on entry].
2. **Given** null subtree, **When** extraction runs, **Then** structured error.
3. **Given** successful full extraction, **When** `extractDesign()` completes, **Then** result includes hierarchy, typography, colors, layout, media, and variables/components datasets (PROPOSED).

---

### Edge Cases

- **Variables without file-level API**: Bindings captured; unresolved IDs without values — empty `resolvedValue` (PROPOSED).
- **Detached instances**: Capture `componentId` even if master not in subtree (PROPOSED).
- **Boolean/text/component property overrides**: Map `componentProperties` by type (PROPOSED).
- **Variables on typography**: `boundVariables` on TEXT style fields if present (PROPOSED).
- **Empty subtree with no instances**: Success with empty arrays (PROPOSED).

## Requirements *(mandatory)*

### Functional Requirements

**Variables extraction**

- **FR-001**: System MUST traverse subtree for `boundVariables` on applicable node properties and produce `VariableBindingEntry` records (US-015 AC1; BRD §7.3).
- **FR-002**: System MUST capture `variableId`, `nodeId`, `propertyPath`, and optional `resolvedValue` per binding (PROPOSED).
- **FR-003**: System MUST succeed with empty bindings when no variables used (PROPOSED).

**Component extraction**

- **FR-004**: System MUST identify INSTANCE nodes and produce `ComponentInstanceEntry` with `componentId` and overrides (US-015 AC2).
- **FR-005**: System MUST identify COMPONENT nodes and produce `ComponentDefinitionEntry` (US-015 AC3).
- **FR-006**: System MUST produce `VariablesComponentsDataset` combining `bindings`, `instances`, and `definitions` arrays.

**API & integration**

- **FR-007**: System MUST accept `VariablesComponentsExtractionInput` with subtree JSON and `DesignHierarchy` (same pattern as `ColorExtractionInput`).
- **FR-008**: System MUST expose `extractVariablesAndComponents(input)` as public API.
- **FR-009**: System MUST extend `extractDesign()` to chain after media extraction (final extractor in US-010–US-015 set).
- **FR-010**: System MUST update `docs/architecture/design-extraction-integration.md` with full US-010–US-015 pipeline, empty-dataset paths, and cross-story boundaries (GR-073).

**File-level variables API (optional enrichment)**

- **FR-011**: System SHOULD document PROPOSED optional `fetchVariableDefinitions` enrichment in plan — **not required for MVP AC1** if node bindings sufficient (OQ-01).
- **FR-012**: System MUST NOT require supplemental Figma API call for MVP success path when subtree contains `boundVariables` (PROPOSED).

**Error handling**

- **FR-013**: Structured errors; no throw at boundary (GR-022).
- **FR-014**: Hierarchy root integrity check (consistent with siblings).

**Testing**

- **FR-015**: Unit tests with fixtures (GR-040).
- **FR-016**: No live Figma API required for unit tests.

**Boundaries**

- **FR-017**: No layout extraction (US-013); reference `LayoutEntry` if needed.
- **FR-018**: No media extraction (US-014); reference `MediaEntry` if needed.
- **FR-019**: No consistency rule evaluation (US-029).
- **FR-020**: No classification (US-016–US-018).
- **FR-021**: No `apps/api` or `apps/web` changes.
- **FR-022**: No async worker implementation (US-035).

### Key Entities

- **VariableBindingEntry**: `nodeId`, `propertyPath`, `variableId`, `resolvedValue?`, `collectionId?` (PROPOSED).
- **ComponentInstanceEntry**: `instanceNodeId`, `name`, `componentId`, `parentNodeId`, `overrides: ComponentPropertyOverride[]`.
- **ComponentDefinitionEntry**: `componentNodeId`, `name`, `key?`, `description?` (PROPOSED).
- **ComponentPropertyOverride**: `propertyName`, `type`, `value` (PROPOSED).
- **VariablesComponentsDataset**: `fileId`, `rootNodeId`, `bindings[]`, `instances[]`, `definitions[]`, `extractedAt`.
- **VariablesComponentsExtractionInput / Result**: Standard sibling pattern.

## Non-Functional Requirements

### Performance

- **NFR-001**: Sub-second extraction [ASSUMPTION].

### Security

- **NFR-002**: No token handling in module (GR-032).

### Reliability

- **NFR-003**: Empty bindings/instances/definitions — valid success (PROPOSED).

## Success Criteria *(mandatory)*

- **SC-001**: Fixture with `boundVariables` produces binding entries (US-015 AC1).
- **SC-002**: Fixture with INSTANCE produces instance entries with overrides (US-015 AC2).
- **SC-003**: Fixture with COMPONENT master produces definition entries (US-015 AC3).
- **SC-004**: Empty fixture returns success with empty arrays.
- **SC-005**: ≥80% coverage on variables/components module (GR-040).
- **SC-006**: Integration doc documents US-010–US-015 pipeline (FR-010).
- **SC-007**: `extractDesign()` returns all six dataset types.

## Confirmed Facts

- **CF-001**: US-010–US-012 COMPLETE; US-013–US-014 planned as siblings.
- **CF-002**: BRD §7.3 lists Variables, Component instances, Components.
- **CF-003**: US-029 depends on US-015 for consistency validation.
- **CF-004**: Figma nodes endpoint returns subtree with INSTANCE/COMPONENT nodes (PROPOSED).

## Assumptions

- **A-001 (Non-blocking)**: MVP uses node JSON `boundVariables` only — file-level variables API optional for US-035.
- **A-002 (Non-blocking)**: Masters outside subtree referenced by ID only — definition entry optional.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| US-010 | COMPLETE | Hierarchy |
| US-013 | PLANNED | Sibling — layout |
| US-014 | PLANNED | Sibling — media (instance icons) |
| US-029 | NOT COMPLETE | Downstream consistency |
| US-016–US-018 | NOT COMPLETE | Downstream classification |
| US-035 | NOT COMPLETE | Orchestrator + optional variables API |

## Out Of Scope

- File-level variables API implementation (optional enrichment only)
- Consistency rules (US-029)
- Classification (US-016–US-018)
- Worker/storage/API/UI

## Open Questions

- **OQ-01 (Non-blocking)**: Mandatory file-level Variables API for US-035? [PROPOSED: optional enrichment — subtree bindings first]
- **OQ-02 (Non-blocking)**: Resolve variable values via separate API when only IDs in bindings? [PROPOSED: defer to US-035 worker]
- **OQ-03 (Non-blocking)**: COMPONENT_SET variant extraction depth? [PROPOSED: capture set node ID; variant children as definitions]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-006 | US-015 AC1–AC3 | BRD §7.3 |
| FR-007–FR-010 | Pipeline | US-035, integration doc |
| FR-011–FR-012 | OQ-01 | Stakeholder note |
| FR-013–FR-022 | Boundaries | Constitution |

## Cross-Story References

| Story | Relationship |
|-------|--------------|
| US-013 | Sibling — layout on instance nodes via separate dataset |
| US-014 | Sibling — media on instance children |
| US-029 | Downstream — consistency consumer |
| US-016–US-018 | Downstream — use instances + definitions |
| US-035 | Orchestrator — full pipeline + optional variables API |

## US-013 vs US-014 vs US-015 Boundary Summary

| Concern | Owner |
|---------|-------|
| Constraints, auto-layout | US-013 `LayoutEntry` |
| Image/icon metadata | US-014 `MediaEntry` |
| Variable bindings, instances, masters | US-015 `VariablesComponentsDataset` |
