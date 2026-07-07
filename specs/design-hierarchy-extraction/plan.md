# Implementation Plan: Extract Frame and Node Hierarchy

**Branch**: `010-design-hierarchy-extraction` | **Date**: July 6, 2026 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/design-hierarchy-extraction/spec.md`

## Summary

Create **`packages/design-extractor`** — a new domain package that transforms Figma node subtree JSON (from `figma-connector`) into a **normalized frame/group hierarchy** with preserved parent-child relationships. Deliver shared TypeScript types, hierarchy extraction module, structured error handling, unit tests with fixtures, and a **documented integration contract** for the future US-035 `design_extraction` pipeline stage. No async worker, no HTTP API, no storage — library-only scope per user orchestration guidance.

**US-010 vs upstream/downstream boundary:**

| Story | Scope | US-010 action |
|-------|-------|---------------|
| US-008 / US-009 | Job creation with fileId + nodeId; Figma fetch via connector | **Reuse** job metadata and `fetchFigmaFileNodes` as input source — **primary path is frame URL with node-id** ([workflow doc](../../docs/product/validation-entry-workflow.md)) |
| US-010 | Hierarchy extraction library | **Net-new work** — `packages/design-extractor` |
| US-011 | Typography extraction | **Downstream consumer** of hierarchy types and traversal |
| US-035 | Async worker / `design_extraction` stage | **Integration boundary** — contract only; worker invokes extractor |
| US-042 | Ephemeral storage | **Out of scope** — storage consumer documented |

**Technical approach:**

- **New package (`packages/design-extractor`):** Scaffold TypeScript package with Jest; define `DesignHierarchy`, `HierarchyNode`, `ExtractionInput`, `ExtractionResult`, `ExtractionError` types; implement `extractHierarchy(input)` pure function traversing Figma JSON subtree; filter `FRAME` and `GROUP` nodes; build parent-child graph; export public API from `index.ts`.
- **Fixtures:** Create `packages/design-extractor/test/fixtures/` with representative Figma node JSON (nested frames/groups, empty frame, malformed node).
- **Figma input types:** Import or mirror minimal Figma node shape from connector (`FigmaDocumentNode`) — avoid circular dependency; prefer shared minimal interface in design-extractor with adapter from connector response.
- **Integration stub (optional):** Add `DesignExtractionService` skeleton in `apps/api` or export-only `runHierarchyExtraction` helper documenting US-035 contract — no worker wiring.
- **Tests:** Unit tests for traversal, ordering, error paths; no integration/E2E (no API/UI).

---

## Technical Context

**Language/Version**: TypeScript strict — Node.js 20+ (monorepo engines) — **CONFIRMED**

**Primary Dependencies**: `@ux-validator/figma-connector` (input types / node fetch only), Jest — **CONFIRMED** (connector exists; design-extractor new)

**Storage**: None — extraction is in-memory; persistence deferred to US-042 — **CONFIRMED**

**Testing**: Jest unit tests with fixture JSON — **CONFIRMED** (GR-040)

**Target Platform**: Node.js domain package consumed by API worker (future) — **PROPOSED**

**Project Type**: Monorepo — new `packages/design-extractor` — **PROPOSED** (implementation-guidelines.md)

**Performance Goals**: Sub-second extraction for typical frame subtree — **ASSUMPTION** (supports BRD §8 30s total budget)

**Constraints**: No extraction logic in figma-connector; single-frame scope (A-09); no live Figma in unit tests

**Scale/Scope**: ~15–20 new files in one package; zero migrations; zero UI

---

## Constitution Check

*GATE: Evaluated before design. Re-checked after design sections below.*

| Gate | Rule ID | Status | Evidence | Mitigation |
|------|---------|--------|----------|------------|
| Business logic in domain package | GR-001 | **Pass** (planned) | Extraction in `packages/design-extractor` | No UI logic |
| Single responsibility | GR-002 | **Pass** (planned) | Hierarchy only; typography in US-011 | Module boundary table |
| Reuse before creation | GR-003 | **Pass** (planned) | Reuse connector for fetch; reuse `normalizeNodeId` pattern | Adapter layer |
| No circular deps | GR-004 | **Pass** (planned) | design-extractor → figma-connector types only | No reverse import |
| Feature-based organization | GR-005 | **Pass** (planned) | New domain package per guidelines | — |
| Meaningful errors | GR-012 | **Pass** (planned) | ExtractionError codes | FR-009–FR-012 |
| Input validation | GR-020 | **Pass** (planned) | Validate input root node | FR-009–FR-010 |
| Unhandled exceptions | GR-022 | **Pass** (planned) | Result type with error branch | FR-011 |
| Unit tests | GR-040 | **Pass** (planned) | Fixture-based unit tests | FR-015–FR-016 |
| Anti-hallucination | GR-093 | **Pass** | Boundaries explicit | FR-017–FR-020 |
| Evidence traceability | GR-094 | **Pass** | Requirement Coverage Matrix | — |

**Post-design re-check:** No constitution violations. New domain package aligns with implementation-guidelines.md.

---

## Project Structure

### Documentation (this feature)

```text
specs/design-hierarchy-extraction/
├── spec.md
├── plan.md              # This file
├── tasks.md
└── validation-report.md
```

### Source Code (repository root) — PROPOSED

```text
packages/design-extractor/
├── package.json
├── tsconfig.json
├── jest.config.js
├── src/
│   ├── index.ts                          # Public exports
│   ├── types/
│   │   ├── hierarchy.types.ts            # DesignHierarchy, HierarchyNode
│   │   ├── extraction.types.ts           # ExtractionInput, ExtractionResult, ExtractionError
│   │   └── figma-node.types.ts           # Minimal Figma node shape for input
│   ├── extractors/
│   │   └── hierarchy.extractor.ts        # extractHierarchy()
│   ├── errors/
│   │   └── extraction-error.codes.ts     # EXTRACTION_* error codes
│   └── adapters/
│       └── figma-node.adapter.ts         # Map connector response → ExtractionInput
└── test/
    ├── hierarchy.extractor.spec.ts
    └── fixtures/
        ├── nested-frames-groups.json
        ├── empty-frame.json
        ├── malformed-node.json
        └── single-group.json
```

**Optional integration contract file (no runtime worker):**

```text
docs/architecture/design-extraction-integration.md   # PROPOSED — US-035 contract (task T015)
```

**Root monorepo updates:**

```text
package.json                    # MODIFY — add design-extractor to build order
```

---

## Complexity Tracking

No constitution violations requiring justification. New package is mandated by architecture guidelines for BRD §7.3 extraction.

---

## Technical Approach

### Confirmed architecture

- Monorepo with `packages/figma-connector` operational (`fetchFigmaFileNodes`, `FigmaDocumentNode`).
- Validation jobs store `figma_file_id` and `figma_node_id` (US-008/US-009).
- Module boundary: connector fetches; design-extractor normalizes (implementation-guidelines.md).

### Proposed architecture

**1. Input adapter**

```typescript
// Conceptual — implementation in hierarchy.extractor.ts
interface ExtractionInput {
  fileId: string;
  targetNodeId: string;
  rootDocument: FigmaNodeDocument; // subtree from /nodes API
}
```

Adapter maps `fetchFigmaFileNodes` response → `ExtractionInput`, normalizing node ID to colon form.

**2. Hierarchy traversal algorithm**

- Depth-first traversal from target root.
- Include nodes where `type === 'FRAME' || type === 'GROUP'`.
- Build `HierarchyNode[]` flat list plus ordered `childIds` on each node.
- Compute `depth` from root (optional convenience field).
- Preserve sibling order from `children` array.

**3. Result type (discriminated union)**

```typescript
type ExtractionResult =
  | { success: true; hierarchy: DesignHierarchy }
  | { success: false; error: ExtractionError };
```

**4. US-035 integration contract (document only)**

Future worker stage `design_extraction`:

1. Load job → resolve fileId, nodeId, PAT.
2. Call `figma-connector.fetchFigmaFileNodes(token, fileId, [nodeId])`.
3. Call `design-extractor.extractHierarchy(adapter(input))`.
4. On success: pass `DesignHierarchy` to downstream extractors (US-011+); on failure: mark job failed with `error.message`.
5. Storage: ephemeral per US-042 (not implemented here).

**5. Package dependency direction**

```
figma-connector  ←  design-extractor  ←  (future: rule-engine, component-classifier)
```

design-extractor MUST NOT import NestJS or API modules.

---

## Architecture Impact

| Area | Impact | Evidence |
|------|--------|----------|
| Frontend | **None** | No UI in spec |
| Backend | **Minimal** | Optional integration doc; no controller |
| Database | **None** | No migrations |
| Infrastructure | **None** | Library only |
| AI Components | **None** | — |

---

## Components

| Component | Action | Responsibility |
|-----------|--------|----------------|
| `packages/design-extractor` | **CREATE** | Hierarchy extraction domain logic |
| `hierarchy.extractor.ts` | **CREATE** | Core traversal and normalization |
| `hierarchy.types.ts` | **CREATE** | Shared types for US-011+ |
| `figma-node.adapter.ts` | **CREATE** | Map connector JSON to extraction input |
| `extraction-error.codes.ts` | **CREATE** | Structured error codes |
| `test/fixtures/*` | **CREATE** | Fixture JSON for unit tests |
| Root `package.json` | **MODIFY** | Build workspace order |
| `docs/architecture/design-extraction-integration.md` | **CREATE** (optional) | US-035 contract |

---

## Data Model Changes

**None** — no database entities. In-memory domain models only:

- `DesignHierarchy` — extraction output
- `HierarchyNode` — structural node
- `ExtractionError` — failure descriptor

---

## API Design

**No new public HTTP endpoints** (FR-020).

Internal package API:

| Function | Input | Output |
|----------|-------|--------|
| `extractHierarchy(input: ExtractionInput)` | Figma subtree + target ID | `ExtractionResult` |
| `toExtractionInput(fileId, nodeId, nodesResponse)` | Connector response | `ExtractionInput` |

---

## UI / UX Changes

**Not applicable** — backend domain package only.

---

## Security Considerations

| Topic | Approach |
|-------|----------|
| Authentication | N/A at package level — caller (worker) handles PAT |
| Authorization | N/A |
| Input validation | Validate root document presence and required fields (FR-009, FR-010) |
| Sensitive data | No token handling in extractor; no logging of full payloads (GR-033) |
| Secrets | None in package |

---

## Performance Considerations

- Iterative DFS/BFS traversal to avoid stack overflow on deep trees (edge case).
- O(n) over subtree node count where n = nodes in target frame.
- No caching — stateless pure extraction.

---

## Testing Strategy

### Unit Tests (GR-040)

- Happy path: nested frames and groups → correct hierarchy
- Parent-child integrity: all non-root nodes have valid parentId
- Sibling order preserved
- Empty frame → root-only hierarchy
- Null/missing root → structured error
- Malformed node (missing id) → structured error
- Node ID normalization (hyphen → colon)

### Integration Tests (GR-041)

- **Deferred** — no API surface in this story. US-035 will add worker integration tests.

### End-to-End Tests (GR-042)

- **Not applicable** — no user journey.

### Acceptance Tests

- Map spec acceptance scenarios to unit test cases (see tasks.md).

---

## Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Figma `/nodes` API insufficient subtree depth (OQ-01) | HIGH | Discovery spike T004; document depth param if needed |
| Over-scoping into US-035 worker | MEDIUM | Explicit FR-017; contract doc only |
| Type duplication between connector and extractor | LOW | Minimal shared interface; adapter pattern |
| SECTION nodes excluded incorrectly | LOW | OQ-02 documented; exclude unless stakeholder confirms |

---

## Dependencies

### Internal

| Dependency | Status | Usage |
|------------|--------|-------|
| `packages/figma-connector` | COMPLETE | Node JSON input via `fetchFigmaFileNodes` |
| `packages/shared-types` | COMPLETE | Optional error code alignment |
| US-008 / US-009 | COMPLETE | Job fileId + nodeId provenance |

### External

| Dependency | Usage |
|------------|-------|
| Figma REST API | Upstream fetch only (via connector) — not called directly from extractor |

### Downstream consumers

| Story | Consumes |
|-------|----------|
| US-011 | `DesignHierarchy`, `HierarchyNode`, traversal utilities |
| US-012–US-015 | Same hierarchy types |
| US-035 | `extractHierarchy()` entry point |

---

## Implementation Phases

### Phase 1: Package Scaffold & Types

- Create `packages/design-extractor` with package.json, tsconfig, jest
- Define hierarchy and extraction types
- Export from index.ts

### Phase 2: Hierarchy Extractor Core

- Implement traversal and normalization
- Implement error handling and codes
- Figma node adapter

### Phase 3: Unit Tests & Fixtures

- Fixture JSON files
- Comprehensive unit test suite
- Coverage verification

### Phase 4: Integration Contract & Monorepo Wiring

- Document US-035 integration contract
- Update root build scripts
- Export verification for downstream US-011

---

## Evidence Reviewed

| Artifact | Path |
|----------|------|
| Feature spec | `specs/design-hierarchy-extraction/spec.md` |
| User story US-010 | `docs/backlog/user-stories.md` |
| Constitution | `.specify/memory/constitution.md` |
| Implementation guidelines | `docs/architecture/implementation-guidelines.md` |
| Figma connector | `packages/figma-connector/src/` |
| US-008/US-009 specs | `specs/figma-url-submit/`, `specs/figma-frame-selection/` |
| BRD §7.3, §8, §14 | `docs/ux-validator-brd.md` |

---

## Planning Assumptions

- **PA-001**: Figma `/nodes` response includes full subtree for typical frame depths (OQ-01 — verify in T004).
- **PA-002**: Hierarchy includes only `FRAME` and `GROUP` types per BRD §7.3 wording.
- **PA-003**: Package is library-only; worker wiring is US-035.
- **PA-004**: US-011 will import types from this package in the same monorepo workspace.

---

## Open Questions

| ID | Question | Status |
|----|----------|--------|
| OQ-01 | Figma nodes API subtree depth | Non-blocking — spike in T004 |
| OQ-02 | SECTION node treatment | Non-blocking — exclude per BRD §7.3 |

---

## Requirement Coverage Matrix

| Requirement ID | Planned Implementation | Evidence | Status |
| -------------- | ---------------------- | -------- | ------ |
| FR-001 | `extractHierarchy(ExtractionInput)` | hierarchy.extractor.ts | Planned |
| FR-002 | Filter FRAME/GROUP in traversal | hierarchy.extractor.ts | Planned |
| FR-003 | HierarchyNode fields | hierarchy.types.ts | Planned |
| FR-004 | parentId + childIds graph | hierarchy.extractor.ts | Planned |
| FR-005 | Preserve children array order | hierarchy.extractor.ts | Planned |
| FR-006 | Scope to input subtree root | ExtractionInput.targetNodeId | Planned |
| FR-007 | Public export from index.ts | index.ts | Planned |
| FR-008 | Exported TypeScript types | types/*.ts | Planned |
| FR-009 | Null root check | hierarchy.extractor.ts | Planned |
| FR-010 | Required field validation | hierarchy.extractor.ts | Planned |
| FR-011 | ExtractionResult union | extraction.types.ts | Planned |
| FR-012 | Fail-fast on parse error | hierarchy.extractor.ts | Planned |
| FR-013 | Adapter from connector JSON | figma-node.adapter.ts | Planned |
| FR-014 | fileId on DesignHierarchy | hierarchy.types.ts | Planned |
| FR-015–FR-016 | Jest unit tests + fixtures | test/ | Planned |
| FR-017 | No worker — contract doc | design-extraction-integration.md | Planned |
| FR-018 | No storage | Out of scope note | Planned |
| FR-019 | No typography/colors | Out of scope | Planned |
| FR-020 | No HTTP API | No controller | Planned |
