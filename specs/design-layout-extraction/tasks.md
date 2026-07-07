# Tasks: Extract Layout and Auto Layout Properties

**Input**: Design documents from `/specs/design-layout-extraction/`

**Prerequisites**: `plan.md`, `spec.md`, **US-010–US-012 COMPLETE** (`packages/design-extractor`)

**Tests**: Unit tests (GR-040). No E2E. No `apps/api` or `apps/web` tasks.

**Organization**: Library-only scope in `packages/design-extractor`.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Layout Types & Mapper (Priority: P1)

**Goal**: Layout types defined; Figma layout field mapping unit-tested

**Requirements**: FR-003, FR-004, FR-007, FR-013

- [x] T001 [P] [US4] Create `packages/design-extractor/src/types/layout.types.ts` — `LayoutConstraints`, `AutoLayoutProperties`, `LayoutEntry`, `LayoutDataset` (FR-003, FR-004, FR-007)
- [x] T002 [P] [US4] Create `packages/design-extractor/src/types/layout-extraction.types.ts` — `LayoutExtractionInput`, `LayoutExtractionResult` (FR-001, FR-013)
- [x] T003 [US1] **Layout spike**: Inspect Figma node JSON for `absoluteBoundingBox`, `constraints`, `layoutMode`, padding, spacing fields; document mapping in mapper comment (A-001, OQ-01)
- [x] T004 [P] [US1] Extend `packages/design-extractor/src/types/figma-node.types.ts` — add bounding box, constraints, auto-layout shapes (FR-002)
- [x] T005 [US1] Create `packages/design-extractor/src/mappers/figma-layout.mapper.ts` with `mapFigmaLayoutNode(node, parentId): LayoutEntry | null` — skip when bounding box absent (OQ-02, OQ-03) (FR-003)
- [x] T006 [P] [US1] Create `packages/design-extractor/test/figma-layout.mapper.spec.ts` — auto-layout mapping, constraints, zero-size skip (FR-016)

**Checkpoint**: Mapper tests green

---

## Phase 2: Layout Extractor Core (Priority: P1)

**Goal**: `extractLayout()` returns dataset or structured error

**Requirements**: FR-001, FR-002, FR-006, FR-008, FR-011, FR-012

- [x] T007 [US1] Create `packages/design-extractor/src/extractors/layout.extractor.ts` with `extractLayout(input): LayoutExtractionResult` (FR-008)
- [x] T008 [US1] Implement subtree DFS in `layout.extractor.ts` — collect `LayoutEntry` per node via mapper (FR-002)
- [x] T009 [US2] Ensure `constraints` populated on entries where Figma provides them (FR-004, US-013 AC2)
- [x] T010 [US3] Implement empty dataset success — zero layout entries → `{ success: true, dataset: { entries: [] } }` (FR-006)
- [x] T011 [US5] Input validation — null subtree, hierarchy root mismatch → structured errors (FR-011, FR-012)
- [x] T012 [US1] Update `packages/design-extractor/src/index.ts` — export `extractLayout`, layout types (FR-007, FR-008)

**Checkpoint**: Extractor returns layout dataset for manual fixture run

---

## Phase 3: Unit Tests & Fixtures (Priority: P1)

**Goal**: Full unit test coverage for layout extraction

**Requirements**: FR-016, FR-017, SC-001–SC-004

- [x] T013 [P] [US1] Create `packages/design-extractor/test/fixtures/auto-layout-frame.json` — HORIZONTAL/VERTICAL frame with padding and spacing (FR-017)
- [x] T014 [P] [US2] Create `packages/design-extractor/test/fixtures/constrained-nodes.json` — nodes with horizontal/vertical constraints (FR-017)
- [x] T015 [P] [US3] Create `packages/design-extractor/test/fixtures/no-layout-metadata.json` — sparse wireframe (FR-017)
- [x] T016 [P] [US5] Create `packages/design-extractor/test/fixtures/missing-bounding-box.json` — malformed layout node (FR-017)
- [x] T017 [US1] Create `packages/design-extractor/test/layout.extractor.spec.ts` — auto-layout fixture: position, dimensions, padding, spacing, alignment (US-013 AC1; SC-001)
- [x] T018 [US2] Add constraints test — constrained-nodes fixture captures `LayoutConstraints` (US-013 AC2; SC-002)
- [x] T019 [US3] Add empty dataset test — success with empty entries (SC-003)
- [x] T020 [US5] Add error path tests — null input, root mismatch, malformed bounding box (FR-011)
- [x] T021 [US4] Cross-story test — `extractHierarchy()` then `extractLayout()` on same fixture (FR-013, SC-006)
- [x] T022 [US1] Verify ≥80% line coverage on `layout.extractor.ts` and `figma-layout.mapper.ts` (GR-040; SC-004)

**Checkpoint**: All layout unit tests green

---

## Phase 4: Composer & Boundary Documentation (Priority: P1)

**Goal**: `extractDesign()` includes layout; US-014 boundary documented in spec

**Requirements**: FR-009, FR-015, FR-018–FR-024, SC-005

- [x] T023 [US4] Extend `packages/design-extractor/src/extractors/design.extractor.ts` — chain `extractLayout()` after colors; extend `DesignExtractionResult` with `layout: LayoutDataset` (FR-015)
- [x] T024 [P] [US4] Add US-013 vs US-014 constraint boundary comment in `layout.types.ts` JSDoc — canonical owner US-013 (FR-009)
- [x] T025 [P] [US5] Document out-of-scope: media (US-014), variables/components (US-015), rules (US-021/US-022), worker (US-035) in package README or types header (FR-018–FR-024)
- [x] T026 [US4] Run full monorepo build and test — no circular imports (GR-004)
- [x] T027 [US1] Verify layout types importable from `@ux-validator/design-extractor` alongside color/typography types (SC-005)

**Checkpoint**: Build green; boundary documented

---

## Dependencies & Execution Order

```text
US-010–US-012 ──► Phase 1 (T001–T006) ──► Phase 2 (T007–T012) ──► Phase 3 (T013–T022) ──► Phase 4 (T023–T027)
```

**Blocks US-014**: US-014 implementation should start after US-013 Phase 2 complete (LayoutEntry exported).

---

## Cross-Story Task Dependencies (EPIC-03 US-013–US-015)

| Story | Task | Requires |
|-------|------|----------|
| US-013 | T001–T027 | US-010–US-012 complete |
| US-014 | All | US-013 `LayoutEntry` exported (T012) |
| US-015 | All | US-014 `MediaEntry` exported (optional join for instance icons) |

---

## Definition of Done

- [x] US-013 AC1–AC2 satisfied via unit tests
- [x] FR-001–FR-024 addressed
- [x] Layout types exported from `@ux-validator/design-extractor`
- [x] No duplicate hierarchy model (FR-013)
- [x] ≥80% coverage on layout module (GR-040)
- [x] `extractDesign()` extended with layout
- [x] No `apps/api` or `apps/web` changes
- [x] US-014 constraint boundary documented (FR-009)

---

## Task Traceability Matrix

| Phase | Source Requirement | Plan Reference |
|-------|-------------------|----------------|
| Phase 1 T001–T006 | FR-002–FR-004, FR-013 | Phase 1 |
| Phase 2 T007–T012 | FR-001, FR-006–FR-012 | Phase 2 |
| Phase 3 T013–T022 | FR-016, SC-001–SC-004 | Phase 3 |
| Phase 4 T023–T027 | FR-009, FR-015, FR-018–FR-024 | Phase 4 |
