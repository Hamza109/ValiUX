# Tasks: Extract Frame and Node Hierarchy

**Input**: Design documents from `/specs/design-hierarchy-extraction/`

**Prerequisites**: `plan.md`, `spec.md`, US-008 **COMPLETE**, US-009 **COMPLETE**, US-005 **COMPLETE**

**Tests**: Unit tests (GR-040) per constitution. No E2E — no UI/API surface.

**Organization**: Tasks grouped by implementation phase. US-035 worker wiring is **out of scope** — integration contract only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`–`[US4]` per spec.md)

---

## Phase 1: Package Scaffold & Shared Types (Priority: P1) 🎯

**Goal**: `packages/design-extractor` exists with exported hierarchy types

**Independent Test**: `npm run build -w @ux-validator/design-extractor` succeeds; types importable from package index

**Requirements**: FR-007, FR-008, FR-014

**Plan reference**: Phase 1 — Package Scaffold & Types

- [x] T001 [P] [US1] Create `packages/design-extractor/package.json` with name `@ux-validator/design-extractor`, scripts `build`, `test`, `clean`; devDependencies matching `figma-connector` pattern (TypeScript, Jest, ts-jest) (FR-007)
- [x] T002 [P] [US1] Create `packages/design-extractor/tsconfig.json` extending monorepo strict TypeScript settings (FR-007)
- [x] T003 [P] [US1] Create `packages/design-extractor/jest.config.js` aligned with `packages/figma-connector/jest.config.js` (FR-015)
- [x] T004 [P] [US1] Create `packages/design-extractor/src/types/hierarchy.types.ts` — define `HierarchyNode` (`id`, `name`, `type: 'FRAME' | 'GROUP'`, `parentId`, `childIds`, `depth`) and `DesignHierarchy` (`fileId`, `rootNodeId`, `nodes`, `extractedAt`) (FR-003, FR-008, FR-014)
- [x] T005 [P] [US1] Create `packages/design-extractor/src/types/extraction.types.ts` — define `ExtractionInput`, `ExtractionResult` discriminated union, `ExtractionError` with `code` and `message` (FR-011)
- [x] T006 [P] [US1] Create `packages/design-extractor/src/types/figma-node.types.ts` — minimal Figma node interface (`id`, `name`, `type`, `children?`) for extractor input without importing NestJS (FR-013)
- [x] T007 [P] [US1] Create `packages/design-extractor/src/errors/extraction-error.codes.ts` — constants: `EXTRACTION_ROOT_NOT_FOUND`, `EXTRACTION_MALFORMED_NODE`, `EXTRACTION_EMPTY_DOCUMENT` (FR-011)
- [x] T008 [US1] Create `packages/design-extractor/src/index.ts` — export types, error codes, and placeholder for `extractHierarchy` (FR-007, FR-008)
- [x] T009 [US1] Update root `package.json` build script to include `@ux-validator/design-extractor` after `@ux-validator/figma-connector` (FR-007)

**Checkpoint**: Package builds; types exported from index

---

## Phase 2: Hierarchy Extractor Core (Priority: P1) 🎯

**Goal**: `extractHierarchy()` produces normalized hierarchy from Figma subtree JSON

**Independent Test**: Unit tests pass for nested fixture — correct nodes, parent-child links, sibling order

**Requirements**: FR-001–FR-006, FR-009–FR-013

**Plan reference**: Phase 2 — Hierarchy Extractor Core

- [x] T010 [P] [US1] **Discovery spike (OQ-01)**: Inspect `fetchFigmaFileNodes` response shape and Figma API docs for subtree depth behavior; document finding in plan or inline comment in adapter — determine if depth parameter needed (OQ-01)
- [x] T011 [US2] Create `packages/design-extractor/src/extractors/hierarchy.extractor.ts` with exported `extractHierarchy(input: ExtractionInput): ExtractionResult` — DFS/BFS traversal; include FRAME and GROUP nodes; build flat `nodes` array with parentId and ordered childIds (FR-001, FR-002, FR-003, FR-004, FR-005, FR-006)
- [x] T012 [US2] Implement depth computation and sibling order preservation in `hierarchy.extractor.ts` (FR-005)
- [x] T013 [US3] Implement validation and error paths in `hierarchy.extractor.ts` — null root → `EXTRACTION_ROOT_NOT_FOUND`; missing id/name/type → `EXTRACTION_MALFORMED_NODE`; return `{ success: false, error }` not thrown exceptions (FR-009, FR-010, FR-011, FR-012)
- [x] T014 [US1] Create `packages/design-extractor/src/adapters/figma-node.adapter.ts` with `toExtractionInput(fileId, targetNodeId, nodesResponse)` — map `fetchFigmaFileNodes` response; normalize node IDs to colon form (reuse logic pattern from `figma-connector` `normalizeNodeId`) (FR-013)
- [x] T015 [US1] Update `packages/design-extractor/src/index.ts` — export `extractHierarchy`, `toExtractionInput`, all public types (FR-007)

**Checkpoint**: Extractor returns hierarchy for manual fixture invocation

---

## Phase 3: Unit Tests & Fixtures (Priority: P1) 🎯

**Goal**: Comprehensive unit test coverage with fixture JSON

**Independent Test**: `npm run test -w @ux-validator/design-extractor` passes; coverage ≥80% on extractor module

**Requirements**: FR-015, FR-016, SC-003

**Plan reference**: Phase 3 — Unit Tests & Fixtures

- [x] T016 [P] [US1] Create `packages/design-extractor/test/fixtures/nested-frames-groups.json` — frame → group → frame nesting with 5+ hierarchy nodes (FR-016)
- [x] T017 [P] [US1] Create `packages/design-extractor/test/fixtures/empty-frame.json` — frame with no children (FR-016)
- [x] T018 [P] [US3] Create `packages/design-extractor/test/fixtures/malformed-node.json` — node missing required fields (FR-016)
- [x] T019 [P] [US1] Create `packages/design-extractor/test/fixtures/single-group.json` — group-only root (FR-016)
- [x] T020 [US1] Create `packages/design-extractor/test/hierarchy.extractor.spec.ts` — happy path: nested fixture → node count, types, parent-child integrity (US-010 AC1, AC2)
- [x] T021 [US2] Add tests for sibling order preservation and depth values in `hierarchy.extractor.spec.ts` (FR-005)
- [x] T022 [US3] Add error path tests: null root, malformed node, empty document in `hierarchy.extractor.spec.ts` (US-010 AC3)
- [x] T023 [P] [US1] Create `packages/design-extractor/test/figma-node.adapter.spec.ts` — adapter maps connector response; ID normalization (FR-013)
- [x] T024 [US1] Verify unit test line coverage ≥80% on `src/extractors/` and `src/adapters/` (GR-040)

**Checkpoint**: All unit tests green; coverage target met

---

## Phase 4: Integration Contract & Documentation (Priority: P1) 🎯

**Goal**: US-035 integration boundary documented; package ready for US-011 consumption

**Independent Test**: Types importable from `@ux-validator/design-extractor` in a scratch import test

**Requirements**: FR-017, FR-018, FR-019, FR-020, SC-004, SC-005

**Plan reference**: Phase 4 — Integration Contract & Monorepo Wiring

- [x] T025 [US4] Create `docs/architecture/design-extraction-integration.md` — document US-035 `design_extraction` stage contract: fetch nodes → extractHierarchy → pass to downstream extractors; failure handling; US-042 storage deferred (FR-017, SC-005)
- [x] T026 [P] [US4] Add upstream/downstream boundary table to integration doc — US-008/009 input, US-011+ consumers, US-035 orchestrator, US-042 storage (FR-017, FR-018)
- [x] T027 [P] [US4] Document explicit out-of-scope items in integration doc: typography (US-011), colors (US-012), worker (US-035), storage (US-042) (FR-019)
- [x] T028 [US4] Verify `@ux-validator/design-extractor` exports are consumable — add workspace dependency note in integration doc for US-011 implementers (SC-004)
- [x] T029 [US4] Run full monorepo build including new package — confirm no circular dependency with figma-connector (GR-004)

**Checkpoint**: Integration contract published; build green

---

## Dependencies & Execution Order

```text
Phase 1 (T001–T009) → Phase 2 (T010–T015) → Phase 3 (T016–T024) → Phase 4 (T025–T029)
```

**Parallel opportunities**: T001–T007 within Phase 1; T016–T019 within Phase 3; T025–T027 within Phase 4.

**Blocking**: US-011 tasks should not start hierarchy-dependent work until T015 (exports) complete.

---

## Implementation Strategy

**MVP-first**: Deliver Phases 1–3 as minimal shippable library; Phase 4 documentation enables US-035 and US-011 handoff.

**No worker**: Do not implement `apps/api/src/worker.ts` pipeline stages — explicitly deferred.

---

## Definition of Done

- [x] All acceptance criteria US-010 AC1–AC3 satisfied via unit tests
- [x] FR-001–FR-020 addressed per Requirement Coverage Matrix
- [x] Unit tests pass with ≥80% coverage on business logic (GR-040)
- [x] No extraction logic added to `figma-connector`
- [x] US-035 integration contract documented
- [x] Package builds in monorepo workspace
- [x] No blocking open questions unresolved

---

## Evidence Reviewed

- `specs/design-hierarchy-extraction/spec.md`
- `specs/design-hierarchy-extraction/plan.md`
- `.specify/memory/constitution.md`
- `packages/figma-connector/src/figma-api.client.ts`
- `packages/figma-connector/src/figma-frame.discovery.ts`
- `docs/architecture/implementation-guidelines.md`

---

## Open Questions / Discovery Tasks

| ID | Task | Owner |
|----|------|-------|
| OQ-01 | T010 — Figma nodes API depth behavior | **Resolved** — full subtree returned; no depth param on nodes endpoint |
| OQ-02 | Exclude SECTION nodes — confirm with stakeholder if needed | Product |

---

## Task Traceability Matrix

| Task / Phase | Source Requirement | Plan Reference | Evidence |
|--------------|-------------------|----------------|----------|
| Phase 1 T001–T009 | FR-007, FR-008 | Phase 1 | spec.md |
| Phase 2 T010–T015 | FR-001–FR-013 | Phase 2 | plan Technical Approach |
| Phase 3 T016–T024 | FR-015, FR-016, GR-040 | Phase 3 | spec SC-003 |
| Phase 4 T025–T029 | FR-017–FR-020, SC-005 | Phase 4 | US-035 boundary |
