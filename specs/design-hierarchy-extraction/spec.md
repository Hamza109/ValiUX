# Feature Specification: Extract Frame and Node Hierarchy

**Feature Branch**: `010-design-hierarchy-extraction`

**Created**: July 6, 2026

**Status**: Draft

**Stakeholder Decisions** (July 6, 2026 — [Validation entry workflow](../../docs/product/validation-entry-workflow.md)):

- **Primary validation input**: Frame URL with `node-id` from Figma “Copy link to selection” — job already contains `figmaFileId` + `figmaNodeId` when extraction runs.
- **Extraction scope**: Node subtree for the linked frame only — via `figma-connector.fetchFigmaFileNodes` / nodes API; **not** whole-file frame enumeration or file-level discovery.
- **US-009 file picker**: Secondary/legacy; US-010 MUST NOT depend on `listTopLevelFrames` or file-only UX paths.

**Input**: User description: "As the validation system, I want to extract frames, groups, and the design hierarchy from Figma so that downstream validation can analyze structural organization."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Normalize Frame and Group Hierarchy (Priority: P1)

Given a validated Figma file and a target frame/node ID from an upstream validation job, the system extracts frames and groups from the Figma node subtree and produces a normalized hierarchy suitable for downstream component classification and rule validation.

**Why this priority**: Core MVP design extraction capability (US-010 AC1; BRD §7.3 frames/groups; BRD §14 pipeline step 3). Foundation for US-011 through US-015 and EPIC-04 classification.

**Independent Test**: Provide fixture Figma node JSON for a target frame containing nested frames and groups; run hierarchy extraction; verify output contains normalized nodes with correct types, names, IDs, and parent-child links.

**Acceptance Scenarios**:

1. **Given** a validated Figma file and target frame/node ID, **When** design hierarchy extraction runs, **Then** frames and groups are retrieved and structured in a normalized hierarchy (US-010 AC1; BRD §7.3).
2. **Given** a target frame subtree containing nested frames and groups, **When** extraction completes, **Then** each extracted node includes stable identifier, display name, node type, and parent reference (US-010 AC1).
3. **Given** a single target frame per validation job (A-09), **When** extraction runs, **Then** only the subtree rooted at the target node is processed — not the entire file document (A-09; BRD §12 large-file mitigation).

---

### User Story 2 — Preserve Parent-Child Relationships (Priority: P1)

Downstream validators and classifiers must reference components within their structural context (e.g., button inside a card inside a frame).

**Why this priority**: US-010 AC2; required for component referencing in EPIC-04 and rule validation (BRD §7.4, §7.5).

**Independent Test**: Provide fixture with three-level nesting (frame → group → frame); verify parent-child links are bidirectionally consistent and traversal from root reaches all descendants.

**Acceptance Scenarios**:

1. **Given** a frame with nested child nodes, **When** extraction completes, **Then** parent-child relationships are preserved for component referencing (US-010 AC2).
2. **Given** a node with multiple children, **When** the hierarchy is produced, **Then** sibling order matches source document child order (PROPOSED — preserves visual/layout ordering for downstream layout rules).
3. **Given** a deeply nested subtree, **When** a downstream consumer traverses from the root node, **Then** every descendant node is reachable without orphaned references (US-010 AC2).

---

### User Story 3 — Fail Gracefully on Partial or Failed Figma Data (Priority: P1)

When Figma API data is missing, malformed, or incomplete, extraction must not produce silent partial results that could mislead validation.

**Why this priority**: US-010 AC3; BRD §8 Reliability; GR-012 meaningful errors.

**Independent Test**: Provide fixtures with null root node, missing required fields, and empty subtree; verify structured extraction errors with actionable codes/messages — no silent success.

**Acceptance Scenarios**:

1. **Given** Figma API returns no document for the requested node ID, **When** extraction runs, **Then** extraction fails with a meaningful error indicating the target node was not found (US-010 AC3; BRD §8).
2. **Given** Figma node payload is malformed or missing required structural fields, **When** extraction encounters the error, **Then** extraction fails with a meaningful error — not a partial hierarchy (US-010 AC3; GR-012).
3. **Given** the target node exists but is not a frame or group container, **When** extraction runs on a leaf node type, **Then** extraction succeeds with a hierarchy containing at minimum the root node (PROPOSED — single-component frames are valid targets per A-09).

---

### User Story 4 — Integration Boundary with Async Pipeline (Priority: P1)

Hierarchy extraction is invoked as part of the validation pipeline's `design_extraction` stage but does not require the full async worker to be implemented in this story.

**Why this priority**: US-010 depends on US-035 in backlog; user direction scopes library + integration contract without full worker (integration boundary, not blocker).

**Independent Test**: Call the public extraction API/function with fixture input; verify structured result or error without requiring a running worker process.

**Acceptance Scenarios**:

1. **Given** a callable hierarchy extraction entry point, **When** invoked with valid Figma node subtree input, **Then** it returns a normalized hierarchy result suitable for passing to downstream extractors (US-011+).
2. **Given** US-035 worker is not yet implemented, **When** this story is delivered, **Then** an integration contract documents how the future `design_extraction` pipeline stage will invoke hierarchy extraction (PROPOSED — documented in plan, not runtime worker).
3. **Given** extracted design data, **When** stored by a future pipeline, **Then** retention follows ephemeral policy per US-042 — this story does not implement storage (US-042 out of scope).

---

### Edge Cases

- **Empty frame (no children)**: Extraction succeeds with root-only hierarchy; no error (PROPOSED).
- **Mixed node types in subtree**: Only frames and groups are included in the structural hierarchy; other node types (TEXT, RECTANGLE, COMPONENT, INSTANCE, etc.) are excluded from hierarchy nodes but may be referenced as descendants in future extractors (PROPOSED — hierarchy scope is structural containers per BRD §7.3 frames/groups).
- **Duplicate node names**: Names preserved as-is from Figma; disambiguation by node ID (CONFIRMED — IDs are stable).
- **Component instances and components**: Treated as non-hierarchy nodes in this story; full component/instance extraction deferred to US-015 (OUT OF SCOPE).
- **Very deep nesting**: Extraction must handle arbitrary depth within a single frame subtree without stack overflow [ASSUMPTION: non-blocking — iterative traversal acceptable in plan].
- **Node ID format**: Input may use colon or hyphen form; normalized to colon form in output (CONFIRMED — matches `figma-connector` `normalizeNodeId` convention).
- **Mock/test mode**: Extraction must be testable with fixture JSON without live Figma API calls (CONFIRMED — domain package pattern per implementation-guidelines.md).

## Requirements *(mandatory)*

### Functional Requirements

**Hierarchy extraction (domain package — PROPOSED `packages/design-extractor`)**

- **FR-001**: System MUST accept a Figma node subtree (root node document JSON) and a target root node ID as extraction input.
- **FR-002**: System MUST produce a normalized design hierarchy containing nodes of type `FRAME` and `GROUP` found within the target subtree (BRD §7.3).
- **FR-003**: System MUST include for each hierarchy node: stable node ID, display name, node type (`FRAME` | `GROUP`), and parent node ID (null for extraction root).
- **FR-004**: System MUST preserve parent-child relationships such that every non-root node's parent ID references an ancestor in the same hierarchy (US-010 AC2).
- **FR-005**: System MUST preserve sibling order as defined by the source Figma document child array order (PROPOSED).
- **FR-006**: System MUST restrict extraction scope to the single target frame/node subtree per validation job (A-09).
- **FR-007**: System MUST expose a public extraction function or service entry point callable independently of the async worker (US-035 integration boundary).
- **FR-008**: System MUST define shared TypeScript types for the normalized hierarchy model exportable to downstream packages (US-011, US-012+).

**Error handling**

- **FR-009**: System MUST fail extraction when the target root node document is null or missing (US-010 AC3; BRD §8).
- **FR-010**: System MUST fail extraction when required structural fields (id, name, type) are missing on a hierarchy node (US-010 AC3; GR-012).
- **FR-011**: System MUST return structured extraction errors with a machine-readable code and human-readable message — not throw unhandled exceptions at package boundary (GR-022; BRD §8).
- **FR-012**: System MUST NOT silently omit hierarchy nodes when structural parsing fails mid-subtree (US-010 AC3).

**Upstream integration**

- **FR-013**: System MUST consume Figma node JSON retrieved via `figma-connector` (`fetchFigmaFileNodes`) — extraction logic MUST NOT reside in `figma-connector` (implementation-guidelines.md module boundaries).
- **FR-014**: System MUST accept validated file ID and node ID context from upstream validation job metadata (US-008/US-009 job creation) as provenance fields on the extraction result (PROPOSED).

**Testing and quality**

- **FR-015**: Hierarchy extraction business logic MUST have unit tests covering happy path, nesting, empty subtree, and error paths (GR-040).
- **FR-016**: Unit tests MUST use fixture Figma JSON — no live Figma API required (GR-040).

**Boundaries (explicit out of scope for this story)**

- **FR-017**: System MUST NOT implement the full async validation worker or pipeline stage orchestration — deferred to US-035 (integration contract only).
- **FR-018**: System MUST NOT implement ephemeral storage or retention policy — deferred to US-042 (noted as downstream consumer responsibility).
- **FR-019**: System MUST NOT extract typography, colors, layout, images, variables, or component instances — deferred to US-011 through US-015.
- **FR-020**: System MUST NOT add new public HTTP API endpoints — extraction is a domain package concern; worker/API wiring deferred to US-035 (PROPOSED).

### Key Entities

- **DesignHierarchy**: Top-level extraction result for a single target frame/node. Attributes: root node ID, file ID (provenance), nodes array, extraction metadata (timestamp/version).
- **HierarchyNode**: A normalized structural node. Attributes: id, name, type (`FRAME` | `GROUP`), parentId, childIds (ordered), depth (PROPOSED — aids downstream traversal).
- **ExtractionError**: Structured failure. Attributes: code, message, optional nodeId context.
- **ExtractionInput**: Wrapper for upstream-provided Figma subtree JSON plus target node ID and file provenance.

## Non-Functional Requirements

### Performance

- **NFR-001**: Hierarchy extraction for a typical single-frame subtree SHOULD complete in under 1 second on fixture-scale inputs [ASSUMPTION: non-blocking — no numeric BRD target for extraction alone; supports BRD §8 30s total validation budget].

### Security

- **NFR-002**: Extraction logic MUST NOT log raw Figma tokens or PAT values (GR-033).
- **NFR-003**: Extracted hierarchy MUST NOT include secrets embedded in node names or metadata (GR-033 — sanitize not required at extraction; consumers must not log full payloads in production).

### Reliability

- **NFR-004**: Extraction MUST be deterministic — identical input produces identical hierarchy output (BRD §8 Maintainability).
- **NFR-005**: Extraction errors MUST be recoverable at pipeline level — caller can mark job failed with meaningful message (BRD §8 Reliability; US-010 AC3).

### Accessibility

- Not applicable — no user-facing UI in this story.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Given fixture Figma subtree with frames and groups, hierarchy extraction returns a complete normalized tree with correct parent-child links (US-010 AC1, AC2).
- **SC-002**: Given fixture with missing/null root node, extraction returns structured error — not partial hierarchy (US-010 AC3).
- **SC-003**: Unit tests for hierarchy extraction pass with ≥80% line coverage on extraction module (GR-040).
- **SC-004**: Shared hierarchy types are importable by downstream extractors (US-011 dependency satisfied).
- **SC-005**: Integration contract for US-035 `design_extraction` stage is documented in plan.md (PROPOSED deliverable).

## Confirmed Facts

- **CF-001**: US-008 and US-009 are COMPLETE — validation jobs created with `status: queued`, file ID and node ID available (`specs/figma-url-submit/`, `specs/figma-frame-selection/`).
- **CF-002**: `packages/figma-connector` provides `fetchFigmaFileNodes`, `parseFigmaUrl`, `normalizeNodeId` — CONFIRMED in codebase.
- **CF-003**: `packages/design-extractor` does NOT exist yet — PROPOSED in `docs/architecture/implementation-guidelines.md`.
- **CF-004**: US-035 async worker / pipeline stages are NOT implemented — jobs remain `queued`.
- **CF-005**: US-042 ephemeral storage policy is NOT implemented.
- **CF-006**: Module boundary: extraction logic belongs in `design-extractor`, not `figma-connector` (implementation-guidelines.md).
- **CF-007**: BRD §7.3 mandates extraction of frames and groups as part of design extraction.
- **CF-008**: Pipeline stage 3 is `design_extraction` (implementation-guidelines.md; BRD §14).

## Assumptions

- **A-001 (Non-blocking)**: Hierarchy extraction scope is structural containers (`FRAME`, `GROUP`) only; other node types are handled by sibling stories US-011–US-015.
- **A-002 (Non-blocking)**: Single target frame/node per job (A-09 from backlog) — no multi-frame extraction.
- **A-003 (Non-blocking)**: Figma `/nodes` API response provides sufficient subtree depth for target frame extraction without additional fetches [ASSUMPTION — verify during implementation; discovery task in plan if depth insufficient].
- **A-004 (Non-blocking)**: Extraction root may be a leaf container; minimum result is root node alone.

## Dependencies

| Dependency | Status | Relationship |
|------------|--------|--------------|
| US-008 / US-009 | **COMPLETE** | Provides validated file + target node ID via queued validation job |
| US-005 | **COMPLETE** | Figma PAT connection for upstream Figma fetch (via connector) |
| `packages/figma-connector` | **COMPLETE** | Provides Figma node JSON input via `fetchFigmaFileNodes` |
| US-035 | **NOT COMPLETE** | Integration boundary — worker invokes extraction; not blocker for library |
| US-042 | **NOT COMPLETE** | Downstream — ephemeral storage of extracted data |

## Out Of Scope

- Full async worker pipeline and job stage progression (US-035)
- Ephemeral storage and retention enforcement (US-042)
- Typography, color, layout, image, variable, component instance extraction (US-011–US-015)
- Component classification (EPIC-04)
- Rule validation (EPIC-05)
- New public HTTP API endpoints (deferred to US-035 worker integration)
- UI changes (no user-facing screens)

## Open Questions

- **OQ-01 (Non-blocking)**: Does Figma `/nodes` API return full subtree depth by default, or is a `depth` parameter required for deeply nested frames? [Discovery during implementation — plan includes spike task]
- **OQ-02 (Non-blocking)**: Should `SECTION` node type (Figma sections) be treated as hierarchy containers like `GROUP`? [PROPOSED: exclude unless BRD evidence — BRD §7.3 lists frames and groups only]

## Requirement Traceability

| Requirement ID | Source | Evidence |
| -------------- | ------ | -------- |
| FR-001–FR-008 | US-010 AC1, AC2 | BRD §7.3; backlog US-010 |
| FR-009–FR-012 | US-010 AC3 | BRD §8 Reliability; GR-012, GR-022 |
| FR-013 | Module boundaries | implementation-guidelines.md |
| FR-014 | US-008/US-009 | Job metadata pattern |
| FR-015–FR-016 | GR-040 | Constitution |
| FR-017 | US-035 | Backlog; user orchestration scope |
| FR-018 | US-042 | Backlog notes on US-010 |
| FR-019 | BRD §7.3 scope split | US-011–US-015 backlog |
| FR-020 | Architecture | implementation-guidelines.md |
| NFR-001 | BRD §8 Performance | 30s total validation budget |
| NFR-002–NFR-003 | GR-033 | Constitution |
| NFR-004–NFR-005 | BRD §8 | Reliability |
| SC-001–SC-005 | Acceptance criteria | US-010; GR-040 |
